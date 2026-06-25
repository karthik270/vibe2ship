import React, { useState } from "react";
import { Terminal, Send, Sparkles, AlertTriangle, Shield, CheckCircle2, RotateCcw } from "lucide-react";
import { AgentLog } from "../types";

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
    <div className="bg-black text-white border-[3px] border-black rounded-none overflow-hidden shadow-none flex flex-col h-[520px]" id="agent-terminal-panel">
      {/* Header */}
      <div className="bg-zinc-900 px-4 py-3 border-b-[3px] border-black flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-none bg-red-600"></span>
            <span className="w-3 h-3 rounded-none bg-yellow-500"></span>
            <span className="w-3 h-3 rounded-none bg-emerald-500"></span>
          </div>
          <span className="text-xs font-mono text-white font-black ml-2 flex items-center gap-1.5 uppercase tracking-wider">
            <Terminal size={14} className="text-[#2563eb]" />
            CORE_AGENT_ORCHESTRATOR_LOGS_v4.2
          </span>
        </div>
        
        <button
          onClick={onClearLogs}
          className="text-zinc-400 hover:text-white transition-colors p-1 cursor-pointer"
          title="Clear Agent Traces"
          id="clear-logs-btn"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* Preset Action Grid */}
      <div className="bg-zinc-950 p-3 border-b-[3px] border-black flex flex-col gap-2">
        <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest font-black">
          ⚡ TRIGGER AUTONOMOUS WORKFLOWS
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <button
            onClick={() => loadPreset("I have a critical deadline in 2 hours, help me!")}
            disabled={loading}
            className="bg-zinc-900 hover:bg-red-600 text-white border-[2px] border-black py-1.5 px-3 text-xs font-black text-left flex items-start gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            id="preset-emergency"
          >
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-red-500 group-hover:text-white animate-pulse" />
            <div>
              <p className="font-black uppercase tracking-tight text-[11px]">Emergency Rescue</p>
              <p className="text-[10px] opacity-70 font-sans font-normal">Defer minor tasks, schedule blocks</p>
            </div>
          </button>

          <button
            onClick={() => loadPreset("Plan preparaton goal for investor pitch next Friday")}
            disabled={loading}
            className="bg-zinc-900 hover:bg-[#2563eb] text-white border-[2px] border-black py-1.5 px-3 text-xs font-black text-left flex items-start gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            id="preset-decompose"
          >
            <Sparkles size={14} className="mt-0.5 shrink-0 text-sky-400" />
            <div>
              <p className="font-black uppercase tracking-tight text-[11px]">Decompose Goal</p>
              <p className="text-[10px] opacity-70 font-sans font-normal">Plan, split & schedule subtasks</p>
            </div>
          </button>

          <button
            onClick={() => loadPreset("Analyze productivity patterns and check at-risk deadlines")}
            disabled={loading}
            className="bg-zinc-900 hover:bg-zinc-800 text-white border-[2px] border-black py-1.5 px-3 text-xs font-black text-left flex items-start gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            id="preset-analyze"
          >
            <Shield size={14} className="mt-0.5 shrink-0 text-zinc-400" />
            <div>
              <p className="font-black uppercase tracking-tight text-[11px]">Proactive Risk Check</p>
              <p className="text-[10px] opacity-70 font-sans font-normal">Scan for deadline proximity threats</p>
            </div>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-zinc-950 px-3 py-1.5 border-b-[2px] border-black flex gap-1 overflow-x-auto scrollbar-none">
        {agents.map(ag => (
          <button
            key={ag}
            onClick={() => setSelectedAgentFilter(ag)}
            className={`text-[10px] font-mono px-2 py-1 rounded-none transition-all shrink-0 cursor-pointer ${
              selectedAgentFilter === ag
                ? "bg-[#2563eb] text-white font-black uppercase tracking-wider border-[2px] border-black"
                : "bg-zinc-900 text-zinc-400 hover:text-white uppercase tracking-wider"
            }`}
          >
            {ag}
          </button>
        ))}
      </div>

      {/* Terminal Output Area */}
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-4 bg-zinc-950 scrollbar-thin scrollbar-thumb-zinc-800" id="terminal-logs-stream">
        {filteredLogs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-600 gap-1">
            <Terminal size={24} className="opacity-40" />
            <p className="text-[11px] font-black uppercase tracking-wider">No traces captured. Fire a trigger or chat above!</p>
          </div>
        ) : (
          filteredLogs.map((log) => {
            let color = "text-emerald-400";
            let tagBg = "bg-emerald-900/30 border-emerald-500/40";
            
            switch (log.agent) {
              case "Orchestrator":
                color = "text-indigo-400";
                tagBg = "bg-indigo-900/30 border-indigo-500/40";
                break;
              case "Planner":
                color = "text-sky-400";
                tagBg = "bg-sky-900/30 border-sky-500/40";
                break;
              case "Prioritizer":
                color = "text-amber-400";
                tagBg = "bg-amber-900/30 border-amber-500/40";
                break;
              case "Scheduler":
                color = "text-fuchsia-400";
                tagBg = "bg-fuchsia-900/30 border-fuchsia-500/40";
                break;
              case "Executor":
                color = "text-rose-400";
                tagBg = "bg-rose-900/30 border-rose-500/40";
                break;
              case "Nudge":
                color = "text-teal-400";
                tagBg = "bg-teal-900/30 border-teal-500/40";
                break;
            }

            return (
              <div key={log.id} className="border-[2px] border-black bg-black p-3 rounded-none space-y-2 transition-all">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-1.5 text-[10px]">
                  <span className={`px-2 py-0.5 rounded-none font-black border uppercase text-[9px] tracking-wider ${tagBg} ${color}`}>
                     {log.agent} Agent
                  </span>
                  <span className="text-zinc-500 font-bold">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div>
                  <span className="text-[#2563eb] font-black uppercase text-[9px] tracking-widest block">THINK //</span>
                  <span className="text-zinc-300 leading-relaxed font-bold">{log.thought}</span>
                </div>
                <div>
                  <span className="text-zinc-500 font-black uppercase text-[9px] tracking-widest block">ACT //</span>
                  <span className="text-zinc-400 flex items-center gap-1 font-bold">
                    <span className="inline-block w-2 sm:w-auto text-[#2563eb] animate-pulse">❯</span>
                    {log.action}
                  </span>
                </div>
                {log.observation && (
                  <div>
                    <span className="text-emerald-500 font-black uppercase text-[9px] tracking-widest block">OBSERVE //</span>
                    <span className="text-emerald-400/90 italic leading-relaxed font-bold">{log.observation}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
        
        {loading && (
          <div className="flex items-center gap-2 text-zinc-400 text-[11px] animate-pulse py-2 font-black uppercase tracking-wider">
            <span className="w-2 h-2 bg-[#2563eb] animate-ping"></span>
            <span>Orchestrator executing tools...</span>
          </div>
        )}
      </div>

      {/* Input bar */}
      <form onSubmit={handleSubmit} className="p-3 bg-black border-t-[3px] border-black flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          placeholder="Ex: Plan launch narratives, Decompose pitch, Defer non-criticals..."
          className="flex-1 bg-zinc-900 border-[2px] border-black rounded-none px-3 py-2.5 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-[#2563eb] min-w-0 font-bold"
          id="agent-command-input"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-[#2563eb] hover:bg-blue-700 text-white border-[2px] border-black rounded-none p-2.5 transition-all cursor-pointer disabled:opacity-50 shrink-0"
          id="send-command-btn"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
