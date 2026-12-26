// Which rules go along with a question. The shared rules and the chosen teams are short, so all of them do.
// From everything else only the entries with the words of the question.
import { fold } from "../search/query.js";

const SHARED = ["Core rules", "Weapon rules", "Universal equipment"];
const isShared = r => r.docType !== "Team rules" && (SHARED.includes(r.category)
  || r.docType === "Equipment" && r.category === "Actions"
  || r.docType === "Update log" && r.docName === "Core Rules");
const MOST_FOUND = 15, SHORTEST = 4, COMMON = 0.1; // a word in more than a tenth of the rules says little

const wordsOf = text => [...new Set(fold(text).match(/[\p{L}\p{N}]+/gu) || [])].filter(w => w.length >= SHORTEST);

export function findByWords(records, question) {
  const words = wordsOf(question).map(word => {
    const inside = records.filter(r => r.find.title.includes(word) || r.find.text.includes(word)
      || r.find.context.includes(word));
    return { word, inside, weight: Math.log(records.length / (inside.length || 1)) };
  }).filter(w => w.inside.length && w.inside.length <= Math.max(3, records.length * COMMON));
  const scores = new Map();
  for (const { word, inside, weight } of words) for (const r of inside) {
    const place = r.find.title.includes(word) ? 3 : r.find.context.includes(word) ? 2 : 1;
    scores.set(r, (scores.get(r) || 0) + weight * place);
  }
  return [...scores].sort((a, b) => b[1] - a[1]).slice(0, MOST_FOUND).map(([r]) => r);
}

// docs: ids of the teams or documents that are chosen. Gives { fixed, found }: fixed is the same for every question.
export function chooseRules(records, question, docs = []) {
  const readable = records.filter(r => r.local && r.text?.trim() && !r.whole);
  const isChosen = r => docs.includes(r.docId);
  const fixed = [...readable.filter(r => isShared(r) && !isChosen(r)), ...docs.flatMap(id =>
    readable.filter(r => r.docId === id))];
  // Rules of teams that are not playing would only confuse the answer.
  const isTeam = r => r.docType === "Team rules", hasTeam = readable.some(r => isTeam(r) && isChosen(r));
  const rest = readable.filter(r => !isShared(r) && !isChosen(r) && !(hasTeam && isTeam(r)));
  return { fixed, found: findByWords(rest, question) };
}
