// Finds the entries in the update logs that changed a rule.
const UPDATE = "Updates and errata";
const plain = name => name.toLowerCase().replace(/^\d+x /, "").replace(/^select /, "").replace(/ (action|rule)$/, "");

// Gives a function: rule -> its updates. "Strategy Ploys, In Position" changed In Position of the same rulebook.
export function updateFinder(records) {
  const byName = new Map();
  for (const r of records.filter(r => r.category === UPDATE && r.text)) {
    for (const part of new Set(r.title.split(", ").map(plain))) {
      const key = `${r.docName}|${part}`;
      byName.set(key, [...(byName.get(key) || []), r]);
    }
  }
  return r => (r.whole || [UPDATE, "Missions"].includes(r.category) ? []
    : byName.get(`${r.docName}|${plain(r.title)}`) || []);
}

// An update that is shown under a rule in the same list is not repeated.
export function withoutRepeats(records, updatesOf) {
  const shown = new Set(records.flatMap(updatesOf));
  return records.filter(r => !shown.has(r));
}
