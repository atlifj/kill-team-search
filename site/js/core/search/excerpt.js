// The parts of a text that a search matched.
import { parseQuery } from "./query.js";

// Splits text into [plain, match, plain, match, ...] for highlighting.
export function splitMatches(text, query) {
  const { terms } = parseQuery(query), all = String(text ?? "");
  return terms.length ? all.split(new RegExp(`(${terms.map(t => t.pattern).join("|")})`, "giu")) : [all];
}

export function snippet(text, query, length = 420) {
  if (text.length <= length) return text;
  const places = parseQuery(query).terms.map(t => text.search(new RegExp(t.pattern, "iu"))).filter(i => i >= 0);
  const at = Math.min(...places, text.length);
  const from = at === text.length || at < length * 0.7 ? 0 : text.lastIndexOf(" ", at - 80) + 1;
  const cut = text.slice(from, from + length).trimEnd();
  return (from ? "…" : "") + cut + (from + length < text.length ? "…" : "");
}
