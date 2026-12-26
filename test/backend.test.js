// Runs the real backend code against a pretend Supabase server.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "backend-"));
fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
fs.writeFileSync(path.join(dir, "config.js"), 'export const SUPABASE_URL = "https://db.test/"; export const SUPABASE_KEY = "public";');
fs.copyFileSync(new URL("../site/js/backend.js", import.meta.url), path.join(dir, "backend.js"));
const memory = new Map(), calls = [];
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) } });
const db = { settings: [{ data: { name: "My site" } }] };
let expired = false;
globalThis.fetch = async (address, options) => {
  const url = new URL(address); calls.push({ url, ...options });
  const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });
  if (url.pathname.startsWith("/auth")) return JSON.parse(options.body).password === "test-only" ? reply(200, { access_token: "tok" }) : reply(400, { msg: "Invalid login credentials" });
  if (options.method === "GET") { const rows = db[url.pathname.split("/").pop()], from = Number(url.searchParams.get("offset") || 0); return reply(200, rows.slice(from, from + 1000)); }
  return expired ? reply(401, { message: "JWT expired" }) : reply(options.method === "DELETE" ? 204 : 201);
};
const backend = await import(pathToFileURL(path.join(dir, "backend.js")));
test.after(() => fs.rmSync(dir, { recursive: true }));

test("loads the look and keeps an offline copy", async () => {
  assert.equal((await backend.loadShared()).theme.name, "My site"); assert.equal(backend.lastKnown().theme.name, "My site"); assert.ok(calls.every(c => c.url.href.startsWith("https://db.test/rest")));
});
test("wrong password gives a readable message", async () => {
  await assert.rejects(backend.signIn("a@b.test", "nope"), /Invalid login credentials/); assert.equal(backend.signedIn(), false);
});
test("signed in changes carry the token; an expired one signs out", async () => {
  await backend.signIn("a@b.test", "test-only"); assert.equal(backend.signedIn(), true);
  await backend.saveTheme({ name: "B" });
  assert.equal(calls.at(-1).headers.Authorization, "Bearer tok"); assert.equal(calls.at(-1).headers.Prefer, "resolution=merge-duplicates");
  expired = true; await assert.rejects(backend.saveTheme({}), /expired/); assert.equal(backend.signedIn(), false);
});
