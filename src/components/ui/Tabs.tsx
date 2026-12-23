"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface TabDefinition {
  id: string;
  label: string;
  content: ReactNode;
}

export function Tabs({
  tabs,
  defaultTab,
  className,
}: {
  tabs: TabDefinition[];
  defaultTab?: string;
  className?: string;
}) {
  const [activeId, setActiveId] = useState(defaultTab ?? tabs[0]?.id ?? "");
  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <div className={cn("w-full", className)}>
      <div
        role="tablist"
        className="flex flex-wrap gap-1 border-b border-line pb-px"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab?.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(tab.id)}
              className={cn(
                "relative px-3.5 py-2 font-mono text-xs font-medium transition-colors cursor-pointer",
                isActive
                  ? "text-ink after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-crimson"
                  : "text-ink-muted hover:text-ink-secondary",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="pt-4">
        {activeTab?.content}
      </div>
    </div>
  );
}
