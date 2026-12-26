// Turns a Kill Team PDF into searchable entries. Used by the browser and by tools/build-index.js.
// The PDFs are laid out as printed cards, so entries are read card by card, not page by page.
import { describeFile, docId, titleCase } from "../books/book-id.js";
import { itemsAsText, selectionItems } from "../roster/selection-items.js";
import { readRoster } from "../roster/read-roster.js";
import { textOf, toLines } from "./lines.js";
import { readPage } from "./read-page.js";

// Raise this when the result changes: saved rulebooks are then read again.
export const PARSER_VERSION = 4;

// The back of the same card: add only what is new.
function addToSame(same, entry) {
  if (entry.areas) same.areas.push(...entry.areas);
  const known = new Set(same.text.split("\n"));
  same.text = [same.text, ...entry.text.split("\n").filter(line => !known.has(line))].join("\n");
}

function addEntries(entries, found, page) {
  for (const entry of found) {
    if (entry.areas) entry.areas = entry.areas.map(box => ({ page, box }));
    const key = [entry.title, entry.category, entry.of].join("|"), same = entries.get(key);
    if (same) addToSame(same, entry);
    else entries.set(key, Object.assign(entry, { page })); // the same object: its back may come on the next page
  }
}

// Reads the selection card and turns its lines into text.
function finishSelection(entry, operatives, team) {
  const items = selectionItems(entry.cells);
  const { unknown, ...roster } = readRoster(items, operatives, team);
  for (const c of roster.groups.flatMap(g => [g, ...(g.choices || [])])) {
    if (unknown.includes(c.op)) { c.op = titleCase(c.op); c.noCard = true; }
  }
  entry.text = itemsAsText(items);
  delete entry.cells;
  return { archetypes: entry.archetypes, ...roster };
}

// Operatives that give their team an extra equipment option.
function markExtraEquipment(list, operatives) {
  for (const a of list) {
    if (a.category !== "Abilities" || !/select one additional equipment option/.test(a.text)) continue;
    const operative = operatives.find(o => o.title === a.of);
    if (operative) operative.extraEquipment = true;
  }
}

// custom: { name, type } when the user has corrected what the file name says.
export async function readPdf(pdfjs, data, filename, custom) {
  const pdf = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
  try {
    const fromFile = describeFile(filename), meta = { ...fromFile, ...custom };
    const pages = [], entries = new Map(), state = {};
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), lines = toLines((await page.getTextContent()).items);
      pages.push(textOf(lines));
      addEntries(entries, readPage(lines, meta, page.view.slice(2), state), n);
    }
    const list = [...entries.values()], operatives = list.filter(e => e.category === "Operatives");
    let roster = null;
    for (const e of list.filter(e => e.cells)) roster = finishSelection(e, operatives, fromFile.name);
    markExtraEquipment(list, operatives);
    return { id: docId(meta), ...meta, version: PARSER_VERSION, pages, entries: list, ...(roster && { roster }) };
  } finally { await pdf.destroy(); }
}
