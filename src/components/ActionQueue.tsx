import React, { useState } from "react";
import { ExecutedAction } from "../types";
import { Shuffle, Mail, Undo2, Check, ShieldAlert, Sparkles, ReceiptText } from "lucide-react";
import FormattedText from "./FormattedText";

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
        return <Shuffle className="text-amber-600 shrink-0" size={15} />;
      case "draft_email":
        return <Mail className="text-rose-600 shrink-0" size={15} />;
      case "create_doc":
        return <ReceiptText className="text-sky-600 shrink-0" size={15} />;
      default:
        return <Sparkles className="text-indigo-600 shrink-0" size={15} />;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[550px] transition-all duration-300" id="action-queue-panel">
      {/* Header */}
      <div className="border-b border-slate-200/80 bg-slate-50/80 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="text-indigo-600" size={16} />
          <h2 className="text-xs font-semibold text-slate-800">Execution Sandbox</h2>
        </div>
        <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] px-2.5 py-0.5 rounded-full font-semibold">
          Rollbacks Allowed
        </span>
      </div>

      {/* Body Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
        {actions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-slate-500 gap-2 text-center py-20">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <Check size={20} className="text-indigo-600" />
            </div>
            <p className="text-xs font-semibold text-slate-700">Environment Sandbox Clear</p>
            <p className="text-[10px] text-slate-500 font-sans max-w-[200px]">Any automated drafts, bulk rescheduling or deferrals will show here.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {actions.map(action => {
              const isExpanded = expandedId === action.id;
              
              return (
                <div
                  key={action.id}
                  className={`border rounded-xl transition-all duration-200 text-xs overflow-hidden ${
                    action.undone
                      ? "bg-slate-50/50 border-slate-200/60 opacity-50"
                      : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                  }`}
                  id={`action-queue-item-${action.id}`}
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : action.id)}
                    className="p-3.5 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-slate-50 p-2 border border-slate-200 rounded-lg">
                        {getActionIcon(action.actionType)}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className={`font-semibold text-slate-800 truncate ${action.undone ? "line-through text-slate-400" : ""}`}>
                          {action.details}
                        </p>
                        <p className="text-[10px] text-slate-500 font-medium">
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
                        className="bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-600 border border-indigo-100 rounded-lg px-3 py-1.5 flex items-center gap-1.5 font-semibold text-[11px] transition-all cursor-pointer disabled:opacity-40"
                        title="Rollback action"
                        id={`undo-action-btn-${action.id}`}
                      >
                        <Undo2 size={11} /> 
                        <span>{undoingId === action.id ? "Undoing..." : "Undo"}</span>
                      </button>
                    )}

                    {action.undone && (
                      <span className="bg-slate-100 text-slate-500 border border-slate-200 text-[10px] px-2.5 py-1 rounded-lg font-semibold select-none">
                        Undone
                      </span>
                    )}
                  </div>

                  {isExpanded && !action.undone && (
                    <div className="px-4 pb-4 pt-3.5 border-t border-slate-200 bg-slate-50 text-xs leading-relaxed space-y-3">
                      {action.actionType === "draft_email" && (
                        <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 shadow-xs">
                          <p><span className="font-semibold text-slate-400 text-[10px] uppercase tracking-wider block">To</span> <span className="text-slate-800">{action.data.to}</span></p>
                          <p><span className="font-semibold text-slate-400 text-[10px] uppercase tracking-wider block mt-1.5">Subject</span> <span className="text-slate-800 font-medium">{action.data.subject}</span></p>
                          <hr className="border-slate-100 my-2" />
                          <div className="text-slate-700 font-medium leading-relaxed">
                            <FormattedText text={action.data.body} />
                          </div>
                        </div>
                      )}

                      {action.actionType === "bulk_defer" && (
                        <div className="space-y-2 bg-white border border-slate-200 p-3 rounded-xl shadow-xs">
                          <p className="font-semibold text-slate-400 text-[10px] uppercase tracking-wider">Restored Snapshots:</p>
                          <ul className="space-y-1.5 text-slate-600 font-medium text-[11px]">
                            {(action.data.restores || []).map((t: any) => (
                              <li key={t.id} className="flex items-center gap-1.5">
                                <span className="w-1 h-1 bg-amber-500 rounded-full" />
                                <span>Task {t.id}: Resets to '{t.status}'</span>
                              </li>
                            ))}
                            {action.data.createdBlocks && (
                              <li className="flex items-center gap-1.5">
                                <span className="w-1 h-1 bg-indigo-500 rounded-full" />
                                <span>Calendar Focus blocks created: <strong className="text-indigo-600">{action.data.createdBlocks.length}</strong></span>
                              </li>
                            )}
                          </ul>
                        </div>
                      )}

                      {action.actionType === "book_calendar" && (
                        <div className="bg-white border border-slate-200 p-3 rounded-xl text-slate-600 font-medium shadow-xs">
                          <p>Created schedule block IDs: <strong className="text-indigo-600">{action.data.createdBlocks?.join(", ")}</strong></p>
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
