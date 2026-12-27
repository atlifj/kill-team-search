// The charts in the reports and in "Compare games".
import { TURNS } from "../../core/nerd/events.js";
import { OPS } from "../../core/nerd/scoring.js";
import { round } from "../../core/nerd/stats.js";
import { points, record } from "../../core/nerd/trends.js";
import { dayText } from "../../data/game-names.js";
import { choices, optionsOf } from "../../ui/choices.js";
import { el } from "../../ui/dom.js";
import { lineChart } from "../../ui/line-chart.js";
import { pieChart } from "../../ui/pie-chart.js";

const MEASURES = {
  vp: "Victory points", ...Object.fromEntries(Object.values(OPS).map(({ name, key }) => [key, `${name} VP`])),
  damage: "Damage", kills: "Taken out",
};
let measure = "vp";

const pointsPie = (games, side, title) => pieChart({ title, unit: "VP", parts: points(games, side) });
const bothLines = value => [
  { id: "mine", name: "You", values: value("mine") }, { id: "theirs", name: "Opponent", values: value("theirs") },
];

export const reportCharts = stats => [
  el("div", { className: "charts" }, pointsPie([stats], "mine", "Where your points came from"),
    pointsPie([stats], "theirs", "Where the opponent's points came from")),
  lineChart({
    title: "Victory points through the game", points: turnPoints(),
    series: bothLines(side => TURNS.map(turn =>
      TURNS.filter(t => t <= turn).reduce((sum, t) => sum + stats[side].turns[t].vp, 0))),
  }),
];
const turnPoints = () => TURNS.map(t => ({ name: `TP ${t}`, about: `After turning point ${t}` }));

export const summaryPies = games => el("div", { className: "charts" },
  pieChart({
    title: "Results", unit: games.length === 1 ? "game" : "games",
    parts: Object.entries(record(games)).map(([name, value]) => ({ id: name.toLowerCase(), name, value })),
  }),
  pointsPie(games, "mine", "Where your points come from"),
  pointsPie(games, "theirs", "Where the opponents' points come from"));

// The oldest game is first, so time goes to the right.
function gamesChart(games) {
  const inOrder = [...games].reverse();
  return lineChart({
    title: `${MEASURES[measure]} in each game`,
    points: inOrder.map(({ report, stats }) => ({
      name: dayText(report.date).replace(/ \d{4}$/, ""), about: `${dayText(report.date)}, ${stats.theirs.name}`,
    })),
    series: bothLines(side => inOrder.map(({ stats }) =>
      (measure === "vp" ? stats[side].score : stats[side].total[measure]))),
  });
}
const turnsChart = games => lineChart({
  title: `${MEASURES[measure]} in each turning point, on average`,
  points: TURNS.map(t => ({ name: `TP ${t}`, about: `Turning point ${t}` })),
  series: bothLines(side => TURNS.map(t =>
    round(games.reduce((sum, { stats }) => sum + stats[side].turns[t][measure], 0) / games.length))),
});

export const measuredCharts = (games, redraw) => [
  choices({
    id: "measure", label: "What do the lines show?", value: measure, options: optionsOf(MEASURES),
    change: value => { measure = value; redraw(); },
  }),
  games.length > 1 && gamesChart(games), turnsChart(games),
];
