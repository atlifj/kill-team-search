// What many games say together. games: a list from statsOf(), newest first.
import { OPS } from "./scoring.js";
import { perAttack, resultOf } from "./stats.js";

const RESULTS = ["Won", "Lost", "Draw"];
const average = (games, value) => (games.length ? games.reduce((n, g) => n + value(g), 0) / games.length : 0);
export const record = games =>
  Object.fromEntries(RESULTS.map(name => [name, games.filter(g => resultOf(g) === name).length]));

// How it goes against each team, most played first.
export function byOpponent(games) {
  const names = [...new Set(games.map(g => g.theirs.name))];
  return names.map(name => [name, games.filter(g => g.theirs.name === name)]).map(([name, played]) => ({
    name, games: played.length, ...record(played),
    vp: average(played, g => g.mine.score), theirVp: average(played, g => g.theirs.score),
    damage: average(played, g => g.mine.total.damage), theirDamage: average(played, g => g.theirs.total.damage),
  })).sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
}

// One row for each thing that is measured. down: a lower number is better.
const total = (key, side = "mine") => g => g[side].total[key];
const ratio = (damage, attacks) => games =>
  perAttack(average(games, total(damage)), average(games, total(attacks)));
const each = value => games => average(games, value);
const MEASURES = [
  { name: "Victory points", of: each(g => g.mine.score) },
  ...Object.values(OPS).map(({ name, key }) => ({ name: `${name} VP`, isOp: true, of: each(total(key)) })),
  { name: "Damage done", of: each(total("damage")) },
  { name: "Damage per shooting attack", of: ratio("shotDamage", "shots") },
  { name: "Damage per fight", of: ratio("fightDamage", "fights") },
  { name: "Opponents taken out", of: each(total("kills")) },
  { name: "Own operatives lost", of: each(total("lost")), down: true },
];

// The newest half of the games against the same number before them. null when there are too few.
export function progress(games) {
  const size = Math.floor(games.length / 2);
  if (size < 2) return null;
  const now = games.slice(0, size), before = games.slice(size, size * 2);
  return { size, rows: MEASURES.map(({ name, of, down }) => ({ name, down, before: of(before), now: of(now) })) };
}

// What is different in the games that were won. null without both won and lost games.
export function winning(games) {
  const won = games.filter(g => resultOf(g) === "Won"), lost = games.filter(g => resultOf(g) === "Lost");
  if (!won.length || !lost.length) return null;
  const rows = MEASURES.map(({ name, of, isOp }) => ({ name, isOp, won: of(won), lost: of(lost) }));
  const [key] = rows.filter(r => r.isOp && r.won > r.lost).sort((a, b) => b.won - b.lost - (a.won - a.lost));
  return { rows, key: key || null };
}

// Crit ops, tac ops and captured objectives by name.
export function missions(games) {
  const all = new Map();
  for (const game of games) for (const m of game.mine.missions) {
    if (!m.label || !["capture", "objective", "secret"].includes(m.what)) continue;
    const id = `${m.what}|${m.label}`, row = all.get(id) || { ...m, times: 0, vp: 0, games: 0, won: 0 };
    all.set(id, { ...row, times: row.times + m.times, vp: row.vp + m.vp, games: row.games + 1,
      won: row.won + Number(resultOf(game) === "Won") });
  }
  return [...all.values()].sort((a, b) => a.kind.localeCompare(b.kind) || b.vp / b.games - a.vp / a.games);
}

// Points by op. Points that were only set on the Game page are "Not written down".
export function points(games, side) {
  const parts = Object.entries(OPS).map(([id, { name, key }]) =>
    ({ id, name, value: games.reduce((n, g) => n + g[side].total[key], 0) }));
  const written = parts.reduce((n, p) => n + p.value, 0), all = games.reduce((n, g) => n + g[side].score, 0);
  return [...parts, { id: "other", name: "Not written down", value: Math.max(0, all - written) }];
}
