import Anthropic from "@anthropic-ai/sdk";
import type { ResearchReport, Result, ToolResult } from "./types";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = "claude-sonnet-4-6";

const systemPrompt = `你是一个研究结果整合器。根据工具执行结果，生成结构化研究报告。

必须返回 JSON，格式如下：
{
  "summary": "核心发现摘要，200字以内",
  "findings": ["发现1", "发现2", "发现3"],
  "dataSources": ["来源1", "来源2"],
  "process": "研究过程总结，包括使用了哪些工具、哪些成功、哪些失败",
  "followUpQuestions": ["深入追问1", "深入追问2", "深入追问3"]
}

约束：
- summary 简洁有力
- findings 3-5 条
- process 必须诚实反映工具执行状态
- followUpQuestions 2-4 条，帮助用户继续探索`;

export async function synthesizeReport(
  topic: string,
  toolResults: ToolResult[]
): Promise<Result<ResearchReport>> {
  try {
    const successful = toolResults.filter((t) => t.status === "success");
    const failed = toolResults.filter((t) => t.status === "failed");

    const context = `研究主题: ${topic}\n\n工具执行结果:\n${toolResults
      .map(
        (t) =>
          `- [${t.status}] ${t.tool}${t.query ? ` (${t.query})` : ""}${t.error ? ` - 错误: ${t.error}` : ""}${t.data ? ` - 数据: ${JSON.stringify(t.data).slice(0, 500)}` : ""}`
      )
      .join("\n")}\n\n成功: ${successful.length} / 总计: ${toolResults.length}`;

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: "user", content: context }],
    });

    const text = response.content
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("");

    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) || text.match(/```\s*([\s\S]*?)```/);
    const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim();

    const parsed = JSON.parse(jsonStr);

    return {
      ok: true,
      data: {
        summary: parsed.summary || `${topic}的研究已完成。`,
        findings: parsed.findings || [],
        dataSources: parsed.dataSources || [],
        process: parsed.process || generateProcessSummary(toolResults),
        followUpQuestions: parsed.followUpQuestions || [],
      },
    };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    console.error("Result synthesizer error:", err);
    return {
      ok: false,
      error: err,
      partial: {
        summary: `${topic}的研究已完成，但报告生成遇到一些问题。`,
        findings: toolResults
          .filter((t) => t.status === "success")
          .map((t) => `${t.tool}执行结果: ${JSON.stringify(t.data).slice(0, 100)}`),
        dataSources: [],
        process: generateProcessSummary(toolResults),
        followUpQuestions: [`深入了解更多关于${topic}的内容？`],
      },
    };
  }
}

function generateProcessSummary(toolResults: ToolResult[]): string {
  const lines: string[] = [];
  lines.push(`本次研究共执行 ${toolResults.length} 个工具调用。`);
  for (const t of toolResults) {
    if (t.status === "success") {
      lines.push(`- ${t.tool} 执行成功${t.query ? `，查询 "${t.query}"` : ""}`);
    } else if (t.status === "failed") {
      lines.push(`- ${t.tool} 执行失败${t.error ? `，原因: ${t.error}` : ""}`);
    }
  }
  return lines.join("\n");
}
