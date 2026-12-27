// What the game screen shows right now. Not saved.
import { emptySituation } from "../../core/shoot/boxes.js";
import { game, saveGame } from "../../data/game-store.js";
import { $ } from "../../ui/dom.js";
import { forgetFoldOuts } from "../../ui/fold-out.js";
import { newAsk } from "../../panels/ask-panel.js";

// tool: "shoot" when "Can I shoot?" is open, "ask" when "Ask the rules" is. situation: what is chosen in its boxes.
// openCard: the operative whose card is shown. pinned: the rule shown at the top of the right side.
const fresh = () => ({
  teamFilter: "", teamQuery: "", openCard: { mine: null, theirs: null }, pinned: null, tool: "",
  situation: emptySituation(), ask: newAsk(),
});
export const view = fresh();
export function forgetView() {
  Object.assign(view, fresh());
  forgetFoldOuts();
}

let draw = () => {};
export const onRedraw = action => { draw = action; };
export const redraw = () => draw();
export function save() { saveGame(); redraw(); }

const toTop = () => { $("team").scrollTop = 0; };
export function goTo(data, step) { data.step = step; save(); toTop(); }
export function switchSide(side) { game.side = side; save(); toTop(); }
