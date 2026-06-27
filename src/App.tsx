import { useState, useEffect } from "react";
import {
  Brain,
  ShieldCheck,
  Flame,
  LayoutGrid,
  Bell,
  Sparkles,
  Info,
  Layers,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Terminal,
  Calendar,
  ListTodo,
  LogOut,
  User,
  Mail,
  Edit2,
  Check,
  X
} from "lucide-react";

import { DBState, Task, Goal, Habit, ScheduleBlock, Notification, AgentLog, ExecutedAction } from "./types";
import AgentTerminal from "./components/AgentTerminal";
import CalendarGrid from "./components/CalendarGrid";
import TasksList from "./components/TasksList";
import FormattedText from "./components/FormattedText";
import HabitsTracker from "./components/HabitsTracker";
import ActionQueue from "./components/ActionQueue";
import AuthScreen from "./components/AuthScreen";
import AIAgentBot from "./components/AIAgentBot";

export default function App() {
  const [currentUser, setCurrentUser] = useState<string | null>(localStorage.getItem("userEmail"));
  const [dbState, setDbState] = useState<DBState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agentLoading, setAgentLoading] = useState(false);
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const [agentReply, setAgentReply] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"terminal" | "calendar" | "tasks">("terminal");
  const [showAnalytics, setShowAnalytics] = useState(false);
  
  // Work hours edit states
  const [editingWorkHours, setEditingWorkHours] = useState(false);
  const [tempWorkStart, setTempWorkStart] = useState("");
  const [tempWorkEnd, setTempWorkEnd] = useState("");

  // Reusable auth-backed fetch wrapper
  const apiFetch = async (url: string, options: RequestInit = {}) => {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
      "x-user-email": currentUser || ""
    };
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    return fetch(url, { ...options, headers });
  };

  // Load complete state from Server JSON DB on start
  const fetchState = async () => {
    if (!currentUser) return;
    try {
      const res = await apiFetch("/api/db/get");
      if (!res.ok) throw new Error("Failed to load server state");
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Network error: cannot load backend store.");
    }
  };

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 5000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Handle Auth success
  const handleAuthSuccess = (email: string) => {
    localStorage.setItem("userEmail", email);
    setCurrentUser(email);
  };

  const handleLogout = () => {
    localStorage.removeItem("userEmail");
    setCurrentUser(null);
    setDbState(null);
    setAgentReply("");
  };

  // Post Chat/Execution triggers
  const handleCommandSubmit = async (command: string): Promise<string> => {
    setAgentLoading(true);
    setError(null);
    try {
      const userLocalTime = new Date().toLocaleString();
      const userISOTime = new Date().toISOString();
      const timezoneOffset = new Date().getTimezoneOffset();
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

      const res = await apiFetch("/api/agent/command", {
        method: "POST",
        body: JSON.stringify({ 
          command,
          userLocalTime,
          userISOTime,
          timezoneOffset,
          timezone
        })
      });
      if (!res.ok) throw new Error("Agent command execution failed.");
      
      const payload = await res.json();
      setDbState(payload.db);
      setAgentReply(payload.reply);
      setAgentLoading(false);
      return payload.reply;
    } catch (err: any) {
      setAgentLoading(false);
      setError(err.message || "Failed running agent loop.");
      return "Something went wrong communicating with the Orchestrator.";
    }
  };

  // CRUD Actions
  const handleAddTask = async (task: {
    title: string;
    description: string;
    deadline: string;
    estimated_minutes: number;
    impact: number;
    effort: number;
  }) => {
    try {
      setAgentLoading(true);
      const res = await apiFetch("/api/db/tasks", {
        method: "POST",
        body: JSON.stringify(task)
      });
      if (!res.ok) throw new Error("Failed to add task");
      const data = await res.json();
      setDbState(data.db);
      if (data.reply) {
        setAgentReply(data.reply);
      }
      setAgentLoading(false);
    } catch (err: any) {
      setAgentLoading(false);
      setError(err.message);
    }
  };

  const handleUpdateTask = async (id: string, updates: Partial<Task>) => {
    try {
      const res = await apiFetch(`/api/db/tasks/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
      if (!res.ok) throw new Error("Failed to update task");
      const data = await res.json();
      setDbState(data.db);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const res = await apiFetch(`/api/db/tasks/${id}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("Failed to remove task");
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleTriggerRescue = async (taskTitle: string) => {
    setActiveTab("terminal");
    await handleCommandSubmit(`I have a critical deadline for task "${taskTitle}". Please activate Deadline Rescue Mode!`);
  };

  const handleToggleHabit = async (id: string) => {
    try {
      const res = await apiFetch(`/api/db/habits/${id}/toggle`, {
        method: "POST"
      });
      if (!res.ok) throw new Error("Failed to toggle habit");
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddHabit = async (habit: { name: string; frequency: "daily" | "weekly" }) => {
    try {
      const res = await apiFetch("/api/db/habits", {
        method: "POST",
        body: JSON.stringify(habit)
      });
      if (!res.ok) throw new Error("Failed to add habit");
      const data = await res.json();
      setDbState(data.db);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteHabit = async (id: string) => {
    try {
      const res = await apiFetch(`/api/db/habits/${id}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("Failed to delete habit");
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateWorkHours = async (start: string, end: string) => {
    try {
      const res = await apiFetch("/api/db/update-preferences", {
        method: "POST",
        body: JSON.stringify({
          workHoursStart: start,
          workHoursEnd: end
        })
      });
      if (!res.ok) throw new Error("Failed to update preferences");
      const data = await res.json();
      setDbState(data);
      setEditingWorkHours(false);
    } catch (err: any) {
      setError(err.message || "Failed to update work window.");
    }
  };

  const handleAddScheduleBlock = async (block: {
    task_id: string;
    title: string;
    start_time: string;
    end_time: string;
  }) => {
    try {
      const res = await apiFetch("/api/db/schedule-blocks", {
        method: "POST",
        body: JSON.stringify(block)
      });
      if (!res.ok) throw new Error("Failed to insert block");
      const data = await res.json();
      setDbState(data.db);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteScheduleBlock = async (id: string) => {
    try {
      const res = await apiFetch(`/api/db/schedule-blocks/${id}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("Failed to delete block");
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateScheduleBlock = async (id: string, updates: Partial<ScheduleBlock>) => {
    try {
      const res = await apiFetch(`/api/db/schedule-blocks/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
      if (!res.ok) throw new Error("Failed to update schedule block");
      const data = await res.json();
      setDbState(data.db);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAcknowledgeNotification = async (id: string) => {
    try {
      const res = await apiFetch(`/api/db/notifications/${id}/acknowledge`, {
        method: "POST"
      });
      if (!res.ok) throw new Error("Failed to acknowledge notification");
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleClearLogs = async () => {
    try {
      const res = await apiFetch("/api/agent/clear-logs", {
        method: "POST"
      });
      if (!res.ok) throw new Error("Failed to clear logs");
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleClearChat = async () => {
    try {
      const res = await apiFetch("/api/agent/clear-chat", {
        method: "POST"
      });
      if (!res.ok) throw new Error("Failed to clear chat history");
      const data = await res.json();
      setDbState(data.db);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Transaction undo rollback
  const handleUndoAction = async (id: string) => {
    setUndoingId(id);
    try {
      const res = await apiFetch(`/api/action/${id}/undo`, {
        method: "POST"
      });
      if (!res.ok) throw new Error("Rollback failed");
      const data = await res.json();
      setDbState(data);
      setAgentReply("↩️ Executor rollback successful. DB state reverted successfully.");
      setUndoingId(null);
    } catch (err: any) {
      setUndoingId(null);
      setError(err.message || "Failed undoing action.");
    }
  };

  // Conditionally render login screen if no user authenticated
  if (!currentUser) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  if (!dbState) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800">
        <div className="space-y-4 text-center max-w-sm animate-pulse">
          <Brain className="mx-auto text-indigo-600 animate-bounce" size={42} />
          <h2 className="text-lg font-bold font-sans">Bootstrapping Agentic System</h2>
          <p className="text-slate-500 text-xs font-mono leading-relaxed">
            Initializing multi-agent message bus, loading user JSON partition volumes, and mapping scheduling corridors...
          </p>
        </div>
      </div>
    );
  }

  // Stats derivations
  const atRiskDeadlines = dbState.tasks.filter(
    t => t.status === "pending" && t.priority_score >= 85
  ).length;

  const maxHabitStreak = dbState.habits.reduce(
    (max, h) => (h.streak > max ? h.streak : max),
    0
  );

  const activeGoal = dbState.goals[0];

  const unacknowledgedNotifications = dbState.notifications.filter(n => !n.acknowledged);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col pb-12 antialiased relative overflow-hidden" id="main-scroller-layout">
      {/* Background radial glows */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-50/60 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-violet-50/50 rounded-full blur-[150px] pointer-events-none" />

      {/* Top Banner - Sleek Minimal Utility Bar */}
      <div className="bg-white/90 backdrop-blur-md border-b border-slate-200 px-6 py-2.5 flex flex-col sm:flex-row items-center justify-between text-xs shrink-0 gap-3 z-20">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
          <span className="flex items-center gap-1.5 text-indigo-600 font-bold shrink-0">
             <Brain size={14} className="text-indigo-600" />
             Planner.ai
          </span>
          <span className="text-slate-300 hidden sm:inline">|</span>
          <span className="text-slate-500 truncate">
             Signed in as <strong className="text-slate-700 font-semibold">{currentUser}</strong>
          </span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <span className="flex items-center gap-1.5 text-[10px] text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100 font-semibold">
            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
            Gemini Assistant Connected
          </span>
          <button
            onClick={handleLogout}
            title="Sign out of workspace"
            className="text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 bg-white hover:border-red-100 font-semibold text-xs py-1 px-3 rounded-lg cursor-pointer transition-all flex items-center gap-1.5"
          >
            <LogOut size={12} />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Global Alert Bar */}
      {unacknowledgedNotifications.length > 0 && (
        <div className="bg-indigo-50 border-b border-indigo-100 px-6 py-3.5 flex items-start sm:items-center justify-between gap-4 text-xs animate-slide-in relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <Sparkles className="text-indigo-600 shrink-0 hidden sm:block animate-pulse" size={16} />
            <span className="font-semibold text-indigo-600 tracking-wide uppercase shrink-0">AI Advice:</span>
            <div className="text-slate-700 font-medium leading-normal font-sans">
              <FormattedText text={unacknowledgedNotifications[0].message} />
            </div>
          </div>
          <button
            onClick={() => handleAcknowledgeNotification(unacknowledgedNotifications[0].id)}
            className="text-white hover:bg-indigo-700 bg-indigo-600 font-semibold text-xs tracking-wide shrink-0 border border-indigo-600/10 rounded-lg px-3 py-1.5 cursor-pointer transition-all shadow-sm"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8 flex flex-col justify-start relative z-10">
        
        {/* Header Dashboard section */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 border-b border-slate-200/80 pb-6 mb-1 shrink-0">
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 m-0">
              My Workspace
            </h1>
            <p className="text-slate-500 text-sm max-w-xl">
              Coordinating personal objectives, smart time-blocks, and focus routines with active assistant guidance.
            </p>
          </div>

          {/* Goal Progress Card */}
          {activeGoal && (
            <div className="border border-slate-200/80 p-4 bg-white/95 rounded-2xl w-full sm:w-80 shrink-0 shadow-xs text-xs space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-indigo-600 tracking-wider text-[10px] uppercase">Goal Progress</span>
                <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 font-semibold text-[10px] px-2.5 py-0.5 rounded-full">
                  {Math.round(activeGoal.progress)}% Complete
                </span>
              </div>
              <h4 className="font-bold text-slate-800 text-sm tracking-tight truncate" title={activeGoal.title}>
                {activeGoal.title}
              </h4>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/40">
                <div
                  className="bg-gradient-to-r from-indigo-600 to-indigo-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${activeGoal.progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </header>

        {/* Toggle between operational status and outcome analytics */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-1 shrink-0">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {showAnalytics ? "Outcome & Agent Analytics" : "Live Workspace Metrics"}
          </h3>
          <button
            onClick={() => setShowAnalytics(!showAnalytics)}
            className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50/80 hover:bg-indigo-100 border border-indigo-100 px-3 py-1.5 rounded-xl cursor-pointer transition-all uppercase tracking-wider flex items-center gap-1.5"
          >
            {showAnalytics ? "📋 Show Operational Status" : "📊 Show Outcome Analytics"}
          </button>
        </div>

        {/* Highlight Scorecards */}
        {!showAnalytics ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0 animate-fade-in">
            <div className="border border-slate-200/80 p-5 bg-white rounded-2xl flex flex-col justify-between hover:border-slate-300 hover:bg-slate-50/50 transition-all duration-300 group shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 transition-colors">Risk Tasks</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-slate-900 tracking-tight">{atRiskDeadlines}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${atRiskDeadlines > 0 ? "bg-red-50 text-red-600 border border-red-100 animate-pulse" : "bg-slate-100 text-slate-500 border border-slate-200/60"}`}>
                  {atRiskDeadlines > 0 ? "urgent" : "clear"}
                </span>
              </div>
            </div>

            <div className="border border-slate-200/80 p-5 bg-white rounded-2xl flex flex-col justify-between hover:border-slate-300 hover:bg-slate-50/50 transition-all duration-300 group shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 transition-colors">Habit Streak</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-slate-900 tracking-tight">{maxHabitStreak}</span>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded-full uppercase">
                  {maxHabitStreak === 1 ? "day" : "days"}
                </span>
              </div>
            </div>

            <div className="border border-slate-200/80 p-5 bg-white rounded-2xl flex flex-col justify-between hover:border-slate-300 hover:bg-slate-50/50 transition-all duration-300 group shadow-xs">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block transition-colors">Work Window</span>
                {!editingWorkHours && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setTempWorkStart(dbState.preferences.workHoursStart || "09:00");
                      setTempWorkEnd(dbState.preferences.workHoursEnd || "17:00");
                      setEditingWorkHours(true);
                    }}
                    className="text-[10px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100/60 rounded-md px-2 py-0.5 cursor-pointer transition-all flex items-center gap-1"
                    title="Edit Work Window"
                  >
                    <Edit2 size={10} />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {editingWorkHours ? (
                <div className="flex flex-col gap-2 mt-1">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      value={tempWorkStart}
                      onChange={(e) => setTempWorkStart(e.target.value)}
                      className="bg-slate-50 border border-slate-200 text-xs font-bold rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 w-[80px]"
                    />
                    <span className="text-[10px] text-slate-400 font-medium">to</span>
                    <input
                      type="time"
                      value={tempWorkEnd}
                      onChange={(e) => setTempWorkEnd(e.target.value)}
                      className="bg-slate-50 border border-slate-200 text-xs font-bold rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 w-[80px]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <button
                      onClick={() => handleUpdateWorkHours(tempWorkStart, tempWorkEnd)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[10px] rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                      title="Save work window"
                    >
                      <Check size={10} />
                      <span>Save</span>
                    </button>
                    <button
                      onClick={() => setEditingWorkHours(false)}
                      className="px-2.5 py-1 bg-slate-100 text-slate-500 hover:bg-slate-200 font-semibold text-[10px] rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                      title="Cancel"
                    >
                      <X size={10} />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className="flex flex-col cursor-pointer"
                  onClick={() => {
                    setTempWorkStart(dbState.preferences.workHoursStart || "09:00");
                    setTempWorkEnd(dbState.preferences.workHoursEnd || "17:00");
                    setEditingWorkHours(true);
                  }}
                  title="Click to Edit Work Window"
                >
                  <span className="text-2xl font-extrabold text-slate-800 tracking-tight hover:text-indigo-600 transition-colors flex items-center gap-1.5">
                    {dbState.preferences.workHoursStart} - {dbState.preferences.workHoursEnd}
                  </span>
                  <p className="text-[9px] text-slate-400 font-medium mt-1">AI schedules priority tasks within this daily window.</p>
                </div>
              )}
            </div>

            <div className="border border-indigo-50 p-5 bg-gradient-to-br from-indigo-50/50 to-violet-50/40 rounded-2xl flex flex-col justify-between hover:from-indigo-50 hover:to-violet-50/50 transition-all duration-300 shadow-xs">
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block mb-2">Workspace Health</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-indigo-700 uppercase tracking-wide">Optimized</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0 animate-fade-in">
            <div className="border border-emerald-100 p-5 bg-emerald-50/30 rounded-2xl flex flex-col justify-between hover:border-emerald-200 hover:bg-emerald-50/50 transition-all duration-300 group shadow-xs">
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block mb-2 transition-colors">Deadlines Saved</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-emerald-700 tracking-tight">12</span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wide">
                  Rescue Mode
                </span>
              </div>
            </div>

            <div className="border border-indigo-100 p-5 bg-indigo-50/30 rounded-2xl flex flex-col justify-between hover:border-indigo-200 hover:bg-indigo-50/50 transition-all duration-300 group shadow-xs">
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block mb-2 transition-colors">Rescue Success</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-indigo-700 tracking-tight">92%</span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 uppercase tracking-wide">
                  Interventions
                </span>
              </div>
            </div>

            <div className="border border-violet-100 p-5 bg-violet-50/30 rounded-2xl flex flex-col justify-between hover:border-violet-200 hover:bg-violet-50/50 transition-all duration-300 group shadow-xs">
              <span className="text-[10px] font-bold text-violet-600 uppercase tracking-wider block mb-2 transition-colors">Protected Focus</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-violet-700 tracking-tight">18.5h</span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 border border-violet-200 uppercase tracking-wide">
                  Deep Work
                </span>
              </div>
            </div>

            <div className="border border-indigo-100/60 p-5 bg-gradient-to-br from-indigo-50/30 to-slate-50/30 rounded-2xl flex flex-col justify-between hover:from-indigo-50/50 hover:to-slate-50/50 transition-all duration-300 shadow-xs">
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block mb-2">Weekly Adherence</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-indigo-700 tracking-tight">88%</span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 uppercase tracking-wide">
                  Target Met
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Orchestrator Feedback Banner */}
        {agentReply && (
          <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-start gap-4 shadow-sm shrink-0 animate-fade-in text-xs max-w-5xl" id="agent-speech-banner">
            <div className="bg-indigo-50 border border-indigo-100 text-indigo-600 p-2 rounded-xl shrink-0">
              <Sparkles className="text-indigo-600 animate-pulse" size={16} />
            </div>
            <div className="space-y-2 flex-1 min-w-0 font-sans">
              <h4 className="font-bold text-[10px] uppercase tracking-wider text-indigo-600">Assistant Response</h4>
              <div className="leading-relaxed text-sm text-slate-700 select-text font-medium">
                <FormattedText text={agentReply} />
              </div>
            </div>
            <button
              onClick={() => setAgentReply("")}
              className="text-slate-600 hover:text-slate-800 text-[10px] font-bold uppercase tracking-wider shrink-0 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg px-3 py-1.5 cursor-pointer transition-all"
            >
              Clear
            </button>
          </div>
        )}

        {/* Interactive Filter/Navigation Tabs */}
        <div className="bg-slate-200/50 p-1.5 border border-slate-200/60 rounded-2xl flex flex-col sm:flex-row gap-1.5 shrink-0" id="navigation-tabs-bar">
          <button
            onClick={() => setActiveTab("terminal")}
            className={`flex items-center justify-between gap-3 px-5 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer select-none ${
              activeTab === "terminal"
                ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-sm shadow-indigo-600/10"
                : "text-slate-600 hover:text-slate-800 hover:bg-slate-300/20"
            }`}
            id="tab-btn-terminal"
          >
            <div className="flex items-center gap-2">
              <Terminal size={14} />
              <span>AI Assistant</span>
            </div>
            <span className={`px-2 py-0.5 text-[9px] font-semibold border rounded-full leading-none ${
              activeTab === "terminal" 
                ? "border-white/20 bg-white/10 text-white" 
                : "border-slate-200/60 bg-slate-200/60 text-slate-500"
            }`}>
              {dbState.agentLogs.length} logs
            </span>
          </button>

          <button
            onClick={() => setActiveTab("calendar")}
            className={`flex items-center justify-between gap-3 px-5 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer select-none ${
              activeTab === "calendar"
                ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-sm shadow-indigo-600/10"
                : "text-slate-600 hover:text-slate-800 hover:bg-slate-300/20"
            }`}
            id="tab-btn-calendar"
          >
            <div className="flex items-center gap-2">
              <Calendar size={14} />
              <span>Calendar Schedule</span>
            </div>
            <span className={`px-2 py-0.5 text-[9px] font-semibold border rounded-full leading-none ${
              activeTab === "calendar" 
                ? "border-white/20 bg-white/10 text-white" 
                : "border-slate-200/60 bg-slate-200/60 text-slate-500"
            }`}>
              {dbState.scheduleBlocks.length} blocks
            </span>
          </button>

          <button
            onClick={() => setActiveTab("tasks")}
            className={`flex items-center justify-between gap-3 px-5 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer select-none ${
              activeTab === "tasks"
                ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-sm shadow-indigo-600/10"
                : "text-slate-600 hover:text-slate-800 hover:bg-slate-300/20"
            }`}
            id="tab-btn-tasks"
          >
            <div className="flex items-center gap-2">
              <ListTodo size={14} />
              <span>Tasks & Habits</span>
            </div>
            <span className={`px-2 py-0.5 text-[9px] font-semibold border rounded-full leading-none ${
              activeTab === "tasks" 
                ? "border-white/20 bg-white/10 text-white" 
                : "border-slate-200/60 bg-slate-200/60 text-slate-500"
            }`}>
              {dbState.tasks.filter(t => t.status !== "completed").length} active
            </span>
          </button>
        </div>

        {/* Tab Viewport Panels */}
        <div className="w-full shrink-0 animate-fade-in" id="tabs-viewport-content">
          {activeTab === "terminal" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Agent Terminal Panel */}
              <div className="lg:col-span-7 flex flex-col">
                <AgentTerminal
                  logs={dbState.agentLogs}
                  onCommandSubmit={handleCommandSubmit}
                  loading={agentLoading}
                  onClearLogs={handleClearLogs}
                />
              </div>

              {/* Action Queue Log Rollback Panel */}
              <div className="lg:col-span-5 flex flex-col">
                <ActionQueue
                  actions={dbState.executedActions}
                  onUndo={handleUndoAction}
                  undoingId={undoingId}
                />
              </div>
            </div>
          )}

          {activeTab === "calendar" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Calendar grid view stretching full width */}
              <div className="lg:col-span-12 w-full">
                <CalendarGrid
                  blocks={dbState.scheduleBlocks}
                  tasks={dbState.tasks}
                  onAddBlock={handleAddScheduleBlock}
                  onDeleteBlock={handleDeleteScheduleBlock}
                  onUpdateBlock={handleUpdateScheduleBlock}
                />
              </div>
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Priority matrix task list */}
              <div className="lg:col-span-7 flex flex-col">
                <TasksList
                  tasks={dbState.tasks}
                  onAddTask={handleAddTask}
                  onUpdateTask={handleUpdateTask}
                  onDeleteTask={handleDeleteTask}
                  onTriggerRescue={handleTriggerRescue}
                />
              </div>

              {/* Habits tracking streak widgets */}
              <div className="lg:col-span-5 flex flex-col">
                <HabitsTracker
                  habits={dbState.habits}
                  onToggleHabit={handleToggleHabit}
                  onAddHabit={handleAddHabit}
                  onDeleteHabit={handleDeleteHabit}
                />
              </div>
            </div>
          )}
        </div>

        {/* Diagnostics & Error Alert footer */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 p-4 rounded-xl text-xs flex items-start gap-3 max-w-4xl shrink-0 animate-fade-in">
            <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={16} />
            <p className="flex-1 font-medium leading-normal">
              <span className="font-bold text-red-700 block mb-1">Alert Details:</span> {error}
            </p>
            <button
              onClick={() => setError(null)}
              className="text-slate-500 hover:text-slate-800 font-bold uppercase text-[10px] shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      <AIAgentBot
        dbState={dbState}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
        onTriggerRescue={handleTriggerRescue}
        onCommandSubmit={handleCommandSubmit}
        onClearChat={handleClearChat}
      />
    </div>
  );
}
