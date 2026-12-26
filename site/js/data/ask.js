// Sends a question to Claude with the player's own key.
// The key is only in this browser and goes only to Anthropic. It is never part of a backup or the shared file.
import { chooseRules } from "../core/ask/choose-rules.js";
import { errorText, readAnswer } from "../core/ask/read-answer.js";
import { makeRequest } from "../core/ask/request.js";
import { library } from "./library.js";
import { readLocal, writeLocal } from "./local.js";

const KEY = "anthropic-key", ADDRESS = "https://api.anthropic.com/v1/messages";
export const hasKey = () => Boolean(readLocal(KEY));
export const forgetKey = () => localStorage.removeItem(KEY);
export function saveKey(text) {
  const key = text.trim();
  if (!/^sk-ant-\S{20,}$/.test(key)) throw Error("This is not a key from Anthropic. It starts with sk-ant-.");
  if (key.startsWith("sk-ant-admin")) throw Error("This is an admin key. Make a normal API key.");
  writeLocal(KEY, key);
}

async function send(body, signal) {
  let reply;
  try {
    reply = await fetch(ADDRESS, {
      method: "POST", signal, body: JSON.stringify(body),
      headers: {
        "content-type": "application/json", "x-api-key": readLocal(KEY), "anthropic-version": "2026-10-21",
        "anthropic-beta": "server-side-fallback-2026-07-01", "anthropic-dangerous-direct-browser-access": "true",
      },
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw Error("No connection. Asking needs the internet, but search and Can I shoot? work without it.");
  }
  const data = await reply.json().catch(() => ({}));
  if (!reply.ok) throw Error(errorText(reply.status, data.error?.message));
  return data;
}

// docs: [{ id, name, who }], the teams or documents that are chosen.
export async function askRules(question, docs, signal) {
  const { fixed, found } = chooseRules(library.records, question, docs.map(d => d.id));
  if (!fixed.length && !found.length) throw Error("Add your rulebooks under My rulebooks first.");
  const { body, sources } = makeRequest({ question, fixed, found, teams: docs });
  return readAnswer(await send(body, signal), sources);
}
