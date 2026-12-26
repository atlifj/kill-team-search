// Reads a "Kill Team" selection card: which operatives a team must and may take.
// The result holds names and numbers only. Special limits that cannot be read are left to the player.

// Some cards mark operatives with a drawn star that is not text in the PDF. Read from the cards by eye.
const STARS = {
  "Hunter Clade": ["SICARIAN INFILTRATOR WARRIOR", "SICARIAN RUSTSTALKER WARRIOR", "SKITARII RANGER GUNNER", "SKITARII VANGUARD GUNNER"],
  "Imperial Navy Breachers": ["C.A.T. UNIT", "GHEISTSKULL"], "Kasrkin": ["GUNNER", "SHARPSHOOTER"], "Kommandos": ["BOMB SQUIG", "GROT"],
  "Ratlings": ["BULLGRYN", "OGRYN"], "Wyrmblade": ["KELERMORPH", "LOCUS", "SANCTUS SNIPER", "SANCTUS TALON"],
};
const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const number = word => NUMBERS[word?.toLowerCase()] ?? Number(word);
const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[‑–]/g, "-").replace(/[’‘'`]/g, "");
const tokens = s => plain(s).split(/[\s-]+/).filter(Boolean);
const isMarker = l => l.h < 6.5 && /^[\d,\s]+$/.test(l.s);

// Lists are sometimes printed in two columns inside one card. Returns lines in reading order.
function readingOrder(cell, left = Math.min(...cell.map(l => l.x))) {
  const lines = cell.filter(l => !isMarker(l));
  const second = lines.filter(l => /^•/.test(l.s) && l.x > left + 60);
  if (!second.length) return lines;
  const top = Math.max(...second.map(l => l.y)) + 2;
  const end = Math.max(...lines.filter(l => l.y < top - 3 && l.x < left + 5).map(l => l.y), -99) + 1.5; // the next full-width line
  const inside = l => l.y <= top && l.y > end, split = Math.min(...second.filter(inside).map(l => l.x)) - 2;
  return [...lines.filter(l => l.y > top), ...lines.filter(l => inside(l) && l.x < split), ...lines.filter(l => inside(l) && l.x >= split), ...readingOrder(lines.filter(l => l.y <= end), left)];
}

// Lines -> list items and notes, each with its footnote numbers.
export function selectionItems(cells) {
  const items = [];
  for (const cell of cells) {
    const left = Math.min(...cell.map(l => l.x)), markers = cell.filter(isMarker);
    let last = null;
    for (const l of readingOrder(cell)) {
      if (/CONTINUES? ON OTHER SIDE|^KILL TEAM$/.test(l.s) || l.h > 13) { last = null; continue; }
      const bullet = l.s.match(/^([↘•○])\s*/)?.[1], text = l.s.replace(/^[↘•○]\s*/, "");
      const lead = markers.find(m => m.x < l.x && l.x - m.x < 9 && m.y > l.y && m.y - l.y < 5 && !bullet);
      const newNote = !bullet && (lead || !last || last.kind !== "note" && l.x < left + 5 || last.kind === "note" && last.y - l.y > 13);
      if (bullet || newNote) { last = { kind: { "↘": "group", "•": "choice", "○": "option" }[bullet] || "note", text, marks: [], lines: [l], y: l.y }; items.push(last); }
      else { last.text += (/-$/.test(last.text) ? "" : " ") + text; last.lines.push(l); last.y = l.y; }
      if (lead) last.lead = lead.s.trim();
    }
    for (const m of markers) {
      const owner = items.find(i => i.kind !== "note" && i.lines.some(l => Math.abs(m.y - l.y - 2.8) < 1.6 && m.x >= l.x && m.x < l.end + 9));
      if (owner) owner.marks.push(...m.s.split(/[,\s]+/).filter(Boolean));
    }
  }
  return items.map(({ kind, text, marks, lead }) => ({ kind, text: text.replace(/\s+/g, " ").replace(/ ([,;.)])/g, "$1").trim(), marks, lead }));
}

// "BLOODED CHIEFTAIN" -> "Traitor Chieftain": the longest ending of the name that fits one operative.
export function matchOperative(name, titles) {
  const wanted = tokens(name);
  for (let i = 0; i < wanted.length; i++) {
    const rest = wanted.slice(i), fits = titles.filter(t => { const have = tokens(t); return rest.every(w => have.includes(w)); });
    if (fits.length) return fits.sort((a, b) => tokens(a).length - tokens(b).length)[0];
  }
  return null;
}

const capsName = text => text.match(/^[^a-z]*?(?=\s*(?:\(|operatives?\b|with\b|$))/)?.[0].trim() || "";

// operatives: [{ title, text }], where text holds the keywords.
export function readRoster(items, operatives, team) {
  const titles = operatives.map(o => o.title), keywords = new Map(operatives.map(o => [o.title, o.text?.match(/^Keywords: (.*)$/m)?.[1] || ""]));
  const groups = [], notes = items.filter(i => i.kind === "note").map(i => i.text), unknown = [];
  let list = null, every = false, requisition = null;
  const make = (text, marks) => {
    const name = capsName(text);
    if (!/\p{Lu}{3}/u.test(name)) return null; // a weapon option, not an operative
    const op = matchOperative(name, titles);
    if (!op) unknown.push(name);
    const variant = text.match(/\bwith (?!one\b|the\b)([^(]+)$/)?.[1].replace(/ and one (option|of the following).*$/, "").trim();
    const counts = text.match(/counts as (\w+) selections?/)?.[1];
    return { op: op || name, card: name, ...(variant && { variant }), ...(counts && { weight: number(counts) }), marks };
  };
  for (const item of items) {
    const needs = item.kind === "note" && item.text.match(/^If you selected the (.+?) faction equipment/)?.[1];
    if (needs) { every = false; list = { needs, choices: [] }; groups.push(list); continue; }
    if (item.kind === "group" || item.kind === "note" && /^\d+\p{Lu}/u.test(item.text) || item.kind === "choice" && !list && !every && /^\d+\s*\p{Lu}{3}/u.test(item.text)) {
      if (list?.needs && !list.choices.length) continue;
      list = null; every = false;
      const pick = item.text.match(/^(\d+) .*selected from the following list/), fixed = !/ or REQUISITIONED | selected /.test(item.text) && item.text.match(/^(\d+)\s*(.+)$/);
      if (pick) { list = { count: Number(pick[1]), choices: [] }; groups.push(list); }
      else if (/ or REQUISITIONED /.test(item.text)) requisition = groups.findLast(g => g.choices);
      else if (/^Every /.test(item.text)) every = true;
      else if (fixed) { const c = make(fixed[2], item.marks); if (c) groups.push({ fixed: Number(fixed[1]), ...c }); }
    } else if (item.kind === "choice" && every) {
      const fixed = item.text.match(/^(\d+)\s*(.+)$/), c = fixed && make(fixed[2], item.marks);
      if (c) groups.push({ fixed: Number(fixed[1]), ...c });
    } else if (item.kind === "choice" && list) { const c = make(item.text, item.marks); if (c) list.choices.push(c); }
  }
  // Operatives with a card that no list mentions can still be picked.
  const listed = new Set(groups.flatMap(g => [g.op, ...(g.choices || []).map(c => c.op)])), rest = titles.filter(t => !listed.has(t)).map(op => ({ op, card: op, marks: [] }));
  if (requisition) requisition.choices.push(...rest);
  else if (rest.length) groups.push({ other: true, choices: rest });
  // Limits written under the list.
  const text = notes.join(" "), lists = groups.filter(g => g.choices), choices = lists.flatMap(g => g.choices);
  const once = text.match(/(?:Other than (.+?) operatives, )?your kill team can only include each (?:operative|option) on this list once/i);
  if (once) {
    const free = (once[1] || "").split(/,| and /).map(s => s.trim()).filter(Boolean);
    const isFree = c => free.some(f => choices.some(x => plain(x.card) === plain(f)) ? plain(c.card) === plain(f) : tokens(f).every(w => tokens(c.card).includes(w)));
    for (const c of choices) if (!isFree(c)) c.max = 1;
  }
  const limits = [], keyOf = c => c.variant ? `${c.op}|${c.variant}` : c.op, limit = (max, list) => {
    if (list.length === 1) list[0].max = max; else if (list.length) limits.push({ max, ops: list.map(keyOf) });
  };
  for (const [, n, name] of text.matchAll(/up to (\w+) ([^a-z]+?) operatives?\b(?! with)/g)) {
    const exact = choices.filter(c => plain(c.card) === plain(name)), named = choices.filter(c => tokens(name).every(w => tokens(c.card).includes(w)));
    limit(number(n), exact.length ? exact : named.length ? named : choices.filter(c => plain(keywords.get(c.op) || "").includes(plain(name))));
  }
  const requires = [...text.matchAll(/can only include an? ([^a-z]+?) operative if it also includes an? ([^a-z]+?) operative/g)].map(m => ({ op: matchOperative(m[1], titles), needs: matchOperative(m[2], titles) }));
  for (const note of items.filter(i => i.lead || i.kind === "note" && /^(These operatives count|You cannot select more than \w+ of these operatives)/.test(i.text))) {
    const marked = choices.filter(c => note.lead ? c.marks.includes(note.lead) : (STARS[team] || []).includes(c.card)), t = note.text;
    if (/count as half a selection each/.test(t)) for (const c of marked) c.weight = 0.5;
    if (/count as two selections each/.test(t)) for (const c of marked) c.weight = 2;
    const most = t.match(/(?:cannot|can’t) select more than (\w+) of these operatives|can only include up to (\w+) of these operatives/);
    if (most) limit(number(most[1] || most[2]), marked);
  }
  for (const g of groups) for (const c of [g, ...(g.choices || [])]) { delete c.marks; delete c.card; }
  return { groups, ...(limits.length && { limits }), ...(requires.length && { requires }), unknown };
}

export const choiceKey = c => [c.op, c.variant].filter(Boolean).join("|");

// picks: [{ group, key }]. Returns how full each group is, and friendly warnings. Nothing is ever blocked.
export function checkRoster(roster, picks, equipment = []) {
  const groups = roster.groups.map((g, index) => {
    if (g.fixed) return { used: g.fixed, count: g.fixed };
    const used = picks.filter(p => p.group === index).reduce((n, p) => n + (g.choices.find(c => choiceKey(c) === p.key)?.weight || 1), 0);
    return { used, count: g.count ?? null, active: !g.needs || equipment.includes(g.needs) };
  });
  const warnings = [], amount = keys => picks.filter(p => keys.includes(p.key)).length;
  groups.forEach((g, i) => { if (g.count && g.used > g.count) warnings.push(`${g.used} chosen, but only ${g.count} allowed.`); });
  for (const g of roster.groups) for (const c of g.choices || []) if (c.max && amount([choiceKey(c)]) > c.max) warnings.push(`Only ${c.max} ${c.op}${c.variant ? ` with ${c.variant}` : ""} allowed.`);
  for (const l of roster.limits || []) if (amount(l.ops) > l.max) warnings.push(`Only ${l.max} allowed in total of: ${[...new Set(l.ops.map(o => o.split("|")[0]))].join(", ")}.`);
  const has = op => picks.some(p => p.key.split("|")[0] === op);
  for (const r of roster.requires || []) if (has(r.op) && !has(r.needs)) warnings.push(`${r.op} needs ${r.needs} in the team.`);
  return { groups, warnings: [...new Set(warnings)], complete: groups.every(g => !g.count || g.used === g.count) };
}
