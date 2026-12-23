"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CodeBlock({
  code,
  language = "txt",
  filename,
  showLineNumbers = true,
  className,
}: {
  code: string;
  language?: string;
  filename?: string;
  showLineNumbers?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const lines = code.trimEnd().split("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-code font-mono text-xs",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-line bg-surface px-3.5 py-2">
        <div className="flex items-center gap-2 text-ink-secondary">
          <span className="h-2 w-2 rounded-full bg-crimson" aria-hidden="true" />
          <span>{filename ?? language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-ink-muted transition-colors hover:bg-elevated hover:text-ink cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-3.5 leading-6">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx}>
                {showLineNumbers && (
                  <td className="w-8 select-none pr-3 text-right text-ink-muted/60">
                    {idx + 1}
                  </td>
                )}
                <td className="whitespace-pre text-ink">{line || " "}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
