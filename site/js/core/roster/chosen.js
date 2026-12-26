// The operatives that are in the game.
import { choiceKey } from "./check-roster.js";

// Teams whose selection card is missing get one open list with every operative.
export const rosterOf = (doc, operatives) => doc?.roster
  || { groups: [{ other: true, choices: operatives.map(o => ({ op: o.title })) }], unknownRules: true };

// Everyone in the team: [{ op, variant, off, count }], equal ones together. off: weapons left at home.
export function chosenOperatives(roster, picks, equipment) {
  const list = new Map();
  const add = (op, variant, off = [], count = 1) => {
    const key = [op, variant, ...[...off].sort()].join("|"), same = list.get(key);
    if (same) same.count += count; else list.set(key, { op, variant, off, count });
  };
  roster.groups.forEach((g, i) => {
    if (g.needs && !equipment.includes(g.needs)) return;
    const mine = picks.filter(p => p.group === i);
    if (g.fixed) add(g.op, g.variant, mine.find(p => p.fixed)?.off, g.fixed);
    else for (const c of g.choices) for (const p of mine) if (p.key === choiceKey(c)) add(c.op, c.variant, p.off);
  });
  return [...list.values()];
}

// Every operative on its own, so each has its own wounds.
// Equal ones get a number that stays the same when weapons change.
export function eachOperative(list) {
  const name = o => `${o.op}|${o.variant || ""}`, total = new Map(), seen = new Map();
  for (const o of list) total.set(name(o), (total.get(name(o)) || 0) + o.count);
  return list.flatMap(o => Array.from({ length: o.count }, () => {
    const nr = (seen.get(name(o)) || 0) + 1;
    seen.set(name(o), nr);
    return { ...o, count: 1, nr: total.get(name(o)) > 1 ? nr : 0, id: `${name(o)}|${nr}` };
  }));
}
