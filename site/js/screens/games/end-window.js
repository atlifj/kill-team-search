// The window "End this game?".
import { game, newGame } from "../../data/game-store.js";
import { isSaved } from "../../data/saved-games.js";
import { $ } from "../../ui/dom.js";
import { resetGameScreen } from "../game/game-screen.js";
import { hasScore, suggestedName, teamName, trySave } from "./game-names.js";

const say = text => { $("endStatus").textContent = text; };
const score = ({ mine, theirs }) => `${teamName(mine)} ${mine.vp} – ${theirs.vp} ${teamName(theirs)}`;

function show() {
  const saved = isSaved();
  say(saved ? "All your choices are saved." : "");
  $("endScore").textContent = hasScore(game) ? score(game) : "";
  $("endName").value = suggestedName();
  $("endNameLabel").hidden = $("saveAndEnd").hidden = saved;
  $("justEnd").textContent = saved ? "End game" : "End without saving";
  $("endDialog").showModal();
}
function end() {
  $("endDialog").close();
  newGame();
  resetGameScreen();
}

$("endGame").onclick = show;
$("justEnd").onclick = end;
$("endForm").onsubmit = e => {
  e.preventDefault();
  if ($("saveAndEnd").hidden || trySave($("endName").value, say)) end();
};
