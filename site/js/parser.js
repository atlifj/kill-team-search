// Turns a Kill Team PDF into searchable entries. Used by the browser and by tools/build-index.js.
// The PDFs are laid out as printed cards, so entries are read card by card, not page by page.

import { readRoster, selectionItems } from "./roster.js";

export const PARSER_VERSION = 4; // raise this when the result changes: saved rulebooks are then read again
const LABELS = {
  "FACTION RULE": "Faction rules", "STRATEGY PLOY": "Strategy ploys", "FIREFIGHT PLOY": "Firefight ploys",
  "FACTION EQUIPMENT": "Faction equipment", "UNIVERSAL EQUIPMENT": "Universal equipment",
  "MARKER/TOKEN GUIDE": "Markers and tokens",
};
const KNOWN_DOCS = [
  ["core_rules_update_log", "Core Rules", "Update log"], ["approved_ops_update_log", "Approved Ops", "Update log"],
  ["tournament_companion", "Approved Ops", "Tournament companion"], ["universal_equipment", "Universal Equipment", "Equipment"],
  ["lite_rules", "Core Rules", "Lite rules"],
];
const TABLE = /^((NAME|ATK|HIT|DMG|WR|APL|MOVE|SAVE|WOUNDS)( |$))+$|^(NOTES:|\d+AP)$/;
const AP = /^\d+AP$/;
const STATS = /^APL( MOVE.*)?$/; // the stat header on an operative's card, not a sentence starting with "APL"

