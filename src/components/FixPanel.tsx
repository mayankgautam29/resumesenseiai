"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Check, X, Wand2, Loader2 } from "lucide-react";
import type { ResumeFix } from "@/lib/types";
import clsx from "clsx";

interface FixPanelProps {
  fixes: ResumeFix[];
  onApplyFixes: (accepted: ResumeFix[]) => Promise<void>;
  applying: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  grammar: "text-yellow-300 bg-yellow-500/10 border-yellow-500/20",
  achievement: "text-green-300 bg-green-500/10 border-green-500/20",
  structure: "text-blue-300 bg-blue-500/10 border-blue-500/20",
  keyword: "text-purple-300 bg-purple-500/10 border-purple-500/20",
  content: "text-pink-300 bg-pink-500/10 border-pink-500/20",
};

export default function FixPanel({ fixes, onApplyFixes, applying }: FixPanelProps) {
  const [open, setOpen] = useState(true);
  const [accepted, setAccepted] = useState<Set<string>>(new Set());

  if (!fixes.length) return null;

  const toggle = (id: string) => {
    setAccepted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const acceptAll = () => setAccepted(new Set(fixes.map((f) => f.id)));
  const rejectAll = () => setAccepted(new Set());

  const selected = fixes.filter((f) => accepted.has(f.id));

  return (
    <div className="mb-6 bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border border-emerald-500/20 rounded-2xl overflow-hidden">
      <button
        className="w-full flex justify-between items-center px-5 py-4 hover:bg-white/5 transition"
        onClick={() => setOpen(!open)}
      >
        <span className="font-semibold text-emerald-300 flex items-center gap-2">
          <Wand2 className="h-5 w-5" />
          Interactive Resume Fixer ({fixes.length} suggestions)
        </span>
        {open ? <ChevronUp /> : <ChevronDown />}
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-white/10">
          <div className="flex gap-2 mt-4 mb-4">
            <button
              onClick={acceptAll}
              className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
            >
              Accept All
            </button>
            <button
              onClick={rejectAll}
              className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
            >
              Reject All
            </button>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {fixes.map((fix) => {
              const isAccepted = accepted.has(fix.id);
              return (
                <div
                  key={fix.id}
                  className={clsx(
                    "border rounded-xl p-4 transition",
                    isAccepted
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-white/10 bg-white/5"
                  )}
                >
                  <div className="flex justify-between items-start gap-3">
                    <span
                      className={clsx(
                        "text-xs px-2 py-0.5 rounded-full border capitalize",
                        CATEGORY_COLORS[fix.category] ?? CATEGORY_COLORS.content
                      )}
                    >
                      {fix.category}
                    </span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => toggle(fix.id)}
                        className={clsx(
                          "p-1.5 rounded-lg transition",
                          isAccepted
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-zinc-400 hover:text-emerald-300"
                        )}
                        title="Accept fix"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (isAccepted) toggle(fix.id);
                        }}
                        className="p-1.5 rounded-lg bg-white/10 text-zinc-400 hover:text-red-300 transition"
                        title="Reject fix"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-red-300/80 mt-2 line-through">{fix.issue}</p>
                  <p className="text-sm text-emerald-200 mt-1">{fix.suggestion}</p>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => onApplyFixes(selected)}
            disabled={!selected.length || applying}
            className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-blue-500 font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition"
          >
            {applying ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Applying {selected.length} fix{selected.length !== 1 ? "es" : ""}...
              </>
            ) : (
              <>
                <Wand2 className="h-5 w-5" />
                Apply {selected.length || 0} Selected Fix{selected.length !== 1 ? "es" : ""}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
