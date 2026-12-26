// The entries in the rulebooks that belong to an answer.
const SHARED = ["Core rules", "Weapon rules", "Killzone rules", "Updates and errata", "Actions"];
const isShared = r => !r.whole && r.docType !== "Team rules"
  && (SHARED.includes(r.category) || r.of === "Descent Killzone");
// "Obscured" has no entry of its own, but the update about choosing a target explains it.
const OTHER_NAMES = { Obscured: "Select Valid Target" };

// "Killzone: Armageddon|Bunker" is the bunker of that map. An update is found by the last names in its title.
function fits(r, name) {
  const [title, map] = name.split("|").reverse();
  if (r.category === "Updates and errata") return !map && `, ${r.title}`.endsWith(`, ${title}`);
  return r.title === title && (map ? r.of === map : !["Killzone rules", "Missions"].includes(r.category));
}

// see: names from the lines of the answer.
export function rulesBehind(records, lines) {
  const names = [...new Set(lines.flatMap(l => l.see))].map(name => OTHER_NAMES[name] || name);
  const shared = records.filter(isShared);
  return [...new Set(names.flatMap(name => shared.filter(r => fits(r, name))))];
}

const TOPICS = [
  { test: () => true, words: /valid target/i },
  { test: s => ["light", "heavy"].includes(s.between), words: /in cover|cover save/i },
  { test: s => ["middle", "smoke"].includes(s.between), words: /obscured/i },
  { test: s => s.height && s.height !== "same", words: /vantage/i },
  { test: s => s.order === "conceal", words: /shoot[^.]*conceal|conceal[^.]*shoot/i },
  { test: s => s.distance === "close", words: /within 2["”]/i },
];
// Ploys, abilities and other rules of a team that can change the answer. The best match is first.
export function teamRules(records, situation) {
  const topics = TOPICS.filter(t => t.test(situation)).map(t => t.words);
  const score = r => topics.filter(words => words.test((r.text || "").replace(/\s+/g, " "))).length;
  return records.map(r => ({ r, n: score(r) })).filter(x => x.n).sort((a, b) => b.n - a.n).map(x => x.r);
}
