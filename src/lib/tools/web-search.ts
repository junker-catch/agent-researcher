import type { Result } from "../orchestration/types";

export async function webSearch(
  params: Record<string, unknown>
): Promise<Result<unknown>> {
  const query = typeof params.query === "string" ? params.query : "";
  if (!query) {
    return { ok: false, error: "Missing query parameter" };
  }

  try {
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey) {
      return { ok: false, error: "TAVILY_API_KEY not configured" };
    }

    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "basic",
        max_results: 5,
        include_answer: false,
      }),
    });

    if (!response.ok) {
      return { ok: false, error: `Tavily API error: ${response.status}` };
    }

    const data = await response.json();
    return { ok: true, data };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    return { ok: false, error: err };
  }
}
