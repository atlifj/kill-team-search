// The answer from Claude, as pieces of text with the numbers of the rules behind them.
const DOLLARS = { input: 4, kept: 8, reused: 0.2, output: 20 }; // for a million tokens of Claude Opus 5.6

export function costOf(usage = {}) {
  const { input_tokens: input = 0, cache_creation_input_tokens: kept = 0, cache_read_input_tokens: reused = 0,
    output_tokens: output = 0 } = usage;
  return (input * DOLLARS.input + kept * DOLLARS.kept + reused * DOLLARS.reused + output * DOLLARS.output) / 1e6;
}

const STOPPED = {
  refusal: "Claude did not want to answer this question. Try to word it differently.",
  max_tokens: "The answer became too long and was cut off. Ask about one thing at a time.",
};

// sources: from makeRequest. Gives { pieces: [{ text, rules: [1, 2] }], rules: [record], cost }.
export function readAnswer(reply, sources) {
  if (reply.stop_reason === "refusal") throw Error(STOPPED.refusal);
  const rules = [];
  const numberOf = rule => {
    if (!rules.includes(rule)) rules.push(rule);
    return rules.indexOf(rule) + 1;
  };
  const rulesIn = c => (c.type === "content_block_location"
    ? sources[c.document_index]?.slice(c.start_block_index, c.end_block_index) || [] : []);
  const pieces = (reply.content || []).filter(b => b.type === "text" && b.text).map(b => ({
    text: b.text, rules: [...new Set((b.citations || []).flatMap(rulesIn).map(numberOf))],
  }));
  if (!pieces.length) throw Error(STOPPED[reply.stop_reason] || "No answer came. Try again.");
  return { pieces, rules, cost: costOf(reply.usage), warning: STOPPED[reply.stop_reason] || "" };
}

// What went wrong, in words the player can act on.
export function errorText(status, message = "") {
  if (/credit balance/i.test(message)) return "There is no money left on your Anthropic account. Add credit there.";
  if (status === 401) return "Anthropic did not accept the key. Check it under Settings.";
  if (status === 403) return "This key may not be used for this. Make a new key and add it under Settings.";
  if (status === 429) return "Too many questions, or the spending limit is reached. Wait a little and try again.";
  if (status >= 500) return "Claude is busy or down right now. Try again in a moment.";
  return `Anthropic did not accept the question${message ? `: ${message}` : "."}`;
}
