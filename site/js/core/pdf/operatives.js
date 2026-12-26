// Operative cards: four on a page, each with stats, weapons, abilities and actions.
import { titleCase } from "../books/book-id.js";
import { AP, hasAp, headings, isCaps, near, textOf } from "./lines.js";
import { statsAndWeapons } from "./weapons.js";

const STATS = /^APL( MOVE.*)?$/; // the stat header, not a sentence starting with "APL"
const CARD = { width: 340, height: 198.4, aboveStats: 14.6 }; // 120 x 70 mm
export const isStatLine = line => STATS.test(line.s);

// "Bold Move: ..." starts with a bold name.
const isAbility = l => l.h < 7.8 && l.parts[0].font !== l.parts.at(-1).font && /^\p{Lu}[^:.]{2,45}:/u.test(l.s)
  && l.parts.findIndex(p => p.s.includes(":")) < 3 && !/ operatives? /.test(l.s.split(":")[0]);

const nameOf = (area, top) =>
  headings(area, l => l.h > 11.5 && l.h < 14 && l.x < 200 && l.y > top - 25 && isCaps(l.s))[0];

// Abilities and actions sit in two columns under the weapon table.
function splitColumns(body, heads) {
  const right = heads.map(l => l.x).filter(x => x > 200);
  const split = Math.min(...right, right.length ? 999 : 298) - 4;
  // "1AP" belongs with the action name on the same row, wherever it is printed.
  const isRight = l => (AP.test(l.s) ? heads.some(h => h.x >= split && Math.abs(h.y - l.y) < 4) : l.x >= split);
  return [body.filter(l => !isRight(l)), body.filter(isRight)];
}

function readAbilities(column, heads, of) {
  const starts = column.filter(l => heads.includes(l));
  return starts.map((head, i) => {
    const end = starts[i + 1] ? column.indexOf(starts[i + 1]) : undefined;
    const text = textOf(column.slice(column.indexOf(head), end));
    return isAbility(head) ? { title: head.s.split(":")[0].trim(), category: "Abilities", of, text }
      : { title: titleCase(head.s), category: "Actions", of, text };
  });
}

// Where the printed card is on the page, so the card itself can be shown.
const cardArea = (top, width) => [
  width / 2 - CARD.width / 2, top + CARD.aboveStats - CARD.height, width / 2 + CARD.width / 2, top + CARD.aboveStats,
].map(Math.round);

function readCard(area, top, width) {
  const name = nameOf(area, top);
  if (!name) return [];
  const title = titleCase(name.s);
  const isAction = l => near(l.h, 8) && isCaps(l.s) && l.y < name.y - 5 && hasAp(area, { ...l, top: l.y });
  const heads = area.filter(l => isAbility(l) || isAction(l));
  const start = Math.max(...heads.map(l => l.y), -1) + 2;
  const keywords = area.filter(l => near(l.h, 6) && isCaps(l.s) && l.y < name.y - 40);
  const body = area.filter(l => l.y <= start && !keywords.includes(l) && l.h < 9 && !/^\d+$/.test(l.s));
  const columns = splitColumns(body, heads);
  const text = [
    statsAndWeapons(area, top, start), ...columns.map(c => textOf(c)),
    keywords.length && `Keywords: ${textOf(keywords)}`,
  ].filter(Boolean).join("\n");
  return [
    { title, category: "Operatives", areas: [cardArea(top, width)], text },
    ...columns.flatMap(column => readAbilities(column, heads, title)),
  ];
}

export function readOperatives(lines, width) {
  const tops = lines.filter(isStatLine).map(l => l.y);
  return tops.flatMap((top, i) => {
    const bottom = tops[i + 1] ?? -99;
    return readCard(lines.filter(l => l.y < top + 6 && l.y > bottom + 6), top, width);
  });
}
