// Search text works like on Google: words = all of them, + also joins words, "exact phrase",
// a | b = either, -word = without. | joins only the words right beside it.
// The + in "Lethal 5+" belongs to the word.

// Ignores case, accents and quote style, so "tau" finds "T'au" and "dozr" finds "Dôzr".
export const fold = s =>
  String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f'’‘`]/g, "").toLowerCase();

const TOKEN = /(-?)"([^"]*)"?|\||[^\s"|]+/g;
const PLUS_BETWEEN_WORDS = /(?<!\d)\+|\+(?=[\p{L}\p{N}])/u;

const escape = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const phrasePattern = text => text.split(/\s+/).map(escape).join("\\s+");
const wholeWords = pattern => `(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`;

// pattern finds the term in printed text, test() in folded text.
function makeTerm(raw, exact) {
  const text = fold(raw).trim().replace(/\s+/g, " ");
  if (!text) return null;
  const pattern = phrasePattern(raw.trim());
  if (!exact) return { text, pattern, test: s => s.includes(text) };
  const whole = new RegExp(wholeWords(phrasePattern(text)), "u");
  return { text, pattern: wholeWords(pattern), test: s => whole.test(s) };
}

// Splits "a+b" into parts: [{ raw, exact, exclude }]
function partsOf([token, minus, phrase]) {
  if (phrase !== undefined) return [{ raw: phrase, exact: true, exclude: minus === "-" }];
  return token.split(PLUS_BETWEEN_WORDS).filter(part => part !== "-").map(part => {
    const exclude = /^-./.test(part);
    return { raw: exclude ? part.slice(1) : part, exact: false, exclude };
  });
}

// groups: every group must match, and in a group one term is enough.
export function parseQuery(query) {
  const groups = [], not = [];
  let either = false;
  for (const match of String(query ?? "").replace(/[“”„«»]/g, '"').matchAll(TOKEN)) {
    if (match[0] === "|" || match[0] === "OR") { either = true; continue; }
    if (match[0] === "AND") continue;
    for (const { raw, exact, exclude } of partsOf(match)) {
      const term = makeTerm(raw, exact);
      if (!term) continue;
      if (exclude) not.push(term);
      else if (either && groups.length) groups.at(-1).push(term);
      else groups.push([term]);
      either = false;
    }
  }
  return { groups, not, terms: groups.flat() };
}
