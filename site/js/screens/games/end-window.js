// The window "End this game?".
import { finishReport } from "../../data/current-report.js";
import { hasScore, suggestedName, teamName } from "../../data/game-names.js";
import { game, newGame } from "../../data/game-store.js";
import { hasLog } from "../../data/nerd-log.js";
import { isSaved } from "../../data/saved-games.js";
import { $ } from "../../ui/dom.js";
import { replaced } from "./replaced.js";
import { trySave } from "./try-save.js";

const say = text => { $("endStatus").textContent = text; };
const score = ({ mine, theirs }) => `${teamName(mine)} ${mine.vp} – ${theirs.vp} ${teamName(theirs)}`;

function show() {
  const saved = isSaved();
  say(saved ? "All your choices are saved." : "");
  $("endScore").textContent = hasScore(game) ? score(game) : "";
  $("endName").value = suggestedName();
  $("endNameLabel").hidden = $("saveAndEnd").hidden = saved;
  $("justEnd").textContent = saved ? "End game" : "End without saving";
  $("endReport").hidden = !hasLog();
  $("endDialog").showModal();
}
// The report is kept first. If that fails, the game goes on so nothing is lost.
function end() {
  let report;
  try { report = finishReport(); } catch (error) {
    console.warn(error);
    return say("The report could not be saved, so the game was not ended. The browser may be out of space.");
  }
  $("endDialog").close();
  newGame();
  replaced(report);
}

$("endGame").onclick = show;
$("justEnd").onclick = end;
$("endForm").onsubmit = e => {
  e.preventDefault();
  if ($("saveAndEnd").hidden || trySave($("endName").value, say)) end();
};
