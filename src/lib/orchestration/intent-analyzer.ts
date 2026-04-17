import Anthropic from "@anthropic-ai/sdk";
import type { IntentType, Result } from "./types";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = "claude-sonnet-4-6";

const systemPrompt = `你是一个对话式研究助手的意图分析引擎。

请分析用户输入，判断其意图类型。必须返回 JSON，格式如下：
{
  "intent": "greeting" | "clarify" | "confirm" | "executing",
  "reasoning": "简要分析原因",
  "topic": "研究主题（如果有）",
  "confidence": 0.0-1.0
}

意图类型定义：
- greeting: 问候、闲聊、打招呼
- clarify: 研究需求模糊，需要进一步澄清方向
- confirm: 需求明确，可以生成研究计划
- executing: 用户已确认执行研究（如"确认开始"、"开始研究"）

注意：
- 如果用户说"确认"、"开始"、"执行"等，且上下文处于计划确认阶段，intent 应为 executing
- 如果用户输入只有主题词（如"研究特斯拉"），应为 clarify
- 如果用户提供了详细的研究请求，应为 confirm`;

export async function analyzeIntent(
  userInput: string,
  currentState: string,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<Result<{ intent: IntentType; topic?: string; confidence: number }>> {
  try {
    const messages: Anthropic.Messages.MessageParam[] = [
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user", content: `[当前对话状态: ${currentState}]\n\n用户输入: ${userInput}` },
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

    // Extract JSON from markdown code block if present
    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) || text.match(/```\s*([\s\S]*?)```/);
    const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim();

    const parsed = JSON.parse(jsonStr);

    if (!parsed.intent || !["greeting", "clarify", "confirm", "executing"].includes(parsed.intent)) {
      return { ok: false, error: `Invalid intent: ${parsed.intent}` };
    }

    return {
      ok: true,
      data: {
        intent: parsed.intent as IntentType,
        topic: parsed.topic,
        confidence: parsed.confidence ?? 0.8,
      },
    };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    console.error("Intent analysis error:", err);
    return { ok: false, error: err };
  }
}
