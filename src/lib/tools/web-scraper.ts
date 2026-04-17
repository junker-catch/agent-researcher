import type { Result } from "../orchestration/types";

export async function webScraper(
  params: Record<string, unknown>
): Promise<Result<unknown>> {
  const url = typeof params.url === "string" ? params.url : "";
  if (!url) {
    return { ok: false, error: "Missing url parameter" };
  }

  try {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) {
      return { ok: false, error: "FIRECRAWL_API_KEY not configured" };
    }

    const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
      }),
    });

    if (!response.ok) {
      return { ok: false, error: `Firecrawl API error: ${response.status}` };
    }

    const data = await response.json();
    return { ok: true, data };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    return { ok: false, error: err };
  }
}
