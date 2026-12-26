// The game screen. Left: my team or the opponent's. Right: the shared rules.
import { game, saveGame } from "../../data/game-store.js";
import { library } from "../../data/library.js";
import { $, onPress } from "../../ui/dom.js";
import { setTerms } from "../../ui/terms.js";
import { renderRules } from "./rules-panel.js";
import { renderTeam } from "./team-panel.js";
import { forgetView, onRedraw, view } from "./view.js";

const scrolled = { mine: 0, theirs: 0 };
// "Can I shoot?" and "Ask the rules" depend on the teams and on who is still in the game.
function renderBoth() {
  renderTeam();
  if (view.tool) renderRules();
}
onRedraw(renderBoth);

// On a small screen one side is shown at a time.
function show(what) { $("game").dataset.show = what; renderTeam(); }

function showSide(side) {
  scrolled[game.side] = $("team").scrollTop;
  if (game.side !== side) view.teamQuery = "";
  game.side = side;
  saveGame();
  show("team");
  $("team").scrollTop = scrolled[side];
}
onPress("button[data-side]", node => showSide(node.dataset.side));
onPress("button[data-show=rules]", () => show("rules"));

function openRule(record) {
  view.pinned = record;
  show("rules");
  location.hash = "game";
  renderRules();
  $("rules").scrollTop = 0;
}

// After another game is opened or a new one started.
export function resetGameScreen() {
  forgetView();
  scrolled.mine = scrolled.theirs = 0;
  location.hash = "game";
  show("team");
  $("team").scrollTop = 0;
  renderRules();
}

// Wounds and points may have changed on the Uber nerd page, and the key for questions under Settings.
export const showGame = renderBoth;

export function refreshGame() {
  setTerms(library.records, openRule);
  renderTeam();
  renderRules();
}
