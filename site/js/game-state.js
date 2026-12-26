// What the players have chosen. Saved in this browser, so a reload never loses the game.
import { choiceKey } from "./roster.js";

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const START_CP = 2;
const empty = () => ({ doc: "", picks: [], equipment: [], ploys: [], step: "team", tab: "operatives", cp: START_CP, vp: 0, damage: {} });
const saved = read("game", {});
export const game = { side: saved.side || "mine", cardView: saved.cardView || "picture", savedId: saved.savedId || null, mine: { ...empty(), ...saved.mine }, theirs: { ...empty(), ...saved.theirs } };
const rosters = read("rosters", {}); // the last choice for each team

export function saveGame() {
  for (const side of [game.mine, game.theirs]) if (side.doc) rosters[side.doc] = { picks: side.picks, equipment: side.equipment, ploys: side.ploys };
  try { localStorage.setItem("game", JSON.stringify(game)); localStorage.setItem("rosters", JSON.stringify(rosters)); } catch (error) { console.warn(error); }
}
export function chooseTeam(side, doc) {
  const last = { ...empty(), ...rosters[doc] };
  game[side] = { ...empty(), doc, picks: structuredClone(last.picks), equipment: [...last.equipment], ploys: [...last.ploys], step: "operatives" };
  saveGame();
}
export function newGame() { game.mine = empty(); game.theirs = empty(); game.side = "mine"; game.savedId = null; saveGame(); }

// ---------- Command points, victory points and wounds ----------
export function resetScore() { for (const side of [game.mine, game.theirs]) Object.assign(side, { cp: START_CP, vp: 0, damage: {} }); saveGame(); }
// Fewer than half of its wounds left: injured. None left: incapacitated.
export const woundState = (left, max) => left <= 0 ? "out" : left * 2 < max ? "injured" : "";
// Every operative on its own, so each has its own wounds. Equal ones get a number that stays the same when weapons change.
export function eachOperative(list) {
  const total = new Map(), seen = new Map(), name = o => `${o.op}|${o.variant || ""}`;
  for (const o of list) total.set(name(o), (total.get(name(o)) || 0) + o.count);
  return list.flatMap(o => Array.from({ length: o.count }, () => { const nr = (seen.get(name(o)) || 0) + 1; seen.set(name(o), nr); return { ...o, count: 1, nr: total.get(name(o)) > 1 ? nr : 0, id: `${name(o)}|${nr}` }; }));
}

// Games the player has saved under a name, newest first.
let games = read("games", []);
const content = g => JSON.stringify(["mine", "theirs"].map(s => { const d = { ...empty(), ...g[s] }; return [d.doc, d.picks, d.equipment, d.ploys, d.cp, d.vp, Object.entries(d.damage).sort()]; }));
const keepGames = list => { localStorage.setItem("games", JSON.stringify(list)); games = list; }; // an error here must reach the player
export const savedGames = () => games;
export const hasTeams = () => Boolean(game.mine.doc || game.theirs.doc);
export const currentSaved = () => games.find(g => g.id === game.savedId);
export const isSaved = () => { const g = currentSaved(); return Boolean(g) && content(g) === content(game); };
export function storeGame(name, asNew = false) {
  const id = !asNew && currentSaved()?.id || crypto.randomUUID();
  keepGames([{ id, name, date: new Date().toISOString(), side: game.side, mine: structuredClone(game.mine), theirs: structuredClone(game.theirs) }, ...games.filter(g => g.id !== id)]);
  game.savedId = id; saveGame();
}
export function loadGame(id) {
  const g = games.find(g => g.id === id);
  for (const side of ["mine", "theirs"]) game[side] = { ...empty(), ...structuredClone(g[side]) };
  game.side = g.side; game.savedId = id; saveGame();
}
export const deleteGame = id => keepGames(games.filter(g => g.id !== id));

// Teams whose selection card is missing get one open list with every operative.
export const rosterOf = (doc, operatives) => doc?.roster || { groups: [{ other: true, choices: operatives.map(o => ({ op: o.title })) }], unknownRules: true };

// Everyone in the team: [{ op, variant, off, count }], equal ones together.
export function chosenOperatives(roster, picks, equipment) {
  const list = new Map(), add = (op, variant, off = [], count = 1) => {
    const key = [op, variant, ...[...off].sort()].join("|"), same = list.get(key);
    if (same) same.count += count; else list.set(key, { op, variant, off, count });
  };
  roster.groups.forEach((g, i) => {
    if (g.needs && !equipment.includes(g.needs)) return;
    if (g.fixed) add(g.op, g.variant, picks.find(p => p.group === i && p.fixed)?.off, g.fixed);
    else for (const c of g.choices) for (const p of picks) if (p.group === i && p.key === choiceKey(c)) add(c.op, c.variant, p.off);
  });
  return [...list.values()];
}
