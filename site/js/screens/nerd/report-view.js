// The report of one game.
import { SIDES, otherSide } from "../../core/game/side.js";
import { eventText } from "../../core/nerd/event-text.js";
import { TURNS } from "../../core/nerd/events.js";
import { didSomething, worth } from "../../core/nerd/operatives.js";
import { OPS } from "../../core/nerd/scoring.js";
import { perAttack, percent, round, statsOf } from "../../core/nerd/stats.js";
import { nameIn } from "../../data/units.js";
import { el, where } from "../../ui/dom.js";
import { foldOut } from "../../ui/fold-out.js";
import { table } from "../../ui/table.js";
import { reportCharts } from "./charts.js";
import { findingsView } from "./findings-view.js";

const TOTALS = [
  ["Damage done", t => t.damage], ["Operatives taken out", t => t.kills], ["Attacks", t => t.attacks],
  ["Damage per shooting attack", t => round(perAttack(t.shotDamage, t.shots))],
  ["Damage per fight", t => round(perAttack(t.fightDamage, t.fights))],
  ["Dice that hit", t => percent(t.hits, t.dice)], ["Critical hits", t => t.crits],
  ["Objectives captured", t => t.captures],
  ...Object.values(OPS).map(({ name, key, max }) => [name, t => `${t[key]} of ${max} VP`]),
  ["Ploys", t => `${t.ploys} (${t.cp} CP)`], ["Activations", t => t.activations],
];
const list = counts => Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([name, n]) => `${name} ${n}`).join(", ");

const totals = stats => table([
  ["", ([name]) => name], [stats.mine.name, ([, value]) => value(stats.mine.total)],
  [`${stats.theirs.name} (opponent)`, ([, value]) => value(stats.theirs.total)],
], TOTALS, "Both teams");

const turnTable = stats => table([
  ["Turning point", turn => turn],
  ["Your damage", turn => stats.mine.turns[turn].damage], ["Their damage", turn => stats.theirs.turns[turn].damage],
  ["You took out", turn => stats.mine.turns[turn].kills], ["They took out", turn => stats.theirs.turns[turn].kills],
  ["Your VP", turn => stats.mine.turns[turn].vp], ["Their VP", turn => stats.theirs.turns[turn].vp],
], TURNS, "Turning points");

function status({ lost, left, wounds }) {
  if (lost || left === 0) return "Out";
  return Number.isFinite(left) ? `${left}/${wounds}` : "–";
}
const unitTable = ({ units }, enemyName) => table([
  ["Operative", u => u.name], ["Attacks", u => u.attacks], ["Damage", u => u.damage], ["Took out", u => u.kills],
  ["Taken", u => u.taken], ["VP", u => u.vp], ["Captured", u => u.captures], ["Activations", u => u.activations],
  ["Engage / Conceal", u => (u.activations ? `${u.engage} / ${u.conceal}` : "–")],
  ["Actions", u => list(u.actions) || "–"],
  ["Hurt", u => Object.entries(u.hurt).filter(h => h[1]).map(([id, n]) => `${enemyName(id)} ${n}`).join(", ") || "–"],
  ["End of game", status],
], [...units].sort((a, b) => didSomething(b) - didSomething(a) || worth(b) - worth(a)), "Operatives");

const weaponTable = ({ weapons }) => weapons.length > 0 && table([
  ["Weapon", w => w.name], ["Attacks", w => w.attacks], ["Damage", w => w.damage],
  ["Damage per attack", w => round(perAttack(w.damage, w.attacks))], ["Took out", w => w.kills],
], weapons, "Weapons");

function sideSection(stats, side, names) {
  const s = stats[side];
  return el("section", { className: `side-${side}` }, el("h3", { textContent: `How ${s.name} was played` }),
    unitTable(s, id => names(otherSide(side), id)), weaponTable(s),
    list(s.actions) && where(`Actions: ${list(s.actions)}`), list(s.ploys) && where(`Ploys: ${list(s.ploys)}`));
}

export function reportView(report) {
  const stats = statsOf(report), nameOf = { mine: nameIn(report.mine.units), theirs: nameIn(report.theirs.units) };
  const names = (side, id) => nameOf[side](id), { mine, theirs } = stats;
  const everything = () => el("ol", {}, report.events.map(e =>
    el("li", { textContent: `Turning point ${e.turn}. ${eventText(e, names)}` })));
  return [
    el("p", { className: "result" }, `${mine.name} ${mine.score} – ${theirs.score} ${theirs.name}`),
    findingsView([stats]), reportCharts(stats),
    el("h3", { textContent: "Both teams" }), totals(stats),
    el("h3", { textContent: "Turning points" }), turnTable(stats),
    SIDES.map(side => sideSection(stats, side, names)),
    foldOut({
      id: `log|${report.id}`, body: everything,
      summary: [el("span", { className: "name", textContent: `Everything that happened (${report.events.length})` })],
    }),
  ];
}
