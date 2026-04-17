"use client";

import { motion } from "framer-motion";
import type { Message, ToolResult } from "@/lib/orchestration/types";
import { OptionCard } from "./OptionCard";
import { ConfirmCard } from "./ConfirmCard";
import { ToolStatus } from "./ToolStatus";
import { ReportCard } from "./ReportCard";

interface ChatMessageProps {
  message: Message;
  onOptionSelect?: (index: number) => void;
  onConfirm?: () => void;
  onAdjust?: () => void;
}

export function ChatMessage({
  message,
  onOptionSelect,
  onConfirm,
  onAdjust,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-5 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-zinc-900 text-white"
            : "bg-white text-zinc-800 shadow-sm border border-zinc-100"
        }`}
      >
        {message.type === "options" && message.metadata?.options ? (
          <OptionCard
            content={message.content}
            options={message.metadata.options as Array<{ index: number; title: string; description: string }>}
            onSelect={onOptionSelect}
          />
        ) : message.type === "confirm" && message.metadata?.plan ? (
          <ConfirmCard
            content={message.content}
            plan={message.metadata.plan as { topic: string; objectives: string[]; estimatedMinutes: number; tools: string[] }}
            onConfirm={onConfirm}
            onAdjust={onAdjust}
          />
        ) : message.type === "tool_status" ? (
          <ToolStatus tools={(message.metadata?.tools as ToolResult[]) || []} />
        ) : message.type === "report" && message.metadata?.report ? (
          <ReportCard report={message.metadata.report as import("@/lib/orchestration/types").ResearchReport} />
        ) : (
          <div className="whitespace-pre-wrap">{message.content}</div>
        )}
      </div>
    </motion.div>
  );
}
