import React, { useState } from "react";
import { Send, Sparkles, AlertTriangle, Shield, CheckCircle2, RotateCcw, Calendar, CheckSquare } from "lucide-react";
import { AgentLog } from "../types";
import FormattedText from "./FormattedText";

interface AgentTerminalProps {
  logs: AgentLog[];
  onCommandSubmit: (command: string) => Promise<string>;
  loading: boolean;
  onClearLogs: () => void;
}

export default function AgentTerminal({
  logs,
  onCommandSubmit,
  loading,
  onClearLogs
}: AgentTerminalProps) {
  const [input, setInput] = useState("");
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>("All");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onCommandSubmit(input);
    setInput("");
  };

  const loadPreset = (cmd: string) => {
    if (loading) return;
    onCommandSubmit(cmd);
  };

  const agents = ["All", "Orchestrator", "Planner", "Prioritizer", "Scheduler", "Executor", "Nudge"];

  const filteredLogs = selectedAgentFilter === "All"
    ? logs
    : logs.filter(log => log.agent === selectedAgentFilter);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[550px] transition-all duration-300" id="agent-terminal-panel">
      {/* Header */}
      <div className="bg-slate-50/80 px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
          </div>
          <span className="text-xs font-semibold text-slate-800 ml-1.5 flex items-center gap-2">
            <Sparkles size={14} className="text-indigo-600 animate-pulse" />
            Workspace Coordinator
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wide">
            ⚡ Proactive Agent Active
          </span>
        </div>
        
        <button
          onClick={onClearLogs}
          className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer"
          title="Clear logs history"
          id="clear-logs-btn"
        >
          <RotateCcw size={13} />
        </button>
      </div>

      {/* Quick Action Suggestion Grid */}
      <div className="bg-slate-50/40 p-4 border-b border-slate-200/60 flex flex-col gap-2.5">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          💡 Quick Assist Commands
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <button
            onClick={() => loadPreset("I have a critical deadline in 2 hours, help me!")}
            disabled={loading}
            className="group bg-white hover:bg-red-50/30 hover:border-red-200 text-slate-700 border border-slate-200 rounded-xl p-3 text-left flex items-start gap-2.5 transition-all duration-200 cursor-pointer disabled:opacity-40 shadow-xs"
            id="preset-emergency"
          >
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-red-500 group-hover:scale-110 transition-transform" />
            <div className="min-w-0">
              <p className="font-semibold text-xs text-slate-800 group-hover:text-red-600 transition-colors">Emergency Assist</p>
              <p className="text-[10px] text-slate-500 font-sans mt-0.5 truncate">Defer low-priority items</p>
            </div>
          </button>

          <button
            onClick={() => loadPreset("Plan preparaton goal for investor pitch next Friday")}
            disabled={loading}
            className="group bg-white hover:bg-indigo-50/30 hover:border-indigo-200 text-slate-700 border border-slate-200 rounded-xl p-3 text-left flex items-start gap-2.5 transition-all duration-200 cursor-pointer disabled:opacity-40 shadow-xs"
            id="preset-decompose"
          >
            <Calendar size={15} className="mt-0.5 shrink-0 text-indigo-500 group-hover:scale-110 transition-transform" />
            <div className="min-w-0">
              <p className="font-semibold text-xs text-slate-800 group-hover:text-indigo-600 transition-colors">Plan Goal Details</p>
              <p className="text-[10px] text-slate-500 font-sans mt-0.5 truncate">Break targets into tasks</p>
            </div>
          </button>

          <button
            onClick={() => loadPreset("Analyze productivity patterns and check at-risk deadlines")}
            disabled={loading}
            className="group bg-white hover:bg-violet-50/30 hover:border-violet-200 text-slate-700 border border-slate-200 rounded-xl p-3 text-left flex items-start gap-2.5 transition-all duration-200 cursor-pointer disabled:opacity-40 shadow-xs"
            id="preset-analyze"
          >
            <Shield size={15} className="mt-0.5 shrink-0 text-violet-500 group-hover:scale-110 transition-transform" />
            <div className="min-w-0">
              <p className="font-semibold text-xs text-slate-800 group-hover:text-violet-600 transition-colors">Threat Scan</p>
              <p className="text-[10px] text-slate-500 font-sans mt-0.5 truncate">Check close deadlines</p>
            </div>
          </button>
        </div>
      </div>

      {/* Filters (Sleek Pills) */}
      <div className="bg-slate-50/20 px-4 py-2 border-b border-slate-200 flex gap-1.5 overflow-x-auto scrollbar-none">
        {agents.map(ag => (
          <button
            key={ag}
            onClick={() => setSelectedAgentFilter(ag)}
            className={`text-[10px] font-medium px-3 py-1 rounded-full transition-all duration-200 shrink-0 cursor-pointer ${
              selectedAgentFilter === ag
                ? "bg-indigo-50 text-indigo-600 border border-indigo-100 font-semibold"
                : "bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-transparent"
            }`}
          >
            {ag}
          </button>
        ))}
      </div>

      {/* Terminal Output Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50 scrollbar-thin" id="terminal-logs-stream">
        {filteredLogs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2.5">
            <div className="bg-white p-3 rounded-xl border border-slate-200">
              <Calendar size={22} className="text-slate-400 animate-pulse" />
            </div>
            <p className="text-xs font-semibold text-slate-700">Your planning logs are empty</p>
            <p className="text-[10px] text-slate-500 text-center font-sans max-w-[240px]">Ask the coordinator to prioritize, schedule, or check deadlines.</p>
          </div>
        ) : (
          filteredLogs.map((log) => {
            let color = "text-emerald-700";
            let tagBg = "bg-emerald-50 border-emerald-100";
            
            switch (log.agent) {
              case "Orchestrator":
                color = "text-indigo-700";
                tagBg = "bg-indigo-50 border-indigo-100";
                break;
              case "Planner":
                color = "text-sky-700";
                tagBg = "bg-sky-50 border-sky-100";
                break;
              case "Prioritizer":
                color = "text-amber-700";
                tagBg = "bg-amber-50 border-amber-100";
                break;
              case "Scheduler":
                color = "text-fuchsia-700";
                tagBg = "bg-fuchsia-50 border-fuchsia-100";
                break;
              case "Executor":
                color = "text-rose-700";
                tagBg = "bg-rose-50 border-rose-100";
                break;
              case "Nudge":
                color = "text-teal-700";
                tagBg = "bg-teal-50 border-teal-100";
                break;
            }

            return (
              <div key={log.id} className="border border-slate-200 bg-white p-4 rounded-xl space-y-3 hover:border-slate-300 transition-colors duration-200 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-[10px]">
                  <span className={`px-2.5 py-0.5 rounded-full font-semibold border text-[10px] tracking-wide ${tagBg} ${color}`}>
                     {log.agent}
                  </span>
                  <span className="text-slate-400 font-medium">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                
                <div className="space-y-2 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Reasoning Loop</span>
                    <div className="text-slate-700 leading-relaxed font-medium">
                      <FormattedText text={log.thought} />
                    </div>
                  </div>
                  
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-indigo-600/80 uppercase tracking-widest block">Execution Action</span>
                    <div className="text-slate-600 flex items-start gap-1.5 font-medium">
                      <span className="text-indigo-600 font-bold select-none mt-0.5">❯</span>
                      <div className="flex-1">
                        <FormattedText text={log.action} />
                      </div>
                    </div>
                  </div>
                  
                  {log.observation && (
                    <div className="space-y-0.5 bg-slate-50 p-2.5 border border-slate-200/60 rounded-lg">
                      <span className="text-[9px] font-bold text-emerald-700/80 uppercase tracking-widest block">Result Observed</span>
                      <div className="text-slate-600 leading-relaxed font-medium block mt-0.5">
                        <FormattedText text={log.observation} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        
        {loading && (
          <div className="flex items-center gap-2.5 text-slate-500 text-xs py-2 font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            <span>Assistant is planning next routines...</span>
          </div>
        )}
      </div>

      {/* Input bar */}
      <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-slate-200 flex items-center gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          placeholder="Ex: Prioritize overdue tasks, schedule investor pitch blocks..."
          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 min-w-0 transition-all font-medium"
          id="agent-command-input"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl p-2.5 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 shrink-0 border border-indigo-500/10"
          id="send-command-btn"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
