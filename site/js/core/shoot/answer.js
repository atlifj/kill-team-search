// "Can I shoot?": yes, no or it depends, and why. Written in our own words, never the text of the rules.
// see: names of the entries in the rulebooks that say it.
import { mapNotes } from "./maps.js";
import { height, obscured, target } from "./target.js";
import { ruleOf } from "./weapons.js";

function shooter(s, weapon, say) {
  if (s.near === "enemy") {
    say.no("You cannot shoot while an enemy is within 1\" of the shooter. Fight or fall back instead.", "Shoot");
  }
  if (s.near === "friend") say.no("You cannot choose a target that has your own operative within 1\" of it.", "Shoot");
  if (!s.near) {
    say.note("Check that no enemy is within 1\" of the shooter and no friend within 1\" of the target.", "Shoot");
  }
  if (!s.order) return say.need("What is your order? With Conceal only a Silent weapon can shoot.", "Silent");
  if (s.order === "engage") return;
  if (ruleOf(weapon, "Silent")) {
    return say.note("The weapon is Silent, so it can shoot with a Conceal order.", "Silent");
  }
  const text = "With a Conceal order only a Silent weapon can shoot.";
  return weapon ? say.no(text, "Shoot", "Silent") : say.need(`Which weapon? ${text}`, "Silent");
}

function weaponNotes(weapon, say) {
  const has = name => ruleOf(weapon, name), range = has("Range"), heavy = has("Heavy");
  if (range) say.note(`${range.split(",")[0]}: the target must be within that distance.`, "Range");
  if (heavy) {
    const move = heavy.match(/\(\s*(.+?) only\)/i)?.[1];
    say.note(move ? `Heavy: ${move} is the only move you can make in the same activation.`
      : "Heavy: you cannot move and shoot with it in the same activation.", "Heavy");
  }
  if (has("Blast")) {
    say.note("Blast also hits everyone near the target that the target can see, friends too, whatever their order.",
      "Blast");
  }
  if (has("Torrent")) say.note("Torrent: every extra target must also be one you are allowed to shoot.", "Torrent");
}

// situation: from emptySituation(). weapon: { rules } or nothing.
export function canShoot(situation, weapon) {
  const lines = [];
  const add = kind => (text, ...see) => { lines.push({ kind, text, see }); };
  const say = { no: add("no"), need: add("need"), note: add("note") };
  shooter(situation, weapon, say);
  target(situation, weapon, say);
  obscured(situation, say);
  height(situation, say);
  weaponNotes(weapon, say);
  mapNotes(situation, weapon, say);
  const has = kind => lines.some(l => l.kind === kind), answer = has("no") ? "no" : has("need") ? "depends" : "yes";
  const order = ["no", "need", "note"];
  return { answer, lines: lines.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)) };
}
