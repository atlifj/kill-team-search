// What the players write down in "Uber nerd", and what it does to the counters.
// attack:     { side, by, target, how, weapon, dice, hits, crits, saved, damage, back, kill, backKill }
// objective:  { side, by, what, label, vp }
// ploy:       { side, name, cp }
// activation: { side, by, order, actions }
// Everything also has { id, turn, type }. by and target are ids of single operatives.
import { otherSide } from "../game/side.js";

export const TURNS = [1, 2, 3, 4];
export const HOW = { shoot: "Shoot", fight: "Fight" };
export const WHAT = { objective: "Objective", secret: "Secret mission" };
export const ORDERS = { engage: "Engage", conceal: "Conceal" };
export const ACTIONS = [
  "Reposition", "Dash", "Fall Back", "Charge", "Shoot", "Fight", "Pick Up Marker", "Place Marker", "Mission action",
  "Own special action",
];

// id: the report that is made from this log.
export const makeLog = (saved = {}) => ({ id: "", turn: 1, events: [], ...structuredClone(saved) });

function hurt(side, id, amount) {
  const damage = Math.max(0, (side.damage[id] || 0) + amount);
  if (damage) side.damage[id] = damage; else delete side.damage[id];
}

// direction 1 writes the event on the counters, -1 takes it back.
export function applyEvent(game, event, direction = 1) {
  const own = game[event.side], other = game[otherSide(event.side)];
  if (event.type === "attack") {
    hurt(other, event.target, event.damage * direction);
    hurt(own, event.by, (event.back || 0) * direction);
  }
  if (event.type === "objective") own.vp = Math.max(0, own.vp + event.vp * direction);
  if (event.type === "ploy") own.cp = Math.max(0, own.cp - event.cp * direction);
}

// Damage cannot be more than the wounds that are left. left is null when the wounds are not known.
export function landDamage(damage, left, saidOut = false) {
  if (left === null) return { damage, out: saidOut };
  return { damage: Math.min(damage, left), out: left > 0 && damage >= left };
}
