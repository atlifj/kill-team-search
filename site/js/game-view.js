// The game screen. Left: my team or the opponent's. Right: the shared rules.
import { fold, search } from "./data.js";
import { library } from "./library.js";
import { chooseTeam, chosenOperatives, eachOperative, game, hasTeams, resetScore, rosterOf, saveGame, woundState } from "./game-state.js";
import { checkRoster, choiceKey } from "./roster.js";
import { $, el, highlight, keptPictures, operativeBody, pageButton, readOperative, recordBody, setTerms, statLine } from "./ui.js";
import { byOrder, whereText } from "./search-view.js";

const MAX_EQUIPMENT = 4;
const SIDES = { mine: "My team", theirs: "Opponent" };
const open = new Set(); // which cards are unfolded
const openCard = { mine: null, theirs: null }; // the operative whose card is shown
const SMALL = "(max-width: 52rem)";
let teamFilter = "", teamQuery = "";

const teams = () => [...library.docs.values()].filter(d => d.type === "Team rules").sort((a, b) => a.name.localeCompare(b.name));
const ofTeam = (doc, category) => library.records.filter(r => r.docId === doc && r.category === category);
const universal = () => library.records.filter(r => r.category === "Universal equipment");
const save = () => { saveGame(); renderTeam(); };

// A row that folds out. It remembers whether it was open.
function foldOut(id, summary, body, { className = "", startOpen = false } = {}) {
  const box = el("details", { className: `rule ${className}`, open: startOpen || open.has(id) }, el("summary", {}, summary)), fill = () => { if (box.childElementCount === 1) box.append(el("div", { className: "body" }, body())); };
  if (box.open) fill();
  box.ontoggle = () => { if (box.open) { fill(); open.add(id); } else open.delete(id); };
  return box;
}
const ruleRow = (r, query, startOpen, note) => foldOut(`${r.docId}|${r.category}|${r.title}|${r.of || ""}`,
  [el("span", { className: "name" }, highlight(r.title, query)), el("span", { className: "note", textContent: note ?? "" })],
  () => [recordBody(r, query) || el("p", { className: "where", textContent: r.docId ? `See page ${r.page} in the rulebook.` : "" }), pageButton(r)], { startOpen });

// ---------- Left side ----------
function context(side) {
  const data = game[side], doc = library.docs.get(data.doc), operatives = doc ? ofTeam(doc.id, "Operatives") : [];
  const roster = doc && rosterOf(doc, operatives), chosen = doc ? chosenOperatives(roster, data.picks, data.equipment) : [];
  return { side, data, doc, operatives, roster, chosen, check: doc && checkRoster(roster, data.picks, data.equipment), card: op => operatives.find(o => o.title === op) };
}

function teamStep({ side, data }) {
  const other = game[side === "mine" ? "theirs" : "mine"].doc, list = el("div", { className: "team-grid" });
  const fill = () => list.replaceChildren(...teams().filter(d => fold(d.name).includes(fold(teamFilter))).map(d => el("button", { type: "button", ariaPressed: String(d.id === data.doc), onclick: () => { teamFilter = ""; if (d.id !== data.doc) chooseTeam(side, d.id); else data.step = "operatives"; save(); $("team").scrollTop = 0; } },
    d.name, d.id === other && el("small", { textContent: side === "mine" ? "Opponent's team" : "Your team" }))));
  fill();
  return [el("h2", { textContent: side === "mine" ? "Which team are you playing?" : "Which team is your opponent playing?" }),
    el("input", { type: "search", placeholder: "Find a team", ariaLabel: "Find a team", value: teamFilter, oninput: e => { teamFilter = e.target.value; fill(); } }), list];
}

const weaponsOf = record => [...new Set(readOperative(record?.text).weapons.map(w => w.base))];
// "flamer and bayonet" -> leaves out the weapons this one does not carry.
function weaponsLeftOut(record, variant) {
  const all = weaponsOf(record), carried = all.filter(w => fold(variant || "").includes(fold(w)));
  return carried.length ? all.filter(w => !carried.includes(w)) : [];
}
const weaponChips = (record, off, change) => el("div", { className: "chips" }, weaponsOf(record).map(w => el("button", { type: "button", ariaPressed: String(!off.includes(w)), textContent: w, onclick: () => change(off.includes(w) ? off.filter(x => x !== w) : [...off, w]) })));

