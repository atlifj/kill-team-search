// Rule cards: ploys, equipment, faction rules, token guides and the team selection card. Four on a page.
import { titleCase } from "../books/book-id.js";
import { hasAp, headings, isCaps, near, textOf } from "./lines.js";

const LABELS = {
  "FACTION RULE": "Faction rules", "STRATEGY PLOY": "Strategy ploys", "FIREFIGHT PLOY": "Firefight ploys",
  "FACTION EQUIPMENT": "Faction equipment", "UNIVERSAL EQUIPMENT": "Universal equipment",
  "MARKER/TOKEN GUIDE": "Markers and tokens",
};
const CARD = { width: 198, height: 340 }; // 70 x 120 mm
const QUARTERS = [[true, true], [true, false], [false, true], [false, false]]; // [top, left]

function cardArea(top, left, width, height) {
  const x = left ? width / 2 - CARD.width : width / 2, y = top ? height / 2 : height / 2 - CARD.height;
  return [x, y, x + CARD.width, y + CARD.height].map(Math.round);
}

const isSelectionCard = cell => cell.some(l => /KILL TEAM$/.test(l.s) && near(l.h, 18));
function selectionCard(cell, meta) {
  const archetypes = cell.find(l => /^ARCHETYPES?:/.test(l.s))?.s.replace(/^ARCHETYPES?:\s*/, "");
  const title = `${meta.name} Kill Team`;
  return { title, category: "Team selection", cells: [cell], ...(archetypes && { archetypes }) };
}

// A card without a label is the back of the card before it.
function addBack(card, cell) {
  if (card.cells) card.cells.push(cell);
  else card.text += `\n${textOf(cell)}`;
}

// Some cards have a small line (whose rule it is) above the real title.
function mainHeading(heads) {
  const [first, second] = heads;
  if (first && near(first.h, 12) && second && near(second.h, 14)) return { main: second, of: titleCase(first.s) };
  return { main: first };
}

// Actions, and the single items on a universal equipment card.
function innerEntries(cell, heads, main, label) {
  const equipment = label?.s === "UNIVERSAL EQUIPMENT";
  return heads.filter(h => h !== main && h.s !== main?.s && (hasAp(cell, h) || equipment)).map(h => {
    const next = heads.find(x => x.top < h.top - 2);
    const kind = hasAp(cell, h) ? { category: "Actions", ...(main && { of: titleCase(main.s) }) }
      : { category: LABELS[label.s] };
    const inside = l => l.y < h.y - 2 && (!next || l.y > next.top + 2);
    return { title: titleCase(h.s), ...kind, text: textOf(cell.filter(inside)) };
  });
}

function readCell(cell, area, meta, state) {
  const label = cell.find(l => near(l.h, 20) && isCaps(l.s));
  if (label?.s === "MARKER/TOKEN GUIDE") {
    state.card = null;
    const text = textOf(cell.filter(l => l.y < label.y - 2));
    return [{ title: "Marker/Token Guide", category: LABELS[label.s], text, areas: [area] }];
  }
  if (!label && isSelectionCard(cell)) return [state.card = selectionCard(cell, meta)];
  if (!label && state.card && !cell.some(l => /^NOTES:/.test(l.s))) addBack(state.card, cell);

  const isHeading = l => (near(l.h, 12) || near(l.h, 14)) && isCaps(l.s) && (!label || l.y < label.y - 5);
  const heads = headings(cell, isHeading), { main, of } = label ? mainHeading(heads) : {};
  const found = [];
  if (label) state.card = null;
  if (main) {
    const text = textOf(cell.filter(l => l.y < main.y - 2));
    state.card = { title: titleCase(main.s), category: LABELS[label.s] || "Faction rules", text, ...(of && { of }) };
    found.push(state.card);
  }
  return [...found, ...innerEntries(cell, heads, main, label)];
}

// state.card is the last card, which may go on in the next cell or on the next page.
export function readCards(lines, meta, width, height, state) {
  return QUARTERS.flatMap(([top, left]) => {
    const cell = lines.filter(l => (l.y > height / 2) === top && (l.x < width / 2) === left);
    return cell.length ? readCell(cell, cardArea(top, left, width, height), meta, state) : [];
  });
}
