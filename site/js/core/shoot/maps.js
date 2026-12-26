// What is special about shooting on each map. see: "map|name" when the rule is in a killzone rulebook.
import { ruleOf } from "./weapons.js";

const STRONGER = "critical hits on 5+ (Lethal 5+)";
const isWide = weapon => Boolean(ruleOf(weapon, "Blast") || ruleOf(weapon, "Torrent")
  || weapon?.rules.some(r => /\d+["”] Devastating/.test(r)));
const BARRED = "Through barred windows you only see when you or the target are within 1\" of the window.";
const SIEGE = "Killzone Upgrade: Compound Siege", TOMB = "Killzone: Tomb World", ARMAGEDDON = "Killzone: Armageddon";

function closeQuarters(s, weapon, say) {
  const wall = `${TOMB}|Tomb World Wall`;
  say.note("You cannot see over or through the walls, and distance is measured around them.", wall);
  say.note("Only corners and ends of a wall give cover, and not when you have gone past them.", wall);
  if (s.near === "enemy") {
    say.note("One exception: an operative on guard can shoot an enemy within 1\", with a Hit that is 1 worse.",
      `${TOMB}|Guard`);
  }
  if (isWide(weapon)) say.note(`On this map the weapon gets ${STRONGER}.`, `${TOMB}|Condensed Environment`);
}

function volkus(s, weapon, say) {
  say.note(BARRED, "Killzone: Volkus, Large Ruin");
  if (isWide(weapon)) {
    say.note(`The weapon gets ${STRONGER} when the target is inside a stronghold, on the floor or a fire step.`,
      "Condensed Stronghold");
  }
}

const MAPS = {
  volkus,
  siege(s, weapon, say) {
    const fort = `${SIEGE}|Fortified Position`;
    volkus(s, weapon, say);
    say.note("To see over a bunker or a stockade, you or the target must be 2\" up. "
      + "Through its windows, one of you must be within 1\" of the window.", fort);
    if (ruleOf(weapon, "Piercing")) say.note("Piercing does nothing to a target that has cover from the wall.", fort);
    if (isWide(weapon)) say.note("Extra targets must be on the same side of the wall as the first one.", fort);
    say.note("You can also shoot at a closed stockade to open it.", `${SIEGE}|Opening a Stockade`);
  },
  gallowdark: closeQuarters,
  tomb: closeQuarters,
  descent(_, __, say) {
    say.note("From an Entryway marker within 1\" you can shoot an enemy next to the marker with the same number on the "
      + "other board. There is no cover, nobody is obscured and Range does not matter.",
    "Descent Killzone|Shooting from Entryway Markers");
  },
  bheta(s, _, say) {
    if (s.height && s.height !== "same") {
      say.note("From Vantage to the floor, or back, you cannot choose a target with a gantry between you. "
        + "The gantry you or the target are on does not count.");
    } else {
      say.note("When both are on the floor, 4\" of hazardous area between you makes the target impossible to choose.");
    }
  },
  armageddon(_, __, say) {
    say.note(BARRED, `${ARMAGEDDON}|Large Ruin`);
    say.note("You see and shoot into a bunker through its windows. A target inside gets a better cover save.",
      `${ARMAGEDDON}|Operatives Inside`, `${ARMAGEDDON}|Bunker`);
    say.note("With the searchlight on top of a bunker nobody is obscured.", `${ARMAGEDDON}|Searchlight`);
  },
};

export function mapNotes(situation, weapon, say) {
  if (!situation.map) return say.note("Some maps have their own rules for shooting. Choose the map to see them.");
  MAPS[situation.map]?.(situation, weapon, say);
}
