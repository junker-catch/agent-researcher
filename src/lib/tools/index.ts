import { webSearch } from "./web-search";
import { webScraper } from "./web-scraper";
import type { Result } from "../orchestration/types";

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

const tools: Record<
  string,
  (params: Record<string, unknown>) => Promise<Result<unknown>>
> = {
  web_search: webSearch,
  web_scraper: webScraper,
};

export async function runTool(
  name: string,
  params: Record<string, unknown>
): Promise<Result<unknown>> {
  const tool = tools[name];
  if (!tool) {
    return { ok: false, error: `Unknown tool: ${name}` };
  }
  try {
    return await tool(params);
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    return { ok: false, error: err };
  }
}

export function listTools(): ToolDefinition[] {
  return [
    {
      name: "web_search",
      description: "Search the web for information",
      parameters: { query: "string" },
    },
    {
      name: "web_scraper",
      description: "Scrape content from a web page",
      parameters: { url: "string" },
    },
  ];
}
