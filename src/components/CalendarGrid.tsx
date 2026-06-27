import React, { useState } from "react";
import { Calendar, Clock, AlertTriangle, Sparkles, Trash2, Plus, CalendarCheck, X, Edit2 } from "lucide-react";
import { ScheduleBlock, Task } from "../types";

interface CalendarGridProps {
  blocks: ScheduleBlock[];
  tasks: Task[];
  onAddBlock: (block: { task_id: string; title: string; start_time: string; end_time: string }) => void;
  onDeleteBlock: (id: string) => void;
  onUpdateBlock?: (id: string, updates: Partial<ScheduleBlock>) => void;
}

export default function CalendarGrid({
  blocks,
  tasks,
  onAddBlock,
  onDeleteBlock,
  onUpdateBlock
}: CalendarGridProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBlockTaskId, setNewBlockTaskId] = useState("");
  const [newBlockTitle, setNewBlockTitle] = useState("");
  const [newBlockDate, setNewBlockDate] = useState(new Date().toISOString().split("T")[0]);
  const [newBlockStart, setNewBlockStart] = useState("10:00");
  const [newBlockEnd, setNewBlockEnd] = useState("11:30");

  // Edit Block Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBlock, setEditingBlock] = useState<ScheduleBlock | null>(null);
  const [editBlockTaskId, setEditBlockTaskId] = useState("");
  const [editBlockTitle, setEditBlockTitle] = useState("");
  const [editBlockDate, setEditBlockDate] = useState("");
  const [editBlockStart, setEditBlockStart] = useState("");
  const [editBlockEnd, setEditBlockEnd] = useState("");

  // Detailed view of schedule block
  const [detailedBlock, setDetailedBlock] = useState<ScheduleBlock | null>(null);

  const handleStartEditBlock = (block: ScheduleBlock) => {
    const startObj = new Date(block.start_time);
    const endObj = new Date(block.end_time);

    const pad = (num: number) => String(num).padStart(2, '0');
    
    const yr = startObj.getFullYear();
    const mo = pad(startObj.getMonth() + 1);
    const dy = pad(startObj.getDate());
    const dateStr = `${yr}-${mo}-${dy}`;

    const startHrs = pad(startObj.getHours());
    const startMins = pad(startObj.getMinutes());
    const startTimeStr = `${startHrs}:${startMins}`;

    const endHrs = pad(endObj.getHours());
    const endMins = pad(endObj.getMinutes());
    const endTimeStr = `${endHrs}:${endMins}`;

    setEditingBlock(block);
    setEditBlockTaskId(block.task_id === "free" ? "" : block.task_id);
    setEditBlockTitle(block.title);
    setEditBlockDate(dateStr);
    setEditBlockStart(startTimeStr);
    setEditBlockEnd(endTimeStr);
    setShowEditModal(true);
  };

  const handleEditBlockSelection = (taskId: string) => {
    setEditBlockTaskId(taskId);
    const selectedTask = tasks.find(t => t.id === taskId);
    if (selectedTask) {
      setEditBlockTitle(selectedTask.title);
    }
  };

  const handleEditFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlock || !editBlockTitle.trim() || !onUpdateBlock) return;

    const startISO = new Date(`${editBlockDate}T${editBlockStart}:00`).toISOString();
    const endISO = new Date(`${editBlockDate}T${editBlockEnd}:00`).toISOString();

    onUpdateBlock(editingBlock.id, {
      task_id: editBlockTaskId || "free",
      title: editBlockTitle,
      start_time: startISO,
      end_time: endISO
    });

    setShowEditModal(false);
    setEditingBlock(null);
  };

  // Generate 4-day sliding timeline (Today, Tomorrow, Day + 2, Day + 3)
  const days = Array.from({ length: 4 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() + idx);
    return d;
  });

  const getDayLabel = (date: Date, idx: number) => {
    if (idx === 0) return "Today";
    if (idx === 1) return "Tomorrow";
    return date.toLocaleDateString("en-US", { weekday: "long" });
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
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col min-h-[550px] relative transition-all duration-300 animate-fade-in" id="calendar-companion-panel">
      {/* Header */}
      <div className="border-b border-slate-200/80 bg-slate-50/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CalendarCheck className="text-indigo-600" size={17} />
          <h2 className="text-xs font-semibold text-slate-800">Interactive Focus Planner</h2>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 border border-indigo-500/10"
          id="open-schedule-modal-btn"
        >
          <Plus size={14} /> 
          <span>Reserve Block</span>
        </button>
      </div>

      {/* Grid container of Days */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {days.map((day, dIdx) => {
            const dayBlocks = getBlocksForDay(day);
            return (
              <div key={day.toISOString()} className="flex flex-col space-y-4">
                {/* Day Header Badge */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <span className="text-xs font-bold text-slate-800 tracking-wide">
                    {getDayLabel(day, dIdx)}
                  </span>
                  <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                    {day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>

                {/* Day Blocks Swimlane */}
                <div className="flex-1 space-y-3 min-h-[260px]">
                  {dayBlocks.length === 0 ? (
                    <div className="border border-dashed border-slate-200 rounded-xl p-5 text-center bg-slate-50/40 flex flex-col justify-center items-center h-full min-h-[160px]">
                      <Calendar size={18} className="text-slate-400 mb-1.5" />
                      <p className="text-[10px] text-slate-500 font-medium font-sans">No schedule blocks</p>
                    </div>
                  ) : (
                    dayBlocks.map(block => {
                      const isConflicting = activeConflicts[block.id];
                      const matchedTask = tasks.find(t => t.id === block.task_id);
                      
                      return (
                        <div
                          key={block.id}
                          onClick={() => setDetailedBlock(block)}
                          className={`group border rounded-xl p-3.5 transition-all duration-200 flex flex-col justify-between gap-3 relative cursor-pointer hover:shadow-md ${
                            isConflicting
                              ? "bg-red-50 border-red-200 hover:border-red-350 text-slate-800"
                              : block.ai_generated
                              ? "bg-gradient-to-br from-indigo-50/30 to-white border-indigo-150 text-slate-800 hover:border-indigo-300 shadow-xs"
                              : "bg-white border-slate-200 text-slate-800 hover:border-slate-300 shadow-xs"
                          }`}
                          id={`schedule-block-${block.id}`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <span className="text-[10px] text-indigo-600 font-semibold flex items-center gap-1">
                                <Clock size={11} className="text-indigo-500" />
                                {formatTime(block.start_time)}
                              </span>

                              <div className="flex items-center gap-1">
                                {block.ai_generated && (
                                  <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 text-[8px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 uppercase tracking-wide">
                                    <Sparkles size={8} /> AI
                                  </span>
                                )}

                                {isConflicting && (
                                  <span className="bg-red-50 text-red-600 border border-red-100 text-[8px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 uppercase tracking-wide animate-pulse">
                                    <AlertTriangle size={8} /> Overlap
                                  </span>
                                )}
                              </div>
                            </div>

                            <h4 className="text-xs font-bold text-slate-900 tracking-tight leading-snug">
                              {block.title}
                            </h4>

                            {matchedTask && (
                              <p className="text-[10px] text-slate-500 font-medium font-sans leading-relaxed pt-1 border-t border-slate-100 mt-1.5">
                                Linked: <span className="text-indigo-600 font-semibold">{matchedTask.title}</span>
                              </p>
                            )}
                          </div>

                          <div className="flex justify-between items-center mt-1 pt-1.5 border-t border-slate-50">
                            <span className="text-[10px] text-slate-500 font-medium">
                              Duration: {Math.round((new Date(block.end_time).getTime() - new Date(block.start_time).getTime()) / 60000)}m
                            </span>
                            <div className="flex items-center gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-all">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartEditBlock(block);
                                }}
                                className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-1 rounded-lg transition-all cursor-pointer"
                                title="Edit block details"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteBlock(block.id);
                                }}
                                className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded-lg transition-all cursor-pointer"
                                title="Delete block"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Manual Focus Block Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form
            onSubmit={handleFormSubmit}
            className="bg-white border border-slate-200 p-6 max-w-sm w-full space-y-4 rounded-2xl shadow-xl relative"
            id="manual-block-form"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <CalendarCheck className="text-indigo-600" size={16} />
                Reserve Focus Time
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Link to Active Task
                </label>
                <select
                  value={newBlockTaskId}
                  onChange={(e) => handleTaskSelection(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  id="modal-select-task"
                >
                  <option value="">-- No link (Unassigned Block) --</option>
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
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Focus Block Title
                </label>
                <input
                  type="text"
                  required
                  value={newBlockTitle}
                  onChange={(e) => setNewBlockTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-medium"
                  placeholder="Ex: Refactor Database Models"
                  id="modal-block-title-input"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Target Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newBlockDate}
                    onChange={(e) => setNewBlockDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                    id="modal-block-date"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[8px] uppercase font-bold text-slate-500 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      required
                      value={newBlockStart}
                      onChange={(e) => setNewBlockStart(e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 w-full text-slate-800 font-semibold text-[11px] focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] uppercase font-bold text-slate-500 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      required
                      value={newBlockEnd}
                      onChange={(e) => setNewBlockEnd(e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 w-full text-slate-800 font-semibold text-[11px] focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-2.5 text-xs font-semibold tracking-wide cursor-pointer transition-all shadow-sm"
              id="confirm-add-block-btn"
            >
              Confirm Focus Interval
            </button>
          </form>
        </div>
      )}

      {/* Edit Focus Block Modal */}
      {showEditModal && editingBlock && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form
            onSubmit={handleEditFormSubmit}
            className="bg-white border border-slate-200 p-6 max-w-sm w-full space-y-4 rounded-2xl shadow-xl relative"
            id="edit-block-form"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Edit2 className="text-indigo-600" size={16} />
                Edit Focus Block
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingBlock(null);
                }}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Link to Active Task
                </label>
                <select
                  value={editBlockTaskId}
                  onChange={(e) => handleEditBlockSelection(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  id="modal-edit-select-task"
                >
                  <option value="">-- No link (Unassigned Block) --</option>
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
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Focus Block Title
                </label>
                <input
                  type="text"
                  required
                  value={editBlockTitle}
                  onChange={(e) => setEditBlockTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-medium"
                  placeholder="Ex: Refactor Database Models"
                  id="modal-edit-block-title-input"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Target Date
                  </label>
                  <input
                    type="date"
                    required
                    value={editBlockDate}
                    onChange={(e) => setEditBlockDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                    id="modal-edit-block-date"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[8px] uppercase font-bold text-slate-500 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      required
                      value={editBlockStart}
                      onChange={(e) => setEditBlockStart(e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 w-full text-slate-800 font-semibold text-[11px] focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] uppercase font-bold text-slate-500 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      required
                      value={editBlockEnd}
                      onChange={(e) => setEditBlockEnd(e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 w-full text-slate-800 font-semibold text-[11px] focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-2.5 text-xs font-semibold tracking-wide cursor-pointer transition-all shadow-sm"
              id="confirm-edit-block-btn"
            >
              Update Focus Interval
            </button>
          </form>
         </div>
      )}

      {/* Schedule Block Details Modal */}
      {detailedBlock && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-xs">
          <div className="bg-white border border-slate-200 p-6 max-w-sm w-full space-y-4 rounded-2xl shadow-xl relative text-left">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <CalendarCheck className="text-indigo-600" size={16} />
                Focus Block Details
              </h3>
              <button
                type="button"
                onClick={() => setDetailedBlock(null)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Title</span>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{detailedBlock.title}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-150">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">Date</span>
                  <span className="text-slate-850 font-semibold">
                    {new Date(detailedBlock.start_time).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">Duration</span>
                  <span className="text-slate-850 font-semibold">
                    {Math.round((new Date(detailedBlock.end_time).getTime() - new Date(detailedBlock.start_time).getTime()) / 60000)} mins
                  </span>
                </div>
                <div className="col-span-2 border-t border-slate-200/60 pt-2 mt-1 flex items-center gap-1.5 text-slate-700 font-medium">
                  <Clock size={11} className="text-indigo-500" />
                  <span>{formatTime(detailedBlock.start_time)} - {formatTime(detailedBlock.end_time)}</span>
                </div>
              </div>

              {/* Linked Task Section */}
              {(() => {
                const matchedTask = tasks.find(t => t.id === detailedBlock.task_id);
                if (!matchedTask) return (
                  <div className="p-3 border border-dashed border-slate-250 rounded-xl bg-slate-50/50 text-[11px] text-slate-500 italic">
                    This block is not linked to any active task.
                  </div>
                );

                const priority_score = (matchedTask.impact || 5) * (matchedTask.effort || 5);

                return (
                  <div className="p-3.5 border border-indigo-100 rounded-xl bg-indigo-50/20 space-y-2 text-slate-700">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] uppercase font-bold text-indigo-600 tracking-wider">Linked Task</span>
                      <span className="text-[8px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full font-bold">Priority Score: {priority_score}</span>
                    </div>
                    <p className="font-bold text-slate-900 leading-tight">{matchedTask.title}</p>
                    {matchedTask.description && (
                      <p className="text-slate-600 italic bg-white border border-indigo-50/50 p-2 rounded-lg text-[10px] leading-relaxed">
                        "{matchedTask.description}"
                      </p>
                    )}
                    <div className="flex gap-3 text-[9px] text-slate-500">
                      <span>Status: <strong className="text-indigo-600 capitalize">{matchedTask.status}</strong></span>
                      <span>Est: <strong>{matchedTask.estimated_minutes}m</strong></span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex gap-2 justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  onDeleteBlock(detailedBlock.id);
                  setDetailedBlock(null);
                }}
                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-100/60 px-3.5 py-1.5 rounded-xl font-semibold uppercase text-[10px] cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={11} />
                Delete Block
              </button>
              <button
                type="button"
                onClick={() => {
                  handleStartEditBlock(detailedBlock);
                  setDetailedBlock(null);
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-3.5 py-1.5 rounded-xl font-semibold uppercase text-[10px] cursor-pointer flex items-center gap-1.5"
              >
                <Edit2 size={11} />
                Edit Block
              </button>
              <button
                type="button"
                onClick={() => setDetailedBlock(null)}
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
