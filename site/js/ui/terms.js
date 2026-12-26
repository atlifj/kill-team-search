// Finds names of core rules and weapon rules in a text and turns them into buttons.
import { splitMatches } from "../core/search/excerpt.js";
import { el } from "./dom.js";

const ACTIONS = ["Reposition", "Dash", "Fall Back", "Charge", "Shoot", "Fight"];
const PHRASES = ["Counteract", "Control Range", "Valid Target"];
let terms = new Map(), pattern = null, openTerm = () => {};

export function setTerms(records, onOpen) {
  openTerm = onOpen;
  terms = new Map();
  for (const r of records) {
    const core = r.category === "Core rules";
    if (r.category === "Weapon rules" || core && ACTIONS.includes(r.title)) terms.set(r.title, r);
    if (core && PHRASES.includes(r.title)) terms.set(r.title.toLowerCase(), r);
  }
  const names = [...terms.keys()].sort((a, b) => b.length - a.length).join("|");
  // Not when the word is part of a name, such as "Heavy Gunner" or "Seek & Destroy".
  const notBefore = "(?![\\p{L}-]| [\\p{Lu}&]| bolter| weapon with)";
  pattern = names ? new RegExp(`(?<![\\p{L}-])(${names})${notBefore}`, "gu") : null;
}

const termButton = (text, record) => el("button", {
  type: "button", className: "term", textContent: text, title: `Show ${record.title} in the rules`,
  onclick: e => { e.preventDefault(); openTerm(record); },
});

export const highlight = (text, query) =>
  splitMatches(text, query || "").map((part, i) => (i % 2 ? el("mark", { textContent: part }) : part));

// Links are left out while searching, so the matches stand out.
export function linked(text, query) {
  if (!pattern || query) return highlight(text, query);
  return text.split(pattern).map((part, i) => (i % 2 ? termButton(part, terms.get(part)) : part));
}

// "Lethal 5+" or "Piercing Crits 1" in a weapon table.
export function weaponRule(text, query) {
  const record = terms.get(text.match(/^[A-Z][a-z]+/)?.[0]);
  return record ? termButton(text, record) : highlight(text, query);
}
