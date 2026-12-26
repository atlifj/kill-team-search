// "Uber nerd": writes down who does what, and makes reports from it.
import { game } from "../../data/game-store.js";
import { hasLog } from "../../data/nerd-log.js";
import { findReport, keepReport } from "../../data/reports.js";
import { choices, optionsOf } from "../../ui/choices.js";
import { $, el, fill, keepFocus, plainButton, where } from "../../ui/dom.js";
import { suggestedName } from "../games/game-names.js";
import { compareTab, deleteButton } from "./compare-tab.js";
import { forgetDraft, onDraftChange } from "./draft.js";
import { logTab } from "./log-tab.js";
import { reportView } from "./report-view.js";
import { currentReport } from "./units.js";

const TABS = { log: "Write down", report: "This game", compare: "Compare games" };
let isNerd = false, tab = "log", openId = null; // openId: the old report that is shown

function savedReport(report) {
  const back = () => { openId = null; render(); };
  return [plainButton("Back to all games", back), el("h3", { textContent: report.name }), reportView(report),
    deleteButton(report, back)];
}
const CONTENT = {
  log: logTab,
  report: () => (hasLog() ? reportView(currentReport(suggestedName()))
    : where("Nothing is written down in this game yet. The report grows as you write.")),
  compare: () => {
    const report = findReport(openId);
    return report ? savedReport(report) : compareTab({ open: openReport, redraw: render });
  },
};

function render() {
  const change = id => { tab = id; openId = null; render(); };
  keepFocus(() => fill($("nerdContent"),
    choices({ id: "nerdTab", value: tab, options: optionsOf(TABS), change }), CONTENT[tab]()));
}
onDraftChange(render);

// The charts are drawn for the width of the screen, so they are drawn again when a phone is turned.
let width = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === width) return;
  width = innerWidth;
  if (isNerd && location.hash === "#nerd" && tab !== "log") render();
});

function openReport(id) {
  tab = "compare";
  openId = id;
  render();
  scrollTo(0, 0);
}

// Asks first. The answer is remembered until the app is opened again.
export function showNerd() {
  $("nerdContent").hidden = !isNerd;
  if (isNerd) return render();
  if (!$("nerdDialog").open) $("nerdDialog").showModal();
}
$("nerdYes").onclick = () => { isNerd = true; $("nerdDialog").close(); showNerd(); };
$("nerdDialog").onclose = () => { if (!isNerd && location.hash === "#nerd") location.hash = "game"; };

// When a game ends. Returns the id of the report, or null when nothing was written down.
export function finishReport() {
  if (!hasLog()) return null;
  keepReport(currentReport(suggestedName()));
  return game.log.id;
}
export function showFinished(id) {
  isNerd = true;
  openReport(id);
  location.hash = "nerd";
}
export const forgetNerd = () => { forgetDraft(); tab = "log"; openId = null; };
