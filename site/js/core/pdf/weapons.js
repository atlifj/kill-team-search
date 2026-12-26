// The stat line and weapon table of an operative's card as readable rows.
import { titleCase } from "../books/book-id.js";

const STATS = ["APL", "MOVE", "SAVE", "WOUNDS"];
const textOfPart = p => p.s.trim();
const partsOf = lines => lines.flatMap(l => l.parts);

function readStats(area, top) {
  const row = partsOf(area.filter(l => l.y < top + 6 && l.y > top - 20 && l.x > 340));
  const placeOf = label => row.find(p => textOfPart(p) === label)?.x;
  return STATS.map((label, i) => {
    const x = placeOf(label), next = placeOf(STATS[i + 1]) ?? 999;
    const value = row.filter(p => textOfPart(p) !== label && p.x >= x - 1 && p.x < next - 1 && p.y < top - 3)
      .sort((a, b) => a.x - b.x).map(textOfPart).join("");
    return value && `${label === "APL" ? label : titleCase(label)} ${value}`;
  }).filter(Boolean).join(" · ");
}

// Column positions differ between cards, so they are read from the table header.
function readColumns(area, header) {
  const heads = partsOf(area.filter(l => Math.abs(l.y - header) < 3));
  const at = label => (heads.find(p => label.test(textOfPart(p)))?.x ?? 999) - 6;
  return { atk: at(/^A(TK)?$/), hit: at(/^HIT$/), dmg: at(/^D(MG)?$/), rules: at(/^WR$/) };
}

const nearest = (rows, y) =>
  rows.reduce((best, row) => (!best || Math.abs(row.y - y) < Math.abs(best.y - y) ? row : best), null);

function weaponLine(row) {
  const join = parts => parts.join(" ").replace(/\s+/g, " ").replace(/ ([,)*])/g, "$1").trim();
  const rules = join(row.rules);
  return `${join(row.name)}: Atk ${row.atk}, Hit ${row.hit.trim()}, Dmg ${row.dmg.trim()}`
    + (rules && rules !== "-" ? `, ${rules}` : "");
}

// tableEnd: where the abilities under the table start.
export function statsAndWeapons(area, top, tableEnd) {
  const stats = readStats(area, top), header = area.find(l => /^NAME\b/.test(l.s))?.y;
  if (!header) return stats;
  const column = readColumns(area, header);
  const cells = partsOf(area.filter(l => l.y < header - 3 && l.y > tableEnd && l.x > 150)).filter(p => p.h > 6.5);
  // Each number in the ATK column is one weapon.
  const rows = cells.filter(p => p.x > column.atk && p.x < column.hit && /^\d+$/.test(textOfPart(p)))
    .map(p => ({ y: p.y, name: [], atk: textOfPart(p), hit: "", dmg: "", rules: [] }));
  for (const p of cells) {
    const row = nearest(rows, p.y);
    if (!row || Math.abs(row.y - p.y) > 11) continue;
    if (p.x < column.atk) row.name.push(p.s);
    else if (p.x > column.rules) row.rules.push(p.s);
    else if (p.x > column.dmg) row.dmg += p.s;
    else if (p.x > column.hit) row.hit += p.s;
  }
  return [stats, ...rows.map(weaponLine)].join("\n");
}
