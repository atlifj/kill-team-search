// Mission packs and killzones: running text in two columns, and sheets with four small cards.
import { titleCase } from "../books/book-id.js";
import { AP, hasAp, headings, isCaps, near, textOf } from "./lines.js";

const NOT_NAMES = new RegExp("^(RULES|NPO DATACARD|MARKER/TOKEN GUIDE|RESULT|NUMBER OF|STARTING NUMBER)$|EVENT CARD$"
  + "|(LOCATION|CONDITION) \\([A-Z]{2}\\)$");
const TITLE = 40; // the size of the name of a mission
const isDeckName = l => near(l.h, 24) || near(l.h, 29); // printed on every card
const LETTERS = /^([A-Z] )*[A-Z]$|^\d{1,2}$/; // letters on a picture, page numbers

// The line at the edge of the page says where we are: "KILLZONE: ARMAGEDDON » TERRAIN RULES".
const isHeader = l => isCaps(l.s) && (l.s.includes("»") || near(l.h, 18) && /^KILLZONE/.test(l.s));
const pageHeader = lines => lines.find(isHeader)?.s || "";
const isMapKey = header => /MAP KEY|CAMPAIGN MAPS?$|UNIVERSAL MISSION/.test(header);
const isKillzone = header => /^KILLZONE/.test(header);

// Stories in capital letters look like headings, but have a font of their own.
function withoutStories(lines) {
  const stories = new Set(lines.filter(l => near(l.h, 14) && isCaps(l.s) && /^[‘“]/.test(l.s)).map(l => l.font));
  return lines.filter(l => !(near(l.h, 14) && isCaps(l.s) && stories.has(l.font)) && !/^- /.test(l.s));
}

// Text at the top of the right column belongs to the last heading of the left one.
function readColumns(lines, width, isHeading) {
  const found = [];
  for (const left of [true, false]) {
    const column = lines.filter(l => (l.x < width / 2 - 5) === left), heads = headings(column, isHeading);
    const before = textOf(column.filter(l => !heads.length || l.y > heads[0].top + 2));
    if (found.length && before) found.at(-1).text += `\n${before}`;
    heads.forEach((h, i) => {
      const next = heads[i + 1], inside = l => l.y < h.y - 2 && (!next || l.y > next.top + 2) && !AP.test(l.s);
      found.push({ h, text: textOf(column.filter(inside)), action: hasAp(column, h) });
    });
  }
  return found;
}

// "BROOD NEST (LIGHT)" has no text of its own, the kind of terrain is in the name.
const textFrom = (title, text) => text.trim() || (title.match(/\((Light|Heavy)\)$/) ? `${RegExp.$1} terrain.` : "");

export function readMissionPack(allLines, width) {
  const header = pageHeader(allLines), killzone = isKillzone(header);
  if (isMapKey(header)) return [];
  const lines = withoutStories(allLines.filter(l => l.s !== header && !l.s.includes("»") && !LETTERS.test(l.s)));
  const mission = lines.filter(l => near(l.h, TITLE) && isCaps(l.s)).map(l => l.s).join(" ");
  const isSmall = l => killzone || hasAp(lines, { ...l, top: l.y }) || /^\d\. /.test(l.s);
  const isHeading = l => isCaps(l.s) && !NOT_NAMES.test(l.s) && !isDeckName(l)
    && (l.h > 14.7 || near(l.h, 12) || near(l.h, 14) && isSmall(l));
  const of = titleCase(mission || header.split("»")[0].trim());
  return readColumns(lines, width, isHeading).map(({ h, text, action }) => {
    const title = titleCase(h.s.replace(/^\d+(-\d+)?\.? (?=\p{L})/u, ""));
    const category = killzone ? "Killzone rules" : action && !mission ? "Actions" : "Missions";
    return { title, category, ...(of && { of }), text: textFrom(title, text) };
  }).filter(e => e.text);
}