export function titleCase(text) {
  const small = /^(of|the|and|a|an|in|on|to|for|from|with|by|or|at)$/;
  return text.toLowerCase().split(" ").map((w, i, all) => i && i < all.length - 1 && small.test(w) ? w
    : w.replace(/(^|[-/(‘“*.])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase())).join(" ")
    .replace(/\b(Xv|Mv|Mb|Kv|R-Vr)(?=\d|-|\b)/g, m => m.toUpperCase());
}

export function describeFile(filename) {
  const name = filename.toLowerCase().replace(/\.pdf$/, "").replace(/(-[a-z0-9]{10}){1,2}$/, "");
  const known = KNOWN_DOCS.find(([key]) => name.includes(key));
  if (known) return { name: known[1], type: known[2] };
  const team = name.replace(/^eng_/, "").replace(/^(\d\d-\d\d|[a-z]{3}\d\d)_/, "").replace(/^(kill+_?team_|kt_)/, "")
    .replace(/^team_?rules_/, "").replace(/_online_rules$/, "").replace(/[_\s]+/g, " ").trim();
  return { name: titleCase(team), type: "Team rules" };
}

export const docId = d => `${d.name} (${d.type})`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// PDF text items -> lines. A wide gap or a much bigger font starts a new line.
export function toLines(items) {
  const lines = [];
  const sorted = items.filter(i => i.str?.trim()).map(i => ({
    s: i.str, x: i.transform[4], y: i.transform[5], end: i.transform[4] + i.width,
    h: Math.hypot(i.transform[2], i.transform[3]), font: i.fontName,
  })).sort((a, b) => Math.abs(a.y - b.y) > 2 ? b.y - a.y : a.x - b.x);
  for (const i of sorted) {
    const last = lines.at(-1);
    if (last && Math.abs(last.y - i.y) <= 2 && Math.abs(last.h - i.h) < 0.8 && i.x - last.end < Math.max(5, i.h * 0.8)) {
      last.s += (i.x - last.end > 0.8 ? " " : "") + i.s; last.end = i.end; last.parts.push(i);
    } else lines.push({ ...i, parts: [i] });
  }
  for (const l of lines) l.s = l.s.replace(/\s+/g, " ").trim();
  return lines;
}

const near = (value, target) => Math.abs(value - target) < 0.7;
const isCaps = s => /\p{Lu}{2}/u.test(s) && s === s.toUpperCase() && !TABLE.test(s);
// Lines -> readable text. Wrapped lines are joined; bullets and larger gaps start a new paragraph.
// loose: running text with wide line spacing, where an unfinished sentence goes on in the next line.
function textOf(lines, loose) {
  let out = "", last;
  for (const l of lines) {
    if (/^(RULES? )?CONTINUES? ON OTHER SIDE$/.test(l.s)) continue;
    const sameRow = last && Math.abs(last.y - l.y) <= 3, wrapped = last && last.y > l.y && last.y - l.y < Math.max(last.h, l.h) * 1.42;
    const s = l.s.replace(/^↘ ?/, "• ");
    const goesOn = loose && last && near(last.h, l.h) && last.y > l.y && last.y - l.y < l.h * 2 && !/[.:!?]$/.test(last.s) && !isCaps(last.s) && !isCaps(s);
    out += (!last ? "" : sameRow || (wrapped || goesOn) && !/^•/.test(s) && !(isCaps(last.s) && last.h > 11) ? " " : "\n") + s;
    last = l;
  }
  return out;
}

// Joins a heading that wraps over several lines.
function headings(lines, test) {
  const found = [];
  for (const l of lines.filter(test)) {
    const last = found.at(-1);
    if (last && last.x - l.x < 60 && near(last.h, l.h) && last.y - l.y > 2 && last.y - l.y < l.h * 1.35 && last.font === l.font) { last.s += " " + l.s; last.y = l.y; }
    else found.push({ ...l, top: l.y });
  }
  return found;
}

const hasAp = (lines, h) => lines.some(l => AP.test(l.s) && Math.abs(l.y - h.top) < 4 && l.x > h.x);

// The stat line and weapon table as readable rows.
function statsAndWeapons(area, top, tableEnd) {
  const row = area.filter(l => l.y < top + 6 && l.y > top - 20 && l.x > 340).flatMap(l => l.parts);
  const stats = ["APL", "MOVE", "SAVE", "WOUNDS"].map((label, i, all) => {
    const x = row.find(p => p.s.trim() === label)?.x, next = row.find(p => p.s.trim() === all[i + 1])?.x ?? 999;
    const value = row.filter(p => p.s.trim() !== label && p.x >= x - 1 && p.x < next - 1 && p.y < top - 3).sort((a, b) => a.x - b.x).map(p => p.s.trim()).join("");
    return value && `${label === "APL" ? label : titleCase(label)} ${value}`;
  }).filter(Boolean).join(" · ");
  const header = area.find(l => /^NAME\b/.test(l.s))?.y;
  if (!header) return stats;
  // Column positions differ between cards, so they are read from the table header.
  const heads = area.filter(l => Math.abs(l.y - header) < 3).flatMap(l => l.parts), at = label => heads.find(p => label.test(p.s.trim()))?.x ?? 999;
  const [atk, hit, dmg, wr] = [at(/^A(TK)?$/) - 6, at(/^HIT$/) - 6, at(/^D(MG)?$/) - 6, at(/^WR$/) - 6];
  const cells = area.filter(l => l.y < header - 3 && l.y > tableEnd && l.x > 150).flatMap(l => l.parts).filter(p => p.h > 6.5);
  const weapons = cells.filter(p => p.x > atk && p.x < hit && /^\d+$/.test(p.s.trim())).map(p => ({ y: p.y, name: [], atk: p.s.trim(), hit: "", dmg: "", rules: [] }));
  for (const p of cells) {
    const w = weapons.reduce((best, w) => !best || Math.abs(w.y - p.y) < Math.abs(best.y - p.y) ? w : best, null);
    if (!w || Math.abs(w.y - p.y) > 11) continue;
    if (p.x < atk) w.name.push(p.s); else if (p.x > wr) w.rules.push(p.s); else if (p.x > dmg) w.dmg += p.s; else if (p.x > hit) w.hit += p.s;
  }
  const join = parts => parts.join(" ").replace(/\s+/g, " ").replace(/ ([,)*])/g, "$1").trim();
  return [stats, ...weapons.map(w => { const rules = join(w.rules); return `${join(w.name)}: Atk ${w.atk}, Hit ${w.hit.trim()}, Dmg ${w.dmg.trim()}${rules && rules !== "-" ? `, ${rules}` : ""}`; })].join("\n");
}