function operativeStep({ side, data, doc, roster, check, card }) {
  const add = (group, c) => { data.picks.push({ group, key: choiceKey(c), off: weaponsLeftOut(card(c.op), c.variant) }); save(); };
  const remove = (group, key) => { const i = data.picks.findLastIndex(p => p.group === group && p.key === key); if (i >= 0) data.picks.splice(i, 1); save(); };
  const weaponRow = (label, record, pick, change) => weaponsOf(record).length > 1 && foldOut(`w|${side}|${label}`, [el("span", { className: "name", textContent: label }), el("span", { className: "note", textContent: `${weaponsOf(record).length - (pick?.off || []).length} of ${weaponsOf(record).length} weapons` })],
    () => [el("p", { className: "where", textContent: "Turn off the weapons this operative does not carry." }), weaponChips(record, pick?.off || [], change)], { className: "small" });

  const sections = roster.groups.map((g, i) => {
    if (g.fixed) return null;
    const state = check.groups[i], left = state.count === null ? null : state.count - state.used;
    const title = g.needs ? `With ${g.needs}` : g.other ? (roster.unknownRules ? "Choose operatives" : "Can join by special rules") : g.count === 1 ? "Choose 1 leader" : `Choose ${g.count}`;
    if (g.needs && !state.active) return null;
    return el("section", { className: "group" }, el("div", { className: "group-head" }, el("h3", { textContent: title }),
      state.count !== null && el("span", { className: `counter ${left === 0 ? "full" : left < 0 ? "over" : ""}`, textContent: `${state.used} of ${state.count}` })),
      g.choices.map(c => {
        const key = choiceKey(c), n = data.picks.filter(p => p.group === i && p.key === key).length, details = [c.variant && `with ${c.variant}`, c.weight && c.weight !== 1 && `counts as ${c.weight === 0.5 ? "half" : c.weight}`, c.max > 1 && `up to ${c.max}`].filter(Boolean).join(", ");
        const text = el("span", {}, c.op, details && el("small", { textContent: details }));
        if (c.max === 1) return el("label", { className: "pick" }, el("input", { type: g.count === 1 ? "radio" : "checkbox", name: `${side}-${i}`, checked: n > 0, onchange: e => { if (g.count === 1) data.picks = data.picks.filter(p => p.group !== i); if (e.target.checked) add(i, c); else remove(i, key); } }), text);
        return el("div", { className: `pick ${n ? "on" : ""}` }, text, el("div", { className: "stepper" }, el("button", { type: "button", textContent: "−", ariaLabel: `Remove one ${c.op}`, disabled: !n, onclick: () => remove(i, key) }), el("output", { textContent: n }), el("button", { type: "button", textContent: "+", ariaLabel: `Add one ${c.op}`, disabled: g.count === 1 && left <= 0, onclick: () => add(i, c) })));
      }));
  });
  const fixed = roster.groups.map((g, i) => ({ ...g, i })).filter(g => g.fixed);
  const seen = {}, selection = ofTeam(doc.id, "Team selection")[0];
  const setFixed = (i, off) => { data.picks = [...data.picks.filter(p => !(p.group === i && p.fixed)), { group: i, key: "", fixed: true, off }]; save(); };
  const loadouts = [...fixed.map(g => weaponRow(g.fixed > 1 ? `${g.op} (all ${g.fixed})` : g.op, card(g.op), data.picks.find(p => p.group === g.i && p.fixed) || { off: weaponsLeftOut(card(g.op), g.variant) }, off => setFixed(g.i, off))),
    ...data.picks.filter(p => !p.fixed).map(p => { const op = p.key.split("|")[0], n = seen[op] = (seen[op] || 0) + 1; return weaponRow(n > 1 ? `${op} ${n}` : op, card(op), p, off => { p.off = off; save(); }); })].filter(Boolean);
  return [el("h2", { textContent: `Who is playing? ${doc.name}` }),
    roster.unknownRules && el("p", { className: "notice", textContent: "The selection card is missing from this team's PDF, so the app cannot check the numbers. Choose freely." }),
    fixed.length > 0 && el("section", { className: "group" }, el("h3", { textContent: "Always in the team" }), el("ul", { className: "always" }, fixed.map(g => el("li", {}, `${g.fixed > 1 ? `${g.fixed} × ` : ""}${g.op}`, (g.variant || g.noCard) && el("small", { textContent: g.noCard ? "card missing from the PDF" : `with ${g.variant}` }))))),
    sections,
    loadouts.length > 0 && el("section", { className: "group" }, el("h3", { textContent: "Weapons" }), el("p", { className: "where", textContent: "Optional. Hide weapons you did not bring, so the cards are shorter." }), loadouts),
    selection?.text && foldOut(`sel|${doc.id}`, [el("span", { className: "name", textContent: "Full selection rules" })], () => [recordBody(selection), pageButton(selection)]),
    selection && el("p", { className: "where", textContent: "The app checks numbers and repeats. Special limits, for example on certain weapons, are in the full selection rules." })];
}

