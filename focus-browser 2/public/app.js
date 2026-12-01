const KEY = "focus-browser-v1";
const defaults = {
  bookmarks: [
    { title: "Wikipedia", url: "https://de.wikipedia.org" },
    { title: "OpenStreetMap", url: "https://www.openstreetmap.org" }
  ],
  blocked: [],
  focus: false,
  limit: 8,
  mode: "normal"
};
let state = loadState();
let lastQuery = "";
let activeSearch = 0;
const $ = id => document.getElementById(id);

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || "{}");
    const data = stored && typeof stored === "object" ? stored : {};
    return { ...defaults, ...data, bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks : defaults.bookmarks, blocked: Array.isArray(data.blocked) ? data.blocked : [] };
  } catch { return { ...defaults }; }
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  renderAll();
}
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2400);
}
function cleanDomain(value) {
  return value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
}
function isBlocked(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return state.blocked.some(domain => host === domain || host.endsWith(`.${domain}`));
  } catch { return false; }
}
function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}
function navigate(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === `page-${page}`));
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.pageLink === page));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-page-link]").forEach(el => el.addEventListener("click", e => {
  e.preventDefault();
  navigate(el.dataset.pageLink);
}));
$("settings-shortcut").addEventListener("click", () => navigate("settings"));

function setMode(mode, rerun = true) {
  if (!["normal", "shopping", "research", "focus"].includes(mode)) return;
  state.mode = mode;
  localStorage.setItem(KEY, JSON.stringify(state));
  document.querySelectorAll("[data-mode]").forEach(button => button.classList.toggle("active", button.dataset.mode === mode));
  const placeholders = {
    normal: "Suchbegriff eingeben ...",
    shopping: "Produkt oder Kategorie suchen ...",
    research: "Studie oder Forschungsthema suchen ...",
    focus: "Thema oder Artikel suchen ..."
  };
  $("home-query").placeholder = placeholders[mode];
  $("results-query").placeholder = placeholders[mode];
  if (rerun && lastQuery) search(lastQuery);
}
document.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
function bookmarkTile(item) {
  const a = document.createElement("a");
  a.className = "bookmark-tile";
  a.href = item.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  const symbol = createElement("span", "bookmark-symbol", (item.title || "?").slice(0, 1).toUpperCase());
  const copy = document.createElement("span");
  const strong = createElement("strong", "", item.title);
  const small = createElement("small", "");
  try { small.textContent = new URL(item.url).hostname; } catch { small.textContent = item.url; }
  copy.append(strong, small);
  a.append(symbol, copy);
  return a;
}
function renderBookmarks() {
  const visible = state.bookmarks.filter(b => !isBlocked(b.url));
  $("home-bookmarks").replaceChildren();
  visible.slice(0, 4).forEach(b => $("home-bookmarks").append(bookmarkTile(b)));
  if (!visible.length) $("home-bookmarks").append(createElement("div", "empty-state", "Noch keine Favoriten. Füge deine wichtigsten Websites hinzu."));

  $("all-bookmarks").replaceChildren();
  if (!visible.length) {
    $("all-bookmarks").append(createElement("div", "empty-state", "Keine Favoriten vorhanden."));
    return;
  }
  state.bookmarks.forEach((bookmark, index) => {
    if (isBlocked(bookmark.url)) return;
    const row = createElement("div", "bookmark-row");
    const a = document.createElement("a");
    a.href = bookmark.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = bookmark.title;
    const small = createElement("small", "");
    try { small.textContent = new URL(bookmark.url).hostname; } catch { small.textContent = bookmark.url; }
    a.append(small);
    const del = createElement("button", "remove-button", "×");
    del.setAttribute("aria-label", "Favorit entfernen");
    del.onclick = () => { state.bookmarks.splice(index, 1); save(); toast("Favorit entfernt"); };
    row.append(a, del);
    $("all-bookmarks").append(row);
  });
}
function renderBlocked() {
  const box = $("blocked-list");
  box.replaceChildren();
  if (!state.blocked.length) {
    box.append(createElement("span", "help-text", "Noch keine Domains blockiert."));
    return;
  }
  state.blocked.forEach((domain, index) => {
    const tag = createElement("span", "tag", domain);
    const button = createElement("button", "", "×");
    button.setAttribute("aria-label", `${domain} entfernen`);
    button.onclick = () => { state.blocked.splice(index, 1); save(); };
    tag.append(button);
    box.append(tag);
  });
}
function renderFocus() {
  const on = state.focus;
  $("focus-indicator").classList.toggle("on", on);
  $("focus-indicator").title = on ? "Fokusmodus aktiv" : "Fokusmodus aus";
  $("focus-page-dot").classList.toggle("on", on);
  $("focus-state-text").textContent = on ? "Fokusmodus ist aktiv" : "Fokusmodus ist aus";
  $("focus-page-toggle").textContent = on ? "Deaktivieren" : "Aktivieren";
  $("home-focus-toggle").textContent = on ? "Fokus aktiv" : "Fokus aktivieren";
}
function renderAll() {
  renderBookmarks();
  renderBlocked();
  renderFocus();
  $("result-limit").value = String(state.limit);
}
function toggleFocus() {
  state.focus = !state.focus;
  save();
  toast(state.focus ? "Fokusmodus aktiviert" : "Fokusmodus deaktiviert");
}
$("home-focus-toggle").onclick = toggleFocus;
$("focus-page-toggle").onclick = toggleFocus;

