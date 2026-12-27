// "Write down": the form and everything written so far.
import { otherSide } from "../../core/game/side.js";
import { eventText } from "../../core/nerd/event-text.js";
import { TURNS } from "../../core/nerd/events.js";
import { game } from "../../data/game-store.js";
import { removeEvent, setTurn } from "../../data/nerd-log.js";
import { currentNames, team } from "../../data/units.js";
import { choices } from "../../ui/choices.js";
import { button, el, plainButton, where } from "../../ui/dom.js";
import { attackForm } from "./attack-form.js";
import { change, draft, restart } from "./draft.js";
import { activationForm, ployForm } from "./other-forms.js";
import { pointsForm } from "./points-form.js";

const KINDS = {
  attack: { text: "Attack", form: attackForm },
  objective: { text: "Points", form: pointsForm },
  ploy: { text: "Ploy", form: ployForm },
  activation: { text: "Activation", form: activationForm },
};

function goChoose(side) {
  game.side = side;
  game[side].step = game[side].doc ? "operatives" : "team";
  location.hash = "game";
}
const missing = side => el("p", { className: "notice" },
  `First choose ${side === "mine" ? "your" : "your opponent's"} team and who is playing. `,
  button("Choose", () => goChoose(side)));

function eventRow(event, names) {
  const undo = () => {
    if (!confirm("Remove this from the log? Wounds and points are set back too.")) return;
    removeEvent(event.id);
    change({});
  };
  return el("li", { className: `side-${event.side}` },
    el("span", {}, where(`Turning point ${event.turn}`, "small"), eventText(event, names)),
    plainButton("Remove", undo));
}

export function logTab() {
  const teams = { mine: team("mine"), theirs: team("theirs") };
  const notReady = Object.keys(teams).filter(side => !teams[side].ready);
  if (notReady.length) return notReady.map(missing);
  const names = currentNames(), events = [...game.log.events].reverse();
  const kinds = Object.entries(KINDS).map(([value, { text }]) => ({ value, text }));
  const sides = [
    { value: "mine", text: teams.mine.name, note: "My team" },
    { value: "theirs", text: teams.theirs.name, note: "Opponent" },
  ];
  return [
    choices({
      id: "turn", label: "Turning point", value: game.log.turn, change: turn => { setTurn(turn); change({}); },
      options: TURNS.map(turn => ({ value: turn, text: String(turn) })),
    }),
    el("div", { className: "sheet", ariaLabel: "Write down" },
      choices({ id: "type", value: draft.type, options: kinds, change: type => restart({ type }) }),
      choices({
        id: "side", label: "Which team?", value: draft.side, options: sides, change: side => restart({ side }),
      }),
      KINDS[draft.type].form(teams[draft.side], teams[otherSide(draft.side)])),
    el("h3", { textContent: `Written down: ${events.length}` }),
    events.length ? el("ul", { className: "list log" }, events.map(e => eventRow(e, names)))
      : where("Nothing yet. Wounds, VP and CP on the Game page change by themselves when you save here."),
  ];
}
