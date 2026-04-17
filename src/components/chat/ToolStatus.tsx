"use client";

import { motion } from "framer-motion";
import type { ToolResult } from "@/lib/orchestration/types";

interface ToolStatusProps {
  tools: ToolResult[];
}

export function ToolStatus({ tools }: ToolStatusProps) {
  const completed = tools.filter((t) => t.status === "success" || t.status === "failed").length;
  const total = tools.length || 1;
  const progress = Math.round((completed / total) * 100);

  return (
    <div className="space-y-3 min-w-[240px]">
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>研究执行中</span>
        <span>{progress}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
          className="h-full rounded-full bg-zinc-900"
        />
      </div>
      <div className="space-y-1.5">
        {tools.map((tool, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                tool.status === "success"
                  ? "bg-green-100 text-green-700"
                  : tool.status === "failed"
                  ? "bg-red-100 text-red-700"
                  : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {tool.status === "success" ? "✓" : tool.status === "failed" ? "✕" : "○"}
            </span>
            <span className="text-zinc-600">
              {tool.tool === "web_search" && "搜索"}
              {tool.tool === "web_scraper" && "抓取"}
              {tool.query && ` · ${tool.query}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
