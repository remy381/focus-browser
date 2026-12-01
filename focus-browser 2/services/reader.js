const { tavilyRequest } = require("./webSearch");

async function extractArticle(url) {
  const data = await tavilyRequest("extract", {
    urls: [url],
    extract_depth: "basic",
    format: "text",
    timeout: 25
  });
  const result = (data.results || []).find(item => item.url === url) || data.results?.[0];
  const content = (result?.raw_content || "").trim();
  if (!content) {
    const error = new Error("No readable article content returned.");
    error.publicMessage = "Für diese Seite konnte kein lesbarer Artikeltext abgerufen werden. Öffne die Originalquelle direkt.";
    throw error;
  }
  return {
    title: titleFromContent(content) || domainFromUrl(url),
    url,
    content: content.slice(0, 26000),
    truncated: content.length > 26000
  };
}

function titleFromContent(content) {
  const first = content.split(/\r?\n/).map(line => line.trim()).find(line => line.length > 5 && line.length < 180);
  return first ? first.replace(/^#+\s*/, "").replace(/^\*+|\*+$/g, "") : "";
}
function domainFromUrl(value) {
  try { return new URL(value).hostname; } catch { return "Artikel"; }
}

module.exports = { extractArticle };
