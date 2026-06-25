import React, { useState } from "react";
import { ExecutedAction } from "../types";
import { Shuffle, Mail, Undo2, Check, ShieldAlert, Sparkles, ReceiptText } from "lucide-react";

interface ActionQueueProps {
  actions: ExecutedAction[];
  onUndo: (id: string) => void;
  undoingId: string | null;
}

export default function ActionQueue({
  actions,
  onUndo,
  undoingId
}: ActionQueueProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getActionIcon = (type: string) => {
    switch (type) {
      case "bulk_defer":
        return <Shuffle className="text-amber-500 shrink-0" size={16} />;
      case "draft_email":
        return <Mail className="text-rose-500 shrink-0" size={16} />;
      case "create_doc":
        return <ReceiptText className="text-sky-500 shrink-0" size={16} />;
      default:
        return <Sparkles className="text-indigo-500 shrink-0" size={16} />;
    }
  };

  return (
    <div className="bg-white border-[3px] border-black rounded-none overflow-hidden shadow-none flex flex-col h-[260px]" id="action-queue-panel">
      {/* Header */}
      <div className="border-b-[3px] border-black bg-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="text-black" size={17} />
          <h2 className="text-xs font-black uppercase tracking-widest text-black">Action Queue</h2>
        </div>
        <span className="bg-black text-white text-[9px] uppercase font-black tracking-widest px-2.5 py-1 rounded-none font-mono">
          SANDBOX
        </span>
      </div>

      {/* Body Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {actions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-zinc-400 gap-2 text-center font-mono py-12">
            <Check size={20} className="text-[#2563eb]" />
            <p className="text-[10px] font-black uppercase tracking-wider">System state synced. No actions.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {actions.map(action => {
              const isExpanded = expandedId === action.id;
              
              return (
                <div
                  key={action.id}
                  className={`border-[2px] border-black rounded-none transition-all text-xs ${
                    action.undone
                      ? "bg-zinc-50 opacity-60 text-zinc-400"
                      : "bg-white"
                  }`}
                  id={`action-queue-item-${action.id}`}
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : action.id)}
                    className="p-2.5 flex items-start justify-between gap-3 cursor-pointer hover:bg-zinc-50/50"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {getActionIcon(action.actionType)}
                      <div className="min-w-0">
                        <p className={`font-bold uppercase tracking-tight truncate ${action.undone ? "line-through text-zinc-400" : "text-black"}`}>
                          {action.details}
                        </p>
                        <p className="text-[10px] text-zinc-500 font-mono font-bold">
                          {new Date(action.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>

                    {!action.undone && action.undoable && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUndo(action.id);
                        }}
                        disabled={undoingId === action.id}
                        className="bg-white hover:bg-black hover:text-white text-black border-[2px] border-black rounded-none px-3 py-1.5 flex items-center gap-1 font-black uppercase text-[10px] tracking-wider transition-all cursor-pointer disabled:opacity-50 shrink-0"
                        title="Rollback action"
                        id={`undo-action-btn-${action.id}`}
                      >
                        <Undo2 size={11} /> {undoingId === action.id ? "Undoing..." : "Undo"}
                      </button>
                    )}

                    {action.undone && (
                      <span className="bg-zinc-100 text-zinc-400 font-black font-mono text-[9px] px-2 py-1 border-[2px] border-zinc-200 select-none uppercase">
                        Undone
                      </span>
                    )}
                  </div>

                  {isExpanded && !action.undone && (
                    <div className="px-3 pb-3 pt-2.5 border-t-[2px] border-black bg-zinc-50 text-[11px] font-mono leading-relaxed space-y-2 text-black">
                      {action.actionType === "draft_email" && (
                        <div className="p-2.5 bg-white border-[2px] border-black rounded-none shadow-none space-y-1">
                          <p><span className="font-bold text-zinc-500 uppercase tracking-widest text-[9px]">To:</span> {action.data.to}</p>
                          <p><span className="font-bold text-zinc-500 uppercase tracking-widest text-[9px]">Subject:</span> {action.data.subject}</p>
                          <hr className="border-black" />
                          <p className="text-black select-all font-sans font-bold whitespace-pre-wrap">{action.data.body}</p>
                        </div>
                      )}

                      {action.actionType === "bulk_defer" && (
                        <div className="space-y-1.5 bg-white p-2.5 border-[2px] border-black rounded-none">
                          <p className="font-black text-black uppercase tracking-widest text-[9px]">Rollback snapshots:</p>
                          <ul className="list-disc pl-4 space-y-0.5 text-zinc-600 font-bold text-[10px]">
                            {(action.data.restores || []).map((t: any) => (
                              <li key={t.id}>
                                Task ID <span className="font-mono">{t.id}</span>: Restores status <span className="text-[#2563eb]">'{t.status}'</span>
                              </li>
                            ))}
                            {action.data.createdBlocks && (
                              <li>
                                Calendar Focus blocks generated: <span className="text-[#2563eb] font-bold font-mono">{action.data.createdBlocks.length}</span>
                              </li>
                            )}
                          </ul>
                        </div>
                      )}

                      {action.actionType === "book_calendar" && (
                        <div className="bg-white p-2.5 border-[2px] border-black rounded-none text-zinc-600 font-bold">
                          <p>Created schedule blocks IDs: {action.data.createdBlocks?.join(", ")}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
