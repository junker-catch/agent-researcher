"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Conversation, Message } from "@/lib/orchestration/types";
import { ChatMessage } from "@/components/chat/ChatMessage";

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function Home() {
  const [conversationId] = useState(() => generateId());
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "你好！我是你的智能研究助手。有什么想研究的吗？",
      type: "text",
      createdAt: Date.now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [state, setState] = useState<string>("greeting");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // SSE connection for real-time updates
  useEffect(() => {
    if (state !== "executing") return;

    const eventSource = new EventSource(`/api/chat/stream?id=${conversationId}`);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "state") {
          setState(data.state);
        } else if (data.type === "message") {
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === data.message.id);
            if (exists) return prev;
            return [...prev, data.message];
          });
        } else if (data.type === "tools") {
          // Inject tool status message if not already present
          setMessages((prev) => {
            const hasToolMsg = prev.some(
              (m) => m.role === "assistant" && m.type === "tool_status"
            );
            if (hasToolMsg) {
              return prev.map((m) =>
                m.type === "tool_status"
                  ? { ...m, metadata: { tools: data.tools } }
                  : m
              );
            }
            return [
              ...prev,
              {
                id: generateId(),
                role: "assistant",
                content: "正在执行研究...",
                type: "tool_status",
                metadata: { tools: data.tools },
                createdAt: Date.now(),
              },
            ];
          });
        } else if (data.type === "done" || data.type === "timeout") {
          eventSource.close();
          setIsLoading(false);
        }
      } catch (e) {
        console.error("SSE parse error:", e);
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
      setIsLoading(false);
    };

    return () => {
      eventSource.close();
    };
  }, [state, conversationId]);

  const sendMessage = async (
    text: string,
    payload?: { optionIndex?: number; confirm?: boolean }
  ) => {
    if (!text.trim() && payload === undefined) return;

    const userMsg: Message = {
      id: generateId(),
      role: "user",
      content: text,
      createdAt: Date.now(),
    };

    if (!payload) {
      setMessages((prev) => [...prev, userMsg]);
    }
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          message: text || (payload?.confirm ? "确认" : "调整方向"),
          payload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "请求失败");
      }

      const conv: Conversation = data.conversation;
      const assistantMsg: Message = data.message;

      setState(conv.state);
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === assistantMsg.id);
        if (exists) return prev;
        return [...prev, assistantMsg];
      });

      if (conv.state !== "executing") {
        setIsLoading(false);
      }
    } catch (e) {
      const err = e instanceof Error ? e.message : "请求失败";
      setMessages((prev) => [
        ...prev,
        {
          id: generateId(),
          role: "assistant",
          content: `抱歉，出了点问题：${err}`,
          type: "text",
          createdAt: Date.now(),
        },
      ]);
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="flex h-screen flex-col bg-zinc-50">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-zinc-900" />
          <h1 className="text-sm font-semibold text-zinc-900">Agent Research</h1>
        </div>
        <div className="text-xs text-zinc-400">{state}</div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-2xl space-y-5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                onOptionSelect={(index) => {
                  const options = msg.metadata?.options as Array<{ index: number; title: string }> | undefined;
                  const optionTitle = options?.find((o) => o.index === index)?.title || "自定义方向";
                  sendMessage(optionTitle, { optionIndex: index });
                }}
                onConfirm={() => sendMessage("确认开始", { confirm: true })}
                onAdjust={() => sendMessage("调整方向", { confirm: false })}
              />
            ))}
          </AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="flex items-center gap-1.5 rounded-2xl bg-white px-4 py-3 text-zinc-400 shadow-sm border border-zinc-100">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" />
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-zinc-200 bg-white px-4 py-4">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-2xl items-end gap-2 rounded-2xl border border-zinc-200 bg-white p-2 shadow-sm focus-within:border-zinc-400"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="输入你想研究的话题..."
            rows={1}
            className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white transition-colors hover:bg-zinc-800 disabled:bg-zinc-300"
          >
            ↑
          </button>
        </form>
        <p className="mx-auto max-w-2xl pt-2 text-center text-[10px] text-zinc-400">
          Agent Research 可能会生成不准确的信息，请核实重要信息。
        </p>
      </div>
    </div>
  );
}
