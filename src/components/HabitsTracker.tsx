import React, { useState } from "react";
import { Habit } from "../types";
import { Flame, CheckCircle, Plus, Trash2, Dumbbell, Sparkles } from "lucide-react";

interface HabitsTrackerProps {
  habits: Habit[];
  onToggleHabit: (id: string) => void;
  onAddHabit: (habit: { name: string; frequency: "daily" | "weekly" }) => void;
  onDeleteHabit: (id: string) => void;
}

export default function HabitsTracker({
  habits,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit
}: HabitsTrackerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddHabit({ name, frequency });
    setName("");
    setShowAddForm(false);
  };

  const isCompletedToday = (logs: string[]) => {
    const todayStr = new Date().toISOString().split("T")[0];
    return logs.includes(todayStr);
  };

  return (
    <div className="bg-white border-[3px] border-black rounded-none overflow-hidden shadow-none flex flex-col h-[240px]" id="habits-companion-panel">
      {/* Header */}
      <div className="border-b-[3px] border-black bg-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Dumbbell className="text-[#2563eb]" size={17} />
          <h2 className="text-xs font-black uppercase tracking-widest text-black">Habit Streaks</h2>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="text-black hover:text-[#2563eb] p-1 cursor-pointer transition-colors"
          title="Create habit"
        >
          <Plus size={16} />
        </button>
      </div>

      {/* Body container */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="border-[2px] border-black bg-zinc-50 p-2 rounded-none gap-2 flex flex-col sm:flex-row items-center text-xs animate-fade-in"
            id="add-habit-form"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Morning workout (45m)"
              className="flex-1 bg-white border-[2px] border-black rounded-none px-2 py-1 font-bold focus:outline-none text-xs w-full"
            />
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as any)}
                className="bg-white border-[2px] border-black rounded-none px-1.5 py-1 text-xs font-bold"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              <button
                type="submit"
                className="bg-[#2563eb] hover:bg-blue-700 text-white border-[2px] border-black rounded-none px-3 py-1 font-black uppercase tracking-wider cursor-pointer transition-all text-[10px]"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {habits.length === 0 ? (
          <p className="text-[10px] text-zinc-400 text-center font-mono font-black uppercase py-12">No active habits. Build discipline.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {habits.map(habit => {
              const completed = isCompletedToday(habit.completion_logs);
              return (
                <div
                  key={habit.id}
                  className={`border-[2px] border-black rounded-none p-2.5 transition-all flex items-center justify-between gap-3 ${
                    completed
                      ? "bg-zinc-50 border-black"
                      : "bg-white border-black"
                  }`}
                  id={`habit-item-${habit.id}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      onClick={() => onToggleHabit(habit.id)}
                      className={`rounded-none p-1 border-[2px] border-black transition-all cursor-pointer ${
                        completed
                          ? "bg-black text-white"
                          : "bg-white text-zinc-400 hover:bg-zinc-100 hover:text-black"
                      }`}
                      title={completed ? "Complete! Click to untoggle" : "Complete habit for today!"}
                      id={`habit-toggle-${habit.id}`}
                    >
                      <CheckCircle size={14} />
                    </button>

                    <div className="min-w-0">
                      <h4 className={`text-xs font-black uppercase tracking-tight truncate ${completed ? "text-zinc-400 line-through opacity-70" : "text-black"}`}>
                        {habit.name}
                      </h4>
                      <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold text-zinc-500 uppercase">
                        <span>{habit.frequency}</span>
                        <span>•</span>
                        <span className="flex items-center text-red-600 font-bold">
                          <Flame size={11} className="mr-0.5" /> {habit.streak}D STREAK
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onDeleteHabit(habit.id)}
                    className="text-zinc-300 hover:text-red-600 transition-colors p-1 cursor-pointer"
                    title="Remove habit"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
