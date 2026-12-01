async function tavilyRequest(endpoint, payload) {
  const response = await fetch(`https://api.tavily.com/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ ...payload, api_key: process.env.TAVILY_API_KEY }),
    signal: AbortSignal.timeout(35000)
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    const error = new Error(`Tavily API Fehler (${response.status}): ${body.slice(0, 250)}`);
    if (response.status === 401 || response.status === 403) error.publicMessage = "Der Suchdienst hat den API-Schlüssel abgelehnt. Bitte prüfe TAVILY_API_KEY in den Hosting-Einstellungen.";
    else if (response.status === 429) error.publicMessage = "Das kostenlose Suchkontingent oder das Anfragelimit ist erreicht. Bitte später erneut versuchen.";
    throw error;
  }
  return response.json();
}

async function searchWeb(query, mode, limit = 8) {
  const data = await tavilyRequest("search", {
    query,
    search_depth: "basic",
    topic: "general",
    max_results: Math.min(12, Math.max(3, limit)),
    include_answer: false,
    include_raw_content: false,
    include_favicon: true,
    country: "Germany"
  });

  return (data.results || []).map(item => ({
    type: mode === "shopping" ? "product" : mode === "focus" ? "article" : "website",
    title: item.title || "Ohne Titel",
    url: item.url || "",
    description: item.content || "",
    domain: safeDomain(item.url),
    favicon: safeHttpsUrl(item.favicon),
    publishedDate: item.published_date || null,
    score: typeof item.score === "number" ? item.score : null,
    price: null,
    rawContentAvailable: mode === "focus"
  }));
}

function safeDomain(value) {
  try { return new URL(value).hostname.replace(/^www\./, ""); }
  catch { return "Webquelle"; }
}
function safeHttpsUrl(value) {
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : null; }
  catch { return null; }
}

module.exports = { searchWeb, tavilyRequest };
