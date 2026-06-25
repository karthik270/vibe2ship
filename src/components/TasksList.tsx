import React, { useState } from "react";
import { Plus, Trash2, Calendar, AlertCircle, Eye, EyeOff, Brain, ListCollapse, ListTodo } from "lucide-react";
import { Task, TaskStatus } from "../types";

interface TasksListProps {
  tasks: Task[];
  onAddTask: (task: { title: string; description: string; deadline: string; estimated_minutes: number; impact: number; effort: number }) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
}

export default function TasksList({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask
}: TasksListProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "deferred">("pending");
  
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
    if (score >= 85) return "bg-red-600 text-white border-black";
    if (score >= 65) return "bg-yellow-400 text-black border-black";
    return "bg-zinc-100 text-black border-black";
  };

  const getPriorityBadge = (score: number) => {
    if (score >= 85) return "HIGH PRIORITY";
    if (score >= 65) return "MED PRIORITY";
    return "LOW PRIORITY";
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

  return (
    <div className="bg-white border-[3px] border-black rounded-none overflow-hidden shadow-none flex flex-col h-[520px]" id="tasks-companion-panel">
      {/* Header */}
      <div className="border-b-[3px] border-black bg-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ListTodo className="text-[#2563eb]" size={18} />
          <h2 className="text-xs font-black uppercase tracking-widest text-black">Task Priorities</h2>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-[#2563eb] hover:bg-blue-700 text-white border-[2px] border-black rounded-none px-2.5 py-1 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all"
          id="toggle-task-form-btn"
        >
          <Plus size={14} /> Add Task
        </button>
      </div>

      {/* Tabs / Filters */}
      <div className="border-b-[2px] border-black bg-zinc-50 px-3 py-1.5 flex gap-2">
        {(["pending", "deferred", "all"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-[10px] px-2.5 py-1 rounded-none transition-all cursor-pointer font-black uppercase tracking-wider border-[2px] ${
              filter === f
                ? "bg-black text-white border-black"
                : "bg-white text-black border-black hover:bg-zinc-100"
            }`}
          >
            {f === "all" ? "Active" : f}
          </button>
        ))}
      </div>

      {/* Body Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="border-[2px] border-black bg-zinc-50 p-4 rounded-none space-y-3 shrink-0 animate-fade-in text-xs"
            id="add-task-form-container"
          >
            <div className="space-y-2">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Refactor payment API routes"
                className="w-full bg-white border-[2px] border-black rounded-none px-2.5 py-1.5 font-bold focus:outline-none focus:border-[#2563eb]"
              />

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Task description & reference URLs..."
                className="w-full bg-white border-[2px] border-black rounded-none px-2.5 py-1.5 font-bold focus:outline-none focus:border-[#2563eb] h-14 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-600 font-black uppercase mb-0.5">Deadline Date</label>
                <input
                  type="date"
                  required
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full bg-white border-[2px] border-black rounded-none px-2 py-1 font-bold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-600 font-black uppercase mb-0.5">Deadline Time</label>
                <input
                  type="time"
                  required
                  value={deadlineTime}
                  onChange={(e) => setDeadlineTime(e.target.value)}
                  className="w-full bg-white border-[2px] border-black rounded-none px-2 py-1 font-bold focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-600 font-black uppercase mb-0.5">Time (Min)</label>
                <input
                  type="number"
                  min="5"
                  max="480"
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="w-full bg-white border-[2px] border-black rounded-none px-2 py-1 font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] text-zinc-600 font-black uppercase mb-0.5">Impact (1-10)</label>
                <select
                  value={impact}
                  onChange={(e) => setImpact(Number(e.target.value))}
                  className="w-full bg-white border-[2px] border-black rounded-none px-2 py-1.2 font-bold"
                >
                  {Array.from({ length: 10 }).map((_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-600 font-black uppercase mb-0.5">Effort (1-10)</label>
                <select
                  value={effort}
                  onChange={(e) => setEffort(Number(e.target.value))}
                  className="w-full bg-white border-[2px] border-black rounded-none px-2 py-1.2 font-bold"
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
                className="bg-zinc-200 hover:bg-zinc-300 border border-black text-black px-3 py-1.5 rounded-none font-bold uppercase text-[10px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#2563eb] hover:bg-blue-700 text-white border-[2px] border-black px-3 py-1.5 rounded-none font-black uppercase tracking-wider text-[10px]"
              >
                Insert Task
              </button>
            </div>
          </form>
        )}

        {filteredTasks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-400 gap-1.5 p-6">
            <ListCollapse size={24} className="opacity-30" />
            <p className="text-[10px] font-black uppercase tracking-wider">No tasks found matching this state.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map(task => {
              const score = task.priority_score;
              const isOverdue = new Date(task.deadline).getTime() < Date.now();
              
              return (
                <div
                  key={task.id}
                  className={`group relative border-[2px] border-black rounded-none p-3.5 bg-white hover:bg-zinc-50/50 shadow-none transition-all flex flex-col sm:flex-row gap-3 items-start justify-between ${
                    task.status === "deferred" ? "opacity-75" : ""
                  }`}
                  id={`task-item-${task.id}`}
                >
                  <div className="flex-1 min-w-0 space-y-2">
                    {/* Top strip */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[9px] font-black px-1.5 py-0.5 border uppercase tracking-wider ${getPriorityColor(score)}`}>
                        {getPriorityBadge(score)} ({score})
                      </span>

                      <span className={`text-[9px] px-1.5 py-0.5 border border-black font-mono font-bold flex items-center gap-1 uppercase ${
                        isOverdue
                          ? "bg-red-600 text-white"
                          : "bg-zinc-100 text-black"
                      }`}>
                        <Calendar size={11} />
                        {getHoursLeft(task.deadline)}
                      </span>

                      {task.status === "deferred" && (
                        <span className="bg-amber-400 text-black border border-black text-[9px] font-black px-1.5 py-0.5 uppercase tracking-wide font-mono">
                          Deferred
                        </span>
                      )}
                    </div>

                    {/* Middle area */}
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={task.status === "completed"}
                        onChange={() => onUpdateTask(task.id, { status: "completed" })}
                        className="mt-1 shrink-0 rounded-none w-4 h-4 border-[2px] border-black text-[#2563eb] focus:ring-[#2563eb] cursor-pointer"
                        title="Mark complete"
                      />
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-xs font-black uppercase tracking-tight text-black break-words leading-relaxed">
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="text-[11px] text-zinc-600 leading-normal font-medium break-words font-sans">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom strip details */}
                    <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-mono font-bold pt-1 uppercase">
                      <span>⏱️ Est: {task.estimated_minutes} min</span>
                      <span>💥 Impact: {task.impact || 5}/10</span>
                      <span>💪 Effort: {task.effort || 5}/10</span>
                    </div>
                  </div>

                  {/* Actions right panel */}
                  <div className="flex items-center gap-1.5 overflow-hidden place-self-end sm:place-self-start shrink-0">
                    {task.status !== "deferred" && (
                      <button
                        onClick={() => onUpdateTask(task.id, { status: "deferred" })}
                        className="text-black hover:bg-black hover:text-white text-[10px] font-black uppercase tracking-wider border-[2px] border-black rounded-none px-2 py-0.5 transition-all cursor-pointer bg-white"
                        title="Defer to tomorrow"
                      >
                        Defer
                      </button>
                    )}
                    {task.status === "deferred" && (
                      <button
                        onClick={() => onUpdateTask(task.id, { status: "pending" })}
                        className="text-white bg-black hover:bg-[#2563eb] hover:text-white text-[10px] font-black uppercase tracking-wider border-[2px] border-black rounded-none px-2 py-0.5 transition-all cursor-pointer"
                        title="Restore task status"
                      >
                        Activate
                      </button>
                    )}
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="text-zinc-400 hover:text-red-600 transition-colors p-1 cursor-pointer"
                      title="Delete task"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
