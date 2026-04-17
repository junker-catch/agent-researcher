import { NextRequest, NextResponse } from "next/server";
import { getConversation, setConversation } from "@/lib/store/kv";
import { createConversation, processUserInput } from "@/lib/orchestration/state-machine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Rate limit: simple in-memory tracker (per IP)
const requestCounts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = requestCounts.get(ip);
  if (!record || now > record.resetAt) {
    requestCounts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (record.count >= RATE_LIMIT) {
    return false;
  }
  record.count++;
  return true;
}

export async function POST(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const { conversationId, message, payload } = body;

    if (!conversationId || typeof message !== "string") {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    let conversation = await getConversation(conversationId);
    if (!conversation) {
      conversation = await createConversation(conversationId);
      await setConversation(conversationId, conversation);
    }

    const result = await processUserInput(conversation, message, payload);

    return NextResponse.json({
      conversation: result.conversation,
      message: result.assistantMessage,
    });
  } catch (e) {
    console.error("Chat API error:", e);
    const err = e instanceof Error ? e.message : "Internal error";
    return NextResponse.json({ error: err }, { status: 500 });
  }
}
