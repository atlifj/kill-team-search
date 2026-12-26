// The rules in these tests are invented.
import test from "node:test";
import assert from "node:assert/strict";
import { chooseRules } from "../site/js/core/ask/choose-rules.js";
import { costOf, errorText, readAnswer } from "../site/js/core/ask/read-answer.js";
import { makeRequest } from "../site/js/core/ask/request.js";
import { buildRecords } from "../site/js/core/search/search.js";

const entry = (title, category, text, more) => ({ title, category, page: 1, text, ...more });
const filler = Array.from({ length: 30 }, (_, i) => entry(`Rule ${i}`, "Killzone rules", "Something about walls."));
const books = [
  { id: "core", name: "Core Rules", type: "Lite rules", entries: [
    entry("Jump", "Core rules", "Move up."), entry("Heading", "Core rules", " ")] },
  { id: "frogs", name: "Frogs", type: "Team rules", entries: [entry("Tongue", "Abilities", "Pull a fly.")] },
  { id: "newts", name: "Newts", type: "Team rules", entries: [entry("Swamp Walk", "Abilities", "Ignore water.")] },
  { id: "moon", name: "Killzone: Moon", type: "Killzone", entries: [
    ...filler, entry("Crater", "Killzone rules", "A deep hole.")] },
];
const records = buildRecords([{ id: "far", name: "Far", type: "Team rules", entries: [entry("Crater", "Abilities")] }],
  books);
const names = list => list.map(r => r.title);

test("the shared rules and the chosen teams always go along, the rest only when it fits", () => {
  const { fixed, found } = chooseRules(records, "Is there cover in a crater?", ["frogs"]);
  assert.deepEqual(names(fixed), ["Jump", "Tongue"]);
  assert.deepEqual(names(found), ["Crater"]);
  assert.deepEqual(chooseRules(records, "swamp", ["frogs"]).found, []);
  assert.deepEqual(names(chooseRules(records, "swamp").found), ["Swamp Walk"]);
  assert.deepEqual(chooseRules(records, "Má ég hoppa?").found, []);
});
test("the question goes last and only the unchanging part is kept", () => {
  const { fixed, found } = chooseRules(records, "crater", ["frogs"]);
  const { body, sources } = makeRequest({ question: "Why?", fixed, found, teams: [{ name: "Frogs", who: "My team" }] });
  const [core, frogs, moon, question] = body.messages[0].content;
  assert.deepEqual([core, frogs, moon].map(d => Boolean(d.cache_control)), [false, true, false]);
  assert.equal(question.text, "My team: Frogs.\n\nWhy?");
  assert.match(core.source.content[0].text, /^Jump \(Core rules, page 1\)\nMove up\.$/);
  assert.deepEqual(sources.map(names), [["Jump"], ["Tongue"], ["Crater"]]);
  assert.ok(body.messages[0].content.slice(0, 3).every(d => d.citations.enabled));
});
test("every citation leads to its rule, and each rule has one number", () => {
  const sources = [[{ title: "A" }, { title: "B" }], [{ title: "C" }]];
  const cite = (document_index, start) => ({
    type: "content_block_location", document_index, start_block_index: start, end_block_index: start + 1 });
  const { pieces, rules, cost } = readAnswer({ stop_reason: "end_turn", usage: { output_tokens: 1000 }, content: [
    { type: "thinking", thinking: "" }, { type: "text", text: "Yes.", citations: [cite(1, 0)] },
    { type: "text", text: " But", citations: [cite(0, 1), cite(1, 0), cite(9, 0)] }, { type: "text", text: " no." },
  ] }, sources);
  assert.deepEqual(names(rules), ["C", "B"]);
  assert.deepEqual(pieces.map(p => p.rules), [[1], [2, 1], []]);
  assert.equal(cost, 0.02);
});
test("a refused, empty or cut answer is told apart", () => {
  const content = [{ type: "text", text: "Half" }];
  assert.throws(() => readAnswer({ stop_reason: "refusal", content }, []), /did not want/);
  assert.throws(() => readAnswer({ stop_reason: "max_tokens", content: [] }, []), /too long/);
  assert.match(readAnswer({ stop_reason: "max_tokens", content }, []).warning, /cut off/);
  assert.equal(costOf(), 0);
  assert.match(errorText(400, "Your credit balance is too low"), /no money/);
  assert.match(errorText(401, "invalid x-api-key"), /Settings/);
});
