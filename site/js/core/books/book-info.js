// Short descriptions of a rulebook.
const count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

export const isTeam = book => book.type === "Team rules";
export const operativesIn = book => book.entries.filter(e => e.category === "Operatives").length;
export const docLabel = d => (isTeam(d) ? d.name : `${d.name}: ${d.type}`);
export const booksText = n => count(n, "rulebook");

export function contentOf(book) {
  if (isTeam(book)) return `Team, ${count(operativesIn(book), "operative")}`;
  const { entries, pages } = book;
  return `Rules, ${entries.length ? count(entries.length, "rule") : `${count(pages.length, "page")} of text`}`;
}
