// The kinds of entries, in the order they are shown.
const ORDER = [
  "Team selection", "Operatives", "Abilities", "Actions", "Faction rules", "Strategy ploys", "Firefight ploys",
  "Faction equipment", "Universal equipment", "Markers and tokens", "Core rules", "Weapon rules", "Killzone rules",
  "Tournament", "Updates and errata", "Missions",
];
export const PLOYS = ["Strategy ploys", "Firefight ploys"];

const place = category => ORDER.indexOf(category) + 1 || 99;
export const byOrder = (a, b) => place(a) - place(b);
