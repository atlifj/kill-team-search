// "Compare games": all reports side by side, and what they say together.
import { gamesText } from "../../core/nerd/findings.js";
import { statsOf } from "../../core/nerd/stats.js";
import { record } from "../../core/nerd/trends.js";
import { allReports, deleteReport } from "../../data/reports.js";
import { choices } from "../../ui/choices.js";
import { el, plainButton, where } from "../../ui/dom.js";
import { measuredCharts, summaryPies } from "./charts.js";
import {
  gameTable, missionTable, operativesTable, opponentTable, progressTable, winningTable,
} from "./compare-tables.js";
import { findingsView } from "./findings-view.js";

const chosen = { mine: "", theirs: "" }; // only games with these teams, "" for all
const LABELS = { mine: "Which of your teams?", theirs: "Against whom?" };

const recordText = stats => Object.entries(record(stats)).map(([name, n]) => `${name} ${n}`).join(" · ");
const namesOf = (games, side) => [...new Set(games.map(g => g.stats[side].name))].sort();

function filter(games, side, redraw) {
  const names = namesOf(games, side);
  if (!names.includes(chosen[side])) chosen[side] = "";
  return names.length > 1 && choices({
    id: `only|${side}`, label: LABELS[side], value: chosen[side], change: name => { chosen[side] = name; redraw(); },
    options: [{ value: "", text: "All" }, ...names.map(name => ({ value: name, text: name }))],
  });
}
const only = (games, side) => games.filter(g => !chosen[side] || g.stats[side].name === chosen[side]);

function removeReport(report, after) {
  if (!confirm(`Delete the report "${report.name}"? This cannot be undone.`)) return;
  deleteReport(report.id);
  after();
}

export function compareTab({ open, redraw }) {
  const all = allReports().map(report => ({ report, stats: statsOf(report) }));
  if (!all.length) return where("No reports yet. You get one when you end a game that has something written down.");
  const myTeams = filter(all, "mine", redraw), ofTeam = only(all, "mine");
  const opponents = filter(ofTeam, "theirs", redraw), games = only(ofTeam, "theirs"), stats = games.map(g => g.stats);
  return [
    myTeams, opponents,
    el("p", { className: "result", textContent: `${gamesText(games.length)}: ${recordText(stats)}` }),
    games.length < 3 && where("With three games or more the comparison says much more."),
    summaryPies(stats), findingsView(stats),
    opponentTable(stats), winningTable(stats), progressTable(stats),
    el("h3", { textContent: "Game after game" }), measuredCharts(games, redraw),
    missionTable(stats), gameTable(games, open, namesOf(games, "mine").length > 1), operativesTable(stats),
  ];
}

export const deleteButton = (report, after) => plainButton("Delete this report", () => removeReport(report, after));
