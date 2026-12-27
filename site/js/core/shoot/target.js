// "Can I shoot?": can the target be chosen, and does the terrain help it? Cover, obscured and height.
import { ruleOf } from "./weapons.js";

const isHigh = s => s.height === "high" || s.height === "higher";
const inCover = s => (s.between === "light" || s.between === "heavy") && s.distance !== "close";

// A target with a Conceal order is safe behind cover, but not from everyone.
function hidingTarget(s, weapon, say) {
  if (ruleOf(weapon, "Seek")) return say.note("Seek: the target cannot hide behind terrain.", "Seek", "Cover");
  if (s.between === "light" && ruleOf(weapon, "Seek Light")) {
    return say.note("Seek Light: the target cannot hide behind Light terrain.", "Seek");
  }
  if (s.between === "light" && isHigh(s)) {
    return say.note("From Vantage, 2\" or more above, Light terrain does not hide a target with a Conceal order. "
      + "But it gets a better cover save.", "Valid Target", "Cover", "Vantage");
  }
  const hides = "The target has a Conceal order and is in cover, so it cannot be chosen.";
  const open = [!s.distance && "you are within 2\" of it",
    s.between === "light" && !s.height && "you stand on Vantage 2\" or more above it",
    !weapon && `the weapon has Seek${s.between === "light" ? " or Seek Light" : ""}`].filter(Boolean);
  if (!open.length) return say.no(hides, "Valid Target", "Cover");
  say.need(`${hides} Unless ${open.join(", or ")}.`, "Valid Target", "Cover", "Seek", "Vantage");
}

export function target(s, weapon, say) {
  if (s.between === "hidden") return say.no("You must be able to see some part of the target.", "Visible");
  if (!s.between) {
    say.need("What is between you? You must see the target, and cover can protect it.", "Visible", "Cover");
  }
  if (!s.target) say.need("What is the target's order? With Conceal it is safe while in cover.", "Valid Target");
  if (s.distance === "close" && ["light", "heavy"].includes(s.between)) {
    say.note("Within 2\" there is no cover, whatever is between you.", "Cover");
  }
  if (!inCover(s)) return;
  if (!s.distance && s.target !== "conceal") {
    say.note("If you are within 2\" of the target it is not in cover at all.", "Cover");
  }
  if (s.target === "conceal") hidingTarget(s, weapon, say);
  if (ruleOf(weapon, "Saturate")) say.note("Saturate: the target gets no cover save.", "Saturate");
  else if (s.target !== "conceal") {
    say.note("The target is in cover, so it can keep one save without rolling.", "Cover");
  }
}

const HARDER = "you lose one success, and critical hits count as normal hits.";
export function obscured(s, say) {
  if (s.between === "middle") {
    say.note(`The target is obscured: ${HARDER}`, "Obscured");
    if (s.height && s.height !== "same") {
      say.note("But not by terrain that is part of the Vantage you or the target stand on.", "Vantage");
    }
  }
  if (s.between === "smoke" && s.distance !== "close") {
    say.note(`More than 2" away, smoke makes the target obscured: ${HARDER}`, "Smoke Grenade");
  }
  if (s.between === "heavy") {
    say.note("If the same terrain also reaches more than 1\" from you both, the opponent chooses: cover or obscured.",
      "Obscured");
  }
}

export function height(s, say) {
  if (isHigh(s) && s.target !== "conceal") {
    const amount = s.height === "higher" ? 2 : 1;
    say.note(`From this height the weapon gets Accurate ${amount} against a target with an Engage order.`,
      "Vantage", "Accurate");
  }
  if (s.height === "low") {
    say.note("The edge the target stands on is Light terrain, so it is often in cover from below.", "Vantage", "Cover");
  }
}
