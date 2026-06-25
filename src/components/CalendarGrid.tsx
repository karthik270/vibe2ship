import React, { useState } from "react";
import { Calendar, Clock, AlertTriangle, Sparkles, Trash2, Plus, CalendarCheck } from "lucide-react";
import { ScheduleBlock, Task } from "../types";

interface CalendarGridProps {
  blocks: ScheduleBlock[];
  tasks: Task[];
  onAddBlock: (block: { task_id: string; title: string; start_time: string; end_time: string }) => void;
  onDeleteBlock: (id: string) => void;
}

export default function CalendarGrid({
  blocks,
  tasks,
  onAddBlock,
  onDeleteBlock
}: CalendarGridProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBlockTaskId, setNewBlockTaskId] = useState("");
  const [newBlockTitle, setNewBlockTitle] = useState("");
  const [newBlockDate, setNewBlockDate] = useState(new Date().toISOString().split("T")[0]);
  const [newBlockStart, setNewBlockStart] = useState("10:00");
  const [newBlockEnd, setNewBlockEnd] = useState("11:30");

  // Generate 4-day sliding timeline (Today, Tomorrow, Day + 2, Day + 3)
  const days = Array.from({ length: 4 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() + idx);
    return d;
  });

  const getDayLabel = (date: Date, idx: number) => {
    if (idx === 0) return "Today";
    if (idx === 1) return "Tomorrow";
    return date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  };

  const getBlocksForDay = (date: Date) => {
    const dateStr = date.toISOString().split("T")[0];
    return blocks
      .filter(block => block.start_time.startsWith(dateStr))
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  };

  const formatTime = (isoStr: string) => {
    return new Date(isoStr).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
  };

  // Conflict Detection: checks if blocks on the same day overlap
  const findConflicts = () => {
    const conflicts: { [key: string]: boolean } = {};
    
    // Group blocks by day
    const dayGroups: { [key: string]: ScheduleBlock[] } = {};
    blocks.forEach(block => {
      const day = block.start_time.split("T")[0];
      if (!dayGroups[day]) dayGroups[day] = [];
      dayGroups[day].push(block);
    });

    // Check collisions in each group
    Object.values(dayGroups).forEach(group => {
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const b1 = group[i];
          const b2 = group[j];
          const start1 = new Date(b1.start_time).getTime();
          const end1 = new Date(b1.end_time).getTime();
          const start2 = new Date(b2.start_time).getTime();
          const end2 = new Date(b2.end_time).getTime();

          const overlap = start1 < end2 && start2 < end1;
          if (overlap) {
            conflicts[b1.id] = true;
            conflicts[b2.id] = true;
          }
        }
      }
    });

    return conflicts;
  };

  const activeConflicts = findConflicts();

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockTitle.trim()) return;

    const startISO = new Date(`${newBlockDate}T${newBlockStart}:00`).toISOString();
    const endISO = new Date(`${newBlockDate}T${newBlockEnd}:00`).toISOString();

    onAddBlock({
      task_id: newBlockTaskId || "free",
      title: newBlockTitle,
      start_time: startISO,
      end_time: endISO
    });

    setShowAddModal(false);
    setNewBlockTitle("");
    setNewBlockTaskId("");
  };

  const handleTaskSelection = (taskId: string) => {
    setNewBlockTaskId(taskId);
    const selectedTask = tasks.find(t => t.id === taskId);
    if (selectedTask) {
      setNewBlockTitle(selectedTask.title);
    }
  };

  return (
    <div className="bg-white border-[3px] border-black rounded-none overflow-hidden shadow-none flex flex-col h-[520px]" id="calendar-companion-panel">
      {/* Header */}
      <div className="border-b-[3px] border-black bg-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarCheck className="text-[#2563eb]" size={18} />
          <h2 className="text-xs font-black uppercase tracking-widest text-black">Work Calendar</h2>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-[#2563eb] hover:bg-blue-700 text-white border-[2px] border-black rounded-none px-3 py-1.5 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all"
          id="open-schedule-modal-btn"
        >
          <Plus size={14} /> Add Block
        </button>
      </div>

      {/* Grid container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 divide-y-[2px] divide-black">
        {days.map((day, dIdx) => {
          const dayBlocks = getBlocksForDay(day);
          return (
            <div key={day.toISOString()} className={`pt-4 first:pt-0`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black text-black uppercase tracking-widest">
                  {getDayLabel(day, dIdx)}
                </span>
                <span className="text-[11px] text-zinc-500 font-mono font-bold">
                  {day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>

              {dayBlocks.length === 0 ? (
                <div className="border-[2px] border-dashed border-zinc-300 rounded-none p-3.5 text-center bg-zinc-50">
                  <p className="text-[10px] text-zinc-500 font-mono uppercase font-bold">No focuses scheduled. Let companion schedule.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {dayBlocks.map(block => {
                    const isConflicting = activeConflicts[block.id];
                    const matchedTask = tasks.find(t => t.id === block.task_id);
                    
                    return (
                      <div
                        key={block.id}
                        className={`group border-[2px] border-black rounded-none p-3 transition-all flex items-start justify-between gap-3 ${
                          isConflicting
                            ? "bg-red-50 text-black"
                            : block.ai_generated
                            ? "bg-zinc-50 text-black"
                            : "bg-white text-black"
                        }`}
                        id={`schedule-block-${block.id}`}
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-black flex items-center gap-1 shrink-0 font-mono uppercase">
                              <Clock size={12} className="text-[#2563eb]" />
                              {formatTime(block.start_time)} - {formatTime(block.end_time)}
                            </span>
                            
                            {block.ai_generated && (
                              <span className="bg-black text-white text-[9px] font-black px-1.5 py-0.5 rounded-none flex items-center gap-0.5 uppercase tracking-wider font-mono">
                                <Sparkles size={8} /> AI Block
                              </span>
                            )}

                            {isConflicting && (
                              <span className="bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-none flex items-center gap-0.5 uppercase tracking-widest shrink-0 animate-pulse font-mono">
                                <AlertTriangle size={8} /> Conflict
                              </span>
                            )}
                          </div>

                          <h4 className="text-xs font-black uppercase tracking-tight text-black">
                            {block.title}
                          </h4>

                          {matchedTask && (
                            <p className="text-[10px] text-zinc-600 font-mono font-bold truncate">
                              ↳ Linked Task: {matchedTask.title} ({matchedTask.priority_score} priority)
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => onDeleteBlock(block.id)}
                          className="text-zinc-400 hover:text-red-600 transition-colors p-1 md:opacity-0 group-hover:opacity-100 cursor-pointer"
                          title="Remove block"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Manual Focus Block Modal */}
      {showAddModal && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form
            onSubmit={handleFormSubmit}
            className="bg-white rounded-none border-[3px] border-black p-6 max-w-sm w-full space-y-4"
            id="manual-block-form"
          >
            <div className="flex justify-between items-center pb-2.5 border-b-[2px] border-black">
              <h3 className="text-xs font-black uppercase tracking-wider text-black">Assign Focus Block</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-500 hover:text-black text-[10px] font-black uppercase tracking-widest"
              >
                [Close]
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-black mb-1">
                  Link to Active Task
                </label>
                <select
                  value={newBlockTaskId}
                  onChange={(e) => handleTaskSelection(e.target.value)}
                  className="w-full border-[2px] border-black rounded-none px-2 py-1.5 font-bold focus:outline-none focus:border-[#2563eb] bg-white"
                  id="modal-select-task"
                >
                  <option value="">-- No link (unassigned block) --</option>
                  {tasks
                    .filter(t => t.status !== "completed")
                    .map(t => (
                      <option key={t.id} value={t.id}>
                        {t.title} (Priority: {t.priority_score})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-black mb-1">
                  Focus Block Title
                </label>
                <input
                  type="text"
                  required
                  value={newBlockTitle}
                  onChange={(e) => setNewBlockTitle(e.target.value)}
                  className="w-full border-[2px] border-black rounded-none px-2 py-1.5 font-bold focus:outline-none focus:border-[#2563eb]"
                  placeholder="Ex: Deep Work Code Optimization"
                  id="modal-block-title-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-black mb-1">
                    Select Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newBlockDate}
                    onChange={(e) => setNewBlockDate(e.target.value)}
                    className="w-full border-[2px] border-black rounded-none px-2 py-1.2 font-bold focus:outline-none"
                    id="modal-block-date"
                  />
                </div>

                <div className="grid grid-cols-2 gap-1 bg-zinc-100 p-2 border border-black">
                  <div>
                    <label className="block text-[8px] uppercase font-black text-zinc-500 mb-0.5">
                      Start
                    </label>
                    <input
                      type="time"
                      required
                      value={newBlockStart}
                      onChange={(e) => setNewBlockStart(e.target.value)}
                      className="border border-black rounded-none px-1 py-0.5 w-full bg-white font-mono font-bold text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] uppercase font-black text-zinc-500 mb-0.5">
                      End
                    </label>
                    <input
                      type="time"
                      required
                      value={newBlockEnd}
                      onChange={(e) => setNewBlockEnd(e.target.value)}
                      className="border border-black rounded-none px-1 py-0.5 w-full bg-white font-mono font-bold text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#2563eb] hover:bg-blue-700 text-white border-[2px] border-black rounded-none py-2 text-xs font-black uppercase tracking-widest cursor-pointer transition-all"
              id="confirm-add-block-btn"
            >
              Insert Block
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