function readOperatives(lines, width) {
  const tops = lines.filter(l => STATS.test(l.s)).map(l => l.y);
  const out = [];
  tops.forEach((top, n) => {
    const area = lines.filter(l => l.y < top + 6 && l.y > (tops[n + 1] ?? -99) + 6);
    const name = headings(area, l => l.h > 11.5 && l.h < 14 && l.x < 200 && l.y > top - 25 && isCaps(l.s))[0];
    if (!name) return;
    const of = titleCase(name.s);
    // Abilities and actions sit in two columns under the weapon table.
    const isAbility = l => l.h < 7.8 && l.parts[0].font !== l.parts.at(-1).font && /^\p{Lu}[^:.]{2,45}:/u.test(l.s) && l.parts.findIndex(p => p.s.includes(":")) < 3 && !/ operatives? /.test(l.s.split(":")[0]);
    const isAction = l => near(l.h, 8) && isCaps(l.s) && l.y < name.y - 5 && hasAp(area, { ...l, top: l.y });
    const heads = area.filter(l => isAbility(l) || isAction(l));
    const start = Math.max(...heads.map(l => l.y), -1) + 2;
    const keywords = area.filter(l => near(l.h, 6) && isCaps(l.s) && l.y < name.y - 40);
    const body = area.filter(l => l.y <= start && !keywords.includes(l) && l.h < 9 && !/^\d+$/.test(l.s));
    const split = Math.min(...heads.map(l => l.x).filter(x => x > 200), heads.some(l => l.x > 200) ? 999 : 298) - 4;
    // "1AP" belongs with the action name on the same row, wherever it is printed.
    const isRight = l => AP.test(l.s) ? heads.some(h => h.x >= split && Math.abs(h.y - l.y) < 4) : l.x >= split;
    const columns = [body.filter(l => !isRight(l)), body.filter(isRight)];
    // Where the printed card is on the page (120 x 70 mm), so the card itself can be shown.
    const areas = [[width / 2 - 170, top + 14.6 - 198.4, width / 2 + 170, top + 14.6].map(Math.round)];
    out.push({ title: of, category: "Operatives", areas, text: [statsAndWeapons(area, top, start), ...columns.map(textOf), keywords.length && `Keywords: ${textOf(keywords)}`].filter(Boolean).join("\n") });
    for (const column of columns) {
      const starts = column.filter(l => heads.includes(l));
      starts.forEach((h, i) => {
        const text = textOf(column.slice(column.indexOf(h), starts[i + 1] ? column.indexOf(starts[i + 1]) : undefined));
        out.push(isAbility(h) ? { title: h.s.split(":")[0].trim(), category: "Abilities", of, text }
          : { title: titleCase(h.s), category: "Actions", of, text });
      });
    }
  });
  return out;
}

function readCards(lines, meta, width, height, state) {
  const out = [];
  for (const top of [true, false]) for (const left of [true, false]) {
    const cell = lines.filter(l => (l.y > height / 2) === top && (l.x < width / 2) === left);
    if (!cell.length) continue;
    const label = cell.find(l => near(l.h, 20) && isCaps(l.s));
    const area = [left ? width / 2 - 198 : width / 2, top ? height / 2 : height / 2 - 340, left ? width / 2 : width / 2 + 198, top ? height / 2 + 340 : height / 2].map(Math.round); // cards are 70 x 120 mm
    if (label?.s === "MARKER/TOKEN GUIDE") { out.push({ title: "Marker/Token Guide", category: LABELS[label.s], text: textOf(cell.filter(l => l.y < label.y - 2)), areas: [area] }); state.card = null; continue; }
    if (!label && cell.some(l => /^KILL TEAM$|KILL TEAM$/.test(l.s) && near(l.h, 18))) {
      const archetypes = cell.find(l => /^ARCHETYPES?:/.test(l.s))?.s.replace(/^ARCHETYPES?:\s*/, "");
      state.card = { title: `${meta.name} Kill Team`, category: "Team selection", cells: [cell], ...(archetypes && { archetypes }) };
      out.push(state.card); continue;
    }
    // A card without a label is the back of the card before it.
    if (!label && state.card && !cell.some(l => /^NOTES:/.test(l.s))) {
      if (state.card.cells) state.card.cells.push(cell);
      else state.card.text += "\n" + textOf(cell);
    }
    const heads = headings(cell, l => (near(l.h, 12) || near(l.h, 14)) && isCaps(l.s) && (!label || l.y < label.y - 5));
    let main = label && heads[0];
    // Some cards have a small line (whose rule it is) above the real title.
    let of;
    if (main && near(main.h, 12) && heads[1] && near(heads[1].h, 14)) { of = titleCase(main.s); main = heads[1]; }
    if (label) state.card = null;
    if (main) out.push(state.card = { title: titleCase(main.s), category: LABELS[label.s] || "Faction rules", text: textOf(cell.filter(l => l.y < main.y - 2)), ...(of && { of }) });
    const equipment = label?.s === "UNIVERSAL EQUIPMENT";
    for (const h of heads) if (h !== main && h.s !== main?.s && (hasAp(cell, h) || equipment)) {
      const next = heads.find(x => x.top < h.top - 2);
      out.push({ title: titleCase(h.s), ...(hasAp(cell, h) ? { category: "Actions", ...(main && { of: titleCase(main.s) }) } : { category: LABELS[label.s] }), text: textOf(cell.filter(l => l.y < h.y - 2 && (!next || l.y > next.top + 2))) });
    }
  }
  return out;
}

