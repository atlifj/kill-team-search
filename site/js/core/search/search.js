// Turns documents into records that can be searched, and searches them.
import { fold, parseQuery } from "./query.js";

const RANK = { "Updates and errata": -25, "Full page": -40 };

const toRecord = r => ({
  ...r,
  find: { title: fold(r.title), context: fold([r.of, r.docName, r.category].join(" ")), text: fold(r.text) },
});

function recordsOf(doc, local) {
  const about = { docId: doc.id, docName: doc.name, docType: doc.type, local };
  const entries = doc.entries.map(e => toRecord({ ...e, ...about }));
  const pages = (doc.pages || []).map((text, i) => toRecord({
    title: `${doc.name}, page ${i + 1}`, category: "Full page", page: i + 1, text, ...about, local: true, whole: true,
  }));
  return [...entries, ...pages];
}

// docs: public references; books: PDFs on this device (with text). A book replaces its reference.
export function buildRecords(docs, books) {
  const own = new Set(books.map(b => b.id));
  return [...books, ...docs.filter(d => !own.has(d.id))].flatMap(d => recordsOf(d, own.has(d.id)));
}

function titleScore(title, phrase) {
  if (title === phrase) return 60;
  if (title.startsWith(phrase)) return 30;
  if (title.includes(phrase)) return 20;
  const words = phrase.split(" ");
  return fold(title).split(/\s+/).filter(Boolean).every(w => words.includes(w)) ? 8 : 0;
}

function scoreOf(record, terms, phrase) {
  const { title, context, text } = record.find;
  const termScore = t => (t.test(title) ? 10 : t.test(context) ? 4 : t.test(text) ? 1 : 0);
  return (RANK[record.category] || 0) + (phrase && !record.whole ? titleScore(title, phrase) : 0)
    + terms.reduce((sum, t) => sum + termScore(t), 0);
}

export function search(records, { query = "", doc = "", category = "" }) {
  const { groups, not, terms } = parseQuery(query);
  if (!terms.length && !doc && !category) return [];
  const phrase = groups.every(g => g.length === 1) ? terms.map(t => t.text).join(" ") : "";
  const covered = new Set(), hits = [];
  for (const record of records) {
    if (doc && record.docId !== doc || category && record.category !== category) continue;
    if (record.whole && !terms.length) continue;
    const { title, context, text } = record.find;
    const has = t => t.test(title) || t.test(context) || t.test(text);
    if (!groups.every(g => g.some(has)) || not.some(has)) continue;
    if (!record.whole) covered.add(`${record.docId}|${record.page}`);
    hits.push({ record, score: scoreOf(record, terms, phrase) });
  }
  // A whole page is only useful when no single entry on it matched.
  return hits.filter(({ record }) => !record.whole || !covered.has(`${record.docId}|${record.page}`))
    .sort((a, b) => b.score - a.score).map(h => h.record);
}

export const inName = (record, query) =>
  parseQuery(query).groups.every(g => g.some(t => t.test(record.find.title) || t.test(record.find.context)));
