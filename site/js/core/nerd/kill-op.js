// Which operatives do not count for the opponent's kill op, read from the rulebooks.
import { killGrade } from "./scoring.js";

const IGNORED = /ignored for your opponent[’'‘]s kill/i;
const flat = (text = "") => text.replace(/\s+/g, " ");

// text: the card of the operative. rules: the faction rules of its team. page: the whole page the card is on.
// A faction rule can say it for a whole keyword, such as Mutoid Vermin. So can a rule printed beside the cards:
// "Drone: ..." is for everyone with the keyword DRONE.
export function countsForKillOp(text = "", rules = [], page = "") {
  if (IGNORED.test(flat(text))) return false;
  const keywords = (text.match(/Keywords: (.*)/)?.[1] || "").split(/ ?, ?/).map(k => k.trim());
  const has = name => keywords.includes(name.toUpperCase());
  if (rules.some(r => IGNORED.test(flat(r.text)) && has(r.title))) return false;
  const beside = IGNORED.test(flat(page)) ? [...flat(page).matchAll(/\b([A-Z][a-z]+):/g)].map(m => m[1]) : [];
  return !beside.some(has);
}

// How many of a team are out of the game, by its units { name, counts, wounds }. ignored: names the rules leave out.
// null when the wounds are not known, so nothing can be counted.
export function countKills(units) {
  if (!units.some(u => u.wounds)) return null;
  const counted = units.filter(u => u.counts), out = counted.filter(u => u.wounds?.state === "out").length;
  return {
    out, started: counted.length, grade: killGrade(counted.length, out),
    ignored: units.filter(u => !u.counts).map(u => u.name),
  };
}
