// Limits written in the notes of a selection card: "only once", "up to two ...", "counts as half".
import { hasAllWords, matchOperative, plain, toNumber, tokens } from "./names.js";

// Some cards mark operatives with a drawn star that is not text in the PDF. Read from the cards by eye.
const STARS = {
  "Hunter Clade": ["SICARIAN INFILTRATOR WARRIOR", "SICARIAN RUSTSTALKER WARRIOR", "SKITARII RANGER GUNNER",
    "SKITARII VANGUARD GUNNER"],
  "Imperial Navy Breachers": ["C.A.T. UNIT", "GHEISTSKULL"],
  "Kasrkin": ["GUNNER", "SHARPSHOOTER"],
  "Kommandos": ["BOMB SQUIG", "GROT"],
  "Ratlings": ["BULLGRYN", "OGRYN"],
  "Wyrmblade": ["KELERMORPH", "LOCUS", "SANCTUS SNIPER", "SANCTUS TALON"],
};
const ONCE = new RegExp("(?:Other than (.+?) operatives, )?"
  + "your kill team can only include each (?:operative|option) on this list once", "i");
const UP_TO = /up to (\w+) ([^a-z]+?) operatives?\b(?! with)/g;
const NEEDS = /can only include an? ([^a-z]+?) operative if it also includes an? ([^a-z]+?) operative/g;
const STAR_NOTE = /^(These operatives count|You cannot select more than \w+ of these operatives)/;
const MOST = /(?:(?:cannot|can’t) select more than|can only include up to) (\w+) of these operatives/;

const sameCard = (c, name) => plain(c.card) === plain(name);

function limitToOnce(text, choices) {
  const once = text.match(ONCE);
  if (!once) return;
  const free = (once[1] || "").split(/,| and /).map(s => s.trim()).filter(Boolean);
  const isFree = c => free.some(name =>
    (choices.some(x => sameCard(x, name)) ? sameCard(c, name) : hasAllWords(c.card, tokens(name))));
  for (const c of choices) if (!isFree(c)) c.max = 1;
}

// Sets max and weight on the choices. Returns the limits that several choices share.
export function readLimits({ items, choices, titles, keywords, team }) {
  const text = items.filter(i => i.kind === "note").map(i => i.text).join(" "), limits = [];
  const limit = (max, list) => {
    if (list.length === 1) list[0].max = max;
    else if (list.length) limits.push({ max, ops: list.map(c => (c.variant ? `${c.op}|${c.variant}` : c.op)) });
  };
  limitToOnce(text, choices);

  for (const [, n, name] of text.matchAll(UP_TO)) {
    const exact = choices.filter(c => sameCard(c, name));
    const named = choices.filter(c => hasAllWords(c.card, tokens(name)));
    const byKeyword = () => choices.filter(c => plain(keywords.get(c.op) || "").includes(plain(name)));
    limit(toNumber(n), exact.length ? exact : named.length ? named : byKeyword());
  }

  for (const note of items.filter(i => i.lead || i.kind === "note" && STAR_NOTE.test(i.text))) {
    const isMarked = c => (note.lead ? c.marks.includes(note.lead) : (STARS[team] || []).includes(c.card));
    const marked = choices.filter(isMarked), most = note.text.match(MOST);
    if (/count as half a selection each/.test(note.text)) for (const c of marked) c.weight = 0.5;
    if (/count as two selections each/.test(note.text)) for (const c of marked) c.weight = 2;
    if (most) limit(toNumber(most[1]), marked);
  }

  const requires = [...text.matchAll(NEEDS)]
    .map(m => ({ op: matchOperative(m[1], titles), needs: matchOperative(m[2], titles) }));
  return { limits, requires };
}
