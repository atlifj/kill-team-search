import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { describeFile, docId, titleCase } from "../site/js/core/books/book-id.js";
import { toLines } from "../site/js/core/pdf/lines.js";
import { readPage } from "../site/js/core/pdf/read-page.js";

// Invented text, laid out like the real cards.
const item = (str, x, y, h, fontName = "body") => ({ str, width: str.length * h * 0.45, transform: [h, 0, 0, h, x,
  y], fontName });
const CARD = [595, 842], LOG = [609, 794], team = { name: "Test Team", type: "Team rules" };
const read = (items, size = CARD, meta = team, state) => readPage(toLines(items), meta, size, state);
const names = entries => entries.map(e => `${e.category}: ${e.title}${e.of ? ` [${e.of}]` : ""}`);

test("file names become document names", () => {
  assert.deepEqual(describeFile("eng_02-12_kill_team_team_rules_brood_brothers-zwwvkzz8wq-qhbgw1izoi.pdf"),
    { name: "Brood Brothers", type: "Team rules" });
  assert.deepEqual(describeFile("eng_17-12_killteam_wyrmblade_online_rules-nzx8yswdj0-9lcmzodiqo.pdf"),
    { name: "Wyrmblade", type: "Team rules" });
  assert.deepEqual(describeFile("eng_jul25_kt_lite_rules-jmjv4hdamy-qlsqxdf83p.pdf"), { name: "Core Rules",
    type: "Lite rules" });
  assert.equal(docId({ name: "Void-Dancer Troupe", type: "Team rules" }), "void-dancer-troupe-team-rules");
});
test("title case", () => {
  assert.equal(titleCase("GET STUCK IN"), "Get Stuck In");
  assert.equal(titleCase("C.A.T. UNIT"), "C.A.T. Unit");
  assert.equal(titleCase("ONE WITH THE ‘GLOOM’"), "One with the ‘Gloom’");
  assert.equal(titleCase("XV26 SHAS’VRE"), "XV26 Shas’vre");
});
test("each card on a page gets its own category, also when a sentence starts with APL", () => {
  const found = read([
    item("STRATEGY PLOY", 150, 726, 20), item("FIRST PLAN", 109, 695, 12, "t"), item("APL stat goes up.", 108, 640,
      8.5),
    item("FIREFIGHT PLOY", 348, 383, 20), item("A VERY LONG NAME THAT", 308, 352, 12, "t"), item("WRAPS", 308, 340,
      12, "t"), item("Some text.", 306, 300, 8.5),
  ]);
  assert.deepEqual(names(found), ["Strategy ploys: First Plan", "Firefight ploys: A Very Long Name That Wraps"]);
  assert.match(found[0].text, /APL stat goes up/); assert.doesNotMatch(found[0].text, /Some text/);
});
test("operatives, abilities and actions", () => {
  const found = read([
    item("APL", 359, 803, 8), item("MOVE", 385, 803, 8), item("TEST LEADER", 134, 796, 13), item("NAME", 156, 774,
      9), item("ATK", 254, 774, 9), item("HIT", 274, 774, 9), item("DMG", 290, 774, 9), item("WR", 312, 774, 9),
    item("2", 368, 787, 15), item("6\"", 393, 787, 15), item("Test gun", 156, 762, 7), item("4", 257, 762, 7),
      item("3+", 275, 762, 7), item("3/4", 291, 762, 7), item("Range 8\"", 312, 762, 7),
    item("Bold Move:", 134, 732, 7, "bold"), item("Does a thing.", 168, 732, 7), item("CYBER operative to have:",
      134, 700, 7, "bold"), item("x y", 215, 700, 7),
    item("SIGNAL", 304, 732, 8), item("1AP", 448, 732, 8), item("Effect text.", 306, 720, 7),
  ]);
  assert.deepEqual(names(found), ["Operatives: Test Leader", "Abilities: Bold Move [Test Leader]",
    "Actions: Signal [Test Leader]"]);
  assert.match(found[0].text, /^APL 2 · Move 6"\nTest gun: Atk 4, Hit 3\+, Dmg 3\/4, Range 8"\n/);
  assert.match(found[0].text, /SIGNAL 1AP\nEffect text/);
  assert.match(found[2].text, /Effect text/); assert.doesNotMatch(found[1].text, /Effect text/);
});
test("quotes from the miniature guide are never read as names", () => {
  const guide = [item("OPERATIVES", 70, 686, 50), item("LET NOTHING STOP YOU", 328, 267, 14)];
  assert.deepEqual(read(guide, LOG), []);
});
test("update log headings are errata, not rules", () => {
  const state = {};
  const found = read([item("TEST TEAM: UPDATE LOG", 127, 686, 30.5), item("OCTOBER ’26", 471, 607, 17),
    item("FACTION RULES, POISON", 70, 542, 12), item("Changed.", 70, 530, 8.5)], LOG, team, state);
  assert.deepEqual(names(found), ["Updates and errata: Faction Rules, Poison"]);
});

test("mission packs and killzones are not teams", () => {
  assert.deepEqual(describeFile("eng_aug25_kt_typhon_mission_pack-ydwnd50fsr-2twheuflko.pdf"),
    { name: "Typhon", type: "Mission pack" });
  assert.deepEqual(describeFile("eng_28-10_kill_team_mission_packs_killzone_tomb_world-pusprfnlhc-75arwn1hqp.pdf"),
    { name: "Killzone: Tomb World", type: "Killzone" });
  assert.deepEqual(describeFile("eng_killzone_tomb_world_update_log-ptyzlo3dfr-ivlzsazxnf.pdf"),
    { name: "Killzone: Tomb World", type: "Update log" });
});
test("a killzone page", () => {
  const lines = toLines([item("KILLZONE: MOON » TERRAIN RULES", 20, 780, 18), item("CRATER", 20, 700, 17),
    item("A big hole.", 20, 680, 9), item("A", 100, 660, 9), item("It is deep.", 320, 700, 9),
    item("DUST (LIGHT)", 320, 600, 17)]);
  const found = readPage(lines, { name: "Moon", type: "Killzone" }, [609, 794], {});
  const about = { category: "Killzone rules", of: "Killzone: Moon" };
  assert.deepEqual(found, [{ title: "Crater", ...about, text: "A big hole.\nIt is deep." },
    { title: "Dust (Light)", ...about, text: "Light terrain." }]);
});
test("public index holds names and page numbers only", () => {
  const { docs } = JSON.parse(fs.readFileSync(new URL("../site/index.json", import.meta.url)));
  assert.equal(new Set(docs.map(d => d.id)).size, docs.length);
  for (const d of docs) {
    assert.deepEqual(Object.keys(d).filter(k => k !== "roster"), ["id", "name", "type", "entries"]);
    assert.ok(d.entries.length, d.name);
    for (const e of d.entries) {
      assert.ok(Object.keys(e).every(k => ["title", "category", "page", "of", "extraEquipment"].includes(k)));
      assert.ok(e.title.length < 130 && !/[“”"•\n]/.test(e.title.replace(/\d"/, "")), e.title);
    }
    if (d.type === "Team rules") for (const c of [...(d.name === "Exaction Squad" ? [] : ["Team selection"]),
      "Operatives", "Strategy ploys", "Firefight ploys", "Faction equipment"])
      assert.ok(d.entries.some(e => e.category === c), `${d.name} has no ${c}`);
  }
});
