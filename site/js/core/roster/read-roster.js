// Reads which operatives a team must and may take. The result holds names and numbers only.
// Special limits that cannot be read are left to the player.
import { capsName, matchOperative, toNumber } from "./names.js";
import { readLimits } from "./read-limits.js";

const FIXED = /^(\d+)\s*(.+)$/;
const OR_REQUISITIONED = / or REQUISITIONED /;

// "SKITARII GUNNER with plasma caliver (counts as two selections)" -> { op, variant, weight }
function readChoice(text, marks, titles, unknown) {
  const name = capsName(text);
  if (!/\p{Lu}{3}/u.test(name)) return null; // a weapon option, not an operative
  const op = matchOperative(name, titles);
  if (!op) unknown.push(name);
  const variant = text.match(/\bwith (?!one\b|the\b)([^(]+)$/)?.[1]
    .replace(/ and one (option|of the following).*$/, "").trim();
  const counts = text.match(/counts as (\w+) selections?/)?.[1];
  const extra = { ...(variant && { variant }), ...(counts && { weight: toNumber(counts) }) };
  return { op: op || name, card: name, ...extra, marks };
}

const startsGroup = (item, list, every) => item.kind === "group"
  || item.kind === "note" && /^\d+\p{Lu}/u.test(item.text)
  || item.kind === "choice" && !list && !every && /^\d+\s*\p{Lu}{3}/u.test(item.text);

// groups: { fixed, op } always in the team, { count, choices } to choose from, { needs, choices } with equipment.
function readGroups(items, make) {
  const groups = [];
  let list = null, every = false, requisition = null;
  const addFixed = (match, marks) => {
    const choice = match && make(match[2], marks);
    if (choice) groups.push({ fixed: Number(match[1]), ...choice });
  };
  for (const item of items) {
    const { kind, text, marks } = item;
    const needs = kind === "note" && text.match(/^If you selected the (.+?) faction equipment/)?.[1];
    if (needs) {
      every = false;
      list = { needs, choices: [] };
      groups.push(list);
    } else if (startsGroup(item, list, every)) {
      if (list?.needs && !list.choices.length) continue;
      list = null; every = false;
      const pick = text.match(/^(\d+) .*selected from the following list/);
      if (pick) { list = { count: Number(pick[1]), choices: [] }; groups.push(list); }
      else if (OR_REQUISITIONED.test(text)) requisition = groups.findLast(g => g.choices);
      else if (/^Every /.test(text)) every = true;
      else if (!/ selected /.test(text)) addFixed(text.match(FIXED), marks);
    } else if (kind === "choice" && every) addFixed(text.match(FIXED), marks);
    else if (kind === "choice" && list) {
      const choice = make(text, marks);
      if (choice) list.choices.push(choice);
    }
  }
  return { groups, requisition };
}

// Operatives with a card that no list mentions can still be picked.
function addUnlisted(groups, requisition, titles) {
  const listed = new Set(groups.flatMap(g => [g.op, ...(g.choices || []).map(c => c.op)]));
  const rest = titles.filter(t => !listed.has(t)).map(op => ({ op, card: op, marks: [] }));
  if (requisition) requisition.choices.push(...rest);
  else if (rest.length) groups.push({ other: true, choices: rest });
}

// operatives: [{ title, text }], where text holds the keywords.
export function readRoster(items, operatives, team) {
  const titles = operatives.map(o => o.title), unknown = [];
  const keywords = new Map(operatives.map(o => [o.title, o.text?.match(/^Keywords: (.*)$/m)?.[1] || ""]));
  const { groups, requisition } = readGroups(items, (text, marks) => readChoice(text, marks, titles, unknown));
  addUnlisted(groups, requisition, titles);
  const choices = groups.flatMap(g => g.choices || []);
  const { limits, requires } = readLimits({ items, choices, titles, keywords, team });
  for (const c of [...groups, ...choices]) { delete c.marks; delete c.card; }
  return { groups, ...(limits.length && { limits }), ...(requires.length && { requires }), unknown };
}
