// Running text in two columns: core rules, weapon rules, tournament rules and update logs.
import { titleCase } from "../books/book-id.js";
import { headings, isCaps, near, textOf } from "./lines.js";

const MONTH = "JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER";
const DATE = new RegExp(`^(${MONTH})\\b`);

function readSections(lines, isHeading, category, width) {
  return [true, false].flatMap(left => {
    const column = lines.filter(l => (l.x < width / 2) === left), heads = headings(column, isHeading);
    return heads.map((h, i) => {
      const next = heads[i + 1], inside = l => l.y < h.y - 2 && (!next || l.y > next.top + 2);
      const text = textOf(column.filter(inside), category === "Core rules");
      return { title: titleCase(h.s.replace(/^\d+\. /, "")), category, text };
    });
  });
}

export const readCoreRules = (lines, width) => readSections(lines,
  l => l.h > 11.5 && l.h < 27 && isCaps(l.s) && l.s !== "LITE RULES", "Core rules", width);

export const readTournament = (lines, width) => readSections(lines,
  l => (near(l.h, 17) || near(l.h, 20)) && isCaps(l.s), "Tournament", width);

export const readUpdateLog = (lines, width, headingSize) => readSections(lines,
  l => isCaps(l.s) && !DATE.test(l.s) && near(l.h, headingSize), "Updates and errata", width);

// "Accurate x: ..." Each weapon rule starts with a bold name at the left edge of its column.
export function readWeaponRules(lines, width) {
  const rules = [];
  for (const left of [true, false]) {
    const column = lines.filter(l => near(l.h, 9) && (l.x < width / 2 - 5) === left);
    const edge = Math.min(...column.map(l => l.x));
    for (const l of column) {
      const bold = l.x < edge + 3 && l.parts[0].font !== l.parts.at(-1).font;
      const name = bold && l.s.match(/^([A-Z][a-z]+)(?: x\+?)?\s?:/)?.[1];
      if (name) rules.push({ title: name, category: "Weapon rules", lines: [l] });
      else rules.at(-1)?.lines.push(l);
    }
  }
  return rules.map(({ lines: own, ...rule }) => ({ ...rule, text: textOf(own) }));
}
