// Save, open and end games. Saved games stay in this browser.
import { currentSaved, deleteGame, game, hasTeams, isSaved, loadGame, newGame, savedGames, storeGame } from "./game-state.js";
import { library } from "./library.js";
import { resetGameView } from "./game-view.js";
import { $, el } from "./ui.js";

const teamName = side => library.docs.get(side.doc)?.name || "No team";
const suggested = () => currentSaved()?.name || [game.mine, game.theirs].filter(s => s.doc).map(teamName).join(" vs ");
const when = date => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const say = (id, text) => { $(id).textContent = text; };
function store(id, name, asNew) {
  try { storeGame(name.trim() || suggested(), asNew); return true; } catch (error) { console.warn(error); say(id, "The game could not be saved. The browser may be out of space."); return false; }
}

function fillGames() {
  const known = currentSaved();
  $("saveForm").hidden = !hasTeams(); $("saveName").value = suggested();
  $("saveButton").textContent = known ? "Save changes" : "Save this game"; $("saveNew").hidden = !known;
  $("gameList").replaceChildren(...savedGames().length ? savedGames().map(g => el("li", {},
    el("span", {}, el("b", { textContent: g.name }), el("small", { className: "where", textContent: `${teamName(g.mine)} vs ${teamName(g.theirs)}${g.mine.vp || g.theirs.vp ? ` · ${g.mine.vp || 0}–${g.theirs.vp || 0} VP` : ""} · ${when(g.date)}${g.id === known?.id ? " · open now" : ""}` })),
    el("span", { className: "row" }, el("button", { type: "button", textContent: "Open", ariaLabel: `Open ${g.name}`, onclick: () => {
      if (hasTeams() && !isSaved() && !confirm("The game you have open is not saved. Open the other one anyway?")) return;
      loadGame(g.id); $("gamesDialog").close(); location.hash = "game"; resetGameView();
    } }), el("button", { type: "button", className: "plain", textContent: "Delete", ariaLabel: `Delete ${g.name}`, onclick: () => { if (confirm(`Delete "${g.name}"? This cannot be undone.`)) { deleteGame(g.id); fillGames(); } } })))) : [el("li", { textContent: "No saved games yet." })]);
}
$("savedGames").onclick = () => { say("gameStatus", ""); fillGames(); $("gamesDialog").showModal(); };
$("saveForm").onsubmit = e => { e.preventDefault(); if (store("gameStatus", $("saveName").value, e.submitter === $("saveNew"))) { fillGames(); say("gameStatus", "Game saved."); } };

$("endGame").onclick = () => {
  const saved = isSaved(); say("endStatus", saved ? "All your choices are saved." : "");
  $("endScore").textContent = game.mine.vp || game.theirs.vp ? `${teamName(game.mine)} ${game.mine.vp} – ${game.theirs.vp} ${teamName(game.theirs)}` : "";
  $("endName").value = suggested(); $("endNameLabel").hidden = $("saveAndEnd").hidden = saved; $("justEnd").textContent = saved ? "End game" : "End without saving";
  $("endDialog").showModal();
};
const end = () => { $("endDialog").close(); newGame(); location.hash = "game"; resetGameView(); };
$("endForm").onsubmit = e => { e.preventDefault(); if ($("saveAndEnd").hidden || store("endStatus", $("endName").value)) end(); };
$("justEnd").onclick = end;
for (const button of document.querySelectorAll("dialog [data-close]")) button.onclick = () => button.closest("dialog").close();
