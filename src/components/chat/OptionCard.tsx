"use client";

import { motion } from "framer-motion";

interface Option {
  index: number;
  title: string;
  description: string;
}

interface OptionCardProps {
  content: string;
  options: Option[];
  onSelect?: (index: number) => void;
}

export function OptionCard({ content, options, onSelect }: OptionCardProps) {
  return (
    <div className="space-y-3">
      <p className="whitespace-pre-wrap">{content}</p>
      <div className="grid gap-2 pt-2">
        {options.map((option) => (
          <motion.button
            key={option.index}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => onSelect?.(option.index)}
            className="text-left rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 transition-colors hover:border-zinc-400 hover:bg-zinc-100"
          >
            <div className="font-medium text-zinc-900">{option.title}</div>
            <div className="text-xs text-zinc-500 mt-0.5">{option.description}</div>
          </motion.button>
        ))}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onSelect?.(-1)}
          className="text-left rounded-xl border border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-700"
        >
          以上都不是，我想自己描述
        </motion.button>
      </div>
    </div>
  );
}
