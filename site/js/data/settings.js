// The name and colours of the app. They apply in this browser only.
import { readLocal, writeLocal } from "./local.js";

export const DEFAULT_LOOK = {
  name: "Kill Team Search", bg: "#15171a", panel: "#212529", text: "#dcd5c3", accent: "#e0a326",
};
const KEY = "look";
const OLD_KEY = "shared-demo"; // where versions with an admin page kept it

export const readLook = () => ({ ...DEFAULT_LOOK, ...(readLocal(KEY) || readLocal(OLD_KEY)?.theme) });
export const saveLook = look => writeLocal(KEY, look);
