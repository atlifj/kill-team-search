// PDF text pieces -> lines -> readable text.
const TABLE = /^((NAME|ATK|HIT|DMG|WR|APL|MOVE|SAVE|WOUNDS)( |$))+$|^(NOTES:|\d+AP)$/;
export const AP = /^\d+AP$/;

export const near = (value, target) => Math.abs(value - target) < 0.7;
export const isCaps = s => /\p{Lu}{2}/u.test(s) && s === s.toUpperCase() && !TABLE.test(s);

const toPart = i => ({
  s: i.str, x: i.transform[4], y: i.transform[5], end: i.transform[4] + i.width,
  h: Math.hypot(i.transform[2], i.transform[3]), font: i.fontName,
});
const byPlace = (a, b) => (Math.abs(a.y - b.y) > 2 ? b.y - a.y : a.x - b.x);
const continues = (line, part) => line && Math.abs(line.y - part.y) <= 2 && Math.abs(line.h - part.h) < 0.8
  && part.x - line.end < Math.max(5, part.h * 0.8);

// A wide gap or a much bigger font starts a new line.
export function toLines(items) {
  const lines = [];
  for (const part of items.filter(i => i.str?.trim()).map(toPart).sort(byPlace)) {
    const last = lines.at(-1);
    if (continues(last, part)) {
      last.s += (part.x - last.end > 0.8 ? " " : "") + part.s;
      last.end = part.end;
      last.parts.push(part);
    } else lines.push({ ...part, parts: [part] });
  }
  for (const l of lines) l.s = l.s.replace(/\s+/g, " ").trim();
  return lines;
}

// What goes between two lines: nothing new (a space) or a new paragraph.
function joins(last, line, text, loose) {
  if (Math.abs(last.y - line.y) <= 3) return true;
  const down = last.y - line.y;
  const wrapped = down > 0 && down < Math.max(last.h, line.h) * 1.42;
  const goesOn = loose && near(last.h, line.h) && down > 0 && down < line.h * 2
    && !/[.:!?]$/.test(last.s) && !isCaps(last.s) && !isCaps(text);
  return (wrapped || goesOn) && !/^•/.test(text) && !(isCaps(last.s) && last.h > 11);
}

// Wrapped lines are joined; bullets and larger gaps start a new paragraph.
// loose: running text with wide line spacing, where an unfinished sentence goes on in the next line.
export function textOf(lines, loose = false) {
  let out = "", last = null;
  for (const line of lines) {
    if (/^(RULES? )?CONTINUES? ON OTHER SIDE$/.test(line.s)) continue;
    const text = line.s.replace(/^↘ ?/, "• ");
    out += (last ? (joins(last, line, text, loose) ? " " : "\n") : "") + text;
    last = line;
  }
  return out;
}

const sameHeading = (last, line) => last && last.x - line.x < 60 && near(last.h, line.h)
  && last.y - line.y > 2 && last.y - line.y < line.h * 1.35 && last.font === line.font;

// Joins a heading that wraps over several lines. top is where it starts, y where it ends.
export function headings(lines, isHeading) {
  const found = [];
  for (const line of lines.filter(isHeading)) {
    const last = found.at(-1);
    if (sameHeading(last, line)) { last.s += ` ${line.s}`; last.y = line.y; }
    else found.push({ ...line, top: line.y });
  }
  return found;
}

// An action has its cost, "1AP", on the same row as its name.
export const hasAp = (lines, heading) =>
  lines.some(l => AP.test(l.s) && Math.abs(l.y - heading.top) < 4 && l.x > heading.x);
