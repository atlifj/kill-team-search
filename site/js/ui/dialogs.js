// Every dialog closes with its own close button.
import { onPress } from "./dom.js";
onPress("dialog [data-close]", node => node.closest("dialog").close());
