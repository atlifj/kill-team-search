// One event as a sentence. nameOf(side, id) gives the name of an operative.
import { otherSide } from "../game/side.js";
import { ORDERS } from "./events.js";
import { SCORES } from "./scoring.js";

const dice = e => e.hits !== null && e.hits !== undefined
  && `${e.hits} hits${e.crits ? `, ${e.crits} of them critical` : ""}${e.saved ? `, ${e.saved} saved` : ""}`;

function attackText(e, nameOf) {
  const by = nameOf(e.side, e.by), target = nameOf(otherSide(e.side), e.target);
  const result = e.kill ? `took out ${target}` : e.damage ? `wounded ${target}` : `did not hurt ${target}`;
  const detail = [e.weapon, dice(e)].filter(Boolean).join(", ");
  const back = e.back ? ` ${target} did ${e.back} damage back${e.backKill ? ` and took out ${by}` : ""}.` : "";
  return `${by} ${e.how === "fight" ? "fought and" : "shot and"} ${result}: ${e.damage} damage`
    + `${detail ? ` (${detail})` : ""}.${back}`;
}

const TEXT = {
  attack: attackText,
  objective: (e, nameOf) =>
    `${e.by ? nameOf(e.side, e.by) : "The whole team"}: ${SCORES[e.what].name.toLowerCase()}`
    + `${e.label ? ` "${e.label}"` : ""}, ${e.vp} VP.`,
  ploy: e => `Used ${e.name} for ${e.cp} CP.`,
  activation: (e, nameOf) => `${nameOf(e.side, e.by)}: ${ORDERS[e.order]}. ${e.actions.join(", ") || "No actions"}.`,
};
export const eventText = (event, nameOf) => TEXT[event.type](event, nameOf);
