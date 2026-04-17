"use client";

import { motion } from "framer-motion";
import type { ResearchReport } from "@/lib/orchestration/types";

interface ReportCardProps {
  report: ResearchReport;
}

export function ReportCard({ report }: ReportCardProps) {
  return (
    <div className="space-y-4 min-w-[260px]">
      <div className="rounded-xl bg-zinc-50 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">核心发现</h3>
        <p className="mt-2 text-sm text-zinc-800 leading-relaxed">{report.summary}</p>
      </div>

      {report.findings.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">详细发现</h3>
          <ul className="mt-2 space-y-2">
            {report.findings.map((finding, i) => (
              <li key={i} className="text-sm text-zinc-700 pl-3 border-l-2 border-zinc-200">
                {finding}
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.dataSources.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">数据来源</h3>
          <ul className="mt-2 space-y-1">
            {report.dataSources.map((source, i) => (
              <li key={i} className="text-xs text-zinc-600">{source}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">研究过程</h3>
        <p className="mt-2 text-xs text-zinc-600 whitespace-pre-wrap">{report.process}</p>
      </div>

      {report.followUpQuestions.length > 0 && (
        <div className="pt-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">快速追问</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {report.followUpQuestions.map((q, i) => (
              <motion.span
                key={i}
                whileHover={{ scale: 1.02 }}
                className="cursor-pointer rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-700 hover:bg-zinc-200"
              >
                {q}
              </motion.span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
