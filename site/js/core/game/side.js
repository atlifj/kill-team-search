// One player's side of a game: the team, what was chosen, and the counters.
export const SIDES = ["mine", "theirs"];
export const otherSide = side => (side === "mine" ? "theirs" : "mine");
export const START_CP = 2;

const startCounters = () => ({ cp: START_CP, vp: 0, damage: {} });
const emptySide = () => ({
  doc: "", picks: [], equipment: [], ploys: [], step: "team", tab: "operatives", ...startCounters(),
});

// Fills in what is missing, so games saved by older versions still open.
export const makeSide = (saved = {}) => ({ ...emptySide(), ...structuredClone(saved) });
export const resetCounters = side => Object.assign(side, startCounters());

// Two games are the same when nothing that matters differs.
export const sameGame = (a, b) => {
  const sides = game => SIDES.map(s => {
    const side = makeSide(game[s]);
    return [side.doc, side.picks, side.equipment, side.ploys, side.cp, side.vp, Object.entries(side.damage).sort()];
  });
  const content = game => JSON.stringify([sides(game), game.log?.turn || 1, game.log?.events || []]);
  return content(a) === content(b);
};
