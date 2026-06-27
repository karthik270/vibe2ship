import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import nodemailer from "nodemailer";

// Initialize express app
const app = express();
app.use(express.json());

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "_db_store.json");

// Helper to get current timezone offset string
function getISOWithOffset(daysFromNow: number = 0, hoursOfDay: number = 9, baseISOTime?: string): string {
  const d = baseISOTime ? new Date(baseISOTime) : new Date();
  d.setDate(d.getDate() + daysFromNow);
  const hourInt = Math.floor(hoursOfDay);
  const minInt = Math.round((hoursOfDay - hourInt) * 60);
  d.setHours(hourInt, minInt, 0, 0);
  return d.toISOString();
}

// Default Seed State
const defaultState = {
  preferences: {
    workHoursStart: "09:00",
    workHoursEnd: "17:00",
    autoReplan: true
  },
  tasks: [],
  goals: [],
  habits: [],
  scheduleBlocks: [],
  notifications: [],
  agentLogs: [
    {
      id: "l1",
      agent: "Orchestrator",
      thought: "System initialized and ready.",
      action: "Idle, awaiting user inputs.",
      observation: "Clean workspace loaded successfully.",
      timestamp: new Date().toISOString()
    }
  ],
  executedActions: [],
  chatHistory: []
};

// Database Read/Write Utility
function loadDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial = { users: {}, passwords: {} };
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    const json = JSON.parse(data);
    
    // Migrate flat DB format to multi-user format if necessary
    if (!json.users) {
      const migrated = {
        users: {
          "guest@example.com": json.preferences ? json : JSON.parse(JSON.stringify(defaultState))
        },
        passwords: {}
      };
      saveDB(migrated);
      return migrated;
    }
    if (!json.passwords) {
      json.passwords = {};
    }
    return json;
  } catch (error) {
    console.error("Error loading Database, resetting to defaults", error);
    return { users: {}, passwords: {} };
  }
}

function saveDB(state: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving database file", error);
  }
}

function getUserState(db: any, email: string) {
  const normEmail = (email || "guest@example.com").toLowerCase().trim();
  if (!db.users) {
    db.users = {};
  }
  if (!db.users[normEmail]) {
    db.users[normEmail] = JSON.parse(JSON.stringify(defaultState));
  }
  // Ensure chatHistory is initialized for backward compatibility
  if (!db.users[normEmail].chatHistory) {
    db.users[normEmail].chatHistory = [];
  }
  return db.users[normEmail];
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateUserSession(req: express.Request, res: express.Response, next: express.NextFunction) {
  const emailHeader = req.headers["x-user-email"];
  
  if (!emailHeader) {
    return res.status(401).json({
      error: "Authentication Required",
      message: "Please log in to continue. No user session detected."
    });
  }

  const email = (emailHeader as string).toLowerCase().trim();

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      error: "Invalid Session Format",
      message: "The current user session key is invalid. Please log out and sign in again."
    });
  }

  (req as any).userEmail = email;

  // Track the app's current base URL for reminder notifications
  try {
    const db = loadDB();
    const userState = getUserState(db, email);
    const host = req.get("host") || "localhost:3000";
    userState.lastKnownAppUrl = `${req.protocol}://${host}`;
    saveDB(db);
  } catch (err) {
    console.error("Failed to track app url:", err);
  }

  next();
}

function getReqUser(req: express.Request) {
  return (req as any).userEmail || (req.headers["x-user-email"] as string || "guest@example.com").toLowerCase().trim();
}

function asyncHandler(fn: any) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Urgency × Impact Priority scoring formula
function recalculatePriorities(tasks: any[]) {
  const now = Date.now();
  return tasks.map(task => {
    if (task.status === "completed") {
      return { ...task, priority_score: 0 };
    }
    
    // Urgency calculation: score boosts as deadline approaches
    const deadlineTime = new Date(task.deadline).getTime();
    const msLeft = deadlineTime - now;
    const hoursLeft = Math.max(0.5, msLeft / (1000 * 3600));
    
    // Baseline urgency normalization (0 to 1)
    // Less than 12 hours is maximum urgency (1.0). Over 7 days is low baseline urgency.
    let urgency = 1.0;
    if (hoursLeft > 168) {
      urgency = 0.2;
    } else if (hoursLeft > 12) {
      // Linear scaling between 12h and 168h
      urgency = 1.0 - ((hoursLeft - 12) / (168 - 12)) * 0.8;
    }
    
    // Priority Score = Urgency * Impact * 10 / (Effort Normalized)
    // Let's normalize around values out of 100
    // Baselines: impact is 1-10, effort is 1-10.
    const priority = Math.round(
      (urgency * (task.impact || 5) * 10) / (0.7 + (task.effort || 5) * 0.05)
    );
    
    return {
      ...task,
      priority_score: Math.min(100, Math.max(5, priority))
    };
  });
}

// ----------------------------------------------------------------------------
// Email Notification Engine & Interactive Action Handler
// ----------------------------------------------------------------------------

