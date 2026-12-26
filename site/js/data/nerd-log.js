// The "Uber nerd" log of the game that is open now.
import { applyEvent } from "../core/nerd/events.js";
import { game, saveGame } from "./game-store.js";

export function addEvent(event) {
  const log = game.log, full = { id: crypto.randomUUID(), turn: log.turn, ...event };
  log.id ||= crypto.randomUUID();
  log.events.push(full);
  applyEvent(game, full);
  saveGame();
}

export function removeEvent(id) {
  const event = game.log.events.find(e => e.id === id);
  game.log.events = game.log.events.filter(e => e !== event);
  applyEvent(game, event, -1);
  saveGame();
}

export function setTurn(turn) { game.log.turn = turn; saveGame(); }
export const hasLog = () => game.log.events.length > 0;
