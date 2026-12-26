// The weapons that can be chosen in "Can I shoot?", with their rules as a list of texts.
import { readOperative } from "../game/operative-text.js";

const KINDS = ["Blast", "Torrent", "Seek", "Seek Light", "Silent", "Saturate", "Heavy", "Range"];
export const KIND_WEAPONS = KINDS.map(name => ({ id: `kind|${name}`, name, rules: [name] }));
// From the Explosive Grenades equipment, which every team can choose.
export const GRENADES = [
  { id: "grenade|frag", name: "Frag grenade", rules: ["Range 6\"", "Blast 2\"", "Saturate"] },
  { id: "grenade|krak", name: "Krak grenade", rules: ["Range 6\"", "Piercing 1", "Saturate"] },
];

// The cards do not say in words which weapons are for fighting, so they are known by name or by their rules.
const MELEE = new RegExp("fist|claw|klaw|blade|sword|knife|knives|axe|choppa|bayonet|gun butt|\\bram\\b|bite|hammer"
  + "|maul|power weapon|dagger|staff|stave|club|flail|bionic|cleaver|scythe|spear|whip|fangs|talon", "i");
const FOR_SHOOTING = /^(Range|Blast|Torrent|Silent|Heavy|Seek|Saturate|Piercing)/;
export const isRanged = ({ name, rules }) => rules.some(r => FOR_SHOOTING.test(r)) || !MELEE.test(name);

// units: [{ op, text, off }], where off are weapons that were left at home.
export function weaponsOf(units) {
  const all = new Map();
  for (const { op, text, off } of units) for (const w of readOperative(text).weapons) {
    const id = `${op}|${w.name}`;
    if (!off.includes(w.base) && isRanged(w)) all.set(id, { id, name: `${op}: ${w.name}`, rules: w.rules });
  }
  return [...all.values()];
}
// "Seek Light" is not "Seek". Gives the text of the rule, such as Range 6", or nothing.
export const ruleOf = (weapon, name) => weapon?.rules.find(r => r === name
  || r.startsWith(name) && /^ ?[(\d]/.test(r.slice(name.length)));