async function checkAndSendUserEmails(email: string, db: any, userState: any, appUrl: string, force: boolean = false): Promise<number> {
  const tasks = userState.tasks || [];
  const pendingTasks = tasks.filter((t: any) => t.status === "pending" && t.deadline);
  
  if (pendingTasks.length === 0) return 0;

  const prefs = userState.preferences || {};
  const emailEnabled = prefs.emailRemindersEnabled !== false;
  if (!emailEnabled && !force) return 0;

  const frequency = prefs.emailFrequency || "hourly";
  const now = new Date();
  
  let sentCount = 0;

  for (const task of pendingTasks) {
    const deadlineDate = new Date(task.deadline);
    const msDiff = deadlineDate.getTime() - now.getTime();
    
    // Trigger reminder if within 48h or past due
    const isApproaching = msDiff < (48 * 60 * 60 * 1000);
    if (!isApproaching && !force) continue;

    let shouldSend = false;
    if (force) {
      shouldSend = true;
    } else if (!task.lastEmailSentAt) {
      shouldSend = true;
    } else {
      const lastSent = new Date(task.lastEmailSentAt);
      const minPassed = (now.getTime() - lastSent.getTime()) / (60 * 1000);
      
      if (frequency === "immediate" && minPassed >= 1) {
        shouldSend = true;
      } else if (frequency === "hourly" && minPassed >= 60) {
        shouldSend = true;
      } else if (frequency === "daily" && minPassed >= 1440) {
        shouldSend = true;
      }
    }

    if (!shouldSend) continue;

    const subject = `⏰ Deadline Alert: "${task.title}" is approaching!`;
    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #1e293b;">
        <div style="max-width: 580px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03); border: 1px solid #e2e8f0;">
          <div style="background-color: #4f46e5; padding: 24px; color: #ffffff; text-align: center;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.025em;">PlannerBot Reminder</h1>
            <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9; text-transform: uppercase; font-weight: 600; letter-spacing: 0.05em;">Upcoming Deadline Alert</p>
          </div>
          
          <div style="padding: 24px; line-height: 1.5;">
            <p style="margin-top: 0; font-size: 14px;">Hi there,</p>
            <p style="font-size: 14px;">This is your interactive reminder from your <strong>AI Agentic Planner</strong>. The following task is pending and has an approaching deadline:</p>
            
            <div style="background-color: #f1f5f9; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #e2e8f0;">
              <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 700; color: #0f172a;">${task.title}</h3>
              <p style="margin: 0; font-size: 13px; color: #475569;">
                <strong>⏰ Deadline:</strong> ${new Date(task.deadline).toLocaleString()}<br/>
                <strong>🔥 Priority Score:</strong> ${task.priority_score}<br/>
                <strong>💪 Effort Level:</strong> ${task.effort}/10
              </p>
            </div>

            <p style="font-size: 13px; color: #475569; margin-bottom: 20px;">
              You can react and manage this task directly from your email by clicking one of the buttons below:
            </p>

            <div style="text-align: center; margin: 24px 0;">
              <a href="${appUrl}/api/public/task-action?email=${encodeURIComponent(email)}&taskId=${task.id}&action=complete" 
                 style="display: inline-block; background-color: #10b981; color: #ffffff; padding: 10px 18px; font-size: 13px; font-weight: 700; text-decoration: none; border-radius: 8px; margin: 0 6px 10px 6px;">
                ✔️ Mark Complete
              </a>
              <a href="${appUrl}/api/public/task-action?email=${encodeURIComponent(email)}&taskId=${task.id}&action=defer" 
                 style="display: inline-block; background-color: #f59e0b; color: #ffffff; padding: 10px 18px; font-size: 13px; font-weight: 700; text-decoration: none; border-radius: 8px; margin: 0 6px 10px 6px;">
                🕒 Defer 24h
              </a>
              <a href="${appUrl}/api/public/task-action?email=${encodeURIComponent(email)}&taskId=${task.id}&action=delete" 
                 style="display: inline-block; background-color: #ef4444; color: #ffffff; padding: 10px 18px; font-size: 13px; font-weight: 700; text-decoration: none; border-radius: 8px; margin: 0 6px 10px 6px;">
                ❌ Delete Task
              </a>
            </div>
          </div>
          
          <div style="background-color: #f8fafc; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
            Sent to ${email} • <a href="${appUrl}" style="color: #4f46e5; text-decoration: none; font-weight: 600;">Open App Dashboard</a>
          </div>
        </div>
      </div>
    `;

    let deliveryStatus: "delivered" | "failed" = "delivered";
    let errorMsg = "";

    const smtpHost = prefs.smtpHost || process.env.SMTP_HOST;
    if (smtpHost) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(prefs.smtpPort || process.env.SMTP_PORT || "587"),
          secure: (prefs.smtpPort === "465" || process.env.SMTP_PORT === "465"),
          auth: {
            user: prefs.smtpUser || process.env.SMTP_USER,
            pass: prefs.smtpPass || process.env.SMTP_PASS
          }
        });

        await transporter.sendMail({
          from: prefs.smtpFrom || process.env.SMTP_FROM || `"PlannerBot Reminder" <${email}>`,
          to: email,
          subject: subject,
          html: htmlBody
        });
      } catch (err: any) {
        console.error("Nodemailer SMTP failed:", err);
        deliveryStatus = "failed";
        errorMsg = err?.message || "SMTP error";
      }
    }

    if (!userState.emailLogs) {
      userState.emailLogs = [];
    }
    userState.emailLogs.unshift({
      id: "em_" + Math.random().toString(36).substr(2, 9),
      to: email,
      subject: subject,
      body: htmlBody,
      sentAt: now.toISOString(),
      status: deliveryStatus,
      error: errorMsg || undefined,
      taskTitle: task.title
    });

    task.lastEmailSentAt = now.toISOString();
    sentCount++;
  }

  if (sentCount > 0) {
    saveDB(db);
  }
  return sentCount;
}

function startEmailScheduler() {
  console.log("[Email Scheduler] Background thread started successfully.");
  setInterval(async () => {
    try {
      const db = loadDB();
      if (!db.users) return;

      for (const email of Object.keys(db.users)) {
        const userState = db.users[email];
        const appUrl = userState.lastKnownAppUrl || "http://localhost:3000";
        await checkAndSendUserEmails(email, db, userState, appUrl, false);
      }
    } catch (err) {
      console.error("[Email Scheduler] Error scanning pending deadlines:", err);
    }
  }, 15000); // scan every 15 seconds
}

// Public Action Gateway (bypasses standard header auth)
app.get("/api/public/task-action", (req, res) => {
  const { email, taskId, action } = req.query;
  if (!email || !taskId || !action) {
    return res.status(400).send("Missing required interaction parameters.");
  }

  const db = loadDB();
  const userEmail = (email as string).toLowerCase().trim();
  if (!db.users[userEmail]) {
    return res.status(404).send("Target user profile not found.");
  }

  const userState = db.users[userEmail];
  const task = userState.tasks.find((t: any) => t.id === taskId);

  if (!task) {
    return res.status(404).send("The requested task could not be located in your list.");
  }

  const taskTitle = task.title;

  if (action === "complete") {
    task.status = "completed";
  } else if (action === "defer") {
    const currentDeadline = new Date(task.deadline);
    currentDeadline.setDate(currentDeadline.getDate() + 1);
    task.deadline = currentDeadline.toISOString();
  } else if (action === "delete") {
    userState.tasks = userState.tasks.filter((t: any) => t.id !== taskId);
  } else {
    return res.status(400).send("Requested task management action is invalid.");
  }

  userState.tasks = recalculatePriorities(userState.tasks);
  saveDB(db);

  const appUrl = userState.lastKnownAppUrl || `${req.protocol}://${req.get("host")}`;

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Task Managed - AI Planner</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Inter', sans-serif; }
        </style>
      </head>
      <body class="bg-slate-50 text-slate-800 flex items-center justify-center min-h-screen p-4">
        <div class="bg-white border border-slate-200/80 p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-5">
          <div class="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
            <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <div class="space-y-2">
            <h1 class="text-xl font-bold text-slate-900">Task Managed Successfully!</h1>
            <p class="text-slate-500 text-xs leading-relaxed">
              Task <span class="font-semibold text-slate-800">"${taskTitle}"</span> has been marked as 
              <span class="font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">${action === "complete" ? "Completed" : action === "defer" ? "Deferred (Extended 24h)" : "Deleted"}</span>.
            </p>
          </div>
          <div class="pt-4 border-t border-slate-100">
            <a href="${appUrl}" class="inline-block bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl transition-all shadow-sm">
              Back to Planner Dashboard
            </a>
          </div>
        </div>
      </body>
    </html>
  `);
});

// ----------------------------------------------------------------------------
// API Endpoints
// ----------------------------------------------------------------------------

app.use(["/api/db", "/api/agent", "/api/action"], validateUserSession);

// Authentication Routes
app.post("/api/auth/login", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  // Proper Email verification regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: "Invalid email ID format" });
  }

  const db = loadDB();
  const normEmail = email.toLowerCase().trim();

  if (!db.users[normEmail]) {
    return res.status(401).json({ error: "User not found. Try signing up instead!" });
  }

  res.json({ email: normEmail, success: true });
});

app.post("/api/auth/signup", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  // Proper Email verification regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: "Invalid email ID format" });
  }

  const db = loadDB();
  const normEmail = email.toLowerCase().trim();

  if (db.users[normEmail]) {
    return res.status(409).json({ error: "Email already registered. Try logging in instead!" });
  }

  // Register and initialize state
  db.users[normEmail] = JSON.parse(JSON.stringify(defaultState));
  db.passwords[normEmail] = "";
  saveDB(db);

  res.json({ email: normEmail, success: true });
});

app.get("/api/db/get", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.tasks = recalculatePriorities(userState.tasks);
  saveDB(db);
  res.json(userState);
});

app.post("/api/db/update-preferences", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.preferences = { ...userState.preferences, ...req.body };
  saveDB(db);
  res.json(userState);
});

app.get("/api/db/email-logs", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  res.json(userState.emailLogs || []);
});

app.post("/api/db/preferences/email", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  
  const { 
    emailRemindersEnabled, 
    emailFrequency, 
    smtpHost, 
    smtpPort, 
    smtpUser, 
    smtpPass, 
    smtpFrom 
  } = req.body;

  if (!userState.preferences) {
    userState.preferences = {};
  }

  userState.preferences.emailRemindersEnabled = emailRemindersEnabled ?? true;
  userState.preferences.emailFrequency = emailFrequency ?? "hourly";
  userState.preferences.smtpHost = smtpHost ?? "";
  userState.preferences.smtpPort = smtpPort ?? "";
  userState.preferences.smtpUser = smtpUser ?? "";
  userState.preferences.smtpPass = smtpPass ?? "";
  userState.preferences.smtpFrom = smtpFrom ?? "";

  saveDB(db);
  res.json({ success: true, preferences: userState.preferences });
});

app.post("/api/db/trigger-email-check", asyncHandler(async (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  
  const appUrl = userState.lastKnownAppUrl || `${req.protocol}://${req.get("host")}`;
  const sentCount = await checkAndSendUserEmails(email, db, userState, appUrl, true);

  res.json({ success: true, sentCount });
}));

