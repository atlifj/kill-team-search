// The window "Games": save the open game, or open and delete saved ones.
import { hasTeams } from "../../data/game-store.js";
import { currentSaved, deleteGame, isSaved, loadGame, savedGames } from "../../data/saved-games.js";
import { $, button, el, fill, plainButton, where } from "../../ui/dom.js";
import { resetGameScreen } from "../game/game-screen.js";
import { forgetNerd } from "../nerd/nerd-screen.js";
import { dayText, hasScore, suggestedName, teamName, trySave } from "./game-names.js";

const say = text => { $("gameStatus").textContent = text; };

function open(g) {
  const unsaved = hasTeams() && !isSaved();
  if (unsaved && !confirm("The game you have open is not saved. Open the other one anyway?")) return;
  loadGame(g.id);
  forgetNerd();
  $("gamesDialog").close();
  resetGameScreen();
}
function remove(g) {
  if (!confirm(`Delete "${g.name}"? This cannot be undone.`)) return;
  deleteGame(g.id);
  fillGames();
}

function gameRow(g) {
  const score = hasScore(g) && `${g.mine.vp || 0}–${g.theirs.vp || 0} VP`, isOpen = g.id === currentSaved()?.id;
  const about = [`${teamName(g.mine)} vs ${teamName(g.theirs)}`, score, dayText(g.date), isOpen && "open now"];
  return el("li", {},
    el("span", {}, el("b", { textContent: g.name }), where(about.filter(Boolean).join(" · "), "small")),
    el("span", { className: "row" },
      button("Open", () => open(g), { ariaLabel: `Open ${g.name}` }),
      plainButton("Delete", () => remove(g), { ariaLabel: `Delete ${g.name}` })));
}

export function fillGames() {
  const known = currentSaved(), games = savedGames();
  $("saveForm").hidden = !hasTeams();
  $("saveName").value = suggestedName();
  $("saveButton").textContent = known ? "Save changes" : "Save this game";
  $("saveNew").hidden = !known;
  fill($("gameList"), games.length ? games.map(gameRow) : el("li", { textContent: "No saved games yet." }));
}

$("savedGames").onclick = () => { say(""); fillGames(); $("gamesDialog").showModal(); };
$("saveForm").onsubmit = e => {
  e.preventDefault();
  if (!trySave($("saveName").value, say, e.submitter === $("saveNew"))) return;
  fillGames();
  say("Game saved.");
};
