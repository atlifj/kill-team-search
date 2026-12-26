import test from "node:test";
import assert from "node:assert/strict";
import { pickNew } from "../site/js/core/books/new-files.js";
import { toReference } from "../site/js/core/books/reference.js";
import { snippet, splitMatches } from "../site/js/core/search/excerpt.js";
import { parseQuery } from "../site/js/core/search/query.js";
import { buildRecords, search } from "../site/js/core/search/search.js";

const doc = { id: "a", name: "Hearthkyn", type: "Team rules", entries: [
  { title: "Dôzr", category: "Operatives", page: 1 }, { title: "Faction Rules, Grudge",
    category: "Updates and errata", page: 9 },
  { title: "Grudge", category: "Faction rules", page: 6 }, { title: "T’au Trick", category: "Abilities", page: 2,
    of: "Dôzr" }] };
const book = { ...doc, pages: ["dozr full page", "banana on page two"], entries: doc.entries.map(e => ({ ...e,
  text: e.title === "Grudge" ? "Hidden words here" : "" })) };
const titles = (records, options) => search(records, options).map(r => r.title);

test("finds names without accents or quotes", () => {
  const records = buildRecords([doc], []);
  assert.equal(titles(records, { query: "dozr" })[0], "Dôzr");
  assert.deepEqual(titles(records, { query: "tau" }), ["T’au Trick"]);
});
test("exact name ranks above errata", () => assert.deepEqual(titles(buildRecords([doc], []), { query: "grudge" }),
  ["Grudge", "Faction Rules, Grudge"]));
test("a rule ranks above errata that start with its name", () => {
  const d = { ...doc, entries: [{ title: "Dôzr Operative, Brawler Rule", category: "Updates and errata", page: 9 },
    { title: "Hearthkyn Dôzr", category: "Operatives", page: 1 }] };
  assert.equal(titles(buildRecords([d], []), { query: "dozr" })[0], "Hearthkyn Dôzr");
});
test("nothing without a query or filter; filters work alone", () => {
  const records = buildRecords([doc], []);
  assert.deepEqual(titles(records, {}), []); assert.equal(titles(records, { doc: "a" }).length, 4);
  assert.deepEqual(titles(records, { doc: "a", category: "Operatives" }), ["Dôzr"]);
});
test("a book on the device replaces the public reference and is searched in full", () => {
  const records = buildRecords([doc], [book]);
  assert.deepEqual(titles(records, { query: "hidden words" }), ["Grudge"]);
  assert.deepEqual(titles(records, { query: "banana" }), ["Hearthkyn, page 2"]);
  assert.equal(titles(records, { query: "dozr" }).filter(t => t === "Dôzr").length, 1);
});
test("public reference drops all rule text", () => assert.doesNotMatch(JSON.stringify(toReference(book)),
  /Hidden|banana|text|pages/));
test("highlighting treats special characters as text", () => assert.deepEqual(splitMatches("a (b) c", "(b)"),
  ["a ", "(b)", " c"]));
test("snippet shows the part that matched", () => assert.match(snippet("x ".repeat(600) + "needle end", "needle"),
  /^….*needle end$/));

test("a folder gives only new and changed files, and the newest copy of each", () => {
  const books = [{ id: "a", size: 1 }, { id: "b", size: 1 }, { id: "old" }];
  const files = [{ id: "a", size: 1 }, { id: "b", size: 2 }, { id: "old", size: 5 }, { id: "c", size: 1,
    modified: 1 }, { id: "c", size: 2, modified: 2 }];
  assert.deepEqual(pickNew(files, books).map(f => [f.id, f.size]), [["b", 2], ["c", 2]]);
  assert.deepEqual(pickNew([{ id: "x", name: "x.pdf", size: 1 }], [{ id: "renamed", file: "x.pdf", size: 1 }]), []);
});

test("search signs work like on Google", () => {
  const d = { id: "k", name: "K", type: "Team rules", pages: [],
    entries: Object.entries({ A: "charge and fight in control range", B: "charge only", C: "range control shoot",
    D: "shooting with Lethal 5+", E: "Lethal 5 shoot", F: "fight\nback" }).map(([title,
    text]) => ({ title: "Rule " + title, category: "Actions", page: 1, text })) };
  const records = buildRecords([], [d]), find = query => titles(records,
    { query }).map(t => t.at(-1)).sort().join("");
  assert.equal(find("charge fight"), "A");
  assert.equal(find("charge + fight"), "A");
  assert.equal(find("charge+fight"), "A");
  assert.equal(find("+charge"), "AB");
  assert.equal(find('"control range"'), "A");
  assert.equal(find("control range"), "AC");
  assert.equal(find("“control range”"), "A");
  assert.equal(find('"fight back"'), "F");
  assert.equal(find('"shoot"'), "CE"); assert.equal(find("shoot"), "CDE");
  assert.equal(find("back | only"), "BF");
  assert.equal(find("back OR only"), "BF");
  assert.equal(find("back|only"), "BF");
  assert.equal(find("charge fight | only"), "AB");
  assert.equal(find("charge -fight"), "B"); assert.equal(find('charge -"control range"'), "B");
  assert.equal(find("lethal 5+"), "D");
  assert.equal(find('"lethal 5+"'), "D");
  assert.equal(find("5+ + lethal"), "D");
  for (const unfinished of ['"', "|", "+", "-", "charge |", 'charge "', "charge +", "charge -",
    "| charge"]) assert.doesNotThrow(() => find(unfinished));
  assert.equal(find("charge |"), "AB"); assert.equal(find('"control ran'), ""); assert.equal(find("|"), "");
});
test("highlighting follows the search signs", () => {
  assert.deepEqual(splitMatches("Charge or fight now", 'charge | "fight" -now'), ["", "Charge", " or ", "fight",
    " now"]);
  assert.equal(parseQuery("t’au").terms[0].text, "tau");
});