// Tasks CRUD
app.post("/api/db/tasks", asyncHandler(async (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const newTask = {
    id: "task_" + Math.random().toString(36).substr(2, 9),
    status: "pending",
    dependencies: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    impact: 5,
    effort: 5,
    estimated_minutes: 60,
    ...req.body
  };
  userState.tasks.push(newTask);
  userState.tasks = recalculatePriorities(userState.tasks);
  
  // Link to goal if goalId passed
  if (req.body.goalId) {
    const goal = userState.goals.find((g: any) => g.id === req.body.goalId);
    if (goal) {
      goal.linked_tasks.push(newTask.id);
    }
  }
  
  saveDB(db);

  // Trigger proactive agent flow to automatically prioritize, organize, check conflicts, and protect time
  const agentCommand = `User added a new task: ${newTask.title} (Deadline: ${newTask.deadline || "None"}, Estimated Minutes: ${newTask.estimated_minutes}, Impact: ${newTask.impact || 5}, Effort: ${newTask.effort || 5}). Please intelligently prioritize, organize, check for scheduling conflicts, schedule deep-work blocks if appropriate, and execute action pipelines.`;
  const agentResult = await executeAgentFlow(email, agentCommand, db, userState);

  res.json({ 
    db: agentResult.db, 
    newTask, 
    reply: agentResult.reply, 
    logs: agentResult.logs 
  });
}));

app.put("/api/db/tasks/:id", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const index = userState.tasks.findIndex((t: any) => t.id === req.params.id);
  if (index !== -1) {
    userState.tasks[index] = {
      ...userState.tasks[index],
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    userState.tasks = recalculatePriorities(userState.tasks);
    
    // Automatically manage linked goal progress
    // Find goals linking this task
    userState.goals.forEach((goal: any) => {
      if (goal.linked_tasks.includes(req.params.id)) {
        const linkedTasksInDB = userState.tasks.filter((t: any) => goal.linked_tasks.includes(t.id));
        if (linkedTasksInDB.length > 0) {
          const completedCount = linkedTasksInDB.filter((t: any) => t.status === "completed").length;
          goal.progress = Math.round((completedCount / linkedTasksInDB.length) * 100);
        }
      }
    });

    saveDB(db);
    res.json({ db: userState, updatedTask: userState.tasks[index] });
  } else {
    res.status(404).json({ error: "Task not found" });
  }
});

app.delete("/api/db/tasks/:id", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.tasks = userState.tasks.filter((t: any) => t.id !== req.params.id);
  userState.scheduleBlocks = userState.scheduleBlocks.filter((s: any) => s.task_id !== req.params.id);
  userState.goals.forEach((goal: any) => {
    goal.linked_tasks = goal.linked_tasks.filter((tid: string) => tid !== req.params.id);
  });
  saveDB(db);
  res.json(userState);
});

// Goals CRUD
app.post("/api/db/goals", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const newGoal = {
    id: "goal_" + Math.random().toString(36).substr(2, 9),
    progress: 0,
    linked_tasks: [],
    ...req.body
  };
  userState.goals.push(newGoal);
  saveDB(db);
  res.json({ db: userState, newGoal });
});

app.put("/api/db/goals/:id", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const index = userState.goals.findIndex((g: any) => g.id === req.params.id);
  if (index !== -1) {
    userState.goals[index] = { ...userState.goals[index], ...req.body };
    saveDB(db);
    res.json({ db: userState, updatedGoal: userState.goals[index] });
  } else {
    res.status(404).json({ error: "Goal not found" });
  }
});

app.delete("/api/db/goals/:id", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.goals = userState.goals.filter((g: any) => g.id !== req.params.id);
  saveDB(db);
  res.json(userState);
});

// Habits CRUD
app.post("/api/db/habits", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const newHabit = {
    id: "habit_" + Math.random().toString(36).substr(2, 9),
    streak: 0,
    completion_logs: [],
    ...req.body
  };
  userState.habits.push(newHabit);
  saveDB(db);
  res.json({ db: userState, newHabit });
});

