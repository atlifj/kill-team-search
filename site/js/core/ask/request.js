// The question to Claude, together with the rules it may answer from.
export const MODEL = "claude-opus-5-6";
const MOST_TOKENS = 16000;

const INSTRUCTIONS = `You answer rules questions from players in the middle of a game of Kill Team.
Answer only from the rules in the documents, and cite the rule behind every claim.
Your memory of Kill Team may be of another edition, so do not use it to fill a gap. When the documents do not
settle the question, say so and name what is missing. The documents often lack the full terrain rules of the printed
core book, such as Vantage and Obscured.
A team rule that says something different from a core rule goes first. Entries under "Updates and errata" are
corrections; the rule text itself often already has them.
If the answer depends on something the player did not say, such as an order or a distance, say what it depends on.
Start with the answer itself in one short sentence, then the reasons. Stay under 150 words. Use your own words instead
of copying long passages. Write plain text without Markdown; a line that starts with "- " is fine for a list.
Answer in the language of the question, but keep the English names of rules, ploys, weapons and operatives.`;

const nameOf = r => [r.of, r.title].filter(Boolean).join(": ");
const blockOf = r => ({ type: "text", text: `${nameOf(r)} (${r.category}, page ${r.page})\n${r.text}` });

// One document for each rulebook, one block for each rule. A citation then points at exactly one rule.
function documentsOf(records) {
  return [...Map.groupBy(records, r => r.docId).values()].map(rules => ({
    rules,
    block: {
      type: "document", title: `${rules[0].docName}: ${rules[0].docType}`,
      source: { type: "content", content: rules.map(blockOf) }, citations: { enabled: true },
    },
  }));
}

// teams: [{ name, who }]. Gives the request and, in the same order as its documents, the rules in each of them.
export function makeRequest({ question, fixed, found, teams = [] }) {
  const same = documentsOf(fixed), extra = documentsOf(found);
  // Everything up to here is kept for an hour, so the next questions in the game cost much less.
  if (same.length) same.at(-1).block.cache_control = { type: "ephemeral", ttl: "1h" };
  const about = teams.map(t => `${t.who}: ${t.name}.`).join(" ");
  return {
    sources: [...same, ...extra].map(d => d.rules),
    body: {
      model: MODEL, max_tokens: MOST_TOKENS, output_config: { effort: "medium" }, fallbacks: "default",
      system: INSTRUCTIONS,
      messages: [{ role: "user", content: [
        ...[...same, ...extra].map(d => d.block),
        { type: "text", text: [about, question].filter(Boolean).join("\n\n") },
      ] }],
    },
  };
}
