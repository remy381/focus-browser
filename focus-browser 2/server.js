require("dotenv").config();

const express = require("express");
const path = require("path");
const net = require("net");
const { searchWeb } = require("./services/webSearch");
const { searchResearch } = require("./services/researchSearch");
const { extractArticle } = require("./services/reader");

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";

app.disable("x-powered-by");
if (isProduction) app.set("trust proxy", 1);
app.use(express.json({ limit: "20kb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

// Small in-memory limits protect the public demo endpoint from accidental abuse.
const requestLog = new Map();
function rateLimit(maxRequests, windowMs) {
  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const record = requestLog.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + windowMs;
    }
    record.count += 1;
    requestLog.set(key, record);
    if (requestLog.size > 10000) {
      for (const [ip, item] of requestLog) if (now > item.resetAt) requestLog.delete(ip);
    }
    if (record.count > maxRequests) {
      return res.status(429).json({ error: "Zu viele Anfragen. Bitte warte kurz und versuche es erneut." });
    }
    next();
  };
}

// Short-lived server cache avoids repeated API calls for identical searches.
const cache = new Map();
const CACHE_TTL = 10 * 60 * 1000;
function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}
function setCache(key, value) {
  if (cache.size > 150) cache.delete(cache.keys().next().value);
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL });
}

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    searchConfigured: Boolean(process.env.TAVILY_API_KEY),
    researchAvailable: true,
    version: "1.1.0"
  });
});

app.post("/api/search", rateLimit(30, 15 * 60 * 1000), async (req, res) => {
  try {
    const query = typeof req.body?.query === "string" ? req.body.query.trim() : "";
    const mode = req.body?.mode;
    const limit = Math.min(12, Math.max(3, Number(req.body?.limit) || 8));

    if (!query || query.length > 240) {
      return res.status(400).json({ error: "Bitte gib einen Suchbegriff mit maximal 240 Zeichen ein." });
    }
    if (!["normal", "shopping", "research", "focus"].includes(mode)) {
      return res.status(400).json({ error: "Unbekannter Suchmodus." });
    }

    const cacheKey = `${mode}:${limit}:${query.toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json({ ...cached, cached: true });

    let results;
    let note = "";
    if (mode === "research") {
      results = await searchResearch(query, limit);
      if (!results.length) note = "Keine passenden Publikationsdaten gefunden.";
    } else {
      if (!process.env.TAVILY_API_KEY) {
        return res.status(503).json({ error: "Die Websuche ist noch nicht eingerichtet. Hinterlege TAVILY_API_KEY in den Umgebungsvariablen deines Hostings." });
      }
      let searchQuery = query;
      if (mode === "shopping") searchQuery = `${query} Produkt kaufen Preis Händler Deutschland`;
      results = await searchWeb(searchQuery, mode, limit);
      if (mode === "shopping") {
        note = "Shopping durchsucht Produktseiten und Händlerangebote. Preise und Verfügbarkeit werden nicht geraten; bitte auf der Händlerseite prüfen.";
      } else if (mode === "focus") {
        note = "Öffne einen Treffer im Focus-Reader, um den lesbaren Artikeltext abzurufen. Der Abruf verbraucht zusätzliche API-Credits.";
      }
    }

    const payload = { query, mode, count: results.length, results, note };
    setCache(cacheKey, payload);
    res.json(payload);
  } catch (error) {
    console.error("Search error:", error.message);
    res.status(502).json({ error: error.publicMessage || "Die Suche ist gerade nicht verfügbar. Bitte versuche es später erneut." });
  }
});

function isPublicHttpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (net.isIP(host)) {
      // Do not allow private, loopback, link-local or reserved IPv4/IPv6 targets.
      if (host.includes(":")) return false;
      const parts = host.split(".").map(Number);
      if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0 || parts[0] >= 224) return false;
      if (parts[0] === 169 && parts[1] === 254) return false;
      if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return false;
      if (parts[0] === 192 && parts[1] === 168) return false;
    }
    return true;
  } catch {
    return false;
  }
}

app.post("/api/extract", rateLimit(12, 15 * 60 * 1000), async (req, res) => {
  try {
    const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    if (!isPublicHttpsUrl(url)) {
      return res.status(400).json({ error: "Bitte wähle eine gültige öffentliche HTTPS-Webseite." });
    }
    if (!process.env.TAVILY_API_KEY) {
      return res.status(503).json({ error: "Der Focus-Reader ist noch nicht eingerichtet. Der Server benötigt einen Tavily-API-Key." });
    }
    const cached = getCache(`extract:${url}`);
    if (cached) return res.json({ ...cached, cached: true });
    const article = await extractArticle(url);
    setCache(`extract:${url}`, article);
    res.json(article);
  } catch (error) {
    console.error("Reader error:", error.message);
    res.status(502).json({ error: error.publicMessage || "Der Artikel konnte nicht extrahiert werden. Öffne bitte die Originalquelle." });
  }
});

app.use(express.static(path.join(__dirname, "public"), {
  etag: true,
  maxAge: isProduction ? "1h" : 0
}));
app.get(/.*/, (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => {
  console.log(`Focus Browser läuft auf Port ${PORT}`);
  if (!process.env.TAVILY_API_KEY) console.warn("Hinweis: TAVILY_API_KEY fehlt. Research funktioniert, Websuche/Shopping/Focus benötigen den Schlüssel.");
});