app.post("/api/db/habits/:id/toggle", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const habit = userState.habits.find((h: any) => h.id === req.params.id);
  if (habit) {
    const todayStr = new Date().toISOString().split("T")[0];
    const logIndex = habit.completion_logs.indexOf(todayStr);
    
    if (logIndex !== -1) {
      // Untoggle
      habit.completion_logs.splice(logIndex, 1);
      habit.streak = Math.max(0, habit.streak - 1);
    } else {
      // Complete today
      habit.completion_logs.push(todayStr);
      habit.streak += 1;
      
      // Send reward nudge log
      userState.notifications.unshift({
        id: "notif_" + Math.random().toString(36).substr(2, 9),
        channel: "in-app",
        message: `Goal Achieved! You kept up your habit '${habit.name}' streak: ${habit.streak} days.`,
        sent_at: new Date().toISOString(),
        acknowledged: false,
        type: "reward"
      });
    }
    saveDB(db);
    res.json(userState);
  } else {
    res.status(404).json({ error: "Habit not found" });
  }
});

app.delete("/api/db/habits/:id", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.habits = userState.habits.filter((h: any) => h.id !== req.params.id);
  saveDB(db);
  res.json(userState);
});

// Schedule Blocks CRUD
app.post("/api/db/schedule-blocks", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const newBlock = {
    id: "block_" + Math.random().toString(36).substr(2, 9),
    ai_generated: false,
    ...req.body
  };
  userState.scheduleBlocks.push(newBlock);
  saveDB(db);
  res.json({ db: userState, newBlock });
});

app.delete("/api/db/schedule-blocks/:id", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.scheduleBlocks = userState.scheduleBlocks.filter((s: any) => s.id !== req.params.id);
  saveDB(db);
  res.json(userState);
});

app.put("/api/db/schedule-blocks/:id", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const index = userState.scheduleBlocks.findIndex((s: any) => s.id === req.params.id);
  if (index !== -1) {
    userState.scheduleBlocks[index] = {
      ...userState.scheduleBlocks[index],
      ...req.body
    };
    saveDB(db);
    res.json({ db: userState, updatedBlock: userState.scheduleBlocks[index] });
  } else {
    res.status(404).json({ error: "Schedule block not found" });
  }
});

// Clear Agent Logs
app.post("/api/agent/clear-logs", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.agentLogs = [];
  saveDB(db);
  res.json(userState);
});

// Notifications
app.post("/api/db/notifications/:id/acknowledge", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const notif = userState.notifications.find((n: any) => n.id === req.params.id);
  if (notif) {
    notif.acknowledged = true;
    saveDB(db);
    res.json(userState);
  } else {
    res.status(404).json({ error: "Notification not found" });
  }
});

// Action Rollback (Undo)
app.post("/api/action/:id/undo", (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  const actionIndex = userState.executedActions.findIndex((a: any) => a.id === req.params.id);
  if (actionIndex !== -1) {
    const action = userState.executedActions[actionIndex];
    if (action.undoable && !action.undone) {
      // Revert based on action types
      const { data } = action;
      
      if (action.actionType === "book_calendar") {
        // Remove created blocks
        const blockIds = data.createdBlocks || [];
        userState.scheduleBlocks = userState.scheduleBlocks.filter((s: any) => !blockIds.includes(s.id));
      } else if (action.actionType === "postpone_task") {
        // Restore previous deadline
        const task = userState.tasks.find((t: any) => t.id === data.taskId);
        if (task) {
          task.deadline = data.oldDeadline;
          task.status = data.oldStatus;
        }
      } else if (action.actionType === "bulk_defer") {
        // Restore deferred tasks
        (data.restores || []).forEach((restore: any) => {
          const t = userState.tasks.find((task: any) => task.id === restore.id);
          if (t) {
            t.status = restore.status;
            t.deadline = restore.deadline;
          }
        });
        // Remove scheduled blocks made during that command
        if (data.createdBlocks) {
          userState.scheduleBlocks = userState.scheduleBlocks.filter((s: any) => !data.createdBlocks.includes(s.id));
        }
      } else if (action.actionType === "draft_email" || action.actionType === "create_doc") {
        // Undoing is just marking it undone, nothing deeper needed
      }

      action.undone = true;
      
      // Inject Log
      userState.agentLogs.unshift({
        id: "l_" + Math.random().toString(36).substr(2, 9),
        agent: "Executor",
        thought: `User requested rollback for action '${action.details}'.`,
        action: `Undoing action ${action.id}.`,
        observation: "Database state successfully reverted to prior snapshot.",
        timestamp: new Date().toISOString()
      });

      saveDB(db);
      res.json(userState);
    } else {
      res.status(400).json({ error: "Action is either not undoable or already undone" });
    }
  } else {
    res.status(404).json({ error: "Action log snippet not found" });
  }
});

// ----------------------------------------------------------------------------
// Core AI Planner Agentic Loop
// ----------------------------------------------------------------------------

