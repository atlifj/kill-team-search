// Which operatives do not count for the opponent's kill op, read from the rulebooks.
const IGNORED = /ignored for your opponent[’'‘]s kill/i;
const flat = (text = "") => text.replace(/\s+/g, " ");

// text: the card of the operative. rules: the faction rules of its team. page: the whole page the card is on.
// A faction rule can say it for a whole keyword, such as Mutoid Vermin. So can a rule printed beside the cards:
// "Drone: ..." is for everyone with the keyword DRONE.
export function countsForKillOp(text = "", rules = [], page = "") {
  if (IGNORED.test(flat(text))) return false;
  const keywords = (text.match(/Keywords: (.*)/)?.[1] || "").split(/ ?, ?/).map(k => k.trim());
  const has = name => keywords.includes(name.toUpperCase());
  if (rules.some(r => IGNORED.test(flat(r.text)) && has(r.title))) return false;
  const beside = IGNORED.test(flat(page)) ? [...flat(page).matchAll(/\b([A-Z][a-z]+):/g)].map(m => m[1]) : [];
  return !beside.some(has);
}
