// Strong and weak sides, compared with the opponents. Works for one game or many.
import { TURNS } from "./events.js";
import { didSomething, operativeTable, worth } from "./operatives.js";
import { perAttack, round } from "./stats.js";

const sum = (stats, side, key) => stats.reduce((n, game) => n + game[side].total[key], 0);
const sumTurn = (stats, side, turn, key) => stats.reduce((n, game) => n + game[side].turns[turn][key], 0);

// Each area is measured the same way for both sides: the higher number is better.
function areasOf(stats) {
  const games = stats.length, both = measure => ({ mine: measure("mine"), theirs: measure("theirs") });
  const average = (damage, attacks) => both(side => perAttack(sum(stats, side, damage), sum(stats, side, attacks)));
  const perGame = key => both(side => sum(stats, side, key) / games);
  const attacks = key => sum(stats, "mine", key) && sum(stats, "theirs", key); // nothing to compare without both
  return [
    attacks("shots") && { name: "Shooting", unit: "damage per attack", ...average("shotDamage", "shots") },
    attacks("fights") && { name: "Fighting", unit: "damage per attack", ...average("fightDamage", "fights") },
    { name: "Taking out operatives", unit: "per game", ...perGame("kills") },
    { name: "Objectives", unit: "VP per game", ...perGame("objectiveVp") },
    { name: "Secret missions", unit: "VP per game", ...perGame("secretVp") },
    ...TURNS.map(turn => ({
      name: `Turning point ${turn}`, unit: "damage per game",
      ...both(side => sumTurn(stats, side, turn, "damage") / games),
    })),
  ].filter(Boolean);
}

export const gamesText = n => `${n} ${n === 1 ? "game" : "games"}`;
const areaText = games => ({ name, unit, mine, theirs }) => {
  const what = games === 1 ? unit.replace(/ ?per game$/, "") : unit;
  return `${name}: ${[round(mine), what].filter(x => x !== "").join(" ")}, opponent ${round(theirs)}`;
};

function bestOperatives(stats, side) {
  return operativeTable(stats, side).filter(o => worth(o) > 0).slice(0, 3).map(o => {
    const parts = [o.damage && `${o.damage} damage`, o.kills && `${o.kills} taken out`, o.vp && `${o.vp} VP`];
    return `${o.op}: ${parts.filter(Boolean).join(", ")}`;
  });
}

function advice(stats) {
  const own = operativeTable(stats, "mine"), tips = [];
  const idle = own.filter(o => !didSomething(o)).map(o => o.op);
  const lost = [...own].filter(o => o.lost).sort((a, b) => b.lost / b.games - a.lost / a.games)[0];
  const [danger] = operativeTable(stats, "theirs").filter(o => o.damage).sort((a, b) => b.damage - a.damage);
  if (idle.length) {
    tips.push(`Nothing is written down for: ${idle.join(", ")}. Use them more, or leave them at home.`);
  }
  if (lost) tips.push(`Most often lost: ${lost.op}, ${lost.lost} in ${gamesText(lost.games)}.`);
  if (danger) tips.push(`Most dangerous opponent: ${danger.op} with ${danger.damage} damage.`);
  return tips;
}

export function findings(stats) {
  const text = areaText(stats.length), areas = areasOf(stats).filter(a => round(a.mine) !== round(a.theirs));
  return {
    strong: areas.filter(a => a.mine > a.theirs).map(text),
    weak: areas.filter(a => a.mine < a.theirs).map(text),
    best: bestOperatives(stats, "mine"),
    advice: advice(stats),
  };
}
