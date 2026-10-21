"use client";

/**
 * frontend/web/components/AIResponseRenderer.tsx
 * Formats raw LLM Markdown output (### headings, **bold**, bullet lists, numbered steps)
 * into clean, ChatGPT / Gemini-style structured typography and cards.
 */

import React from "react";
import { Sparkles, CheckCircle2 } from "lucide-react";

interface AIResponseRendererProps {
  content: string;
  title?: string;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Splits inline **bold** segments and renders them as clean highlighted spans
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      const clean = part.slice(2, -2);
      return (
        <strong
          key={index}
          className="font-semibold text-[var(--text-primary)] bg-sky-500/10 px-1 py-0.5 rounded"
        >
          {clean}
        </strong>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export default function AIResponseRenderer({
  content,
  title,
}: AIResponseRendererProps) {
  if (!content) return null;

  const lines = content
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l !== "---");

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-lg">
      {title && (
        <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-subtle)] text-xs font-mono uppercase text-sky-400">
          <Sparkles className="h-4 w-4" />
          <span>{title}</span>
        </div>
      )}

      <div className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
        {lines.map((line, idx) => {
          // 1. Main Section Heading (### or ##)
          if (line.startsWith("### ") || line.startsWith("## ") || line.startsWith("# ")) {
            const cleanHeading = line.replace(/^#{1,3}\s+/, "").replace(/\*\*/g, "");
            return (
              <div
                key={idx}
                className="pt-2 pb-1 text-base md:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 border-b border-[var(--border-subtle)]/60"
              >
                <span>{cleanHeading}</span>
              </div>
            );
          }

          // 2. Sub-Heading (####)
          if (line.startsWith("#### ")) {
            const cleanSub = line.replace(/^####\s+/, "").replace(/\*\*/g, "");
            return (
              <h4
                key={idx}
                className="pt-2 text-xs font-mono uppercase tracking-wider text-sky-400 font-bold"
              >
                {cleanSub}
              </h4>
            );
          }

          // 3. Bullet List Item (- or * or •)
          if (line.startsWith("- ") || line.startsWith("* ") || line.startsWith("• ")) {
            const itemBody = line.replace(/^[-*•]\s+/, "");
            return (
              <div
                key={idx}
                className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-start gap-2.5 text-xs md:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  {renderInlineFormatting(itemBody)}
                </div>
              </div>
            );
          }

          // 4. Numbered List Item (1. , 2. )
          if (/^\d+\.\s+/.test(line)) {
            const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
            if (numMatch) {
              return (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-start gap-3 text-xs md:text-sm"
                >
                  <span className="h-5 w-5 rounded-full bg-sky-500/15 text-sky-400 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {numMatch[1]}
                  </span>
                  <div className="leading-relaxed">
                    {renderInlineFormatting(numMatch[2])}
                  </div>
                </div>
              );
            }
          }

          // 5. Standard Paragraph
          return (
            <p key={idx} className="text-xs md:text-sm leading-relaxed">
              {renderInlineFormatting(line)}
            </p>
          );
        })}
      </div>
    </div>
  );
}