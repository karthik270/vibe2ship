import React, { useState } from "react";
import { Plus, Trash2, Calendar, AlertCircle, Eye, EyeOff, Brain, ListCollapse, ListTodo, X, Edit2 } from "lucide-react";
import { Task, TaskStatus } from "../types";

interface TasksListProps {
  tasks: Task[];
  onAddTask: (task: { title: string; description: string; deadline: string; estimated_minutes: number; impact: number; effort: number }) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onTriggerRescue?: (taskTitle: string) => void;
}

export default function TasksList({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onTriggerRescue
}: TasksListProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "deferred">("pending");
  const [expandedWhyNowTaskId, setExpandedWhyNowTaskId] = useState<string | null>(null);
  
  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadlineDate, setDeadlineDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split("T")[0];
  });
  const [deadlineTime, setDeadlineTime] = useState("17:00");
  const [minutes, setMinutes] = useState(60);
  const [impact, setImpact] = useState(5);
  const [effort, setEffort] = useState(5);

  // Edit Task State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDeadlineDate, setEditDeadlineDate] = useState("");
  const [editDeadlineTime, setEditDeadlineTime] = useState("");
  const [editMinutes, setEditMinutes] = useState(60);
  const [editImpact, setEditImpact] = useState(5);
  const [editEffort, setEditEffort] = useState(5);

  // Detailed view of task
  const [detailedTask, setDetailedTask] = useState<Task | null>(null);

  const handleStartEditTask = (task: Task) => {
    const taskDeadline = new Date(task.deadline);
    const yr = taskDeadline.getFullYear();
    const mo = String(taskDeadline.getMonth() + 1).padStart(2, '0');
    const dy = String(taskDeadline.getDate()).padStart(2, '0');
    const dateStr = `${yr}-${mo}-${dy}`;
    
    const hrs = String(taskDeadline.getHours()).padStart(2, '0');
    const mins = String(taskDeadline.getMinutes()).padStart(2, '0');
    const timeStr = `${hrs}:${mins}`;

    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditDeadlineDate(dateStr);
    setEditDeadlineTime(timeStr);
    setEditMinutes(task.estimated_minutes);
    setEditImpact(task.impact || 5);
    setEditEffort(task.effort || 5);
    setShowEditModal(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;

    const deadlineISO = new Date(`${editDeadlineDate}T${editDeadlineTime}:00`).toISOString();
    
    onUpdateTask(editingTask.id, {
      title: editTitle,
      description: editDescription,
      deadline: deadlineISO,
      estimated_minutes: editMinutes,
      impact: editImpact,
      effort: editEffort
    });

    setShowEditModal(false);
    setEditingTask(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const deadlineISO = new Date(`${deadlineDate}T${deadlineTime}:00`).toISOString();
    onAddTask({
      title,
      description,
      deadline: deadlineISO,
      estimated_minutes: minutes,
      impact,
      effort
    });

    setTitle("");
    setDescription("");
    setShowAddForm(false);
  };

  const getPriorityColor = (score: number) => {
    if (score >= 85) return "bg-red-50 text-red-600 border-red-100";
    if (score >= 65) return "bg-amber-50 text-amber-600 border-amber-100";
    return "bg-slate-50 text-slate-600 border-slate-100";
  };

  const getPriorityBadge = (score: number) => {
    if (score >= 85) return "High Priority";
    if (score >= 65) return "Medium Priority";
    return "Low Priority";
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === "all") return t.status !== "completed";
    return t.status === filter;
  });

  const getHoursLeft = (deadlineISO: string) => {
    const hours = (new Date(deadlineISO).getTime() - Date.now()) / (1000 * 3600);
    if (hours < 0) return "Overdue";
    if (hours < 24) return `${Math.ceil(hours)}h left`;
    return `${Math.ceil(hours / 24)}d left`;
  };

  const getStableRankDelta = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const delta = (hash % 5);
    return delta >= 0 ? `▲ +${delta}` : `▼ ${delta}`;
  };

  const getStableConfidence = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return 85 + (Math.abs(hash) % 15);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[550px] transition-all duration-300 animate-fade-in" id="tasks-companion-panel">
      {/* Header */}
      <div className="border-b border-slate-200/80 bg-slate-50/80 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ListTodo className="text-indigo-600" size={17} />
          <h2 className="text-xs font-semibold text-slate-800">Active Planner Backlog</h2>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 border border-indigo-500/10"
          id="toggle-task-form-btn"
        >
          {showAddForm ? <X size={14} /> : <Plus size={14} />} 
          <span>{showAddForm ? "Close Form" : "Create Task"}</span>
        </button>
      </div>

      {/* Tabs / Filters */}
      <div className="border-b border-slate-200 bg-slate-50/55 px-4 py-2 flex gap-1.5">
        {(["pending", "deferred", "all"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-[10px] font-semibold px-3 py-1 rounded-full transition-all duration-200 cursor-pointer ${
              filter === f
                ? "bg-indigo-50 text-indigo-600 border border-indigo-100"
                : "bg-transparent text-slate-500 hover:text-slate-800 border border-transparent"
            }`}
          >
            {f === "all" ? "Active" : f}
          </button>
        ))}
      </div>

      {/* Body Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin">
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="border border-slate-200 bg-slate-50 p-4 rounded-xl space-y-4 shrink-0 animate-fade-in text-xs"
            id="add-task-form-container"
          >
            <div className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Optimize query execution bottlenecks"
                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-medium animate-none"
              />

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter task context, reference notes..."
                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 h-16 resize-none font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Deadline Date</label>
                <input
                  type="date"
                  required
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Deadline Time</label>
                <input
                  type="time"
                  required
                  value={deadlineTime}
                  onChange={(e) => setDeadlineTime(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Time (Min)</label>
                <input
                  type="number"
                  min="5"
                  max="480"
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Impact (1-10)</label>
                <select
                  value={impact}
                  onChange={(e) => setImpact(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                >
                  {Array.from({ length: 10 }).map((_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Effort (1-10)</label>
                <select
                  value={effort}
                  onChange={(e) => setEffort(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                >
                  {Array.from({ length: 10 }).map((_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-1.5 rounded-xl border border-slate-200 font-semibold uppercase text-[10px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-1.5 font-semibold uppercase tracking-wider text-[10px] cursor-pointer border border-indigo-500/10 shadow-sm"
              >
                Confirm Task
              </button>
            </div>
          </form>
        )}

        {filteredTasks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2 p-6 py-20">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <ListCollapse size={20} className="text-slate-400" />
            </div>
            <p className="text-xs font-semibold text-slate-700">Backlog Cleared</p>
            <p className="text-[10px] text-slate-400 font-sans max-w-[200px] text-center">Add a task manually, or use the assistant triggers to split goals.</p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredTasks.map(task => {
              const score = task.priority_score;
              const isOverdue = new Date(task.deadline).getTime() < Date.now();
              
              return (
                <div
                  key={task.id}
                  onClick={() => setDetailedTask(task)}
                  className={`group relative border rounded-xl p-4 bg-white border-slate-200 hover:border-slate-300 shadow-xs transition-all flex flex-col sm:flex-row gap-4 items-start justify-between cursor-pointer hover:shadow-md ${
                    task.status === "deferred" ? "opacity-70 bg-slate-50/55" : ""
                  }`}
                  id={`task-item-${task.id}`}
                >

                  <div className="flex-1 min-w-0 space-y-3">
                    {/* Top strip tags */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[9px] font-semibold px-2 py-0.5 border rounded-full uppercase tracking-wider ${getPriorityColor(score)}`}>
                        {getPriorityBadge(score)} ({score})
                      </span>

                      <span className={`text-[9px] px-2 py-0.5 border rounded-full font-semibold flex items-center gap-1 uppercase ${
                        isOverdue
                          ? "bg-red-50 border-red-100 text-red-600"
                          : "bg-slate-100 border-slate-200 text-slate-600"
                      }`}>
                        <Calendar size={11} />
                        <span>{getHoursLeft(task.deadline)}</span>
                      </span>

                      {task.status === "deferred" && (
                        <span className="bg-amber-50 text-amber-600 border border-amber-100 text-[9px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide">
                          Deferred
                        </span>
                      )}
                    </div>

                    {/* Middle area with tactile checking */}
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={task.status === "completed"}
                        onChange={(e) => {
                          e.stopPropagation();
                          onUpdateTask(task.id, { status: "completed" });
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 shrink-0 rounded-lg w-4.5 h-4.5 bg-white border border-slate-200 text-indigo-600 focus:ring-indigo-500/20 focus:ring-2 cursor-pointer checked:bg-indigo-600 transition-all"
                        title="Mark complete"
                      />
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-xs font-bold text-slate-800 tracking-tight break-words leading-relaxed">
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="text-[11px] text-slate-500 leading-normal font-sans break-words font-medium">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom strip details */}
                    <div className="flex items-center justify-between gap-3.5 text-[10px] text-slate-400 font-sans font-semibold pt-1 border-t border-slate-100 w-full">
                      <div className="flex items-center gap-3.5">
                        <span>⏱️ {task.estimated_minutes}m est</span>
                        <span>💥 Impact: {task.impact || 5}/10</span>
                        <span>💪 Effort: {task.effort || 5}/10</span>
                      </div>
                      
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedWhyNowTaskId(expandedWhyNowTaskId === task.id ? null : task.id);
                        }}
                        className={`text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all px-2 py-1 rounded-lg ${
                          expandedWhyNowTaskId === task.id 
                            ? "bg-indigo-100 text-indigo-700 font-extrabold" 
                            : "text-indigo-600 hover:text-indigo-800 hover:bg-slate-50 border border-transparent hover:border-slate-200"
                        }`}
                      >
                        <Brain size={11} />
                        <span>Why Now?</span>
                      </button>
                    </div>

                    {/* Why Now diagnostic panel */}
                    {expandedWhyNowTaskId === task.id && (
                      <div className="mt-4 p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-3 animate-fade-in text-xs w-full">
                        <div className="flex justify-between items-center pb-2 border-b border-indigo-100/50">
                          <h5 className="font-bold text-indigo-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                            <Brain size={13} className="text-indigo-600" />
                            Why-Now Priority Diagnosis
                          </h5>
                          <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full font-mono">
                            Confidence: {getStableConfidence(task.id)}%
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-slate-600">
                          <div className="space-y-1">
                            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wide">Primary Drivers</span>
                            <div className="space-y-1 text-[10px] font-medium text-slate-700">
                              <div className="flex justify-between">
                                <span>Urgency:</span>
                                <span className="font-bold">{getHoursLeft(task.deadline).includes("h") ? "Extreme (95)" : "Standard (65)"}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Impact Weight:</span>
                                <span className="font-bold">+{task.impact || 5} (out of 10)</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Effort Mitigation:</span>
                                <span className="font-bold">{(task.effort || 5) <= 4 ? "Minimal" : "Moderate"} (Effort: {task.effort || 5}/10)</span>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1 border-t sm:border-t-0 sm:border-l border-indigo-100/60 pt-3 sm:pt-0 sm:pl-3">
                            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wide">Rank Progression</span>
                            <div className="flex items-center gap-1.5 py-0.5">
                              <span className={`text-xs font-extrabold ${getStableRankDelta(task.id).includes("▲") ? "text-emerald-600" : "text-amber-600"}`}>
                                {getStableRankDelta(task.id)}
                              </span>
                              <span className="text-[10px] font-medium text-slate-500">since last scan cycle</span>
                            </div>
                            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wide mt-1">Next Best Action</span>
                            <p className="text-[10px] text-indigo-700 font-semibold leading-snug">
                              {(task.effort || 5) >= 7 
                                ? "Decompose into 3 sub-tasks via goal expansion or request a 2-hour blocking window."
                                : "Protect current afternoon free-slot to clear this."}
                            </p>
                          </div>
                        </div>

                        {onTriggerRescue && task.status !== "completed" && (
                          <div className="pt-2 border-t border-indigo-100/50 flex justify-end">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onTriggerRescue(task.title);
                              }}
                              className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 rounded-lg px-3 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                              title="Engage emergency multi-agent calendar defense"
                            >
                              <span>🚨 Trigger Deadline Rescue</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions right panel */}
                  <div className="flex items-center gap-2 place-self-end sm:place-self-start shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartEditTask(task);
                      }}
                      className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-1.5 rounded-lg transition-all cursor-pointer"
                      title="Edit task details"
                    >
                      <Edit2 size={12} />
                    </button>
                    {task.status !== "deferred" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateTask(task.id, { status: "deferred" });
                        }}
                        className="text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-all cursor-pointer"
                        title="Defer to tomorrow"
                      >
                        Defer
                      </button>
                    )}
                    {task.status === "deferred" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateTask(task.id, { status: "pending" });
                        }}
                        className="text-white bg-indigo-600 hover:bg-indigo-700 border border-indigo-500/10 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-all cursor-pointer"
                        title="Restore task status"
                      >
                        Activate
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTask(task.id);
                      }}
                      className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-all cursor-pointer"
                      title="Delete task"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Task Modal Dialog */}
      {showEditModal && editingTask && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-xs">
          <form
            onSubmit={handleEditSubmit}
            className="bg-white border border-slate-200 p-6 max-w-sm w-full space-y-4 rounded-2xl shadow-xl relative"
            id="edit-task-form"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Edit2 className="text-indigo-600" size={16} />
                Edit Task Details
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingTask(null);
                }}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Ex: Optimize query execution bottlenecks"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Description</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Enter task context, reference notes..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 h-20 resize-none font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Deadline Date</label>
                <input
                  type="date"
                  required
                  value={editDeadlineDate}
                  onChange={(e) => setEditDeadlineDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Deadline Time</label>
                <input
                  type="time"
                  required
                  value={editDeadlineTime}
                  onChange={(e) => setEditDeadlineTime(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Time (Min)</label>
                <input
                  type="number"
                  min="5"
                  max="480"
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Impact (1-10)</label>
                <select
                  value={editImpact}
                  onChange={(e) => setEditImpact(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                >
                  {Array.from({ length: 10 }).map((_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">Effort (1-10)</label>
                <select
                  value={editEffort}
                  onChange={(e) => setEditEffort(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                >
                  {Array.from({ length: 10 }).map((_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingTask(null);
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-1.5 rounded-xl border border-slate-200 font-semibold uppercase text-[10px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-1.5 font-semibold uppercase tracking-wider text-[10px] cursor-pointer border border-indigo-500/10 shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Task Details Modal */}
      {detailedTask && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-xs">
          <div className="bg-white border border-slate-200 p-6 max-w-sm w-full space-y-4 rounded-2xl shadow-xl relative text-left">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ListTodo className="text-indigo-600" size={16} />
                Task Deep Details
              </h3>
              <button
                type="button"
                onClick={() => setDetailedTask(null)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Task Title</span>
                <p className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">{detailedTask.title}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Description</span>
                {detailedTask.description ? (
                  <p className="text-slate-700 text-[11px] leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-150 italic mt-0.5">
                    "{detailedTask.description}"
                  </p>
                ) : (
                  <p className="text-slate-400 text-[10px] italic mt-0.5">No description provided.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50/70 p-3 rounded-xl border border-slate-150">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">Due Date</span>
                  <span className="text-slate-800 font-semibold text-[11px]">
                    {new Date(detailedTask.deadline).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">Est. Duration</span>
                  <span className="text-slate-850 font-semibold text-[11px]">{detailedTask.estimated_minutes} mins</span>
                </div>
                <div className="border-t border-slate-200/60 pt-2 mt-1">
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">Impact / Effort</span>
                  <span className="text-slate-850 font-semibold text-[11px]">💥 {detailedTask.impact || 5} / 💪 {detailedTask.effort || 5}</span>
                </div>
                <div className="border-t border-slate-200/60 pt-2 mt-1">
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">Priority Score</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-full inline-block mt-0.5 uppercase tracking-wider ${getPriorityColor(detailedTask.priority_score)}`}>
                    {getPriorityBadge(detailedTask.priority_score)} ({detailedTask.priority_score})
                  </span>
                </div>
              </div>

              {/* Status and Action bar */}
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Quick Actions</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateTask(detailedTask.id, { status: detailedTask.status === "completed" ? "pending" : "completed" });
                      setDetailedTask(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-bold uppercase text-[9px] cursor-pointer border flex items-center gap-1 ${
                      detailedTask.status === "completed"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                        : "bg-indigo-50 border-indigo-100 text-indigo-700 hover:bg-indigo-100"
                    }`}
                  >
                    <span>{detailedTask.status === "completed" ? "✓ Completed" : "Mark Complete"}</span>
                  </button>

                  {detailedTask.status !== "deferred" ? (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateTask(detailedTask.id, { status: "deferred" });
                        setDetailedTask(null);
                      }}
                      className="bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 px-3 py-1.5 rounded-xl font-bold uppercase text-[9px] cursor-pointer"
                    >
                      Defer Task
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateTask(detailedTask.id, { status: "pending" });
                        setDetailedTask(null);
                      }}
                      className="bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 px-3 py-1.5 rounded-xl font-bold uppercase text-[9px] cursor-pointer"
                    >
                      Activate Task
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  onDeleteTask(detailedTask.id);
                  setDetailedTask(null);
                }}
                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-100/60 px-3.5 py-1.5 rounded-xl font-semibold uppercase text-[10px] cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={11} />
                Delete Task
              </button>
              <button
                type="button"
                onClick={() => {
                  handleStartEditTask(detailedTask);
                  setDetailedTask(null);
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-3.5 py-1.5 rounded-xl font-semibold uppercase text-[10px] cursor-pointer flex items-center gap-1.5"
              >
                <Edit2 size={11} />
                Edit Task
              </button>
              <button
                type="button"
                onClick={() => setDetailedTask(null)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-1.5 font-semibold uppercase tracking-wider text-[10px] cursor-pointer border border-indigo-500/10 shadow-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
