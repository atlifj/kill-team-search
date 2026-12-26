// The event the player is filling in now.
import { game } from "../../data/game-store.js";
import { addEvent } from "../../data/nerd-log.js";

const empty = () => ({
  by: "", target: "", how: "shoot", weapon: "", damage: 0, back: 0, out: false,
  dice: false, hits: 0, crits: 0, saved: 0,
  what: "objective", label: "", vp: 1, ploy: "", cp: 1, order: "engage", actions: [],
});
export const draft = { type: "attack", side: "mine", ...empty() };

let draw = () => {};
export const onDraftChange = action => { draw = action; };
export function change(values) { Object.assign(draft, values); draw(); }

// Another side or another kind of event starts afresh.
export const restart = values => change({ ...empty(), ...values });
export function forgetDraft() { Object.assign(draft, { type: "attack", side: "mine", ...empty() }); }

export function store(event, next = {}) {
  addEvent({ type: draft.type, side: draft.side, ...event });
  restart(next);
}
export const commandPoints = () => game[draft.side].cp;
