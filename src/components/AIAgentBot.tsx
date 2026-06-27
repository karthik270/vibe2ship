import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Bot, 
  X, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  Calendar, 
  ArrowRight, 
  Zap, 
  AlertCircle,
  HelpCircle,
  Send,
  MessageSquare,
  ShieldAlert,
  Eraser,
  ChevronDown,
  ChevronUp,
  ShieldCheck
} from "lucide-react";
import { Task, DBState } from "../types";

interface AIAgentBotProps {
  dbState: DBState;
  onUpdateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onTriggerRescue: (taskTitle: string) => Promise<void>;
  onCommandSubmit: (command: string) => Promise<string>;
  onClearChat: () => Promise<void>;
}

export default function AIAgentBot({
  dbState,
  onUpdateTask,
  onDeleteTask,
  onTriggerRescue,
  onCommandSubmit,
  onClearChat
}: AIAgentBotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const [customPrompt, setCustomPrompt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDefenseExpanded, setIsDefenseExpanded] = useState(true);

  const botRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (isOpen && botRef.current && !botRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Auto-scroll to bottom of chat/feed
  const scrollToBottom = () => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, dbState.chatHistory, isSubmitting]);

  // Auto-hide the bubble after some seconds, but revive it when database updates
  useEffect(() => {
    setShowBubble(true);
    const timer = setTimeout(() => {
      setShowBubble(false);
    }, 12000);
    return () => clearTimeout(timer);
  }, [dbState.tasks]);

  const tasks = dbState.tasks || [];
  const pendingTasks = tasks.filter(t => t.status === "pending");
  
  // A pending deadline task is one with a deadline
  const pendingDeadlineTasks = pendingTasks.filter(t => t.deadline);

  // Urgent pending tasks sorted by priority score
  const urgentTasks = [...pendingDeadlineTasks].sort((a, b) => b.priority_score - a.priority_score);

  const hasUrgent = urgentTasks.length > 0;
  const mostUrgentTask = urgentTasks[0];

  // Auto-expand defense monitor when there are urgent tasks
  useEffect(() => {
    if (hasUrgent) {
      setIsDefenseExpanded(true);
    }
  }, [hasUrgent]);

  // Formatting date for human readability
  const formatDeadline = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "No Date";
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim() || isSubmitting) return;

    const userMsg = customPrompt;
    setCustomPrompt("");
    setIsSubmitting(true);
    try {
      await onCommandSubmit(userMsg);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickCommand = async (cmd: string) => {
    setIsSubmitting(true);
    try {
      await onCommandSubmit(cmd);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const chatHistory = dbState.chatHistory || [];

  return (
    <div ref={botRef} className="fixed bottom-6 right-6 z-[9999] font-sans" id="ai-agent-bot-wrapper">
      <AnimatePresence>
        {/* SPEECH BUBBLE INTERACTIVE ALERT */}
        {showBubble && !isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="absolute bottom-20 right-2 bg-white border border-slate-200 p-4.5 rounded-2xl shadow-xl max-w-xs w-72 text-xs flex flex-col gap-2 z-10"
          >
            <div className="absolute bottom-[-8px] right-6 w-4 h-4 bg-white border-r border-b border-slate-200 rotate-45" />
            
            <div className="flex items-start gap-2.5">
              <div className={`p-1.5 rounded-xl shrink-0 ${hasUrgent ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600"}`}>
                {hasUrgent ? <AlertCircle className="animate-bounce" size={16} /> : <Bot size={16} />}
              </div>
              <div>
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  PlannerBot
                  {hasUrgent && <span className="bg-rose-100 text-rose-700 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase animate-pulse">Urgent</span>}
                </h4>
                <p className="text-slate-600 text-[11px] leading-relaxed mt-1">
                  {hasUrgent ? (
                    <span>
                      Psst! I noticed you have <strong>{urgentTasks.length} pending deadline tasks</strong>. The most critical is <strong>"{mostUrgentTask.title}"</strong>!
                    </span>
                  ) : (
                    "Hi! All clean! No critical deadlines pending. Ready to plan some big goals today?"
                  )}
                </p>
              </div>
            </div>

            <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-slate-100 text-[10px]">
              <button 
                onClick={() => setShowBubble(false)} 
                className="text-slate-400 hover:text-slate-600 font-medium transition-colors cursor-pointer"
              >
                Dismiss
              </button>
              <button
                onClick={() => {
                  setIsOpen(true);
                  setShowBubble(false);
                  setIsDefenseExpanded(true);
                }}
                className={`font-extrabold flex items-center gap-1 transition-all hover:translate-x-0.5 cursor-pointer uppercase tracking-wider ${hasUrgent ? "text-rose-600 hover:text-rose-700" : "text-indigo-600 hover:text-indigo-700"}`}
              >
                <span>Defend Calendar</span>
                <ArrowRight size={10} />
              </button>
            </div>
          </motion.div>
        )}

        {/* EXPANDED UNIFIED CONTROL DASHBOARD */}
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="absolute bottom-0 right-0 bg-white border border-slate-200 w-[420px] max-w-[calc(100vw-2rem)] rounded-3xl shadow-2xl flex flex-col overflow-hidden h-[600px] text-xs"
            id="ai-bot-expanded-modal"
          >
            {/* Header */}
            <div className={`p-4 border-b border-slate-100 flex items-center justify-between text-white shrink-0 ${hasUrgent ? "bg-gradient-to-r from-rose-600 to-rose-700" : "bg-gradient-to-r from-indigo-600 to-indigo-700"}`}>
              <div className="flex items-center gap-2.5">
                <div className="bg-white/10 p-2 rounded-xl border border-white/10">
                  <Bot size={18} className="text-white animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-sm tracking-tight">PlannerBot Assistant</h3>
                  <p className="text-white/80 text-[10px] uppercase font-bold tracking-wider">
                    {hasUrgent ? "⚠️ DEADLINE DEFENSE ENGAGED" : "✨ CALENDAR SECURED"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/70 hover:text-white bg-white/10 p-1.5 rounded-lg transition-colors cursor-pointer"
                title="Close Assistant Panel"
              >
                <X size={15} />
              </button>
            </div>

            {/* Unified Feed Viewport */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40 scrollbar-thin flex flex-col min-h-0">
              
              {/* SECTION A: DEADLINE DEFENSE INTEGRATED WIDGET */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden shrink-0">
                {/* Expandable Header Banner */}
                <div 
                  onClick={() => setIsDefenseExpanded(!isDefenseExpanded)}
                  className={`px-3.5 py-3 flex items-center justify-between cursor-pointer transition-colors ${
                    hasUrgent 
                      ? "bg-rose-50/70 hover:bg-rose-50 text-rose-800" 
                      : "bg-emerald-50/40 hover:bg-emerald-50/70 text-emerald-800"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {hasUrgent ? (
                      <ShieldAlert size={14} className="text-rose-600 animate-pulse" />
                    ) : (
                      <ShieldCheck size={14} className="text-emerald-600" />
                    )}
                    <span className="font-extrabold text-[11px] tracking-wide uppercase">
                      Deadline Defense Monitor
                    </span>
                    {urgentTasks.length > 0 && (
                      <span className="bg-rose-600 text-white font-bold text-[10px] px-1.5 py-0.2 rounded-full">
                        {urgentTasks.length} Urgent
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {hasUrgent && !isDefenseExpanded && (
                      <span className="text-[10px] text-rose-600/80 font-medium hidden sm:inline">
                        Click to take safety actions
                      </span>
                    )}
                    {isDefenseExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </div>
                </div>

                {/* Checklist Content */}
                <AnimatePresence initial={false}>
                  {isDefenseExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="border-t border-slate-100"
                    >
                      <div className="p-3.5 space-y-2.5 bg-white max-h-[220px] overflow-y-auto scrollbar-thin">
                        {urgentTasks.length === 0 ? (
                          <div className="py-2 text-center text-slate-500 space-y-1.5">
                            <CheckCircle2 size={20} className="mx-auto text-emerald-500" />
                            <p className="font-bold text-[11px] text-slate-700">All Deadlines Secured!</p>
                            <p className="text-[10px]">Your pending schedule has no high-risk deadline items.</p>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100/60">
                              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">
                                At-Risk Schedule Checklist
                              </span>
                              <button
                                onClick={() => handleQuickCommand("I have a critical deadline in 2 hours, help me!")}
                                disabled={isSubmitting}
                                className="text-[8.5px] font-extrabold text-rose-600 hover:text-rose-700 bg-rose-50/80 hover:bg-rose-100 border border-rose-100 px-2 py-0.5 rounded-md uppercase tracking-wider transition-all disabled:opacity-40"
                              >
                                💡 Auto Defer Low Priority
                              </button>
                            </div>

                            <div className="space-y-2">
                              {urgentTasks.map((task) => (
                                <div 
                                  key={task.id} 
                                  className="bg-slate-50/70 border border-slate-200/80 p-2.5 rounded-xl space-y-2 transition-all hover:bg-slate-50 flex flex-col"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="space-y-0.5">
                                      <h4 className="font-bold text-slate-800 text-[11px] leading-snug">{task.title}</h4>
                                      <div className="flex items-center gap-1.5 text-[9.5px] text-slate-500 font-medium">
                                        <Calendar size={10} className="text-slate-400" />
                                        <span className="text-rose-600 font-bold">{formatDeadline(task.deadline)}</span>
                                        <span>•</span>
                                        <span className="bg-slate-200/60 text-slate-700 px-1 py-0.2 rounded font-bold text-[8.5px]">Score: {task.priority_score}</span>
                                      </div>
                                    </div>
                                    
                                    <button
                                      onClick={() => onUpdateTask(task.id, { status: "completed" })}
                                      className="text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer p-1 rounded-lg hover:bg-white"
                                      title="Mark Complete"
                                    >
                                      <CheckCircle2 size={15} />
                                    </button>
                                  </div>

                                  <div className="flex gap-1.5 pt-1.5 border-t border-slate-200/50 justify-end items-center">
                                    <button
                                      onClick={() => onDeleteTask(task.id)}
                                      className="text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-all cursor-pointer mr-auto"
                                      title="Delete Task"
                                    >
                                      <Trash2 size={11} />
                                    </button>

                                    <button
                                      onClick={() => onUpdateTask(task.id, { status: "deferred" })}
                                      className="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/50 rounded-lg px-2 py-0.5 text-[8px] font-bold uppercase transition-all cursor-pointer"
                                      title="Defer task"
                                    >
                                      Defer
                                    </button>

                                    <button
                                      onClick={() => onTriggerRescue(task.title)}
                                      className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/50 rounded-lg px-2 py-0.5 text-[8px] font-bold uppercase transition-all flex items-center gap-0.5 cursor-pointer animate-pulse"
                                      title="Trigger Multi-Agent Rescue Mode"
                                    >
                                      <Zap size={8} />
                                      Rescue
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* SECTION B: CONVERSATIONAL ASSISTANT & CHAT HISTORY */}
              <div className="flex-1 flex flex-col min-h-[150px]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2.5 shrink-0">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                    PlannerBot Chat Feed
                  </span>
                  {chatHistory.length > 0 && (
                    <button
                      onClick={onClearChat}
                      className="text-[9px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-0.5 rounded-md transition-all cursor-pointer flex items-center gap-0.5"
                      title="Clear chat log"
                    >
                      <Eraser size={10} />
                      <span>Clear Log</span>
                    </button>
                  )}
                </div>

                {/* Messages Box */}
                <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
                  {chatHistory.length === 0 ? (
                    <div className="py-6 flex flex-col items-center justify-center text-center space-y-2">
                      <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100/40">
                        <Bot size={20} />
                      </div>
                      <div className="space-y-0.5 max-w-[280px]">
                        <h4 className="font-extrabold text-slate-800 text-[11px]">Chat & AI Planning Center</h4>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                          Ask me to: "Schedule focused work block tomorrow morning", "Identify threats to my pitch deadline", or "Add a custom task for this Friday at 4pm".
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {chatHistory.map((msg) => {
                        const isBot = msg.sender === "bot";
                        return (
                          <div
                            key={msg.id}
                            className={`flex gap-2 ${isBot ? "justify-start" : "justify-end"}`}
                          >
                            {isBot && (
                              <div className="w-5 h-5 rounded-md bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                                <Bot size={11} className="text-indigo-600" />
                              </div>
                            )}
                            <div
                              className={`max-w-[82%] rounded-2xl p-2.5 shadow-xs font-sans text-[11px] leading-relaxed ${
                                isBot
                                  ? "bg-white border border-slate-200/60 text-slate-800 rounded-tl-none"
                                  : "bg-indigo-600 text-white rounded-tr-none font-medium"
                              }`}
                            >
                              <p className="whitespace-pre-line">{msg.text}</p>
                              {msg.timestamp && (
                                <span className={`text-[8px] mt-1 block text-right opacity-60 ${isBot ? "text-slate-400" : "text-white/80"}`}>
                                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {isSubmitting && (
                    <div className="flex gap-2 justify-start">
                      <div className="w-5 h-5 rounded-md bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 animate-pulse">
                        <Bot size={11} className="text-indigo-600" />
                      </div>
                      <div className="bg-white border border-slate-200/60 text-slate-500 rounded-2xl rounded-tl-none p-2.5 shadow-xs text-[11px] flex items-center gap-1">
                        <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              </div>

            </div>

            {/* SECTION C: INTEGRATED CONTROL BAR */}
            <div className="p-3 bg-white border-t border-slate-100 space-y-2 shrink-0">
              
              {/* Quick Prompt Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none shrink-0">
                <button
                  onClick={() => handleQuickCommand("What tasks are at risk?")}
                  disabled={isSubmitting}
                  className="bg-slate-50 hover:bg-indigo-50 hover:border-indigo-150 border border-slate-200 px-2 py-1 rounded-lg text-slate-700 font-semibold text-[9.5px] transition-all whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  🔍 Scan Timeline Threat
                </button>
                <button
                  onClick={() => handleQuickCommand("Decompose the most critical goal preparation details")}
                  disabled={isSubmitting}
                  className="bg-slate-50 hover:bg-indigo-50 hover:border-indigo-150 border border-slate-200 px-2 py-1 rounded-lg text-slate-700 font-semibold text-[9.5px] transition-all whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  🧩 Decompose Goals
                </button>
                <button
                  onClick={() => handleQuickCommand("Recommend daily habits schedule alignment")}
                  disabled={isSubmitting}
                  className="bg-slate-50 hover:bg-indigo-50 hover:border-indigo-150 border border-slate-200 px-2 py-1 rounded-lg text-slate-700 font-semibold text-[9.5px] transition-all whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  🗓️ Align Habits
                </button>
              </div>

              {/* Chat Input Form */}
              <form onSubmit={handleCustomSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder={hasUrgent ? "Resolve/schedule tasks conversational-style..." : "Ask PlannerBot to schedule or analyze..."}
                  disabled={isSubmitting}
                  className="flex-1 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-2 text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSubmitting || !customPrompt.trim()}
                  className={`text-white rounded-xl px-3.5 py-2 font-bold uppercase text-[10px] transition-all flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-350 cursor-pointer`}
                >
                  <Send size={11} />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOAT BUTTON */}
      <motion.button
        onClick={() => {
          setIsOpen(!isOpen);
          setShowBubble(false);
        }}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.9 }}
        animate={
          hasUrgent && !isOpen
            ? {
                scale: [1, 1.08, 1, 1.08, 1],
                boxShadow: [
                  "0 10px 15px -3px rgba(239, 68, 68, 0.4)",
                  "0 20px 25px -5px rgba(239, 68, 68, 0.6)",
                  "0 10px 15px -3px rgba(239, 68, 68, 0.4)"
                ]
              }
            : {
                scale: 1,
                boxShadow: "0 10px 15px -3px rgba(79, 70, 229, 0.3)"
              }
        }
        transition={
          hasUrgent && !isOpen
            ? {
                repeat: Infinity,
                duration: 2.5,
                ease: "easeInOut"
              }
            : {}
        }
        className={`w-14 h-14 rounded-full flex items-center justify-center text-white cursor-pointer select-none transition-colors border shadow-lg ${
          isOpen
            ? "bg-slate-800 border-slate-700 hover:bg-slate-900"
            : hasUrgent
              ? "bg-gradient-to-r from-rose-500 to-rose-600 border-rose-400"
              : "bg-gradient-to-r from-indigo-600 to-indigo-700 border-indigo-500"
        }`}
        title={hasUrgent ? "🚨 Urgent Deadlines! Click to view PlannerBot!" : "AI Planner Assistant"}
        id="ai-agent-bot-floating-btn"
      >
        {isOpen ? (
          <X size={22} className="text-white" />
        ) : (
          <div className="relative">
            <Bot size={24} className="text-white" />
            {hasUrgent && (
              <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-black text-[9px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                {urgentTasks.length}
              </span>
            )}
          </div>
        )}
      </motion.button>
    </div>
  );
}
