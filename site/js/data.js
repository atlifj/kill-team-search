// Shared data shapes and search. No browser APIs here, so it can be tested in Node.

// Public form of a document: names and page numbers only.
export const toReference = d => ({ id: d.id, name: d.name, type: d.type, ...(d.roster && { roster: d.roster }),
  entries: d.entries.map(({ title, category, page, of, extraEquipment }) => ({ title, category, page, ...(of && { of }), ...(extraEquipment && { extraEquipment }) })) });

export const words = query => fold(query).split(/\s+/).filter(Boolean);
// Ignores case, accents and quote style, so "tau" finds "T'au" and "dozr" finds "Dôzr".
export const fold = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f'’‘`]/g, "").toLowerCase();

// Search text works like on Google: words = all of them, + also joins words, "exact phrase", a | b = either, -word = without.
// | joins only the words right beside it. The + in "Lethal 5+" belongs to the word.
export function parseQuery(query) {
  const groups = [], not = []; let either = false;
  const add = (raw, exact, exclude) => {
    const text = fold(raw).trim().replace(/\s+/g, " "); if (!text) return;
    const pattern = (exact ? "(?<![\\p{L}\\p{N}])" : "") + raw.trim().split(/\s+/).map(escape).join("\\s+") + (exact ? "(?![\\p{L}\\p{N}])" : "");
    const term = { text, pattern, test: s => s.includes(text) };
    if (exact) { const whole = new RegExp(`(?<![\\p{L}\\p{N}])${text.split(" ").map(escape).join("\\s+")}(?![\\p{L}\\p{N}])`, "u"); term.test = s => whole.test(s); }
    if (exclude) not.push(term); else if (either && groups.length) groups.at(-1).push(term); else groups.push([term]);
    either = false;
  };
  for (const [token, minus, phrase] of String(query ?? "").replace(/[“”„«»]/g, '"').matchAll(/(-?)"([^"]*)"?|\||[^\s"|]+/g)) {
    if (phrase !== undefined) add(phrase, true, minus === "-");
    else if (token === "|" || token === "OR") either = true;
    else if (token !== "AND") for (const part of token.split(/(?<!\d)\+|\+(?=[\p{L}\p{N}])/u)) if (/^-./.test(part)) add(part.slice(1), false, true); else if (part !== "-") add(part, false, false);
  }
  return { groups, not, terms: groups.flat() };
}
const escape = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const inName = (r, query) => parseQuery(query).groups.every(g => g.some(t => t.test(r.find.title) || t.test(r.find.context)));

// docs: public references; books: PDFs on this device (with text).
export function buildRecords(docs, books) {
  const own = new Set(books.map(b => b.id)), records = [];
  const add = r => records.push({ ...r, find: { title: fold(r.title), context: fold([r.of, r.docName, r.category].join(" ")), text: fold(r.text) } });
  for (const d of [...books, ...docs.filter(d => !own.has(d.id))]) {
    for (const e of d.entries) add({ ...e, docId: d.id, docName: d.name, docType: d.type, local: own.has(d.id) });
    d.pages?.forEach((text, i) => add({ title: `${d.name}, page ${i + 1}`, category: "Full page", page: i + 1, text, docId: d.id, docName: d.name, docType: d.type, local: true, whole: true }));
  }
  return records;
}

const RANK = { "Updates and errata": -25, "Full page": -40 };
export function search(records, { query = "", doc = "", category = "" }) {
  const { groups, not, terms } = parseQuery(query), phrase = groups.every(g => g.length === 1) ? terms.map(t => t.text).join(" ") : "", plain = phrase.split(" "), hits = [];
  if (!terms.length && !doc && !category) return [];
  const covered = new Set();
  for (const r of records) {
    if (doc && r.docId !== doc || category && r.category !== category) continue;
    if (r.whole && !terms.length) continue;
    const { title, context, text } = r.find;
    const has = t => t.test(title) || t.test(context) || t.test(text);
    if (!groups.every(g => g.some(has)) || not.some(has)) continue;
    let score = RANK[r.category] || 0;
    if (phrase && !r.whole) {
      if (title === phrase) score += 60; else if (title.startsWith(phrase)) score += 30; else if (title.includes(phrase)) score += 20;
      else if (words(title).every(t => plain.includes(t))) score += 8;
    }
    for (const t of terms) score += t.test(title) ? 10 : t.test(context) ? 4 : t.test(text) ? 1 : 0;
    if (!r.whole) covered.add(r.docId + "|" + r.page);
    hits.push({ record: r, score });
  }
  // A whole page is only useful when no single entry on it matched.
  return hits.filter(h => !h.record.whole || !covered.has(h.record.docId + "|" + h.record.page))
    .sort((a, b) => b.score - a.score).map(h => h.record);
}

// Splits text into [plain, match, plain, match, ...] for highlighting.
export function splitMatches(text, query) {
  const { terms } = parseQuery(query);
  return terms.length ? String(text ?? "").split(new RegExp(`(${terms.map(t => t.pattern).join("|")})`, "giu")) : [String(text ?? "")];
}

export function snippet(text, query, length = 420) {
  if (text.length <= length) return text;
  const low = text.toLowerCase(), at = Math.min(...parseQuery(query).terms.map(t => low.search(new RegExp(t.pattern, "iu"))).filter(i => i >= 0), text.length);
  const from = at === text.length || at < length * 0.7 ? 0 : text.lastIndexOf(" ", at - 80) + 1;
  return (from ? "…" : "") + text.slice(from, from + length).trimEnd() + (from + length < text.length ? "…" : "");
}

// Files in a folder that are not saved yet, or have changed. The newest file wins when two are the same document.
export function pickNew(files, books) {
  const newest = new Map();
  for (const f of files) if (!newest.has(f.id) || (f.modified || 0) > (newest.get(f.id).modified || 0)) newest.set(f.id, f);
  return [...newest.values()].filter(f => { const have = books.find(b => b.id === f.id || b.file && b.file === f.name); return !have || have.size && have.size !== f.size; });
}