// Standard mock fallback runner for premium agentic simulation
function runSimulationAgent(command: string, db: any, userISOTime?: string) {
  const lCase = command.toLowerCase();
  const replyObj: {
    logs: any[];
    reply: string;
    mutations: any;
  } = {
    logs: [],
    reply: "",
    mutations: {}
  };
  
  const tempId = () => "x_" + Math.random().toString(36).substr(2, 9);
  
  // Clean dates
  const baseDate = userISOTime ? new Date(userISOTime) : new Date();
  const todayStr = baseDate.toISOString().split("T")[0];

  const pendingTasks = db.tasks ? db.tasks.filter((t: any) => t.status !== "completed") : [];

  if (lCase.includes("deadline") || lCase.includes("risk") || lCase.includes("hour")) {
    if (pendingTasks.length === 0) {
      replyObj.logs = [
        {
          id: tempId(),
          agent: "Orchestrator",
          thought: "User requested emergency re-plan but workspace is a clean slate.",
          action: "Informing user of clean slate constraint.",
          observation: "Zero tasks found. Emergency deferrals aborted.",
          timestamp: new Date().toISOString()
        }
      ];
      replyObj.reply = "⚠️ **PLANNER ALERT: NO ACTIVE TASKS**\n\nI was ready to activate our **Emergency Re-Plan & Calendar Defense** protocols, but I detected that your workspace is currently a clean slate with no pending tasks!\n\nTo see me in action, try adding a few tasks first (e.g. by using the Add Task button or asking me to 'Plan my pitch-deck narrative'). Then, ask me to re-plan or manage deadline risks!";
    } else {
      const criticalTask = pendingTasks[0];
      const otherTasks = pendingTasks.slice(1);
      const hasOthers = otherTasks.length > 0;
      
      replyObj.logs = [
        {
          id: tempId(),
          agent: "Orchestrator",
          thought: `CRITICAL: Urgent user trigger matched. Initiating Emergency Re-plan protocol for critical task: "${criticalTask.title}".`,
          action: "Delegating load assessment to Prioritizer and calendars to Scheduler.",
          observation: `Workspace has ${pendingTasks.length} pending tasks. Found focus conflict today.`,
          timestamp: new Date().toISOString()
        },
        {
          id: tempId(),
          agent: "Prioritizer",
          thought: `Assigned high coefficient of priority to critical task "${criticalTask.title}".`,
          action: hasOthers ? `Suggesting postponement/deferral of lower priority tasks: ${otherTasks.map((o: any) => `"${o.title}"`).join(", ")}.` : "No other tasks to defer.",
          observation: hasOthers ? `Recommended deferring ${otherTasks.length} minor items.` : "Single task mode active.",
          timestamp: new Date().toISOString()
        },
        {
          id: tempId(),
          agent: "Scheduler",
          thought: "Need a continuous blocking slot immediately within normal hours. Reserving high-focus block.",
          action: "Relocating slots and reserving focused block.",
          observation: `Reserved focus block today 13:00 - 15:00 for: "${criticalTask.title}".`,
          timestamp: new Date().toISOString()
        },
        {
          id: tempId(),
          agent: "Executor",
          thought: "Auto-generating initial outlines and alerts to safeguard focus.",
          action: "Drafting delay notice and scaffolding layout outline.",
          observation: "Prepared notifications with high undoability.",
          timestamp: new Date().toISOString()
        }
      ];

      const blockId1 = "block_" + Math.random().toString(36).substr(2, 9);
      
      const updateTasksMutation = otherTasks.map((t: any) => ({
        id: t.id,
        status: "deferred"
      }));

      const restoresForUndo = otherTasks.map((t: any) => ({
        id: t.id,
        status: t.status || "pending",
        deadline: t.deadline
      }));

      replyObj.mutations = {
        updateTasks: updateTasksMutation,
        addScheduleBlocks: [
          {
            id: blockId1,
            task_id: criticalTask.id,
            title: `EMERGENCY FOCUS: ${criticalTask.title}`,
            start_time: getISOWithOffset(0, 13, userISOTime),
            end_time: getISOWithOffset(0, 15, userISOTime),
            ai_generated: true
          }
        ],
        addExecutedActions: [
          {
            id: "act_" + Math.random().toString(36).substr(2, 9),
            actionType: "bulk_defer",
            details: hasOthers ? `Deferred ${otherTasks.length} minor tasks to defend focus window` : `Reserved emergency focus block for "${criticalTask.title}"`,
            data: {
              restores: restoresForUndo,
              createdBlocks: [blockId1]
            },
            undoable: true,
            undone: false,
            timestamp: new Date().toISOString()
          },
          {
            id: "act_" + Math.random().toString(36).substr(2, 9),
            actionType: "draft_email",
            details: `Drafted notification email to stakeholders about delay to prioritize "${criticalTask.title}"`,
            data: {
              to: "team@saaspartner.com",
              subject: `Update: Focusing on ${criticalTask.title} deliverable`,
              body: `Hi team, I am prioritizing execution of "${criticalTask.title}" today to ensure production-grade quality. Rescheduling minor sync points to protect this deep focus slot. Let me know if you need anything!`
            },
            undoable: true,
            undone: false,
            timestamp: new Date().toISOString()
          }
        ],
        addNotifications: [
          {
            task_id: criticalTask.id,
            channel: "in-app",
            message: `⚠️ Emergency Protocol Activated: Focused block (13:00-15:00) reserved today for "${criticalTask.title}". Delay notifications drafted.`,
            type: "urgent"
          }
        ]
      };

      replyObj.reply = `🚨 **EMERGENCY RE-PLAN ACTIVATED**\n\nI observed your upcoming critical priority deliverable **"${criticalTask.title}"** and successfully defended your focus window:\n\n${hasOthers ? `1. **Deferred Minor Tasks:** Rescheduled ${otherTasks.length} lower priority item(s) to 'deferred' status to free up your calendar.\n` : ""}- **Immediate Focus Block:** Reserved **1:00 PM to 3:00 PM today** specifically for **"${criticalTask.title}"**.\n- **Drafted Delay Notice:** Pre-composed an update email to clear secondary meetings. Review and execute (or completely rollback) from your action queue.`;
    }

  } else if (lCase.includes("pitch") || lCase.includes("investor") || lCase.includes("decompose") || lCase.includes("goal")) {
    
    // Planner decomposition simulation
    const taskId1 = "task_dec_" + Math.random().toString(36).substr(2, 3);
    const taskId2 = "task_dec_" + Math.random().toString(36).substr(2, 3);
    const taskId3 = "task_dec_" + Math.random().toString(36).substr(2, 3);
    
    replyObj.logs = [
      {
        id: tempId(),
        agent: "Orchestrator",
        thought: "User requested goal expansion for pitch preparation. Activating Planner Agent.",
        action: "Analyzing target dates and structural dependencies.",
        observation: "Goal target date is next Friday. Identified 3 specific preparation stages.",
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Planner",
        thought: "Pitch prep requires concrete milestones: narrative research, deck structure, financial modeling, mock rehearsing.",
        action: "Decomposing into 3 progressive, time-ordered tasks.",
        observation: "Milestones decomposed with incremental deadlines and priority metrics.",
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Scheduler",
        thought: "Inserting initial 90 min research block in tomorrow's schedule.",
        action: "Identifying light-traffic scheduling corridor between work hours.",
        observation: "Reserved tomorrow afternoon 14:00 - 15:30 focus block.",
        timestamp: new Date().toISOString()
      }
    ];

    replyObj.mutations = {
      addTasks: [
        {
          id: taskId1,
          title: "Research investor background & tailor pitch narrative",
          description: "Analyze target portfolio companies and customize slide value propositons.",
          deadline: getISOWithOffset(2, 17, userISOTime),
          estimated_minutes: 90,
          impact: 8,
          effort: 4,
          status: "pending",
          goalId: "g1"
        },
        {
          id: taskId2,
          title: "Build detailed financial projections model",
          description: "Prepare 3-year revenue projections, expense outlines, and pricing tiers.",
          deadline: getISOWithOffset(5, 17, userISOTime),
          estimated_minutes: 120,
          impact: 9,
          effort: 6,
          status: "pending",
          goalId: "g1"
        },
        {
          id: taskId3,
          title: "Run pitch rehearsal with full slide transitions",
          description: "Conduct 3 dry runs counting talk times, audio spikes, and Q&A edge cases.",
          deadline: getISOWithOffset(8, 15, userISOTime),
          estimated_minutes: 60,
          impact: 9,
          effort: 5,
          status: "pending",
          goalId: "g1"
        }
      ],
      addScheduleBlocks: [
        {
          task_id: taskId1,
          title: "Focus: Pitch narrative research",
          start_time: getISOWithOffset(1, 14, userISOTime),
          end_time: getISOWithOffset(1, 15.5, userISOTime),
          ai_generated: true
        }
      ],
      addNotifications: [
        {
          channel: "in-app",
          message: "💡 Planner Decomposed Goal: 3 prep tasks created for Investor Pitch preparation, linked to 'Launch SaaS Beta'. Focus block reserved.",
          type: "routine"
        }
      ]
    };

    replyObj.reply = "🎯 **GOAL DECOMPOSED INTO STRATEGIC MILESTONES**\n\nI have taken your goal to prepare for the Investor Pitch and decomposed it into **3 concrete, time-ordered tasks** mapped perfectly leading up to the target date:\n\n1. **Research & Tailored Narrative:** Scheduled for tomorrow. Focus block reserved at **2:00 PM**.\n2. **Financial Revenue Model:** Expected due date in 5 days.\n3. **Full Live Rehearsals:** Set for the day before launching.\n\nAll tasks have been dynamically cataloged under your global 'SaaS Beta Release' Goal and assigned precise *Urgency x Impact* weights!";

  } else if (lCase.includes("user added a new task") || lCase.includes("user_added_task") || lCase.includes("create") || lCase.includes("add") || lCase.includes("todo") || lCase.includes("task") || lCase.includes("schedule") || lCase.includes("plan") || lCase.includes("at") || lCase.includes("by")) {
    
    let taskTitle = "New Task";
    let dayText = "tomorrow";
    let timeText = "10:00 AM";
    let daysOffset = 1;
    let hour = 10;

    const matchTitle = command.match(/task:\s*(.+?)\s*\(/i) || command.match(/task:\s*(.+)/i);
    if (matchTitle) {
      taskTitle = matchTitle[1].trim();
    } else {
      const cleanCmd = command.replace(/(create|add|schedule|a task|task|todo)\s+/i, "");
      taskTitle = cleanCmd.split(/(at|by|for|tomorrow|today)/i)[0].trim() || "Custom Workspace Task";
    }

    const matchTime = command.match(/at\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i) || command.match(/by\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
    const matchDay = command.match(/(tomorrow|today|friday|monday|tuesday|wednesday|thursday|saturday|sunday)/i);

    if (matchDay) {
      dayText = matchDay[1].toLowerCase();
      if (dayText === "today") daysOffset = 0;
      else if (dayText === "tomorrow") daysOffset = 1;
      else {
        const daysOfWeek = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
        const todayDay = baseDate.getDay();
        const targetDay = daysOfWeek.indexOf(dayText);
        if (targetDay !== -1) {
          daysOffset = (targetDay - todayDay + 7) % 7;
          if (daysOffset === 0) daysOffset = 7;
        }
      }
    }

    if (matchTime) {
      timeText = matchTime[1];
      const hourMatch = timeText.match(/(\d{1,2})/);
      if (hourMatch) {
        hour = parseInt(hourMatch[1], 10);
        if (timeText.toLowerCase().includes("pm") && hour < 12) hour += 12;
        if (timeText.toLowerCase().includes("am") && hour === 12) hour = 0;
      }
    }

    const deadlineStr = getISOWithOffset(daysOffset, hour, userISOTime);
    const blockId1 = "block_" + Math.random().toString(36).substr(2, 9);
    const taskId = "task_sim_" + Math.random().toString(36).substr(2, 5);

    replyObj.logs = [
      {
        id: tempId(),
        agent: "Orchestrator",
        thought: `User requested custom scheduling for task: "${taskTitle}" relative to local timeline.`,
        action: "Routing parsed datetime context to Scheduler & Prioritizer agents.",
        observation: `Extracted relative schedule time: ${dayText} ${timeText} (Deadline: ${deadlineStr}).`,
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Prioritizer",
        thought: `Evaluating impact and effort coefficients. Real-time priority calculations are live.`,
        action: "Updating task priority matrix using Urgency x Impact scoring formula.",
        observation: `Assessed task "${taskTitle}" and computed dynamic Priority Score.`,
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Scheduler",
        thought: "Evaluating if a focused work block is required to safeguard this task's completion.",
        action: "Auditing next 48 hours in calendar to find an open, distraction-free slot during preferred work hours.",
        observation: `Reserved focus slot for ${dayText} at ${timeText}.`,
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Nudge",
        thought: "Notifying the user of proactive scheduling and priority adjustment.",
        action: "Emitting in-app nudge confirming task integration.",
        observation: "Adherence indicators updated successfully.",
        timestamp: new Date().toISOString()
      }
    ];

    replyObj.mutations = {
      addTasks: [
        {
          id: taskId,
          title: taskTitle,
          description: `Automatically created via conversational command. Time specified: ${dayText} at ${timeText}.`,
          deadline: deadlineStr,
          estimated_minutes: 60,
          impact: 7,
          effort: 3,
          status: "pending"
        }
      ],
      addScheduleBlocks: [
        {
          id: blockId1,
          task_id: taskId,
          title: `Focus: ${taskTitle}`,
          start_time: deadlineStr,
          end_time: new Date(new Date(deadlineStr).getTime() + 60 * 60 * 1000).toISOString(),
          ai_generated: true
        }
      ],
      addNotifications: [
        {
          channel: "in-app",
          message: `🎯 AI Agent Proactively Organized: "${taskTitle}" prioritized and scheduled for ${dayText} at ${timeText}.`,
          type: "nudge"
        }
      ]
    };

    replyObj.reply = `🤖 **PROACTIVE AGENT ENGAGED**\n\nI processed your request using your local time context and scheduled the following:\n\n- **Task Title:** "${taskTitle}"\n- **Target Time:** Scheduled for **${dayText} at ${timeText}**\n- **Focus Lock:** Reserved a dedicated focus block on your calendar for **${new Date(deadlineStr).toLocaleString()}**.\n\nDoes this time look correct, or would you like to ask any clarifying adjustments?`;

  } else {
    // Normal schedule optimization chat simulation
    replyObj.logs = [
      {
        id: tempId(),
        agent: "Orchestrator",
        thought: "Processing standard productivity inquiry.",
        action: "Analyzing workload indicators, priorities list, and habit streaks.",
        observation: "User work hours reflect active 09:00 - 17:00 Deep Focus blocks.",
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Nudge",
        thought: "User habit streaks represent strong momentum (Morning deep work 5-day streak!).",
        action: "Formulating encouragement statement to maintain positive streak loops.",
        observation: "Positive feedback tone recommended.",
        timestamp: new Date().toISOString()
      }
    ];

    replyObj.reply = `👋 **PLANNER AGENT IS READY**\n\nHow can I serve you today? I'm observing your schedule and habits:\n\n- 🔥 **Habit Streak:** Your 5-day streak of *Morning deep work* is active! Keep it up.\n- 📅 **Productive Blocks:** You have 3 focused schedule blocks lined up today.\n\n**Try triggering these advanced agentic behaviors:**\n- *"Plan my pitch-deck narrative"* (Triggers **Intelligent Goal Decomposition**)\n- *"I have a critical deadline in 2 hours, help me!"* (Triggers **Autonomous Re-planning, Deferrals & Executor email draft**)\n- *"What tasks are at risk?"* (Triggers **Proactive Risk Scanning**)`;
  }

  return replyObj;
}

async function executeAgentFlow(email: string, command: string, db: any, userState: any, userLocalTime?: string, userISOTime?: string, timezoneOffset?: number, timezone?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  const isRealAI = apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim().length > 10;

  if (!isRealAI) {
    const simulated = runSimulationAgent(command, userState, userISOTime);
    
    if (simulated.mutations) {
      const muts = simulated.mutations;
      
      if (muts.addTasks) {
        muts.addTasks.forEach((t: any) => {
          userState.tasks.push({
            id: t.id || "t_" + Math.random().toString(36).substr(2, 9),
            status: "pending",
            dependencies: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...t
          });
        });
      }
      if (muts.updateTasks) {
        muts.updateTasks.forEach((u: any) => {
          const t = userState.tasks.find((task: any) => task.id === u.id);
          if (t) {
            Object.assign(t, u);
          }
        });
      }
      if (muts.addGoals) {
        muts.addGoals.forEach((g: any) => {
          userState.goals.push({
            id: "g_" + Math.random().toString(36).substr(2, 9),
            progress: 0,
            linked_tasks: [],
            ...g
          });
        });
      }
      if (muts.addScheduleBlocks) {
        muts.addScheduleBlocks.forEach((s: any) => {
          let taskId = s.task_id;
          if (taskId === "last_inserted_task") {
            const pendingTasks = userState.tasks.filter((t: any) => t.status !== "completed");
            if (pendingTasks.length > 0) {
              taskId = pendingTasks[pendingTasks.length - 1].id;
            }
          }
          userState.scheduleBlocks.push({
            id: s.id || "block_" + Math.random().toString(36).substr(2, 9),
            ai_generated: true,
            ...s,
            task_id: taskId
          });
        });
      }
      if (muts.addNotifications) {
        muts.addNotifications.forEach((n: any) => {
          userState.notifications.unshift({
            id: "n_" + Math.random().toString(36).substr(2, 9),
            channel: "in-app",
            sent_at: new Date().toISOString(),
            acknowledged: false,
            ...n
          });
        });
      }
      if (muts.addExecutedActions) {
        muts.addExecutedActions.forEach((ae: any) => {
          userState.executedActions.unshift(ae);
        });
      }
    }

    userState.agentLogs = [...simulated.logs, ...userState.agentLogs].slice(0, 50);
    userState.tasks = recalculatePriorities(userState.tasks);

    // Save to persistent chat history
    userState.chatHistory = userState.chatHistory || [];
    userState.chatHistory.push({
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      sender: "user",
      text: command,
      timestamp: userISOTime || new Date().toISOString()
    });
    userState.chatHistory.push({
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      sender: "bot",
      text: simulated.reply,
      timestamp: new Date().toISOString()
    });
    if (userState.chatHistory.length > 100) {
      userState.chatHistory = userState.chatHistory.slice(-100);
    }

    saveDB(db);

    return {
      reply: simulated.reply,
      logs: simulated.logs,
      db: userState
    };
  }

  // Real Gemini execution
  try {
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const recentChatHistory = (userState.chatHistory || []).slice(-15).map((msg: any) => {
      return `[${msg.timestamp}] ${msg.sender === "user" ? "User" : "PlannerBot"}: ${msg.text}`;
    }).join("\n");

    const currentDBContext = {
      preferences: userState.preferences,
      tasks: userState.tasks.filter((t: any) => t.status !== "completed"),
      goals: userState.goals,
      habits: userState.habits.map((h: any) => ({ name: h.name, frequency: h.frequency, streak: h.streak })),
      scheduleBlocks: userState.scheduleBlocks,
      userLocalTime: userLocalTime || new Date().toLocaleString(),
      userISOTime: userISOTime || new Date().toISOString(),
      timezone: timezone || "UTC",
      currentTimeUTC: new Date().toISOString()
    };

    const promptText = `
User Command: "${command}"

Recent Chat History Context:
${recentChatHistory || "(No previous messages)"}

Current Database Context:
${JSON.stringify(currentDBContext, null, 2)}

You are the central Orchestrator leading a multi-agent productivity companion.
Execute the user command by simulating reasoning step-by-step and deciding on mutations to apply to the database.

CRITICAL TIME-PARSING RULES:
1. The user's active local time is: "${userLocalTime || new Date().toLocaleString()}" (ISO: "${userISOTime || new Date().toISOString()}", Timezone: "${timezone || "UTC"}").
2. Any relative time mentions inside the command (e.g. "tomorrow morning", "at 5pm", "in 2 hours", "this Friday", "next week") MUST be parsed relative to this local time context.
3. When creating deadlines or schedule block start/end times, always format them as complete ISO-8601 strings in the user's timezone (or calculate correctly relative to the user's current local time) so that they display correctly in the user's calendar interface.

CLARIFYING QUESTIONS RULES:
1. If the user's command is ambiguous, lacks details (such as missing duration, deadline, description, impact), or asks for something without enough specificity, you MUST formulate polite, context-aware clarifying questions and append them at the end of your "reply" text.
2. Even if you ask clarifying questions, you should still attempt to apply any initial safe mutations if possible.

You are collaborating with these specialised agents:
- Orchestrator (coordinates, handles routing)
- Planner (decomposes big goals into 2-3 pending subtasks, schedules actions)
- Prioritizer (adjusts priority scores out of 100 based on Urgency, Impact, Effort)
- Scheduler (detects conflicts, auto-inserts calendar schedule Blocks during work hours, e.g. 09:00 - 17:00)
- Executor (drafts emails, pre-fills forms, or postpones/defers tasks - produces undoable logs in 'executedActions')
- Nudge (creates alerts/notifications, changes tone)

Provide your response in raw JSON adhering EXACTLY to this schema. Do not output markdown codeblocks except the plain JSON.
Required Schema:
{
  "logs": [
    {
      "agent": "Orchestrator" | "Planner" | "Prioritizer" | "Scheduler" | "Executor" | "Nudge",
      "thought": "Deep reasoning string",
      "action": "Specific tool executed or action taken",
      "observation": "Result of the action or DB lookup"
    }
  ],
  "reply": "Friendly markdown speech reply to user, describing what you did clearly in 2-3 short bullet points or paragraphs",
  "mutations": {
    "addTasks": [
      { "title": "Subtask title", "description": "Subtask desc", "deadline": "ISO-string", "estimated_minutes": 90, "impact": 8, "effort": 5, "goalId": "optional goal_id or empty" }
    ],
    "updateTasks": [
      { "id": "task_id", "status": "completed" | "pending" | "deferred", "deadline": "optional ISO-string" }
    ],
    "addScheduleBlocks": [
      { "task_id": "linked_task_id", "title": "Focus block title", "start_time": "ISO-string", "end_time": "ISO-string" }
    ],
    "addNotifications": [
      { "task_id": "optional task_id", "channel": "in-app", "message": "Nudge message to display", "type": "urgent" | "routine" | "nudge" | "reward" }
    ],
    "addExecutedActions": [
      {
        "id": "generate unique string inside server (prefix act_)",
        "actionType": "draft_email" | "book_calendar" | "postpone_task" | "bulk_defer",
        "details": "User-friendly description detail e.g., 'Drafted email alert to Investor'",
        "data": {
          "to": "email",
          "subject": "subject",
          "body": "email body content text"
        },
        "undoable": true,
        "undone": false,
        "timestamp": "ISO-string"
      }
    ]
  }
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            logs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  agent: { type: Type.STRING },
                  thought: { type: Type.STRING },
                  action: { type: Type.STRING },
                  observation: { type: Type.STRING }
                },
                required: ["agent", "thought", "action", "observation"]
              }
            },
            reply: { type: Type.STRING },
            mutations: {
              type: Type.OBJECT,
              properties: {
                addTasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      deadline: { type: Type.STRING },
                      estimated_minutes: { type: Type.NUMBER },
                      impact: { type: Type.NUMBER },
                      effort: { type: Type.NUMBER },
                      goalId: { type: Type.STRING }
                    },
                    required: ["title", "description", "deadline", "estimated_minutes", "impact", "effort"]
                  }
                },
                updateTasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      status: { type: Type.STRING },
                      deadline: { type: Type.STRING }
                    },
                    required: ["id"]
                  }
                },
                addScheduleBlocks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      task_id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      start_time: { type: Type.STRING },
                      end_time: { type: Type.STRING }
                    },
                    required: ["task_id", "title", "start_time", "end_time"]
                  }
                },
                addNotifications: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      task_id: { type: Type.STRING },
                      channel: { type: Type.STRING },
                      message: { type: Type.STRING },
                      type: { type: Type.STRING }
                    },
                    required: ["channel", "message", "type"]
                  }
                },
                addExecutedActions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      actionType: { type: Type.STRING },
                      details: { type: Type.STRING },
                      data: { type: Type.OBJECT },
                      undoable: { type: Type.BOOLEAN },
                      undone: { type: Type.BOOLEAN },
                      timestamp: { type: Type.STRING }
                    },
                    required: ["id", "actionType", "details", "data", "undoable", "undone", "timestamp"]
                  }
                }
              }
            }
          },
          required: ["logs", "reply"]
        }
      }
    });

    const outputText = response.text || "{}";
    const parsedData = JSON.parse(outputText.trim());

    if (parsedData.mutations) {
      const muts = parsedData.mutations;
      
      if (muts.addTasks) {
        muts.addTasks.forEach((t: any) => {
          userState.tasks.push({
            id: "t_" + Math.random().toString(36).substr(2, 9),
            status: "pending",
            dependencies: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...t
          });
        });
      }
      
      if (muts.updateTasks) {
        muts.updateTasks.forEach((u: any) => {
          const t = userState.tasks.find((task: any) => task.id === u.id);
          if (t) {
            Object.assign(t, u);
          }
        });
      }
      
      if (muts.addScheduleBlocks) {
        muts.addScheduleBlocks.forEach((s: any) => {
          userState.scheduleBlocks.push({
            id: "block_" + Math.random().toString(36).substr(2, 9),
            ai_generated: true,
            ...s
          });
        });
      }
      
      if (muts.addNotifications) {
        muts.addNotifications.forEach((n: any) => {
          userState.notifications.unshift({
            id: "n_" + Math.random().toString(36).substr(2, 9),
            channel: "in-app",
            sent_at: new Date().toISOString(),
            acknowledged: false,
            ...n
          });
        });
      }
      
      if (muts.addExecutedActions) {
        muts.addExecutedActions.forEach((ae: any) => {
          userState.executedActions.unshift(ae);
        });
      }
    }

    if (parsedData.logs) {
      const formattedLogs = parsedData.logs.map((l: any) => ({
        id: "l_" + Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString(),
        ...l
      }));
      userState.agentLogs = [...formattedLogs, ...userState.agentLogs].slice(0, 50);
    }

    userState.tasks = recalculatePriorities(userState.tasks);

    // Save to persistent chat history
    userState.chatHistory = userState.chatHistory || [];
    userState.chatHistory.push({
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      sender: "user",
      text: command,
      timestamp: userISOTime || new Date().toISOString()
    });
    userState.chatHistory.push({
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      sender: "bot",
      text: parsedData.reply,
      timestamp: new Date().toISOString()
    });
    if (userState.chatHistory.length > 100) {
      userState.chatHistory = userState.chatHistory.slice(-100);
    }

    saveDB(db);

    return {
      reply: parsedData.reply,
      logs: parsedData.logs,
      db: userState
    };

  } catch (error) {
    console.error("Gemini Agent API call failed, falling back to mock routing", error);
    const fallback = runSimulationAgent(command, userState, userISOTime);
    userState.agentLogs = [...fallback.logs, ...userState.agentLogs].slice(0, 50);
    userState.tasks = recalculatePriorities(userState.tasks);

    // Save to persistent chat history
    userState.chatHistory = userState.chatHistory || [];
    userState.chatHistory.push({
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      sender: "user",
      text: command,
      timestamp: userISOTime || new Date().toISOString()
    });
    userState.chatHistory.push({
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      sender: "bot",
      text: "⚠️ Note: Gemini live session errored or timed out, but I have simulated the local response:\n\n" + fallback.reply,
      timestamp: new Date().toISOString()
    });
    if (userState.chatHistory.length > 100) {
      userState.chatHistory = userState.chatHistory.slice(-100);
    }

    saveDB(db);
    return {
      reply: "⚠️ Note: Gemini live session errored or timed out, but I have simulated the local multi-agent response seamlessly:\n\n" + fallback.reply,
      logs: fallback.logs,
      db: userState
    };
  }
}

app.post("/api/agent/command", asyncHandler(async (req, res) => {
  const { command, userLocalTime, userISOTime, timezoneOffset, timezone } = req.body;
  if (!command) {
    return res.status(400).json({ error: "Command string is required" });
  }

  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);

  const result = await executeAgentFlow(
    email, 
    command, 
    db, 
    userState, 
    userLocalTime, 
    userISOTime, 
    timezoneOffset, 
    timezone
  );
  res.json(result);
}));

app.post("/api/agent/clear-chat", asyncHandler(async (req, res) => {
  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);
  userState.chatHistory = [];
  saveDB(db);
  res.json({ success: true, db: userState });
}));

// Global Error Handler for user-safe messages
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Global express error:", err);
  res.status(500).json({
    error: "Internal Server Error",
    message: err?.message || "An unexpected system error occurred. Please try again or contact support."
  });
});


// ----------------------------------------------------------------------------
// Development vs Production Setup (as per architectural rules)
// ----------------------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Life-Saver Agent Backend] Server running at http://localhost:${PORT}`);
    // Boot up the real-time background interactive email reminder thread
    startEmailScheduler();
  });
}

startServer();
