// How each kind of operative does, in one game or in many.
const ADDED = [
  "attacks", "damage", "taken", "kills", "lost", "vp", "captures", "objectives", "secrets",
  "activations", "engage", "conceal",
];

// How much an operative was worth: damage, and points that weigh more.
export const worth = u => u.damage + u.kills * 3 + u.vp * 4;
export const didSomething = u => Boolean(u.attacks || u.damage || u.vp || u.activations);

const newRow = op => ({ op, games: 0, idle: 0, ...Object.fromEntries(ADDED.map(key => [key, 0])) });

// stats: a list from statsOf(). games: in how many games it was played.
export function operativeTable(stats, side) {
  const table = new Map();
  for (const game of stats) {
    const seen = new Set();
    for (const unit of game[side].units) {
      const row = table.get(unit.op) || newRow(unit.op);
      for (const key of ADDED) row[key] += unit[key];
      if (!didSomething(unit)) row.idle++;
      if (!seen.has(unit.op)) row.games++;
      seen.add(unit.op);
      table.set(unit.op, row);
    }
  }
  return [...table.values()].sort((a, b) => worth(b) / b.games - worth(a) / a.games);
}
