import Anthropic from "@anthropic-ai/sdk";
import type { ResearchPlan, Result } from "./types";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = "claude-sonnet-4-6";

const systemPrompt = `你是一个研究任务规划器。根据用户选定的研究方向，生成具体的研究计划。

必须返回 JSON，格式如下：
{
  "topic": "研究主题",
  "objectives": ["子目标1", "子目标2", "子目标3"],
  "estimatedMinutes": 3,
  "tools": ["web_search", "web_scraper"]
}

约束：
- objectives 数量 2-4 个
- estimatedMinutes 在 2-5 之间
- tools 从 ["web_search", "web_scraper", "calculator"] 中选择`;

export async function generatePlan(
  topic: string,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<Result<ResearchPlan>> {
  try {
    const messages: Anthropic.Messages.MessageParam[] = [
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user", content: `请为以下主题生成研究计划：\n\n${topic}` },
    ];

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages,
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
        topic: parsed.topic || topic,
        objectives: parsed.objectives || [],
        estimatedMinutes: parsed.estimatedMinutes || 3,
        tools: parsed.tools || ["web_search"],
      },
    };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    console.error("Task planner error:", err);
    return {
      ok: false,
      error: err,
      partial: {
        topic,
        objectives: ["收集相关资料", "分析核心信息"],
        estimatedMinutes: 3,
        tools: ["web_search"],
      },
    };
  }
}
