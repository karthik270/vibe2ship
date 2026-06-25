import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

// Initialize express app
const app = express();
app.use(express.json());

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "_db_store.json");

// Helper to get current timezone offset string
function getISOWithOffset(daysFromNow: number = 0, hoursOfDay: number = 9): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hoursOfDay, 0, 0, 0);
  return d.toISOString();
}

// Default Seed State
const defaultState = {
  preferences: {
    workHoursStart: "09:00",
    workHoursEnd: "17:00",
    autoReplan: true
  },
  tasks: [
    {
      id: "t1",
      title: "Complete investor landing page mockup",
      description: "Design high-fidelity Tailwind components and hero section for the pitch landing page.",
      deadline: getISOWithOffset(2, 17),
      priority_score: 92,
      status: "pending",
      estimated_minutes: 120,
      dependencies: [],
      createdAt: getISOWithOffset(-1, 9),
      updatedAt: getISOWithOffset(-1, 9),
      impact: 9,
      effort: 5
    },
    {
      id: "t2",
      title: "Set up Stripe subscriptions gateway",
      description: "Integrate billing API routes, webhooks, and secure client checkout flow.",
      deadline: getISOWithOffset(4, 18),
      priority_score: 88,
      status: "pending",
      estimated_minutes: 180,
      dependencies: [],
      createdAt: getISOWithOffset(-1, 10),
      updatedAt: getISOWithOffset(-1, 10),
      impact: 10,
      effort: 7
    },
    {
      id: "t3",
      title: "Fix production DB connection leak",
      description: "Investigate connection pool leak causing server to crash intermittently under high load.",
      deadline: getISOWithOffset(1, 12),
      priority_score: 95,
      status: "pending",
      estimated_minutes: 90,
      dependencies: [],
      createdAt: getISOWithOffset(0, 8),
      updatedAt: getISOWithOffset(0, 8),
      impact: 9,
      effort: 4
    },
    {
      id: "t4",
      title: "Draft email newsletter for initial launch",
      description: "Prepare engaging content, product shots, and discount codes for early registrants.",
      deadline: getISOWithOffset(6, 17),
      priority_score: 65,
      status: "pending",
      estimated_minutes: 60,
      dependencies: [],
      createdAt: getISOWithOffset(-2, 11),
      updatedAt: getISOWithOffset(-2, 11),
      impact: 7,
      effort: 3
    },
    {
      id: "t5",
      title: "Polish mobile layout responsiveness",
      description: "Review dashboard tables, menu drawers, and navigation grids on smaller viewports.",
      deadline: getISOWithOffset(8, 17),
      priority_score: 55,
      status: "pending",
      estimated_minutes: 120,
      dependencies: [],
      createdAt: getISOWithOffset(-2, 12),
      updatedAt: getISOWithOffset(-2, 12),
      impact: 6,
      effort: 4
    }
  ],
  goals: [
    {
      id: "g1",
      title: "Launch SaaS Beta Release",
      target_date: getISOWithOffset(9, 17),
      progress: 40,
      linked_tasks: ["t1", "t2", "t3", "t4", "t5"]
    }
  ],
  habits: [
    {
      id: "h1",
      name: "Morning deep work session (2h)",
      frequency: "daily",
      streak: 5,
      completion_logs: [
        new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString().split("T")[0],
        new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().split("T")[0],
        new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split("T")[0],
        new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split("T")[0],
        new Date().toISOString().split("T")[0]
      ]
    },
    {
      id: "h2",
      name: "Productivity retro & log review",
      frequency: "daily",
      streak: 12,
      completion_logs: [
        new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split("T")[0],
        new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split("T")[0],
        new Date().toISOString().split("T")[0]
      ]
    },
    {
      id: "h3",
      name: "Weekly sprint retrospective",
      frequency: "weekly",
      streak: 3,
      completion_logs: [
        new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().split("T")[0]
      ]
    }
  ],
  scheduleBlocks: [
    {
      id: "s1",
      task_id: "t3",
      title: "Fix production DB connection leak",
      start_time: getISOWithOffset(0, 9),
      end_time: getISOWithOffset(0, 10.5),
      ai_generated: true
    },
    {
      id: "s2",
      task_id: "t1",
      title: "Complete investor landing page mockup",
      start_time: getISOWithOffset(0, 11),
      end_time: getISOWithOffset(0, 13),
      ai_generated: true
    },
    {
      id: "s3",
      task_id: "t2",
      title: "Set up Stripe subscriptions gateway",
      start_time: getISOWithOffset(1, 9),
      end_time: getISOWithOffset(1, 12),
      ai_generated: true
    }
  ],
  notifications: [
    {
      id: "n1",
      task_id: "t3",
      channel: "in-app",
      message: "Urgent: 'Fix production DB connection leak' is due in less than 24 hours. Scheduler has blocked 09:00 - 10:30 today for focus.",
      sent_at: getISOWithOffset(0, 8),
      acknowledged: false,
      type: "urgent"
    },
    {
      id: "n2",
      channel: "in-app",
      message: "Great job! Morning deep work session habit streak reaches 5 days. Keep it up!",
      sent_at: getISOWithOffset(0, 8.5),
      acknowledged: false,
      type: "reward"
    }
  ],
  agentLogs: [
    {
      id: "l1",
      agent: "Orchestrator",
      thought: "Initial system boot completed. Checking current user environment.",
      action: "Perceiving active task list and calendar free slots.",
      observation: "Detected 5 pending tasks and 1 goal. Identified DB leak 't3' as overdue risk.",
      timestamp: getISOWithOffset(0, 8)
    },
    {
      id: "l2",
      agent: "Prioritizer",
      thought: "Task urgency values are outdated. Re-scoring entire pending task queue.",
      action: "Applying Priority = (Urgency * Impact) / Effort formula.",
      observation: "Task 't3' (Fix DB leak) scored 95/100 due to T-24h proximity. Task 't1' scored 92/100.",
      timestamp: getISOWithOffset(0, 8.01)
    },
    {
      id: "l3",
      agent: "Scheduler",
      thought: "High-priority tasks 't3' and 't1' require focus blocks scheduled immediately inside work hours.",
      action: "Scanning calendar for free blocks between 09:00 and 17:00.",
      observation: "Created focused blocks: 't3' scheduled for today 09:00-10:30; 't1' for today 11:00-13:00.",
      timestamp: getISOWithOffset(0, 8.02)
    }
  ],
  executedActions: []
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
  return db.users[normEmail];
}

