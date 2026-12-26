// How victory points are scored in Approved Ops 2026. Only names and numbers, never the text of the rules.
export const CRIT_OPS = [
  "Secure", "Loot", "Transmission", "Align Data-Spirits", "Sacred Ground", "Key Extraction", "Signal Pulse",
  "Unlock Archeotech", "Sequence Code",
];
export const TAC_OPS = [
  "Scout Ahead", "Flare Signal", "Scan Enemy Position", "Targeted for Elimination", "Blood Rites", "Trophies",
  "Seekers", "Secure Perimeter", "Ritual", "Sabotage", "Place Devices", "Intercept Enemy Plans",
];
export const MARKERS = ["My objective", "Centre objective", "Opponent's objective"];

// Every op, with the most points it can give. key: where the points are counted.
export const OPS = {
  crit: { name: "Crit op", key: "objectiveVp", max: 6 },
  tac: { name: "Tac op", key: "secretVp", max: 6 },
  kill: { name: "Kill op", key: "killVp", max: 6 },
  primary: { name: "Primary op", key: "primaryVp", max: 3 },
};
// What can be written down. Captured objectives give points to the crit op.
export const SCORES = {
  capture: { name: "Objective captured", op: "crit", count: "captures" },
  objective: { name: "Crit op", op: "crit", count: "objectives" },
  secret: { name: "Tac op", op: "tac", count: "secrets" },
  kill: { name: "Kill op", op: "kill" },
  primary: { name: "Primary op", op: "primary" },
};

// How many must be taken out for each kill grade, by how many the opponent started with.
const KILL_GRADES = {
  5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 5, 6], 7: [1, 3, 4, 6, 7], 8: [2, 3, 5, 6, 8], 9: [2, 4, 5, 7, 9],
  10: [2, 4, 6, 8, 10], 11: [2, 4, 7, 9, 11], 12: [2, 5, 7, 10, 12], 13: [3, 5, 8, 10, 13], 14: [3, 6, 8, 11, 14],
};
// null when the table does not have a team of this size.
export const killGrade = (started, out) => KILL_GRADES[started]?.filter(n => out >= n).length ?? null;

// Points of one side in one op so far.
export const scoredIn = (events, side, op) => events
  .filter(e => e.type === "objective" && e.side === side && SCORES[e.what].op === op)
  .reduce((sum, e) => sum + e.vp, 0);
export const primaryBonus = vp => Math.ceil(vp / 2);
