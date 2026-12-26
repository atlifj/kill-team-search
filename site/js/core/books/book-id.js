// The name, kind and id of a rulebook, read from its file name.
const KNOWN_DOCS = [
  ["core_rules_update_log", "Core Rules", "Update log"],
  ["approved_ops_update_log", "Approved Ops", "Update log"],
  ["tournament_companion", "Approved Ops", "Tournament companion"],
  ["universal_equipment", "Universal Equipment", "Equipment"],
  ["lite_rules", "Core Rules", "Lite rules"],
];
const SMALL_WORDS = /^(of|the|and|a|an|in|on|to|for|from|with|by|or|at)$/;

export function titleCase(text) {
  const upper = (_, before, letter) => before + letter.toUpperCase();
  const capital = word => word.replace(/(^|[-/(‘“*.])(\p{L})/gu, upper);
  return text.toLowerCase().split(" ")
    .map((word, i, all) => (i && i < all.length - 1 && SMALL_WORDS.test(word) ? word : capital(word)))
    .join(" ").replace(/\b(Xv|Mv|Mb|Kv|R-Vr)(?=\d|-|\b)/g, m => m.toUpperCase());
}

export function describeFile(filename) {
  const name = filename.toLowerCase().replace(/\.pdf$/, "").replace(/(-[a-z0-9]{10}){1,2}$/, "");
  const known = KNOWN_DOCS.find(([key]) => name.includes(key));
  if (known) return { name: known[1], type: known[2] };
  const team = name.replace(/^eng_/, "").replace(/^(\d\d-\d\d|[a-z]{3}\d\d)_/, "")
    .replace(/^(kill+_?team_|kt_)/, "").replace(/^team_?rules_/, "")
    .replace(/_online_rules$/, "").replace(/[_\s]+/g, " ").trim();
  return { name: titleCase(team), type: "Team rules" };
}

// Books saved by an early version have no file name. This gives one that is read the same way.
export function fileNameOf(book) {
  const known = KNOWN_DOCS.find(([, name, type]) => name === book.name && type === book.type);
  return book.file || `${known ? known[0] : book.name.replace(/ /g, "_")}.pdf`;
}

export const docId = d => `${d.name} (${d.type})`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
