// The lines of a "Kill Team" selection card -> list items and notes, each with its footnote numbers.
const KINDS = { "↘": "group", "•": "choice", "○": "option" };
const isMarker = l => l.h < 6.5 && /^[\d,\s]+$/.test(l.s);
const leftOf = lines => Math.min(...lines.map(l => l.x));

// Lists are sometimes printed in two columns inside one card. Returns lines in reading order.
function readingOrder(cell, left = leftOf(cell)) {
  const lines = cell.filter(l => !isMarker(l));
  const second = lines.filter(l => /^•/.test(l.s) && l.x > left + 60);
  if (!second.length) return lines;
  const top = Math.max(...second.map(l => l.y)) + 2;
  const nextFullLine = lines.filter(l => l.y < top - 3 && l.x < left + 5).map(l => l.y);
  const end = Math.max(...nextFullLine, -99) + 1.5;
  const inside = l => l.y <= top && l.y > end;
  const split = leftOf(second.filter(inside)) - 2;
  return [
    ...lines.filter(l => l.y > top),
    ...lines.filter(l => inside(l) && l.x < split),
    ...lines.filter(l => inside(l) && l.x >= split),
    ...readingOrder(lines.filter(l => l.y <= end), left),
  ];
}

// The small number printed just before a line.
const leadOf = (line, markers) =>
  markers.find(m => m.x < line.x && line.x - m.x < 9 && m.y > line.y && m.y - line.y < 5);

const startsNote = (line, last, lead, left) =>
  lead || !last || last.kind !== "note" && line.x < left + 5 || last.kind === "note" && last.y - line.y > 13;

function itemsInCell(cell) {
  const left = leftOf(cell), markers = cell.filter(isMarker), items = [];
  let last = null;
  for (const line of readingOrder(cell)) {
    if (/CONTINUES? ON OTHER SIDE|^KILL TEAM$/.test(line.s) || line.h > 13) { last = null; continue; }
    const bullet = line.s.match(/^([↘•○])\s*/)?.[1], text = line.s.replace(/^[↘•○]\s*/, "");
    const lead = bullet ? undefined : leadOf(line, markers);
    if (bullet || startsNote(line, last, lead, left)) {
      last = { kind: KINDS[bullet] || "note", text, marks: [], lines: [line], y: line.y };
      items.push(last);
    } else {
      last.text += (/-$/.test(last.text) ? "" : " ") + text;
      last.lines.push(line);
      last.y = line.y;
    }
    if (lead) last.lead = lead.s.trim();
  }
  return { items, markers };
}

const belongsTo = (marker, line) =>
  Math.abs(marker.y - line.y - 2.8) < 1.6 && marker.x >= line.x && marker.x < line.end + 9;

export function selectionItems(cells) {
  const all = [];
  for (const cell of cells) {
    const { items, markers } = itemsInCell(cell);
    all.push(...items);
    for (const m of markers) {
      const owner = all.find(i => i.kind !== "note" && i.lines.some(l => belongsTo(m, l)));
      if (owner) owner.marks.push(...m.s.split(/[,\s]+/).filter(Boolean));
    }
  }
  const tidy = text => text.replace(/\s+/g, " ").replace(/ ([,;.)])/g, "$1").trim();
  return all.map(({ kind, text, marks, lead }) => ({ kind, text: tidy(text), marks, lead }));
}

const BEFORE = { group: "", choice: "• ", option: "   ○ " };
export const itemsAsText = items => items.map(i =>
  (i.kind === "note" ? (i.lead ? `(${i.lead}) ` : "") : BEFORE[i.kind]) + i.text
  + (i.marks.length ? ` (${i.marks.join(", ")})` : "")).join("\n");