function addBookmark(item) {
  const url = safeHttpUrl(item.url);
  if (!url) return toast("Ungültige Quellenadresse");
  if (state.bookmarks.some(bookmark => bookmark.url === url)) return toast("Bereits gespeichert");
  state.bookmarks.push({ title: item.title || new URL(url).hostname, url });
  save();
  toast("Favorit gespeichert");
}
function makeLink(url, label) {
  const safeUrl = safeHttpUrl(url);
  if (!safeUrl) return null;
  const link = createElement("a", "", label);
  link.href = safeUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

async function openReader(item, button) {
  const dialog = $("reader-dialog");
  $("reader-title").textContent = item.title || "Artikel";
  $("reader-source").textContent = "Artikelinhalt wird geladen ...";
  $("reader-body").textContent = "Einen Moment ...";
  $("reader-original").href = item.url;
  button.disabled = true;
  button.textContent = "Wird geladen ...";
  if (!dialog.open) dialog.showModal();
  try {
    const response = await fetch("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: item.url })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Artikel konnte nicht geladen werden.");
    $("reader-title").textContent = data.title || item.title || "Artikel";
    $("reader-source").textContent = new URL(data.url || item.url).hostname;
    $("reader-body").textContent = data.content || "Kein lesbarer Text verfügbar.";
    if (data.truncated) $("reader-body").textContent += "\n\n[Der angezeigte Artikeltext wurde für die Darstellung gekürzt.]";
  } catch (error) {
    $("reader-source").textContent = item.domain || "Originalquelle";
    $("reader-body").textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Im Reader lesen";
  }
}
$("reader-close").addEventListener("click", () => $("reader-dialog").close());
$("reader-dialog").addEventListener("click", event => {
  if (event.target === $("reader-dialog")) $("reader-dialog").close();
});

function renderResults(items, mode, note) {
  const list = $("results-list");
  list.replaceChildren();
  const visible = (items || []).filter(item => !item.url || !isBlocked(item.url));
  if (note) list.append(createElement("p", "result-note", note));
  if (!visible.length) {
    list.append(createElement("div", "empty-state", "Keine passenden Ergebnisse gefunden. Versuche einen anderen Suchbegriff."));
    return;
  }

  visible.forEach(item => {
    const article = createElement("article", "result-card");
    const source = createElement("div", "result-source");
    source.append(createElement("span", "", item.source || item.domain || (mode === "research" ? "FORSCHUNG" : "WEB")));
    if (mode === "research" && item.openAccess === true) source.append(createElement("span", "result-badge", "OPEN ACCESS"));
    if (mode === "shopping") source.append(createElement("span", "result-badge", "PRODUKTSEITE"));
    article.append(source);
    article.append(createElement("h3", "", item.title || "Ohne Titel"));

    if (mode === "research") {
      const meta = createElement("div", "result-meta-row");
      if (item.year) meta.append(createElement("span", "", String(item.year)));
      if (item.journal) meta.append(createElement("span", "", item.journal));
      if (item.publicationType) meta.append(createElement("span", "", item.publicationType));
      if (item.citations !== null && item.citations !== undefined) meta.append(createElement("span", "", `${item.citations} Zitationen`));
      article.append(meta);
      if (item.authors?.length) article.append(createElement("p", "", item.authors.join(", ")));
      if (item.doi) article.append(createElement("p", "result-note", `DOI: ${item.doi}`));
      if (item.openAccess === false) article.append(createElement("p", "result-note", "Open Access nicht bestätigt. Der Volltext kann kostenpflichtig sein."));
    } else {
      if (item.description) article.append(createElement("p", "", item.description));
      const meta = createElement("div", "result-meta-row");
      if (item.domain) meta.append(createElement("span", "", item.domain));
      if (item.publishedDate) meta.append(createElement("span", "", item.publishedDate));
      if (mode === "shopping") meta.append(createElement("span", "", item.price ? item.price : "Preis auf Händlerseite prüfen"));
      if (meta.childNodes.length) article.append(meta);
    }

    const actions = createElement("div", "result-actions");
    const open = makeLink(item.url, mode === "research" ? "Publikation öffnen ↗" : "Quelle öffnen ↗");
    if (open) actions.append(open);
    const save = createElement("button", "", "Als Favorit speichern +");
    save.type = "button";
    save.addEventListener("click", () => addBookmark(item));
    actions.append(save);
    if (mode === "focus" && item.url) {
      const reader = createElement("button", "reader-button", "Im Reader lesen");
      reader.type = "button";
      reader.addEventListener("click", () => openReader(item, reader));
      actions.append(reader);
    }
    article.append(actions);
    list.append(article);
  });
}

async function search(query) {
  query = query.trim();
  if (!query) return;
  lastQuery = query;
  $("home-query").value = query;
  $("results-query").value = query;
  $("result-meta").textContent = "Suche läuft ...";
  $("results-list").replaceChildren(createElement("div", "empty-state", "Einen Moment ..."));
  navigate("search");
  const requestId = ++activeSearch;
  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, mode: state.mode, limit: state.limit })
    });
    const data = await response.json();
    if (requestId !== activeSearch) return;
    if (!response.ok) throw new Error(data.error || "Suche fehlgeschlagen.");
    renderResults(data.results, state.mode, data.note);
    $("result-meta").textContent = `${data.count} Ergebnisse für „${query}“ · ${modeLabel(state.mode)}${data.cached ? " · zwischengespeichert" : ""}`;
  } catch (error) {
    if (requestId !== activeSearch) return;
    $("result-meta").textContent = "Suche nicht verfügbar";
    $("results-list").replaceChildren(createElement("div", "empty-state", error.message || "Die Suchquelle ist gerade nicht erreichbar. Bitte später erneut versuchen."));
  }
}
function modeLabel(mode) {
  return ({ normal: "Websuche", shopping: "Shopping", research: "Research", focus: "Focus" })[mode] || "Suche";
}

