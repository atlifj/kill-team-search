// The questions of "Can I shoot?". Every box may be left empty.
export const BOXES = {
  order: { label: "Your order", options: { engage: "Engage", conceal: "Conceal" } },
  height: {
    label: "Your height", options: {
      same: "About the same as the target", high: "On Vantage, 2\" or more above it",
      higher: "On Vantage, 4\" or more above it", low: "Below it, the target is on Vantage",
    },
  },
  target: { label: "The target's order", options: { engage: "Engage", conceal: "Conceal" } },
  between: {
    label: "What is between you?", options: {
      nothing: "Nothing", light: "Light terrain, within 1\" of the target",
      heavy: "Heavy terrain, within 1\" of the target", middle: "Heavy terrain, more than 1\" from you both",
      smoke: "Smoke, around one of you", hidden: "I cannot see the target",
    },
  },
  distance: { label: "Distance", options: { close: "Within 2\"", far: "More than 2\"" } },
  near: {
    label: "Anyone within 1\"?", options: {
      nobody: "Nobody", enemy: "An enemy is next to the shooter", friend: "A friend is next to the target",
    },
  },
  map: {
    label: "Map", options: {
      volkus: "Volkus", siege: "Volkus, Compound Siege", gallowdark: "Gallowdark",
      tomb: "Tomb World", bheta: "Bheta-Decima",
      armageddon: "Armageddon", descent: "Descent (two boards)", other: "Another map",
    },
  },
};
export const emptySituation = () => ({ ...Object.fromEntries(Object.keys(BOXES).map(k => [k, ""])), weapon: "" });
export const isEmpty = situation => Object.values(situation).every(v => !v);