// A choice with a "Read" button that shows the rule under it. list: "equipment" or "ploys".
const choiceRow = (data, list, r) => el("div", { className: "equipment" }, el("label", { className: "pick" }, el("input", { type: "checkbox", checked: data[list].includes(r.title), onchange: e => { data[list] = e.target.checked ? [...data[list], r.title] : data[list].filter(t => t !== r.title); save(); } }), el("span", { textContent: r.title })),
  r.text && el("button", { type: "button", className: "plain", textContent: "Read", ariaLabel: `Read ${r.title}`, ariaExpanded: "false", onclick: e => {
    const shown = e.target.ariaExpanded === "true", box = e.target.parentElement;
    e.target.ariaExpanded = String(!shown); e.target.textContent = shown ? "Read" : "Hide";
    if (shown) box.lastElementChild.remove(); else box.append(el("div", { className: "body" }, [recordBody(r)].flat().filter(Boolean)));
  } }));

function equipmentStep({ data, doc, chosen, card }) {
  const extra = chosen.some(o => card(o.op)?.extraEquipment) ? 1 : 0, max = MAX_EQUIPMENT + extra, n = data.equipment.length;
  const row = r => choiceRow(data, "equipment", r);
  return [el("h2", { textContent: "Which equipment?" }),
    el("div", { className: "group-head" }, el("p", { textContent: `Choose up to ${max}, each once.${extra ? " One extra from an operative in your team." : ""}` }), el("span", { className: `counter ${n === max ? "full" : n > max ? "over" : ""}`, textContent: `${n} of ${max}` })),
    el("section", { className: "group" }, el("h3", { textContent: `${doc.name} equipment` }), ofTeam(doc.id, "Faction equipment").map(row)),
    el("section", { className: "group" }, el("h3", { textContent: "Universal equipment" }), universal().map(row))];
}

const PLOYS = ["Strategy ploys", "Firefight ploys"];
function ployStep({ data, doc }) {
  return [el("h2", { textContent: "Which ploys?" }),
    el("div", { className: "group-head" }, el("p", { textContent: "Pick the ones you want at hand in this game. There is no limit." }), el("span", { className: "counter", textContent: `${data.ploys.length} chosen` })),
    PLOYS.map(name => el("section", { className: "group" }, el("h3", { textContent: name }), ofTeam(doc.id, name).map(r => choiceRow(data, "ploys", r))))];
}

const STEPS = [["team", "Team"], ["operatives", "Operatives"], ["equipment", "Equipment"], ["ploys", "Ploys"]];
function setup(c) {
  const { data, side } = c, at = STEPS.findIndex(s => s[0] === data.step), go = step => { data.step = step; save(); $("team").scrollTop = 0; };
  const warnings = data.step === "operatives" ? c.check.warnings : data.step === "equipment" && data.equipment.length > MAX_EQUIPMENT + (c.chosen.some(o => c.card(o.op)?.extraEquipment) ? 1 : 0) ? ["Too many equipment options are chosen."] : [];
  const nothing = data.step === "operatives" && !data.picks.some(p => !p.fixed) && c.roster.groups.some(g => !g.fixed);
  return [el("ol", { className: "steps" }, STEPS.map(([id, name], i) => el("li", {}, el("button", { type: "button", ariaCurrent: id === data.step ? "step" : null, disabled: i > 0 && !data.doc, onclick: () => go(id) }, `${i + 1}. ${name}`)))),
    data.step === "team" ? teamStep(c) : data.step === "operatives" ? operativeStep(c) : data.step === "equipment" ? equipmentStep(c) : ployStep(c),
    data.step !== "team" && el("div", { className: "setup-bar" }, data.step === "operatives" && !nothing && c.check.groups.some(g => g.count) && el("p", { className: "sum", textContent: c.check.groups.filter((g, i) => g.count && !c.roster.groups[i].fixed).map(g => `${g.used} of ${g.count}`).join(" + ") + " chosen" }), warnings.map(w => el("p", { className: "warning", role: "status", textContent: w })),
      el("button", { type: "button", className: "primary", textContent: data.step === "operatives" ? (nothing ? "Skip, show all operatives" : "Next: equipment") : data.step === "equipment" ? "Next: ploys" : side === "mine" && !game.theirs.doc ? "Done. Choose opponent" : "Done",
        onclick: () => { if (data.step === "operatives") return go("equipment"); if (data.step === "equipment") return go("ploys"); data.step = "play"; if (side === "mine" && !game.theirs.doc) game.side = "theirs"; save(); $("team").scrollTop = 0; } }))];
}

