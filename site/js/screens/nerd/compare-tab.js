// "Compare games": all reports side by side, and what they say together.
import { gamesText } from "../../core/nerd/findings.js";
import { operativeTable } from "../../core/nerd/operatives.js";
import { resultOf, round, statsOf } from "../../core/nerd/stats.js";
import { allReports, deleteReport } from "../../data/reports.js";
import { choices } from "../../ui/choices.js";
import { button, el, plainButton, where } from "../../ui/dom.js";
import { table } from "../../ui/table.js";
import { dayText } from "../games/game-names.js";
import { findingsView } from "./findings-view.js";

let teamName = ""; // only games with this team, or all

const recordText = games => ["Won", "Lost", "Draw"]
  .map(result => `${result} ${games.filter(g => resultOf(g.stats) === result).length}`).join(" · ");

const openButton = ({ id, name, date }, open) =>
  button(dayText(date), () => open(id), { ariaLabel: `Open report: ${name}` });

const gameTable = (games, open) => table([
  ["Game", g => openButton(g.report, open)],
  ["Your team", g => g.stats.mine.name], ["Opponent", g => g.stats.theirs.name],
  ["Result", g => `${resultOf(g.stats)} ${g.stats.mine.score}–${g.stats.theirs.score}`],
  ["Damage", g => `${g.stats.mine.total.damage}–${g.stats.theirs.total.damage}`],
  ["Taken out", g => `${g.stats.mine.total.kills}–${g.stats.theirs.total.kills}`],
  ["Objective VP", g => `${g.stats.mine.total.objectiveVp}–${g.stats.theirs.total.objectiveVp}`],
  ["Secret mission VP", g => `${g.stats.mine.total.secretVp}–${g.stats.theirs.total.secretVp}`],
], games, "Your games. In each pair the first number is yours.");

const perGame = key => o => round(o[key] / o.games);
const operatives = stats => table([
  ["Operative", o => o.op], ["Games", o => o.games], ["Damage per game", perGame("damage")],
  ["Took out per game", perGame("kills")], ["VP per game", perGame("vp")], ["Lost per game", perGame("lost")],
  ["Activations per game", perGame("activations")], ["Did nothing", o => o.idle],
], operativeTable(stats, "mine"), "Your operatives");

const teamChoice = (names, redraw) => names.length > 1 && choices({
  id: "team", label: "Which of your teams?", value: teamName, change: name => { teamName = name; redraw(); },
  options: [{ value: "", text: "All" }, ...names.map(name => ({ value: name, text: name }))],
});

function removeReport(report, after) {
  if (!confirm(`Delete the report "${report.name}"? This cannot be undone.`)) return;
  deleteReport(report.id);
  after();
}

export function compareTab({ open, redraw }) {
  const all = allReports().map(report => ({ report, stats: statsOf(report) }));
  if (!all.length) return where("No reports yet. You get one when you end a game that has something written down.");
  const names = [...new Set(all.map(g => g.stats.mine.name))].sort();
  if (!names.includes(teamName)) teamName = "";
  const games = all.filter(g => !teamName || g.stats.mine.name === teamName), stats = games.map(g => g.stats);
  return [
    teamChoice(names, redraw),
    el("p", { className: "result", textContent: `${gamesText(games.length)}: ${recordText(games)}` }),
    games.length < 3 && where("With three games or more the comparison says much more."),
    findingsView(stats),
    el("h3", { textContent: "Game by game" }), where("The first number is yours. Press a date to open the report."),
    gameTable(games, open),
    el("h3", { textContent: "Your operatives" }), operatives(stats),
  ];
}

export const deleteButton = (report, after) => plainButton("Delete this report", () => removeReport(report, after));
