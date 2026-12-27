// Events and reports that the "Uber nerd" tests share.
export const attack = more => ({
  type: "attack", side: "mine", by: "Boss||1", target: "Grunt||1", how: "shoot", weapon: "Gun", dice: 4, hits: null,
  damage: 5, back: 0, kill: false, backKill: false, ...more,
});
export const unit = (op, wounds) => ({ id: `${op}||1`, op, name: op, wounds, left: wounds });
export const report = (events, more = {}) => ({
  id: "r1", name: "A vs B", date: "2026-12-01T10:00:00.000Z",
  mine: { doc: "a", name: "A", vp: 5, units: [unit("Boss", 12), unit("Medic", 8)] },
  theirs: { doc: "b", name: "B", vp: 3, units: [unit("Grunt", 7)] },
  events: events.map((e, i) => ({ id: String(i), turn: 1, ...e })), ...more,
});

export const score = (what, vp, more = {}) =>
  ({ type: "objective", side: "mine", by: "", what, label: "", vp, ...more });
