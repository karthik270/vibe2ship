import React, { useState } from "react";
import { Habit } from "../types";
import { Flame, CheckCircle, Plus, Trash2, Dumbbell, Sparkles, X, Check } from "lucide-react";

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
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[260px] transition-all duration-300 animate-fade-in" id="habits-companion-panel">
      {/* Header */}
      <div className="border-b border-slate-200/80 bg-slate-50/80 px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Dumbbell className="text-indigo-600" size={17} />
          <h2 className="text-xs font-semibold text-slate-800">Consistency Loops</h2>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-all cursor-pointer"
          title="Create habit"
        >
          {showAddForm ? <X size={15} /> : <Plus size={15} />}
        </button>
      </div>

      {/* Body container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="border border-slate-200 bg-slate-50 p-3 rounded-xl gap-2.5 flex flex-col sm:flex-row items-center text-xs animate-fade-in"
            id="add-habit-form"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Mindful meditation (20m)"
              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-medium text-xs w-full"
            />
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-start">
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as any)}
                className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 font-medium"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-1.5 font-semibold uppercase tracking-wider cursor-pointer transition-all text-[10px] shadow-sm border border-indigo-500/10"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {habits.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-1 p-6 py-8">
            <Sparkles size={16} className="text-slate-400 animate-pulse mb-1" />
            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">No active habits</p>
            <p className="text-[9px] text-slate-400 text-center font-sans">Build discipline loops to track completion velocity.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {habits.map(habit => {
              const completed = isCompletedToday(habit.completion_logs);
              return (
                <div
                  key={habit.id}
                  className={`border rounded-xl p-3 transition-all duration-200 flex items-center justify-between gap-3 ${
                    completed
                      ? "bg-indigo-50/50 border-indigo-100 text-slate-700 shadow-xs"
                      : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/30"
                  }`}
                  id={`habit-item-${habit.id}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => onToggleHabit(habit.id)}
                      className={`rounded-lg p-1 border transition-all duration-250 cursor-pointer ${
                        completed
                          ? "bg-indigo-600 border-indigo-500 text-white shadow-xs"
                          : "bg-white border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-600"
                      }`}
                      title={completed ? "Complete! Click to untoggle" : "Complete habit for today!"}
                      id={`habit-toggle-${habit.id}`}
                    >
                      {completed ? <Check size={12} strokeWidth={3} /> : <CheckCircle size={12} />}
                    </button>

                    <div className="min-w-0">
                      <h4 className={`text-xs font-bold truncate ${completed ? "text-slate-400 line-through opacity-70" : "text-slate-800"}`}>
                        {habit.name}
                      </h4>
                      <div className="flex items-center gap-2 font-sans text-[10px] font-semibold text-slate-400">
                        <span className="capitalize">{habit.frequency}</span>
                        <span>•</span>
                        <span className="flex items-center text-amber-600 font-semibold gap-0.5">
                          <Flame size={12} className="text-amber-500 animate-pulse fill-amber-500/10" /> 
                          <span>{habit.streak}d streak</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onDeleteHabit(habit.id)}
                    className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded-lg transition-all cursor-pointer shrink-0"
                    title="Remove habit"
                  >
                    <Trash2 size={11} />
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
