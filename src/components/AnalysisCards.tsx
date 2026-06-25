"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import type { AnalysisSection, GithubResult } from "@/lib/types";
import { SECTION_ICONS } from "@/lib/parseAnalysis";

interface AnalysisCardsProps {
  sections: AnalysisSection[];
  githubResults?: GithubResult[];
}

export default function AnalysisCards({
  sections,
  githubResults = [],
}: AnalysisCardsProps) {
  const [openCard, setOpenCard] = useState<number | null>(0);

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">
        Detailed Analysis
      </h3>

      {githubResults.length > 0 && (
        <div className="mb-4 rounded-xl border border-green-500/20 bg-green-500/5 p-4">
          <h4 className="text-green-300 font-medium text-sm mb-3">
            GitHub Link Verification
          </h4>
          <div className="space-y-2">
            {githubResults.map((g, idx) => (
              <div key={idx} className="text-sm flex flex-wrap items-baseline gap-x-2">
                <span className="text-zinc-400 break-all text-xs">{g.link}</span>
                <span
                  className={
                    g.status === "Valid" ? "text-green-400 text-xs" : "text-red-400 text-xs"
                  }
                >
                  {g.status}
                </span>
                {g.details && (
                  <span className="text-zinc-600 text-xs w-full">{g.details}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {sections.map((sec, i) => (
        <div
          key={i}
          className="rounded-xl border border-white/8 bg-black/20 overflow-hidden"
        >
          <button
            className="w-full flex justify-between items-center px-4 py-3 hover:bg-white/[0.03] transition text-left gap-3"
            onClick={() => setOpenCard(openCard === i ? null : i)}
          >
            <span className="text-sm font-medium text-zinc-200">
              <span className="mr-2 opacity-60">{SECTION_ICONS[sec.title] ?? "📄"}</span>
              {sec.title}
            </span>
            {openCard === i ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-zinc-500" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
            )}
          </button>

          {openCard === i && (
            <div className="px-4 py-3 border-t border-white/5">
              <div className="prose prose-invert prose-sm max-w-none leading-relaxed prose-headings:text-zinc-200 prose-p:text-zinc-400 prose-li:text-zinc-400">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                  {sec.content}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