const DATE = /^(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\b/;
function readSections(lines, test, category, width) {
  const out = [];
  for (const left of [true, false]) {
    const column = lines.filter(l => (l.x < width / 2) === left), heads = headings(column, test);
    heads.forEach((h, i) => out.push({
      title: titleCase(h.s.replace(/^\d+\. /, "")), category,
      text: textOf(column.filter(l => l.y < h.y - 2 && (!heads[i + 1] || l.y > heads[i + 1].top + 2)), category === "Core rules"),
    }));
  }
  return out;
}

// "Accurate x: ..." Each weapon rule starts with a bold name at the left edge of its column.
function readWeaponRules(lines, width) {
  const out = [];
  for (const left of [true, false]) {
    const column = lines.filter(l => near(l.h, 9) && (l.x < width / 2 - 5) === left), edge = Math.min(...column.map(l => l.x));
    for (const l of column) {
      const name = l.x < edge + 3 && l.parts[0].font !== l.parts.at(-1).font && l.s.match(/^([A-Z][a-z]+)(?: x\+?)?\s?:/)?.[1];
      if (name) out.push({ title: name, category: "Weapon rules", lines: [l] }); else out.at(-1)?.lines.push(l);
    }
  }
  return out.map(({ lines, ...e }) => ({ ...e, text: textOf(lines) }));
}

export function readPage(lines, meta, [width, height], state = {}) {
  if (lines.some(l => /UPDATE LOG$/.test(l.s) && l.h > 25)) state.log = true;
  if (lines.some(l => near(l.h, 50))) state.log = false, state.guide = true; // miniature guide: no rules
  if (meta.type === "Lite rules" && lines.some(l => l.s === "WEAPON RULES")) return readWeaponRules(lines, width);
  if (meta.type === "Lite rules") return readSections(lines, l => l.h > 11.5 && l.h < 27 && isCaps(l.s) && l.s !== "LITE RULES", "Core rules", width);
  if (meta.type === "Tournament companion") return readSections(lines, l => (near(l.h, 17) || near(l.h, 20)) && isCaps(l.s), "Tournament", width);
  if (state.log) {
    const ops = meta.name === "Approved Ops";
    return readSections(lines, l => isCaps(l.s) && !DATE.test(l.s) && (ops ? near(l.h, 15) : near(l.h, 12)), "Updates and errata", width);
  }
  if (state.guide || width > 600) return [];
  return lines.some(l => STATS.test(l.s)) ? readOperatives(lines, width) : readCards(lines, meta, width, height, state);
}

export async function readPdf(pdfjs, data, filename, onProgress, custom) {
  const pdf = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
  try {
    const meta = { ...describeFile(filename), ...custom }, pages = [], entries = new Map(), state = {};
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), lines = toLines((await page.getTextContent()).items);
      pages.push(textOf(lines));
      for (const e of readPage(lines, meta, page.view.slice(2), state)) {
        if (e.areas) e.areas = e.areas.map(box => ({ page: n, box }));
        const key = [e.title, e.category, e.of].join("|"), same = entries.get(key);
        if (same) { if (e.areas) same.areas.push(...e.areas); // the back of the same card: add only what is new
          const known = new Set(same.text.split("\n"));
          same.text = [same.text, ...e.text.split("\n").filter(line => !known.has(line))].join("\n");
        }
        else entries.set(key, Object.assign(e, { page: n })); // the same object: its back may be added from the next page
      }
      onProgress?.(n, pdf.numPages);
    }
    const list = [...entries.values()], operatives = list.filter(e => e.category === "Operatives");
    let roster = null;
    for (const e of list.filter(e => e.cells)) {
      const items = selectionItems(e.cells), result = readRoster(items, operatives, describeFile(filename).name);
      roster = { archetypes: e.archetypes, ...result };
      for (const g of roster.groups) for (const c of [g, ...(g.choices || [])]) if (roster.unknown.includes(c.op)) { c.op = titleCase(c.op); c.noCard = true; }
      delete roster.unknown;
      e.text = items.map(i => ({ group: "", choice: "• ", option: "   ○ ", note: i.lead ? `(${i.lead}) ` : "" })[i.kind] + i.text + (i.marks.length ? ` (${i.marks.join(", ")})` : "")).join("\n");
      delete e.cells;
    }
    // Operatives that give their team an extra equipment option.
    for (const a of list) if (a.category === "Abilities" && /select one additional equipment option/.test(a.text)) { const o = operatives.find(o => o.title === a.of); if (o) o.extraEquipment = true; }
    return { id: docId(meta), ...meta, version: PARSER_VERSION, pages, entries: list, ...(roster && { roster }) };
  } finally { await pdf.destroy(); }
}
