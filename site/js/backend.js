// What the admin controls: the look of the site.
// Without Supabase settings everything is kept in this browser (demo mode).
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

export const live = Boolean(SUPABASE_URL && SUPABASE_KEY);
const KEY = live ? "shared-copy" : "shared-demo";
const EMPTY = { theme: {} };
let token = null;

const readLocal = () => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...EMPTY }; } };
const writeLocal = data => localStorage.setItem(KEY, JSON.stringify(data));

async function api(path, { method = "GET", body, prefer } = {}) {
  const response = await fetch(SUPABASE_URL.replace(/\/$/, "") + path, {
    method, body: body && JSON.stringify(body),
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...(prefer && { Prefer: prefer }) },
  });
  const text = await response.text(), data = text ? JSON.parse(text) : null;
  if (response.status === 401 && token) { token = null; throw new Error("Your sign-in has expired. Sign in again."); }
  if (!response.ok) throw new Error(data?.message || data?.msg || data?.error_description || `Server error ${response.status}`);
  return data;
}
const upsert = (table, body) => api(`/rest/v1/${table}`, { method: "POST", body, prefer: "resolution=merge-duplicates" });

export const signedIn = () => !live || Boolean(token);
export async function signIn(email, password) {
  token = (await api("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } })).access_token;
}

export const lastKnown = readLocal;
export async function loadShared() {
  if (!live) return readLocal();
  const settings = await api("/rest/v1/settings?select=data&id=eq.1");
  const shared = { theme: settings[0]?.data || {} };
  try { writeLocal(shared); } catch (error) { console.warn("Offline copy not saved:", error); }
  return shared;
}

export async function saveTheme(theme) {
  if (live) await upsert("settings", { id: 1, data: theme });
  else writeLocal({ ...readLocal(), theme });
}
