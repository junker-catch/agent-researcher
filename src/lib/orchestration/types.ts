export type ConversationState =
  | "analyzing"
  | "greeting"
  | "clarify"
  | "confirm"
  | "executing"
  | "completed";

export type IntentType = "greeting" | "clarify" | "confirm" | "executing";

export interface Conversation {
  id: string;
  state: ConversationState;
  messages: Message[];
  context?: ResearchContext;
  createdAt: number;
  updatedAt: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  type?: MessageType;
  metadata?: Record<string, unknown>;
  createdAt: number;
}

export type MessageType =
  | "text"
  | "options"
  | "confirm"
  | "tool_status"
  | "report";

export interface ResearchContext {
  intent?: IntentType;
  topic?: string;
  options?: ClarifyOption[];
  selectedOption?: number;
  plan?: ResearchPlan;
  toolResults?: ToolResult[];
  report?: ResearchReport;
}

export interface ClarifyOption {
  index: number;
  title: string;
  description: string;
}

export interface ResearchPlan {
  topic: string;
  objectives: string[];
  estimatedMinutes: number;
  tools: string[];
}

export interface ToolResult {
  tool: string;
  status: "pending" | "running" | "success" | "failed";
  query?: string;
  message?: string;
  data?: unknown;
  error?: string;
  partial?: unknown;
  startedAt?: number;
  finishedAt?: number;
}

export interface ResearchReport {
  summary: string;
  findings: string[];
  dataSources: string[];
  process: string;
  followUpQuestions: string[];
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; partial?: T };
