import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { checkRoster } from "../site/js/core/roster/check-roster.js";
import { chosenOperatives, eachOperative, rosterOf } from "../site/js/core/roster/chosen.js";
import { readRoster } from "../site/js/core/roster/read-roster.js";

const roster = { groups: [{ fixed: 1, op: "Boss" }, { count: 3, choices: [{ op: "Grunt" }, { op: "Medic", max: 1 },
  { op: "Pet", max: 1, weight: 0.5 }, { op: "Hawk", max: 1, weight: 0.5 }, { op: "Gunner", variant: "flamer",
  max: 1 }, { op: "Gunner", variant: "plasma", max: 1 }] },
  { needs: "Whistle", choices: [{ op: "Rat" }] }], limits: [{ max: 1, ops: ["Gunner|flamer", "Gunner|plasma"] }],
    requires: [{ op: "Pet", needs: "Medic" }] };
const pick = (...keys) => keys.map(key => ({ group: 1, key, off: [] }));

test("counts selections, halves included", () => {
  const full = checkRoster(roster, pick("Grunt", "Medic", "Pet", "Hawk"));
  assert.equal(full.groups[1].used, 3); assert.equal(full.complete, true); assert.deepEqual(full.warnings, []);
  assert.equal(checkRoster(roster, pick("Grunt")).complete, false);
});
test("warns about too many, repeats, shared limits and missing partners", () => {
  assert.match(checkRoster(roster, pick("Grunt", "Grunt", "Grunt", "Grunt")).warnings.join(), /4 chosen, but only 3/);
  assert.match(checkRoster(roster, pick("Medic", "Medic")).warnings.join(), /Only 1 Medic/);
  assert.match(checkRoster(roster, pick("Gunner|flamer", "Gunner|plasma")).warnings.join(), /in total of: Gunner/);
  assert.match(checkRoster(roster, pick("Pet")).warnings.join(), /Pet needs Medic/);
});
test("the chosen team has fixed operatives first and groups equal ones", () => {
  const list = chosenOperatives(roster, [...pick("Medic", "Grunt", "Grunt"), { group: 2, key: "Rat", off: [] }], []);
  assert.deepEqual(list.map(o => `${o.count} ${o.op}`), ["1 Boss", "2 Grunt", "1 Medic"]);
  assert.ok(chosenOperatives(roster, [{ group: 2, key: "Rat", off: [] }], ["Whistle"]).some(o => o.op === "Rat"));
});
test("a team without a selection card can be chosen freely", () => {
  const free = rosterOf({}, [{ title: "A" }, { title: "B" }]);
  assert.deepEqual(checkRoster(free, [{ group: 0, key: "A" }, { group: 0, key: "A" }]).warnings, []);
});
test("reads the lines of a selection card", () => {
  const items = [{ kind: "group", text: "1 TEST LEADER operative with one of the following options:", marks: [] },
    { kind: "choice", text: "Pistol; sword", marks: [] },
    { kind: "group", text: "4 TEST operatives selected from the following list:", marks: [] },
    { kind: "choice", text: "TROOPER", marks: [] }, { kind: "choice", text: "DEMO-TROOPER", marks: [] },
    { kind: "note", text: "Other than TROOPER operatives, "
      + "your kill team can only include each operative on this list once.", marks: [] }];
  const r = readRoster(items, ["Test Leader", "Test Trooper", "Test Demo-Trooper"]
    .map(title => ({ title, text: "" })), "Test");
  assert.deepEqual(r.groups[0], { fixed: 1, op: "Test Leader" });
  assert.equal(r.groups[1].count, 4);
  assert.deepEqual(r.groups[1].choices, [{ op: "Test Trooper" }, { op: "Test Demo-Trooper", max: 1 }]);
});
test("every team in the index can be put together", () => {
  const { docs } = JSON.parse(fs.readFileSync("site/index.json", "utf8")),
    teams = docs.filter(d => d.type === "Team rules");
  assert.equal(docs.flatMap(d => d.entries).filter(e => e.category === "Universal equipment").length, 11);
  for (const d of teams) {
    const names = new Set(d.entries.filter(e => e.category === "Operatives").map(e => e.title));
    assert.equal(d.entries.filter(e => e.category === "Faction equipment").length, 4, d.name);
    if (d.name === "Exaction Squad") { assert.equal(d.roster, undefined); continue; }
    assert.ok(d.roster.groups.length, d.name);
    for (const g of d.roster.groups) {
      assert.ok(g.fixed > 0 && g.op || g.choices?.length, d.name);
      for (const c of [g, ...(g.choices || [])]) if (c.op && !c.noCard) assert.ok(names.has(c.op),
        `${d.name}: ${c.op}`);
    }
    for (const l of d.roster.limits || []) assert.ok(l.max > 0 && l.ops.length > 1, d.name);
    // Only names and numbers may be public, never rule text.
    for (const word of JSON.stringify(d.roster).match(/"[^"]*"/g)) assert.ok(word.length < 90, word);
  }
});
test("equal operatives get their own number and id", () => {
  const list = eachOperative([
    { op: "Boy", count: 2 }, { op: "Boy", off: ["x"], count: 1 }, { op: "Nob", count: 1 },
  ]);
  assert.deepEqual(list.map(o => [o.op, o.nr]), [["Boy", 1], ["Boy", 2], ["Boy", 3], ["Nob", 0]]);
  assert.equal(new Set(list.map(o => o.id)).size, 4);
});
