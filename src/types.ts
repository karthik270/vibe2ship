export interface UserPreferences {
  workHoursStart: string; // "HH:MM" e.g., "09:00"
  workHoursEnd: string;   // "HH:MM" e.g., "17:00"
  autoReplan: boolean;    // auto-replan on risk detection
}

export type TaskStatus = "pending" | "completed" | "deferred";

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string; // ISO String
  priority_score: number; // 0 to 100
  status: TaskStatus;
  estimated_minutes: number;
  dependencies: string[]; // task IDs
  createdAt: string;
  updatedAt: string;
  impact: number; // 1-10
  effort: number; // 1-10 (can map roughly to estimated_minutes)
}

export interface Goal {
  id: string;
  title: string;
  target_date: string; // ISO String
  progress: number; // 0 to 100
  linked_tasks: string[]; // list of task IDs
}

export interface Habit {
  id: string;
  name: string;
  frequency: "daily" | "weekly";
  streak: number;
  completion_logs: string[]; // array of dates (YYYY-MM-DD)
}

export interface ScheduleBlock {
  id: string;
  task_id: string; // "free" if unassigned or links to a task
  title: string;
  start_time: string; // ISO String
  end_time: string;   // ISO String
  ai_generated: boolean;
}

export type NotificationType = "urgent" | "routine" | "nudge" | "reward";

export interface Notification {
  id: string;
  task_id?: string;
  channel: "in-app" | "email" | "sms";
  message: string;
  sent_at: string;
  acknowledged: boolean;
  type: NotificationType;
}

export interface AgentLog {
  id: string;
  agent: "Orchestrator" | "Planner" | "Prioritizer" | "Scheduler" | "Executor" | "Nudge" | "Habit";
  thought: string;
  action: string;
  observation: string;
  timestamp: string;
}

export interface ExecutedAction {
  id: string;
  actionType: "draft_email" | "create_doc" | "book_calendar" | "postpone_task" | "bulk_defer";
  details: string; // Human readable description
  data: any;    // Raw payload details (e.g. draft email content, old times)
  undoable: boolean;
  undone: boolean;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
}

export interface DBState {
  preferences: UserPreferences;
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  scheduleBlocks: ScheduleBlock[];
  notifications: Notification[];
  agentLogs: AgentLog[];
  executedActions: ExecutedAction[];
  chatHistory?: ChatMessage[];
}