function getReqUser(req: express.Request) {
  return (req.headers["x-user-email"] as string || "guest@example.com").toLowerCase().trim();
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
// API Endpoints
// ----------------------------------------------------------------------------

// Authentication Routes
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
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

  if (db.passwords[normEmail] !== password) {
    return res.status(401).json({ error: "Incorrect password. Please try again." });
  }

  res.json({ email: normEmail, success: true });
});

app.post("/api/auth/signup", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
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
  db.passwords[normEmail] = password;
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

// Tasks CRUD
app.post("/api/db/tasks", (req, res) => {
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
  res.json({ db: userState, newTask });
});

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
function runSimulationAgent(command: string, db: any) {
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
  const todayStr = new Date().toISOString().split("T")[0];

  if (lCase.includes("deadline") || lCase.includes("risk") || lCase.includes("hour")) {
    // 2-hour emergency planning simulation
    replyObj.logs = [
      {
        id: tempId(),
        agent: "Orchestrator",
        thought: "CRITICAL: Urgent user trigger matched for deadline threat. Initiating Emergency Re-plan protocol.",
        action: "Delegating load assessment to Prioritizer and calendars to Scheduler.",
        observation: "3 focus conflicts found today. Critical task 'Fix production DB connection leak' lacks sufficient focus allocation.",
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Prioritizer",
        thought: "Assigned high coefficient of priority (97/100) to 'Fix production DB connection leak' (t3).",
        action: "Suggesting postponement/deferral of all tier-3 pending tasks.",
        observation: "Recommended deferring 'Polish mobile layout responsiveness' and 'Draft email newsletter'.",
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Scheduler",
        thought: "Need a continuous 2-hour blocking slot immediately within normal hours. Relocating current blocks.",
        action: "Rescheduling lower priority slots and reserving immediate high-focus calendar block.",
        observation: "Reserved focused block today 13:00 - 15:00 for DB leak fix.",
        timestamp: new Date().toISOString()
      },
      {
        id: tempId(),
        agent: "Executor",
        thought: "Auto-generating initial outline to assist DB leak resolution and drafting delay alerts.",
        action: "Drafting stakeholder update email and scaffolding solution layout document.",
        observation: "Generated layout outline and prepared transition emails with high undoability.",
        timestamp: new Date().toISOString()
      }
    ];

    const blockId1 = "block_" + Math.random().toString(36).substr(2, 9);
    replyObj.mutations = {
      // Deferred tasks
      updateTasks: [
        { id: "t5", status: "deferred" },
        { id: "t4", status: "deferred" }
      ],
      // New focused calendar blocks
      addScheduleBlocks: [
        {
          id: blockId1,
          task_id: "t3",
          title: "EMERGENCY FOCUS: Fix production DB connection leak",
          start_time: getISOWithOffset(0, 13),
          end_time: getISOWithOffset(0, 15),
          ai_generated: true
        }
      ],
      // New Action logs with Rollback details
      addExecutedActions: [
        {
          id: "act_" + Math.random().toString(36).substr(2, 9),
          actionType: "bulk_defer",
          details: "Cleared conflicting calendar blocks and deferred 2 minor tasks to tomorrow",
          data: {
            restores: [
              { id: "t5", status: "pending", deadline: getISOWithOffset(8, 17) },
              { id: "t4", status: "pending", deadline: getISOWithOffset(6, 17) }
            ],
            createdBlocks: [blockId1]
          },
          undoable: true,
          undone: false,
          timestamp: new Date().toISOString()
        },
        {
          id: "act_" + Math.random().toString(36).substr(2, 9),
          actionType: "draft_email",
          details: "Drafted notification email to client: 'Temporary connection delay updates'",
          data: {
            to: "client@saaspartner.com",
            subject: "Update: Deployment connection optimization",
            body: "Hi team, I am currently resolving an intermittent DB connection pooling leak to ensure seamless production integrity. Moving our checkpoint scheduled for 2:00 PM to 4:30 PM today. Let me know if that works!"
          },
          undoable: true,
          undone: false,
          timestamp: new Date().toISOString()
        }
      ],
      addNotifications: [
        {
          task_id: "t3",
          channel: "in-app",
          message: "⚠️ Emergency Protocol Activated: Conflicting tasks deferred, 13:00-15:00 calendar focus reserved. Delay notifications drafted.",
          type: "urgent"
        }
      ]
    };
    
    replyObj.reply = "🚨 **EMERGENCY RE-PLAN ACTIVATED**\n\nI have observed your upcoming critical deadline and cleared your calendar to save your day:\n\n1. **Deferred Low Priority Tasks:** Subscriptions setup and launch email drafts have been rescheduled as 'deferred' to give you maximum breathing room today.\n2. **Immediate Focus Block:** Reserved **1:00 PM to 3:00 PM today** specifically for *Fix connection leak*.\n3. **Drafted Client Delay Notice:** I pre-composed an email to shift your afternoon sync to 4:30 PM. You can review and send (or undo this whole re-plan) from your action queue!";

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
          deadline: getISOWithOffset(2, 17),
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
          deadline: getISOWithOffset(5, 17),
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
          deadline: getISOWithOffset(8, 15),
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
          start_time: getISOWithOffset(1, 14),
          end_time: getISOWithOffset(1, 15.5),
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

app.post("/api/agent/command", async (req, res) => {
  const { command } = req.body;
  if (!command) {
    return res.status(400).json({ error: "Command string is required" });
  }

  const email = getReqUser(req);
  const db = loadDB();
  const userState = getUserState(db, email);

  // Lazy Initialization of GoogleGenAI
  const apiKey = process.env.GEMINI_API_KEY;
  const isRealAI = apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim().length > 10;

  if (!isRealAI) {
    // Elegant prototype simulator ensures instant success without API key roadblocks
    const simulated = runSimulationAgent(command, userState);
    
    // Apply mutations to local Database state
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
          userState.scheduleBlocks.push({
            id: s.id || "block_" + Math.random().toString(36).substr(2, 9),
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

    // Prepend new simulation traces
    userState.agentLogs = [...simulated.logs, ...userState.agentLogs].slice(0, 50);
    userState.tasks = recalculatePriorities(userState.tasks);
    saveDB(db);

    return res.json({
      reply: simulated.reply,
      logs: simulated.logs,
      db: userState
    });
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

    // Provide context to the agent
    const currentDBContext = {
      preferences: userState.preferences,
      tasks: userState.tasks.filter((t: any) => t.status !== "completed"),
      goals: userState.goals,
      habits: userState.habits.map((h: any) => ({ name: h.name, frequency: h.frequency, streak: h.streak })),
      scheduleBlocks: userState.scheduleBlocks,
      currentTime: new Date().toISOString()
    };

    const promptText = `
User Command: "${command}"

Current Database Context:
${JSON.stringify(currentDBContext, null, 2)}

You are the central Orchestrator leading a multi-agent productivity companion.
Execute the user command by simulating reasoning step-by-step and deciding on mutations to apply to the database.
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
    "addTasks": [ // Decomposed subtasks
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
    "addExecutedActions": [ // ONLY for Executor. Undoable draft actions!
      {
        "id": "generate unique string inside server (prefix act_)",
        "actionType": "draft_email" | "book_calendar" | "postpone_task" | "bulk_defer",
        "details": "User-friendly description detail e.g., 'Drafted email alert to Investor'",
        "data": { // Action details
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

    // Apply Mutations securely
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

    // Append logs
    if (parsedData.logs) {
      const formattedLogs = parsedData.logs.map((l: any) => ({
        id: "l_" + Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString(),
        ...l
      }));
      userState.agentLogs = [...formattedLogs, ...userState.agentLogs].slice(0, 50);
    }

    userState.tasks = recalculatePriorities(userState.tasks);
    saveDB(db);

    res.json({
      reply: parsedData.reply,
      logs: parsedData.logs,
      db: userState
    });

  } catch (error) {
    console.error("Gemini Agent API call failed, falling back to mock routing", error);
    // Graceful error fallback behavior as requested
    const fallback = runSimulationAgent(command, userState);
    userState.agentLogs = [...fallback.logs, ...userState.agentLogs].slice(0, 50);
    saveDB(db);
    res.json({
      reply: "⚠️ Note: Gemini live session errored or timed out, but I have simulated the local multi-agent response seamlessly:\n\n" + fallback.reply,
      logs: fallback.logs,
      db: userState
    });
  }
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
  });
}

startServer();
