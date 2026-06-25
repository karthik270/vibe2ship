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
  User
} from "lucide-react";

import { DBState, Task, Goal, Habit, ScheduleBlock, Notification, AgentLog, ExecutedAction } from "./types";
import AgentTerminal from "./components/AgentTerminal";
import CalendarGrid from "./components/CalendarGrid";
import TasksList from "./components/TasksList";
import HabitsTracker from "./components/HabitsTracker";
import ActionQueue from "./components/ActionQueue";
import AuthScreen from "./components/AuthScreen";

export default function App() {
  const [currentUser, setCurrentUser] = useState<string | null>(localStorage.getItem("userEmail"));
  const [dbState, setDbState] = useState<DBState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agentLoading, setAgentLoading] = useState(false);
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const [agentReply, setAgentReply] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"terminal" | "calendar" | "tasks">("terminal");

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
      const res = await apiFetch("/api/agent/command", {
        method: "POST",
        body: JSON.stringify({ command })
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
      const res = await apiFetch("/api/db/tasks", {
        method: "POST",
        body: JSON.stringify(task)
      });
      if (!res.ok) throw new Error("Failed to add task");
      const data = await res.json();
      setDbState(data.db);
    } catch (err: any) {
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
    <div className="min-h-screen bg-white text-[#0a0a0a] font-sans flex flex-col pb-12 antialiased" id="main-scroller-layout">
      {/* Top Warning/Meta Banner in Bold Minimal theme */}
      <div className="bg-black text-white border-b-[3px] border-black px-4 py-2 flex flex-col sm:flex-row items-center justify-between text-[11px] font-mono shrink-0 gap-2">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3 overflow-hidden text-center sm:text-left">
          <span className="flex items-center gap-1 text-[#2563eb] font-bold shrink-0">
             AGENT_HUB_v4.2 // NEU_BRUTAL_DIRECT
          </span>
          <span className="text-zinc-700 hidden sm:inline">|</span>
          <span className="text-zinc-400 font-sans truncate">
             Multi-agent mesh coordinating successfully. Active partition for <strong className="text-white font-mono">{currentUser}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="bg-[#2563eb] text-white text-[9px] font-black px-2 py-0.5 rounded-none tracking-widest uppercase">
            GEMINI ACTIVE
          </span>
          <button
            onClick={handleLogout}
            title="Disconnect current matrix session"
            className="text-white hover:text-red-500 hover:bg-zinc-900 border border-zinc-800 bg-zinc-950 font-black font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-none cursor-pointer transition-colors flex items-center gap-1"
          >
            <LogOut size={10} />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Global alert bar if notifications exist */}
      {unacknowledgedNotifications.length > 0 && (
        <div className="bg-white border-b-[3px] border-black px-6 py-3.5 flex items-start sm:items-center justify-between gap-3 text-xs text-black animate-slide-in">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="text-[#2563eb] shrink-0 hidden sm:block animate-pulse" size={18} />
            <span className="font-black tracking-tight uppercase shrink-0">COMPANION ALERT //</span>
            <p className="truncate font-bold opacity-90 leading-normal font-sans">
              {unacknowledgedNotifications[0].message}
            </p>
          </div>
          <button
            onClick={() => handleAcknowledgeNotification(unacknowledgedNotifications[0].id)}
            className="text-white hover:bg-[#2563eb] bg-black font-black font-mono text-[10px] uppercase tracking-wider shrink-0 border-[2px] border-black rounded-none px-3 py-1 cursor-pointer transition-all"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8 flex flex-col justify-start">
        {/* Header & Scoreboard Section - matching "PLANNER.AI / 01" theme exactly */}
        <header className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4 border-b-[6px] border-black pb-5 mb-2 shrink-0">
          <div className="space-y-1">
            <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tighter leading-none m-0 uppercase font-display">
              PLANNER.AI<span className="text-[#2563eb]">/</span>01
            </h1>
            <p className="text-zinc-500 text-xs max-w-2xl font-bold uppercase tracking-wider">
              Autonomous planning sequences across distributed sub-agents. Active reasoning loop.
            </p>
          </div>

          {/* Goal tracker widget overlay right */}
          {activeGoal && (
            <div className="border-[3px] border-black p-4 bg-white text-black w-72 shrink-0 shadow-none text-xs space-y-2.5 self-start md:self-auto">
              <div className="flex justify-between items-center">
                <span className="font-black uppercase tracking-widest text-[9px] opacity-60">Objective Progress</span>
                <span className="bg-black text-white font-mono font-black text-[10px] px-2 py-0.5">
                  {Math.round(activeGoal.progress)}%
                </span>
              </div>
              <h4 className="font-black text-sm uppercase tracking-tight truncate" title={activeGoal.title}>
                {activeGoal.title}
              </h4>
              <div className="w-full h-4 bg-zinc-200 border-[2px] border-black">
                <div
                  className="bg-[#2563eb] h-full transition-all duration-500"
                  style={{ width: `${activeGoal.progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </header>

        {/* Telemetry Board Dashboard Widgets (Bold Metric Blocks) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
          <div className="border-[3px] border-black p-4 bg-white flex flex-col justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider block mb-1 opacity-50">RISK DEADLINES</span>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black tabular-nums">{atRiskDeadlines}</span>
              <span className="text-xs font-bold text-red-600 uppercase">critical</span>
            </div>
          </div>

          <div className="border-[3px] border-black p-4 bg-white flex flex-col justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider block mb-1 opacity-50">MAX STREAK</span>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black tabular-nums">{maxHabitStreak}</span>
              <span className="text-xs font-bold text-zinc-600 uppercase">days</span>
            </div>
          </div>

          <div className="border-[3px] border-black p-4 bg-white flex flex-col justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider block mb-1 opacity-50">WORK HOURS</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black uppercase leading-none">{dbState.preferences.workHoursStart} - {dbState.preferences.workHoursEnd}</span>
            </div>
          </div>

          <div className="border-[3px] border-black p-4 bg-[#2563eb] text-white flex flex-col justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider block mb-1 text-white/80">MESH STATUS</span>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black uppercase">ACTIVE</span>
            </div>
          </div>
        </div>

        {/* Major System Alert Response (Agent Reply Panel) if exists */}
        {agentReply && (
          <div className="bg-black text-white p-5 border-[3px] border-black flex items-start gap-4 shadow-none shrink-0 animate-fade-in text-xs max-w-5xl" id="agent-speech-banner">
            <Sparkles className="text-yellow-400 shrink-0 mt-0.5" size={18} />
            <div className="space-y-1.5 flex-1 min-w-0 font-sans">
              <h4 className="font-black text-[10px] uppercase tracking-widest text-[#2563eb]">Orchestrator Feedback</h4>
              <p className="whitespace-pre-wrap leading-relaxed opacity-95 select-text font-bold text-sm text-zinc-100">
                {agentReply}
              </p>
            </div>
            <button
              onClick={() => setAgentReply("")}
              className="text-white hover:text-[#2563eb] text-[10px] font-black uppercase tracking-widest shrink-0 font-mono border border-zinc-800 bg-zinc-900 px-2 py-1 cursor-pointer transition-colors"
            >
              Clear
            </button>
          </div>
        )}

        {/* Navigatable Navigation Tabs */}
        <div className="flex flex-col sm:flex-row gap-3 border-b-[4px] border-black pb-4 mb-2 shrink-0" id="navigation-tabs-bar">
          <button
            onClick={() => setActiveTab("terminal")}
            className={`flex items-center justify-between sm:justify-start gap-3 px-5 py-3 border-[3px] border-black text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-2px] hover:translate-x-[-2px] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] active:translate-y-[0px] active:translate-x-[0px] active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] select-none ${
              activeTab === "terminal"
                ? "bg-[#2563eb] text-white"
                : "bg-white text-black hover:bg-zinc-50"
            }`}
            id="tab-btn-terminal"
          >
            <div className="flex items-center gap-2">
              <Terminal size={14} />
              <span>Agent Terminal</span>
            </div>
            <span className={`px-2 py-0.5 text-[9px] font-mono border-[1px] leading-none ${
              activeTab === "terminal" 
                ? "border-white/30 bg-white/10 text-white" 
                : "border-black/20 bg-zinc-100 text-zinc-500 font-bold"
            }`}>
              {dbState.agentLogs.length} TRACES
            </span>
          </button>

          <button
            onClick={() => setActiveTab("calendar")}
            className={`flex items-center justify-between sm:justify-start gap-3 px-5 py-3 border-[3px] border-black text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-2px] hover:translate-x-[-2px] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] active:translate-y-[0px] active:translate-x-[0px] active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] select-none ${
              activeTab === "calendar"
                ? "bg-[#2563eb] text-white"
                : "bg-white text-black hover:bg-zinc-50"
            }`}
            id="tab-btn-calendar"
          >
            <div className="flex items-center gap-2">
              <Calendar size={14} />
              <span>Work Calendar</span>
            </div>
            <span className={`px-2 py-0.5 text-[9px] font-mono border-[1px] leading-none ${
              activeTab === "calendar" 
                ? "border-white/30 bg-white/10 text-white" 
                : "border-black/20 bg-zinc-100 text-zinc-500 font-bold"
            }`}>
              {dbState.scheduleBlocks.length} BLOCKS
            </span>
          </button>

          <button
            onClick={() => setActiveTab("tasks")}
            className={`flex items-center justify-between sm:justify-start gap-3 px-5 py-3 border-[3px] border-black text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-2px] hover:translate-x-[-2px] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] active:translate-y-[0px] active:translate-x-[0px] active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] select-none ${
              activeTab === "tasks"
                ? "bg-[#2563eb] text-white"
                : "bg-white text-black hover:bg-zinc-50"
            }`}
            id="tab-btn-tasks"
          >
            <div className="flex items-center gap-2">
              <ListTodo size={14} />
              <span>Tasks & Habits</span>
            </div>
            <span className={`px-2 py-0.5 text-[9px] font-mono border-[1px] leading-none ${
              activeTab === "tasks" 
                ? "border-white/30 bg-white/10 text-white" 
                : "border-black/20 bg-zinc-100 text-zinc-500 font-bold"
            }`}>
              {dbState.tasks.filter(t => t.status !== "completed").length} ACTIVE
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

        {/* Diagnostics & Error bar footer */}
        {error && (
          <div className="bg-red-50 border-[3px] border-black text-black p-4 text-xs font-mono break-all leading-normal flex items-start gap-3 max-w-4xl shrink-0 animate-fade-in">
            <AlertTriangle className="text-[#2563eb] shrink-0 mt-0.5" size={16} />
            <p className="flex-1 font-bold">
              <span className="font-black uppercase tracking-wider text-red-600 block mb-1">SYSTEM WARNING //</span> {error}
            </p>
            <button
              onClick={() => setError(null)}
              className="text-black hover:text-[#2563eb] font-black uppercase tracking-widest text-[10px] shrink-0"
            >
              [Dismiss]
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
