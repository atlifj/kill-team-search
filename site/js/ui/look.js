// Shows the chosen name and colours.
import { DEFAULT_LOOK } from "../data/settings.js";
import { $ } from "./dom.js";

export function applyLook(chosen) {
  const look = { ...DEFAULT_LOOK, ...chosen };
  const { style } = document.documentElement;
  for (const key of ["bg", "panel", "text", "accent"]) style.setProperty(`--${key}`, look[key]);
  document.querySelector("meta[name=theme-color]").content = look.bg;
  $("siteName").textContent = document.title = look.name;
}
