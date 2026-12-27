// The tables in "Compare games".
import { operativeTable } from "../../core/nerd/operatives.js";
import { resultOf, round } from "../../core/nerd/stats.js";
import { byOpponent, missions, progress, winning } from "../../core/nerd/trends.js";
import { dayText } from "../../data/game-names.js";
import { button, el, where } from "../../ui/dom.js";
import { table } from "../../ui/table.js";

const section = (title, ...body) => [el("h3", { textContent: title }), body];
const pair = (mine, theirs) => `${round(mine)}\u2060–\u2060${round(theirs)}`; // never split over two lines
const both = (stats, key) => pair(stats.mine.total[key], stats.theirs.total[key]);

export const opponentTable = stats => section("Against each team",
  where("In each pair the first number is yours, on average."), table([
    ["Opponent", o => o.name], ["Won", o => o.Won], ["Lost", o => o.Lost], ["Draw", o => o.Draw],
    ["VP", o => pair(o.vp, o.theirVp)], ["Damage", o => pair(o.damage, o.theirDamage)],
  ], byOpponent(stats), "Against each team"));

function change({ before, now, down }) {
  const by = round(round(now) - round(before));
  if (!by) return "Same";
  const good = by > 0 !== Boolean(down);
  return el("span", { className: good ? "better" : "worse",
    textContent: `${by > 0 ? "+" : "−"}${Math.abs(by)} ${good ? "better" : "worse"}` });
}
export function progressTable(stats) {
  const found = progress(stats);
  return section("Are you getting better?", found ? [
    where(`Your last ${found.size} games against the ${found.size} before them, on average for each game.`),
    table([["", r => r.name], ["Before", r => round(r.before)], ["Now", r => round(r.now)], ["Change", change]],
      found.rows, "Are you getting better?"),
  ] : where("This comes when you have four games."));
}

export function winningTable(stats) {
  const found = winning(stats);
  return section("What wins your games?", found ? [
    found.key && el("p", { textContent: `The biggest difference in points is the ${found.key.name.replace(/ VP$/, "")
      .toLowerCase()}: ${round(found.key.won)} VP when you win, ${round(found.key.lost)} when you lose.` }),
    table([["", r => r.name], ["When you win", r => round(r.won)], ["When you lose", r => round(r.lost)]],
      found.rows, "What wins your games?"),
  ] : where("This comes when you have both won and lost."));
}

export function missionTable(stats) {
  const rows = missions(stats);
  return rows.length > 0 && section("Your ops and objectives", table([
    ["Name", m => m.label], ["Kind", m => m.kind], ["Games", m => m.games], ["Won", m => m.won],
    ["Times scored", m => m.times], ["VP per game", m => round(m.vp / m.games)],
  ], rows, "Your ops and objectives"));
}

const openButton = ({ id, name, date }, open) =>
  button(dayText(date), () => open(id), { ariaLabel: `Open report: ${name}` });

// The result comes early, so it is seen on a phone. The own team is only named when there are several.
export const gameTable = (games, open, manyTeams) => section("Game by game",
  where("The first number is yours. Press a date to open the report."), table([
    ["Game", g => openButton(g.report, open)],
    ["Result", g => `${resultOf(g.stats)} ${pair(g.stats.mine.score, g.stats.theirs.score)}`],
    ["Opponent", g => g.stats.theirs.name],
    ...(manyTeams ? [["Your team", g => g.stats.mine.name]] : []),
    ["Crit op", g => both(g.stats, "objectiveVp")], ["Tac op", g => both(g.stats, "secretVp")],
    ["Kill op", g => both(g.stats, "killVp")], ["Primary op", g => both(g.stats, "primaryVp")],
    ["Damage", g => both(g.stats, "damage")], ["Taken out", g => both(g.stats, "kills")],
  ], games, "Your games. In each pair the first number is yours."));

const perGame = key => o => round(o[key] / o.games);
export const operativesTable = stats => section("Your operatives", table([
  ["Operative", o => o.op], ["Games", o => o.games], ["Damage per game", perGame("damage")],
  ["Took out per game", perGame("kills")], ["VP per game", perGame("vp")],
  ["Captured per game", perGame("captures")], ["Lost per game", perGame("lost")],
  ["Activations per game", perGame("activations")], ["Did nothing", o => o.idle],
], operativeTable(stats, "mine"), "Your operatives"));
