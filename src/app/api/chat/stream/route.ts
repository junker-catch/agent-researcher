import { NextRequest } from "next/server";
import { getConversation } from "@/lib/store/kv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("id");

  if (!conversationId) {
    return new Response("Missing conversation id", { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      send({ type: "connected", conversationId });

      // Poll conversation state and push updates
      let lastState = "";
      let lastMessageCount = 0;
      let checks = 0;
      const maxChecks = 300; // ~5 minutes at 1s interval

      const interval = setInterval(async () => {
        checks++;
        if (checks > maxChecks) {
          clearInterval(interval);
          send({ type: "timeout" });
          controller.close();
          return;
        }

        const conversation = await getConversation(conversationId);
        if (!conversation) {
          clearInterval(interval);
          send({ type: "error", error: "Conversation not found" });
          controller.close();
          return;
        }

        const currentState = conversation.state;
        const messages = conversation.messages;

        // Push state change
        if (currentState !== lastState) {
          send({ type: "state", state: currentState });
          lastState = currentState;
        }

        // Push new messages
        if (messages.length > lastMessageCount) {
          const newMessages = messages.slice(lastMessageCount);
          for (const msg of newMessages) {
            if (msg.role === "assistant") {
              send({ type: "message", message: msg });
            }
          }
          lastMessageCount = messages.length;
        }

        // Push tool execution status if available
        const toolResults = conversation.context?.toolResults;
        if (toolResults && toolResults.length > 0) {
          send({ type: "tools", tools: toolResults });
        }

        // End stream when completed or on error states
        if (currentState === "completed" || currentState === "greeting" || currentState === "clarify" || currentState === "confirm") {
          clearInterval(interval);
          send({ type: "done", state: currentState });
          controller.close();
        }
      }, 1000);

      // Cleanup on client disconnect
      req.signal.addEventListener("abort", () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
