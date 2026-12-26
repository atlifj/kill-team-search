import test from "node:test";
import assert from "node:assert/strict";
import { canShoot } from "../site/js/core/shoot/answer.js";
import { emptySituation } from "../site/js/core/shoot/boxes.js";
import { rulesBehind } from "../site/js/core/shoot/related.js";
import { isRanged, ruleOf, weaponsOf } from "../site/js/core/shoot/weapons.js";
import { updateFinder, withoutRepeats } from "../site/js/core/search/updates.js";

const gun = (...rules) => ({ rules });
const open = { order: "engage", target: "engage", between: "nothing", height: "same", distance: "far", near: "nobody",
  map: "other" };
const ask = (change, weapon = gun()) => canShoot({ ...emptySituation(), ...open, ...change }, weapon);
const says = (result, text) => result.lines.some(l => l.text.includes(text));

test("a plain shot in the open", () => {
  assert.equal(ask({}).answer, "yes");
  assert.equal(ask({ between: "hidden" }).answer, "no");
  assert.equal(ask({ near: "enemy" }).answer, "no");
  assert.equal(ask({ near: "friend" }).answer, "no");
});
test("with a Conceal order only Silent weapons shoot", () => {
  assert.equal(ask({ order: "conceal" }).answer, "no");
  assert.equal(ask({ order: "conceal" }, gun("Silent")).answer, "yes");
  assert.equal(canShoot({ ...emptySituation(), ...open, order: "conceal" }).answer, "depends");
});
test("a target with a Conceal order is safe in cover", () => {
  const hiding = { target: "conceal", between: "light" };
  assert.equal(ask(hiding).answer, "no");
  assert.equal(ask({ ...hiding, target: "engage" }).answer, "yes");
  assert.equal(ask({ ...hiding, distance: "close" }).answer, "yes");
  assert.equal(ask({ ...hiding, distance: "" }).answer, "depends");
  assert.equal(ask({ ...hiding, height: "" }).answer, "depends");
});
test("height and Seek reach a hiding target", () => {
  const light = { target: "conceal", between: "light" }, heavy = { target: "conceal", between: "heavy" };
  assert.equal(ask({ ...light, height: "high" }).answer, "yes");
  assert.equal(ask({ ...heavy, height: "higher" }).answer, "no");
  assert.equal(ask(light, gun("Seek Light")).answer, "yes");
  assert.equal(ask(heavy, gun("Seek Light")).answer, "no");
  assert.equal(ask(heavy, gun("Seek")).answer, "yes");
});
test("terrain in the middle and smoke make it harder", () => {
  assert.ok(says(ask({ between: "middle" }), "obscured"));
  assert.ok(says(ask({ between: "smoke" }), "obscured"));
  assert.ok(!says(ask({ between: "smoke", distance: "close" }), "obscured"));
  assert.ok(says(ask({ height: "higher" }), "Accurate 2"));
});
test("maps change what explosives do", () => {
  assert.ok(says(ask({ map: "tomb" }, gun("Blast 2\"")), "Lethal 5+"));
  assert.ok(!says(ask({ map: "tomb" }), "Lethal 5+"));
  assert.ok(says(ask({ map: "gallowdark" }, gun("2\" Devastating 1")), "Lethal 5+"));
  assert.ok(says(ask({ map: "siege" }, gun("Piercing 1")), "Piercing"));
});
test("an empty form asks what matters", () => {
  const { answer, lines } = canShoot(emptySituation());
  assert.equal(answer, "depends");
  assert.equal(lines.filter(l => l.kind === "need").length, 3);
});
test("weapon rules and ranged weapons", () => {
  assert.equal(ruleOf(gun("Seek Light"), "Seek"), undefined);
  assert.equal(ruleOf(gun("Range 6\""), "Range"), "Range 6\"");
  assert.ok(ruleOf(gun("Heavy ( Dash only)"), "Heavy"));
  assert.ok(isRanged({ name: "Throwing knife", rules: ["Range 6\""] }));
  assert.ok(!isRanged({ name: "Combat knife", rules: ["Lethal 5+"] }));
  const text = "Rifle: Atk 4, Hit 3+, Dmg 3/4\nFists: Atk 3, Hit 3+, Dmg 3/4";
  assert.deepEqual(weaponsOf([{ op: "Scout", text, off: [] }]).map(w => w.name), ["Scout: Rifle"]);
});

const rule = (title, category, docName = "Core Rules", more = {}) =>
  ({ title, category, docName, docType: "Lite rules", text: "x", ...more });
test("the rules behind an answer", () => {
  const records = [rule("Heavy", "Weapon rules"), rule("Heavy Barricade", "Updates and errata"),
    rule("Bunker", "Killzone rules", "A", { of: "Killzone: Armageddon" }),
    rule("Bunker", "Killzone rules", "B", { of: "Killzone Upgrade: Compound Siege" })];
  assert.deepEqual(rulesBehind(records, [{ see: ["Heavy", "Killzone: Armageddon|Bunker"] }]),
    [records[0], records[2]]);
});
test("an update is shown under the rule it changed", () => {
  const records = [rule("Shoot", "Core rules"), rule("Actions, Shoot, Select Valid Target", "Updates and errata"),
    rule("Valid Target", "Core rules"), rule("Shoot", "Actions", "Other"),
    rule("2x Ladders", "Universal equipment"), rule("Ladders", "Updates and errata")];
  const find = updateFinder(records);
  assert.deepEqual(find(records[0]), [records[1]]);
  assert.deepEqual(find(records[2]), [records[1]]);
  assert.deepEqual(find(records[3]), []);
  assert.deepEqual(find(records[4]), [records[5]]);
  assert.deepEqual(withoutRepeats(records.slice(0, 2), find), [records[0]]);
});
