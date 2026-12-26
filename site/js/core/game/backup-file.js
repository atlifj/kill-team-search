// The file with all saved games and reports.
const APP = "kill-team-search";
const VERSION = 1;

export const makeBackup = ({ games, reports }) =>
  JSON.stringify({ app: APP, version: VERSION, date: new Date().toISOString(), games, reports });

const isObject = x => x !== null && typeof x === "object" && !Array.isArray(x);
const hasHead = x => isObject(x) && [x.id, x.name, x.date].every(v => typeof v === "string")
  && !Number.isNaN(Date.parse(x.date)) && isObject(x.mine) && isObject(x.theirs);
const lists = (x, keys) => keys.every(key => x[key] === undefined || Array.isArray(x[key]));
const isEvent = e => isObject(e) && ["mine", "theirs"].includes(e.side) && typeof e.type === "string";
const isSide = s => lists(s, ["picks", "equipment", "ploys"]) && (s.damage === undefined || isObject(s.damage));

const isGame = g => hasHead(g) && isSide(g.mine) && isSide(g.theirs)
  && (g.log === undefined || isObject(g.log) && Array.isArray(g.log.events) && g.log.events.every(isEvent));
const isReport = r => hasHead(r) && [r.mine, r.theirs].every(s => Array.isArray(s.units) && s.units.every(isObject))
  && Array.isArray(r.events) && r.events.every(isEvent);

export function readBackup(text) {
  let file;
  try { file = JSON.parse(text); } catch { file = null; }
  if (file?.app !== APP) throw Error("This is not a file with saved games.");
  if (file.version > VERSION) throw Error("This file is from a newer version of the app. Update the app first.");
  const { games = [], reports = [] } = file;
  if (!Array.isArray(games) || !Array.isArray(reports) || !games.every(isGame) || !reports.every(isReport)) {
    throw Error("The file is damaged, so nothing was read.");
  }
  return { games, reports };
}

// Keeps what is here. When both have the same one, the newer is kept. Newest first.
export function merge(here, fromFile) {
  const all = new Map(here.map(x => [x.id, x]));
  let added = 0;
  for (const x of fromFile) {
    const same = all.get(x.id);
    if (same && Date.parse(same.date) >= Date.parse(x.date)) continue;
    all.set(x.id, x);
    added++;
  }
  return { list: [...all.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)), added };
}
