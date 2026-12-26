// The text of an operative's card -> its stats, weapons and rules.
import { fold } from "../search/query.js";

const WEAPON = /^(.+): Atk (\d+), Hit ([^,]*), Dmg ([^,]*)(?:, (.*))?$/;

const readStats = line => line.split(" · ").map(s => {
  const i = s.lastIndexOf(" ");
  return [s.slice(0, i), s.slice(i + 1)];
});
const readWeapon = ([, name, atk, hit, dmg, rules]) => ({
  name, base: name.replace(/\s*\([^)]*\)$/, ""), atk, hit, dmg, rules: rules ? rules.split(/, (?=[A-Z])/) : [],
});

export function readOperative(text = "") {
  const out = { stats: [], weapons: [], rules: [], keywords: "" };
  for (const line of text.split("\n")) {
    const weapon = line.match(WEAPON);
    if (/^APL \d/.test(line) && !out.stats.length) out.stats = readStats(line);
    else if (weapon) out.weapons.push(readWeapon(weapon));
    else if (line.startsWith("Keywords: ")) out.keywords = line.slice(10).replace(/ ,/g, ",");
    else if (line) out.rules.push(line);
  }
  return out;
}

export const woundsOf = text => Number(readOperative(text).stats.find(s => s[0] === "Wounds")?.[1]) || 0;
export const weaponsOf = text => [...new Set(readOperative(text).weapons.map(w => w.base))];

// "flamer and bayonet" -> the weapons this one does not carry.
export function weaponsLeftOut(text, variant) {
  const all = weaponsOf(text), carried = all.filter(w => fold(variant || "").includes(fold(w)));
  return carried.length ? all.filter(w => !carried.includes(w)) : [];
}

// Fewer than half of its wounds left: injured. None left: incapacitated.
export const woundState = (left, max) => (left <= 0 ? "out" : left * 2 < max ? "injured" : "");
