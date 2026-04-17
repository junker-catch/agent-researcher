import type {
  Conversation,
  ConversationState,
  Message,
  ResearchContext,
  ClarifyOption,
  ToolResult,
} from "./types";
import { analyzeIntent } from "./intent-analyzer";
import { generatePlan } from "./task-planner";
import { synthesizeReport } from "./result-synthesizer";
import { runTool } from "../tools";
import { setConversation } from "../store/kv";

export async function createConversation(id: string): Promise<Conversation> {
  const now = Date.now();
  return {
    id,
    state: "analyzing",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export async function processUserInput(
  conversation: Conversation,
  input: string,
  payload?: { optionIndex?: number; confirm?: boolean }
): Promise<{ conversation: Conversation; assistantMessage: Message }> {
  const userMessage: Message = {
    id: generateId(),
    role: "user",
    content: input,
    createdAt: Date.now(),
  };

  conversation.messages.push(userMessage);

  // Handle special interactions based on current state
  if (conversation.state === "clarify" && payload?.optionIndex !== undefined) {
    conversation.context = {
      ...conversation.context,
      selectedOption: payload.optionIndex,
    };
    conversation.state = "analyzing";
  } else if (conversation.state === "confirm" && payload?.confirm) {
    conversation.state = "executing";
  } else if (conversation.state === "confirm" && !payload?.confirm) {
    // User wants to adjust direction - go back to clarify
    conversation.state = "clarify";
  }

  // If user sends new message while executing, abort and restart
  if (conversation.state === "executing" && !payload?.confirm) {
    conversation.state = "analyzing";
    conversation.context = {
      ...conversation.context,
      toolResults: [],
    };
  }

  // State machine dispatch
  const result = await dispatchState(conversation, input);

  conversation.state = result.nextState;
  conversation.updatedAt = Date.now();

  if (result.contextUpdate) {
    conversation.context = { ...conversation.context, ...result.contextUpdate };
  }

  const assistantMessage: Message = {
    id: generateId(),
    role: "assistant",
    content: result.content,
    type: result.messageType,
    metadata: result.metadata,
    createdAt: Date.now(),
  };

  conversation.messages.push(assistantMessage);
  await setConversation(conversation.id, conversation);

  return { conversation, assistantMessage };
}

async function dispatchState(
  conversation: Conversation,
  input: string
): Promise<{
  nextState: ConversationState;
  content: string;
  messageType?: Message["type"];
  metadata?: Record<string, unknown>;
  contextUpdate?: Partial<ResearchContext>;
}> {
  const history = conversation.messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  switch (conversation.state) {
    case "analyzing": {
      const intentResult = await analyzeIntent(input, conversation.state, history);

      if (!intentResult.ok) {
        // Fallback: treat as clarify for ambiguous input, confirm for detailed input
        return {
          nextState: input.length < 15 ? "clarify" : "confirm",
          content: "让我想想该如何帮你研究这个问题...",
          messageType: "text",
        };
      }

      const { intent, topic } = intentResult.data;

      if (intent === "greeting") {
        return {
          nextState: "greeting",
          content: "你好！我是你的智能研究助手。有什么想研究的吗？",
          messageType: "text",
          contextUpdate: { intent: "greeting" },
        };
      }

      if (intent === "clarify") {
        const options = generateClarifyOptions(topic || input);
        return {
          nextState: "clarify",
          content: `${topic || input} 有很多研究方向，你想了解哪方面？`,
          messageType: "options",
          metadata: { options },
          contextUpdate: { intent: "clarify", topic: topic || input, options },
        };
      }

      if (intent === "confirm" || intent === "executing") {
        const planResult = await generatePlan(topic || input, history);
        const plan = planResult.ok
          ? planResult.data
          : planResult.partial!;

        return {
          nextState: intent === "executing" ? "executing" : "confirm",
          content: `好的，我将研究「${plan.topic}」，包括：\n${plan.objectives
            .map((o) => `- ${o}`)
            .join("\n")}\n\n预计耗时 ${plan.estimatedMinutes} 分钟。`,
          messageType: "confirm",
          metadata: { plan },
          contextUpdate: { intent, topic: topic || input, plan },
        };
      }

      return {
        nextState: "clarify",
        content: "能再详细说说你想研究什么吗？",
        messageType: "text",
      };
    }

    case "clarify": {
      // User typed free-form text during clarify - re-analyze
      return dispatchState({ ...conversation, state: "analyzing" }, input);
    }

    case "confirm": {
      // This should be reached when user clicks "调整方向"
      const options = conversation.context?.options || generateClarifyOptions(conversation.context?.topic || input);
      return {
        nextState: "clarify",
        content: "好的，让我们重新选择研究方向。",
        messageType: "options",
        metadata: { options },
        contextUpdate: { options },
      };
    }

    case "executing": {
      // Execute research tools
      const topic = conversation.context?.plan?.topic || conversation.context?.topic || "研究主题";
      const toolResults: ToolResult[] = [];

      // Hard caps from eng review
      const MAX_SEARCHES = 5;
      const MAX_SCRAPES = 3;

      // Search
      for (let i = 0; i < Math.min(MAX_SEARCHES, 2); i++) {
        const query = i === 0 ? topic : `${topic} 最新进展`;
        const result = await runTool("web_search", { query });
        toolResults.push(formatToolResult("web_search", query, result));
      }

      // Scrape top results if search succeeded
      const searchResults = toolResults.find((t) => t.tool === "web_search" && t.status === "success");
      const urls = extractUrls(searchResults?.data);
      for (let i = 0; i < Math.min(MAX_SCRAPES, urls.length, 2); i++) {
        const result = await runTool("web_scraper", { url: urls[i] });
        toolResults.push(formatToolResult("web_scraper", urls[i], result));
      }

      const reportResult = await synthesizeReport(topic, toolResults);
      const report = reportResult.ok ? reportResult.data : reportResult.partial!;

      return {
        nextState: "completed",
        content: report.summary,
        messageType: "report",
        metadata: { report, toolResults },
        contextUpdate: { toolResults, report },
      };
    }

    case "completed": {
      // New input after completion - start fresh analysis
      return dispatchState({ ...conversation, state: "analyzing" }, input);
    }

    case "greeting":
    default: {
      return dispatchState({ ...conversation, state: "analyzing" }, input);
    }
  }
}

function generateClarifyOptions(topic: string): ClarifyOption[] {
  return [
    { index: 0, title: `${topic} 的最新技术与突破`, description: `聚焦 ${topic} 近期的核心技术创新` },
    { index: 1, title: `${topic} 的市场表现与数据`, description: `分析 ${topic} 相关的市场规模、财报、趋势` },
    { index: 2, title: `${topic} 的竞争格局与对比`, description: `对比 ${topic} 领域的主要玩家和优劣势` },
    { index: 3, title: `${topic} 的政策监管与风险`, description: `梳理 ${topic} 相关的政策法规和潜在风险` },
  ];
}

function formatToolResult(
  tool: string,
  query: string,
  result: { ok: true; data: unknown } | { ok: false; error: string; partial?: unknown }
): ToolResult {
  if (result.ok) {
    return {
      tool,
      status: "success",
      query,
      data: result.data,
      finishedAt: Date.now(),
    };
  }
  return {
    tool,
    status: "failed",
    query,
    error: result.error,
    partial: result.partial,
    finishedAt: Date.now(),
  };
}

function extractUrls(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const arr = Array.isArray(data) ? data : (data as Record<string, unknown>).results;
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item): item is { url?: string; href?: string } => typeof item === "object" && item !== null)
    .map((item) => item.url || item.href)
    .filter((url): url is string => typeof url === "string");
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