$("home-search").addEventListener("submit", event => { event.preventDefault(); search($("home-query").value); });
$("results-search").addEventListener("submit", event => { event.preventDefault(); search($("results-query").value); });
document.querySelectorAll("[data-query]").forEach(button => button.addEventListener("click", () => {
  $("home-query").value = button.dataset.query;
  search(button.dataset.query);
}));

$("bookmark-form").addEventListener("submit", event => {
  event.preventDefault();
  const title = $("bookmark-title").value.trim();
  const url = safeHttpUrl($("bookmark-url").value.trim());
  if (!url) return toast("Bitte eine gültige http(s)-Adresse eingeben");
  if (state.bookmarks.some(bookmark => bookmark.url === url)) return toast("Website bereits gespeichert");
  state.bookmarks.push({ title, url });
  save();
  event.target.reset();
  toast("Favorit hinzugefügt");
});
$("blocked-form").addEventListener("submit", event => {
  event.preventDefault();
  const domain = cleanDomain($("blocked-domain").value);
  if (!domain || !domain.includes(".") || /[^a-z0-9.-]/.test(domain)) return toast("Bitte eine gültige Domain eingeben");
  if (!state.blocked.includes(domain)) state.blocked.push(domain);
  $("blocked-domain").value = "";
  save();
  toast("Domain hinzugefügt");
});
$("result-limit").addEventListener("change", event => {
  state.limit = Number(event.target.value);
  save();
  if (lastQuery) search(lastQuery);
  toast("Suchumfang aktualisiert");
});
$("reset-data").addEventListener("click", () => {
  if (confirm("Alle Favoriten, Filter und Einstellungen wirklich löschen?")) {
    localStorage.removeItem(KEY);
    state = { ...defaults, bookmarks: [...defaults.bookmarks], blocked: [] };
    save();
    setMode("normal", false);
    toast("Lokale Daten zurückgesetzt");
  }
});

const now = new Date();
$("today-label").textContent = now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
setMode(state.mode || "normal", false);
renderAll();
