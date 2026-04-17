"use client";

import { motion } from "framer-motion";

interface Plan {
  topic: string;
  objectives: string[];
  estimatedMinutes: number;
  tools: string[];
}

interface ConfirmCardProps {
  content: string;
  plan: Plan;
  onConfirm?: () => void;
  onAdjust?: () => void;
}

export function ConfirmCard({ content, plan, onConfirm, onAdjust }: ConfirmCardProps) {
  return (
    <div className="space-y-4">
      <p className="whitespace-pre-wrap">{content}</p>
      <div className="flex flex-wrap gap-2">
        {plan.tools.map((tool) => (
          <span
            key={tool}
            className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700"
          >
            {tool === "web_search" && "🔍 搜索"}
            {tool === "web_scraper" && "🌐 抓取"}
            {tool === "calculator" && "🧮 计算"}
            {!["web_search", "web_scraper", "calculator"].includes(tool) && tool}
          </span>
        ))}
        <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
          ⏱️ 约 {plan.estimatedMinutes} 分钟
        </span>
      </div>
      <div className="flex gap-2 pt-1">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onConfirm}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
        >
          确认开始
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onAdjust}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          调整方向
        </motion.button>
      </div>
    </div>
  );
}
