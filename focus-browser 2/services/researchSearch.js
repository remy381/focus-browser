async function searchOpenAlex(query, limit) {
  const url = new URL("https://api.openalex.org/works");
  url.searchParams.set("search", query);
  url.searchParams.set("per_page", String(Math.min(limit, 12)));
  url.searchParams.set("sort", "relevance_score:desc");
  url.searchParams.set("select", "id,doi,title,publication_year,authorships,cited_by_count,open_access,primary_location,type");
  if (process.env.OPENALEX_API_KEY) url.searchParams.set("api_key", process.env.OPENALEX_API_KEY);

  const response = await fetch(url, {
    headers: { "Accept": "application/json", "User-Agent": "FocusBrowser/1.1 (personal research search)" },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`OpenAlex Fehler ${response.status}`);
  const data = await response.json();

  return (data.results || []).map(item => ({
    source: "OpenAlex",
    title: item.title || "Ohne Titel",
    authors: (item.authorships || []).slice(0, 5).map(a => a.author?.display_name).filter(Boolean),
    year: item.publication_year || null,
    doi: item.doi || null,
    url: item.doi || item.primary_location?.landing_page_url || item.id || "",
    citations: Number.isFinite(item.cited_by_count) ? item.cited_by_count : null,
    openAccess: typeof item.open_access?.is_oa === "boolean" ? item.open_access.is_oa : null,
    publicationType: item.type || "Publikation"
  }));
}

async function searchCrossref(query, limit) {
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", query);
  url.searchParams.set("rows", String(Math.min(limit, 12)));
  url.searchParams.set("select", "DOI,title,author,published-print,published-online,URL,type,container-title");
  if (process.env.CROSSREF_MAILTO) url.searchParams.set("mailto", process.env.CROSSREF_MAILTO);

  const response = await fetch(url, {
    headers: { "Accept": "application/json", "User-Agent": "FocusBrowser/1.1 (personal research search)" },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`Crossref Fehler ${response.status}`);
  const data = await response.json();

  return (data.message?.items || []).map(item => {
    const date = item["published-print"] || item["published-online"] || item.created;
    return {
      source: "Crossref",
      title: item.title?.[0] || "Ohne Titel",
      authors: (item.author || []).slice(0, 5).map(a => [a.given, a.family].filter(Boolean).join(" ")),
      year: date?.["date-parts"]?.[0]?.[0] || null,
      doi: item.DOI || null,
      url: item.URL || (item.DOI ? `https://doi.org/${item.DOI}` : ""),
      citations: null,
      openAccess: null,
      publicationType: item.type || "Publikation",
      journal: item["container-title"]?.[0] || null
    };
  });
}

async function searchResearch(query, limit = 8) {
  const settled = await Promise.allSettled([
    searchOpenAlex(query, limit),
    searchCrossref(query, limit)
  ]);
  const results = [];
  const errors = [];
  for (const result of settled) {
    if (result.status === "fulfilled") results.push(...result.value);
    else errors.push(result.reason?.message || "Datenquelle nicht erreichbar");
  }
  if (!results.length) {
    const error = new Error(errors.join("; ") || "Keine Forschungsdaten gefunden.");
    error.publicMessage = "Die wissenschaftlichen Datenquellen sind gerade nicht erreichbar. Bitte versuche es später erneut.";
    throw error;
  }

  const unique = new Map();
  for (const item of results) {
    const normalizedDoi = item.doi ? item.doi.toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, "").replace(/^doi:/, "").trim() : "";
    const key = normalizedDoi || `${item.title.toLowerCase().replace(/\s+/g, " ")}:${item.year || ""}`;
    const existing = unique.get(key);
    if (!existing) {
      unique.set(key, item);
      continue;
    }
    existing.source = existing.source.includes(item.source) ? existing.source : `${existing.source} + ${item.source}`;
    if ((!existing.authors || !existing.authors.length) && item.authors?.length) existing.authors = item.authors;
    if (!existing.citations && item.citations !== null) existing.citations = item.citations;
    if (existing.openAccess === null && item.openAccess !== null) existing.openAccess = item.openAccess;
    if (!existing.url) existing.url = item.url;
    if (!existing.journal && item.journal) existing.journal = item.journal;
  }
  return [...unique.values()].slice(0, limit);
}

module.exports = { searchResearch };