// − number +
const stepper = (id, label, value, change, { max = Infinity, shown = value } = {}) => el("span", { className: "stepper", role: "group", ariaLabel: label },
  el("button", { type: "button", id: `${id}|less`, textContent: "−", ariaLabel: `${label}: one less`, disabled: value <= 0, onclick: () => { change(value - 1); save(); } }), el("b", { textContent: shown }),
  el("button", { type: "button", id: `${id}|more`, textContent: "+", ariaLabel: `${label}: one more`, disabled: value >= max, onclick: () => { change(value + 1); save(); } }));
const scoreBar = (side, data) => el("div", { className: "score" },
  el("label", {}, "CP", stepper(`cp|${side}`, "Command points", data.cp, v => { data.cp = v; })), el("label", {}, "VP", stepper(`vp|${side}`, "Victory points", data.vp, v => { data.vp = v; })),
  el("button", { type: "button", className: "plain", textContent: "Reset", ariaLabel: "Reset CP, VP and wounds", onclick: () => { if (confirm("Set CP, VP and wounds of both teams back to the start?")) { resetScore(); renderTeam(); } } }));

const TABS = { operatives: "Operatives", rules: "Faction rules", ploys: "Ploys", equipment: "Equipment", tokens: "Tokens", updates: "Updates" };
function play({ side, data, doc, operatives, chosen, card, roster }) {
  const picked = data.picks.some(p => !p.fixed) || roster.groups.every(g => g.fixed), list = picked ? eachOperative(chosen) : operatives.map(o => ({ op: o.title, off: [], count: 1 }));
  const query = teamQuery.trim(), go = step => { data.step = step; save(); $("team").scrollTop = 0; };
  // An operative is a name to press. Its card opens next to the names, never on top of them.
  const offOf = o => o.off?.length ? o.off : weaponsLeftOut(card(o.op), o.variant), keyOf = o => `${side}|${o.op}|${o.variant || ""}|${offOf(o)}|${o.nr || ""}`;
  // Wounds are counted for the operatives that are in the game.
  const wounds = o => { const max = picked && Number(readOperative(card(o.op)?.text).stats.find(s => s[0] === "Wounds")?.[1]); if (!max) return null; const left = Math.max(0, max - (data.damage[o.id] || 0)); return { max, left, state: woundState(left, max) }; };
  const woundSteps = o => { const w = wounds(o); return w && el("span", { className: `wounds ${w.state}` }, el("small", { textContent: { out: "Out", injured: "Injured" }[w.state] || "Wounds" }), stepper(`w|${side}|${o.id}`, `Wounds of ${o.op}${o.nr ? ` ${o.nr}` : ""}`, w.left, v => { if (v === w.max) delete data.damage[o.id]; else data.damage[o.id] = w.max - v; }, { max: w.max, shown: `${w.left}/${w.max}` })); };
  const toggleCard = key => { openCard[side] = openCard[side] === key ? null : key; renderTeam(); $(key)?.focus({ preventScroll: true }); if (openCard[side] && matchMedia(SMALL).matches) $("team").scrollTop += $(key).getBoundingClientRect().top - $("team").getBoundingClientRect().top - 8; };
  const shownCard = list.find(o => keyOf(o) === openCard[side]);
  const nameOf = o => [el("span", { className: "name" }, highlight(o.op, query), o.nr > 0 && ` ${o.nr}`, o.variant && el("small", { textContent: `with ${o.variant}` }))];
  const operative = o => { const r = card(o.op), key = keyOf(o), w = wounds(o); return el("div", { className: `unit ${w?.state || ""}` }, el("button", { type: "button", id: key, className: "operative", ariaExpanded: String(o === shownCard), onclick: () => toggleCard(key) }, nameOf(o), shownCard ? w && el("span", { className: "left", textContent: `${w.left}/${w.max}` }) : r?.text && statLine(readOperative(r.text).stats.filter(s => !w || s[0] !== "Wounds"))), !shownCard && woundSteps(o)); };
  // The rows share the height of the panel, so the whole team can be seen at once.
  const units = all => { const box = el("div", { className: "units" }, all.map(operative)); box.style.setProperty("--rows", all.length + (picked ? 0 : 1)); return box; };
  const cardWindow = o => {
    const r = card(o.op), key = keyOf(o), text = r?.text || "", hasPicture = !!(r?.areas && r.local), picture = hasPicture && game.cardView === "picture" && !query, off = offOf(o);
    const views = hasPicture && !query && el("div", { className: "tabs views", role: "group", ariaLabel: "Show as" }, [["picture", "Card"], ["text", "Text"]].map(([id, name]) => el("button", { type: "button", ariaPressed: String(game.cardView === id), textContent: name, onclick: () => { game.cardView = id; save(); } })));
    return el("aside", { className: "card-window", role: "dialog", ariaLabel: o.op, onkeydown: e => { if (e.key === "Escape") toggleCard(key); } },
      el("div", { className: "card-head" }, el("h3", {}, nameOf(o)), el("button", { type: "button", textContent: "✕", ariaLabel: `Close ${o.op}`, onclick: () => toggleCard(key) }), views, woundSteps(o), wounds(o)?.state === "injured" && el("p", { className: "warning", textContent: "Injured: 2\" less Move, and Hit is 1 worse." }), text && !picture && statLine(readOperative(text).stats)),
      el("div", { className: "card-body" }, r ? [picture ? [off.length > 0 && el("p", { className: "where", textContent: `Not carried: ${off.join(", ")}` }), keptPictures(r)] : operativeBody(text, { off, query }), !r.text && el("p", { className: "where", textContent: `See page ${r.page} in the rulebook.` }), pageButton(r)] : el("p", { className: "where", textContent: "This card is missing from the PDF." })));
  };
  const withCard = names => shownCard ? el("div", { className: "with-card" }, el("div", { className: "names" }, names), cardWindow(shownCard)) : names;
  const ploys = name => ofTeam(doc.id, name).filter(r => !data.ploys.length || data.ploys.includes(r.title));
  const equipment = [...ofTeam(doc.id, "Faction equipment"), ...universal()].filter(r => data.equipment.includes(r.title));
  const rows = (records, none = "Nothing here.") => records.length ? records.map(r => ruleRow(r, query, false, r.of)) : el("p", { className: "where", textContent: none });
  const tokens = ofTeam(doc.id, "Markers and tokens");
  const content = {
    operatives: () => withCard([!picked && el("p", { className: "notice" }, "Showing every operative. ", el("button", { type: "button", className: "plain", textContent: "Choose who is playing", onclick: () => go("operatives") })), units(list)]),
    rules: () => rows(ofTeam(doc.id, "Faction rules")),
    ploys: () => [!data.ploys.length && el("p", { className: "where", textContent: "Showing every ploy, because none are chosen." }), PLOYS.map(name => [el("h3", { textContent: name }), rows(ploys(name), "None chosen.")]), el("button", { type: "button", textContent: data.ploys.length ? "Change ploys" : "Choose ploys", onclick: () => go("ploys") })],
    equipment: () => [rows(equipment, "No equipment chosen."), el("button", { type: "button", textContent: "Change equipment", onclick: () => go("equipment") })],
    tokens: () => tokens.length ? tokens.map(r => [recordBody(r) || el("p", { className: "where", textContent: `See page ${r.page} in the rulebook.` }), pageButton(r)]) : el("p", { className: "where", textContent: "This team has no token guide in its PDF." }),
    updates: () => rows(ofTeam(doc.id, "Updates and errata"), "No updates."),
  };
  const found = () => {
    const names = new Set(list.map(o => o.op)), mine = new Set(equipment.map(r => r.title));
    const hits = search(library.records, { query, doc: doc.id }).filter(r => !r.whole && !["Abilities", "Actions", "Team selection"].includes(r.category) && (r.category !== "Faction equipment" || mine.has(r.title)) && (r.category !== "Operatives" || names.has(r.title)) && (!PLOYS.includes(r.category) || !data.ploys.length || data.ploys.includes(r.title)));
    return withCard([el("p", { className: "count", textContent: hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"} in ${doc.name}` : `Nothing found in ${doc.name}.` }),
      hits.map(r => r.category === "Operatives" ? list.filter(o => o.op === r.title).map(operative) : ruleRow(r, query, hits.length < 4, r.category))]);
  };
  const body = el("div", { className: "team-body" }), tabs = el("div", { className: "tabs", role: "group", ariaLabel: "Team rules" });
  const fill = () => {
    tabs.replaceChildren(...Object.entries(TABS).map(([id, name]) => el("button", { type: "button", ariaPressed: String(!teamQuery.trim() && data.tab === id), textContent: [name, { equipment: equipment.length, ploys: data.ploys.length }[id] || ""].join(" ").trim(), onclick: () => { data.tab = id; teamQuery = ""; save(); } })));
    body.replaceChildren(...[(teamQuery.trim() ? found : content[data.tab])()].flat(9).filter(Boolean));
  };
  const input = el("input", { id: "teamSearch", type: "search", placeholder: `Search ${doc.name}`, ariaLabel: `Search ${doc.name}`, value: teamQuery, oninput: e => { teamQuery = e.target.value; const at = e.target.selectionStart; renderTeam(); const next = $("teamSearch"); next.focus(); next.setSelectionRange(at, at); } });
  fill();
  return [el("div", { className: "team-head" }, el("div", { className: "team-title" }, el("div", {}, el("h2", { textContent: doc.name }), doc.roster?.archetypes && el("small", { className: "where", textContent: "Objectives / secret missions: " + doc.roster.archetypes.toLowerCase().replace(/(^|[ ,])\p{L}/gu, m => m.toUpperCase()) })), el("button", { type: "button", className: "plain", textContent: "Edit team", onclick: () => go("operatives") })),
    el("div", { className: "team-tools" }, scoreBar(side, data), input), tabs), body];
}

// Keeps the chosen button in view when the row of buttons is wider than the screen.
function showPressed(row) { const on = row?.querySelector("[aria-pressed=true]"); if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 8; }

// The card window fills the space under the search field and the buttons.
function sizeCard() {
  const team = $("team"), head = team.querySelector(".team-head"), bar = team.querySelector(".side-switch");
  if (head) { team.style.setProperty("--head-h", `${head.offsetHeight + bar.offsetHeight}px`); team.style.setProperty("--team-h", `${team.clientHeight}px`); }
}
new ResizeObserver(sizeCard).observe($("team"));

export function renderTeam() {
  for (const [side, label] of Object.entries(SIDES)) for (const button of document.querySelectorAll(`button[data-side=${side}]`)) {
    const doc = library.docs.get(game[side].doc);
    const score = doc && game[side].step === "play" ? `${game[side].cp} CP · ${game[side].vp} VP` : "";
    button.replaceChildren(el("small", { textContent: score && button.closest(".bottom-bar") ? score : [label, score].filter(Boolean).join(" · ") }), el("span", { textContent: doc?.name || "Choose team" }));
    button.ariaPressed = String(game.side === side && (!!button.closest(".side-switch") || $("game").dataset.show === "team"));
  }
  document.querySelector("button[data-show=rules]").ariaPressed = String($("game").dataset.show === "rules");
  $("team").dataset.side = game.side; $("endGame").disabled = !hasTeams();
  const c = context(game.side), top = $("team").scrollTop, focus = document.activeElement?.id, cardTop = $("team").querySelector(".card-window")?.scrollTop, cardName = $("team").querySelector(".card-window")?.ariaLabel;
  if (c.data.doc && !c.doc && library.docs.size) { c.data.doc = ""; c.data.step = "team"; }
  $("teamPane").replaceChildren(...[!library.books.length && c.doc && el("p", { className: "notice" }, "Only names and page numbers are shown. ", el("a", { href: "#books", textContent: "Choose your PDF folder" }), " to read the rules here."), c.data.step === "play" && c.doc ? play(c) : setup(c)].flat(9).filter(Boolean));
  sizeCard();
  const cardNow = $("team").querySelector(".card-window"); if (cardNow && cardNow.ariaLabel === cardName) cardNow.scrollTop = cardTop;
  $("team").scrollTop = top; showPressed($("teamPane").querySelector(".tabs"));
  if (focus && focus !== document.activeElement?.id) $(focus)?.focus();
}

// ---------- Right side ----------
const isCore = r => r.docType && r.docType !== "Team rules";
const inGame = r => [game.mine.doc, game.theirs.doc].includes(r.docId);
const SCOPES = {
  game: ["Game rules", r => isCore(r) && r.docType !== "Tournament companion" || r.category === "Markers and tokens" && inGame(r)],
  core: ["Core rules", r => r.category === "Core rules"],
  weapon: ["Weapon rules", r => r.category === "Weapon rules"],
  equipment: ["Universal equipment", r => r.category === "Universal equipment" || r.docType === "Equipment" && r.category === "Actions"],
  tokens: ["Markers and tokens", r => r.category === "Markers and tokens" && (inGame(r) || !game.mine.doc && !game.theirs.doc)],
  updates: ["Updates", r => isCore(r) && r.category === "Updates and errata"],
  tournament: ["Tournament", r => r.docType === "Tournament companion"],
  all: ["All teams", () => true],
};
let scope = "game", pinned = null;
export function renderRules() {
  const query = $("ruleSearch").value.trim(), pool = library.records.filter(r => SCOPES[scope][1](r) && !(isCore(r) && r.local && !r.text)); // a heading without text of its own is left out
  $("ruleScopes").replaceChildren(...Object.entries(SCOPES).map(([id, [name]]) => el("button", { type: "button", ariaPressed: String(id === scope), textContent: name, onclick: () => { scope = id; pinned = null; renderRules(); $("rules").scrollTop = 0; } })));
  showPressed($("ruleScopes"));
  const note = r => r.category === "Markers and tokens" || scope === "all" ? r.docName : r.of || (r.category === "Updates and errata" ? r.docName : "");
  let content;
  if (query) {
    const hits = search(pool, { query }), top = hits.slice(0, 60);
    content = [el("p", { className: "count", textContent: hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"}${hits.length > 60 ? ", showing 60" : ""}` : "Nothing found here." }),
      !hits.length && scope !== "all" && el("button", { type: "button", textContent: "Search all teams", onclick: () => { scope = "all"; renderRules(); } }), top.map((r, i) => ruleRow(r, query, i < 2 && !r.areas, [r.category, note(r)].filter(Boolean).join(" · ")))];
  } else if (scope === "all") content = el("p", { className: "where", textContent: "Type to search every team and document." });
  else {
    const groups = Map.groupBy(pool.filter(r => !r.whole), r => r.category);
    content = [...groups.keys()].sort((a, b) => (["Core rules", "Weapon rules"].includes(b) - ["Core rules", "Weapon rules"].includes(a)) || byOrder(a, b)).map(name => [el("h3", { textContent: name }), groups.get(name).map(r => ruleRow(r, "", false, note(r)))]);
  }
  const card = pinned && el("section", { className: "pinned", tabIndex: -1 }, el("div", { className: "group-head" }, el("h3", { textContent: pinned.title }), el("button", { type: "button", className: "plain", textContent: "Close", onclick: () => { pinned = null; renderRules(); } })), el("p", { className: "where", textContent: whereText(pinned) }), recordBody(pinned) || el("p", { textContent: `See page ${pinned.page} in the rulebook.` }));
  $("ruleResults").replaceChildren(...[card, content].flat(9).filter(Boolean));
}
function openRule(record) { pinned = record; show("rules"); location.hash = "game"; renderRules(); $("rules").scrollTop = 0; }

// On a small screen one side is shown at a time.
const spots = { mine: 0, theirs: 0 };
function show(what) { $("game").dataset.show = what; renderTeam(); }
for (const button of document.querySelectorAll("button[data-side]")) button.onclick = () => {
  spots[game.side] = $("team").scrollTop; if (game.side !== button.dataset.side) teamQuery = "";
  game.side = button.dataset.side; saveGame(); show("team"); $("team").scrollTop = spots[game.side];
};
document.querySelector("button[data-show=rules]").onclick = () => show("rules");
$("ruleSearch").oninput = () => { pinned = null; renderRules(); };
// After another game is opened or a new one started.
export function resetGameView() { open.clear(); openCard.mine = openCard.theirs = null; teamQuery = teamFilter = ""; pinned = null; spots.mine = spots.theirs = 0; show("team"); $("team").scrollTop = 0; renderRules(); }

export function refreshGame() { setTerms(library.records, openRule); renderTeam(); renderRules(); }
