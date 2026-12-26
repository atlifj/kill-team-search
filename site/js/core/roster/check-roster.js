// Checks the chosen operatives. Gives friendly warnings, nothing is ever blocked.
export const choiceKey = c => [c.op, c.variant].filter(Boolean).join("|");
export const operativeOf = key => key.split("|")[0];

function countGroups(roster, picks, equipment) {
  return roster.groups.map((g, index) => {
    if (g.fixed) return { used: g.fixed, count: g.fixed };
    const weight = p => g.choices.find(c => choiceKey(c) === p.key)?.weight || 1;
    const used = picks.filter(p => p.group === index).reduce((sum, p) => sum + weight(p), 0);
    return { used, count: g.count ?? null, active: !g.needs || equipment.includes(g.needs) };
  });
}

// picks: [{ group, key }]. groups in the result say how full each group is.
export function checkRoster(roster, picks, equipment = []) {
  const groups = countGroups(roster, picks, equipment), warnings = [];
  const amount = keys => picks.filter(p => keys.includes(p.key)).length;
  const has = op => picks.some(p => operativeOf(p.key) === op);

  for (const { used, count } of groups) {
    if (count && used > count) warnings.push(`${used} chosen, but only ${count} allowed.`);
  }
  for (const c of roster.groups.flatMap(g => g.choices || [])) {
    if (c.max && amount([choiceKey(c)]) > c.max) {
      warnings.push(`Only ${c.max} ${c.op}${c.variant ? ` with ${c.variant}` : ""} allowed.`);
    }
  }
  for (const l of roster.limits || []) if (amount(l.ops) > l.max) {
    warnings.push(`Only ${l.max} allowed in total of: ${[...new Set(l.ops.map(operativeOf))].join(", ")}.`);
  }
  for (const r of roster.requires || []) if (has(r.op) && !has(r.needs)) {
    warnings.push(`${r.op} needs ${r.needs} in the team.`);
  }
  return { groups, warnings: [...new Set(warnings)], complete: groups.every(g => !g.count || g.used === g.count) };
}
