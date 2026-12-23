// Order = order in the gallery and the tray menu. Keep in sync with core/src/settings.rs.
import lava from "./lava/index.js";
import skycity from "./skycity/index.js";
import ocean from "./ocean/index.js";
import ice from "./ice/index.js";
import desert from "./desert/index.js";
import cyberpunk from "./cyberpunk/index.js";
import japan from "./japan/index.js";
import space from "./space/index.js";
import village from "./village/index.js";
import crystal from "./crystal/index.js";
import mahallat from "./mahallat/index.js";
import bookshelf from "./bookshelf/index.js";

export const SCENES = [lava, skycity, ocean, ice, desert, cyberpunk, japan, space, village, crystal, mahallat, bookshelf];
export const byId = (id) => SCENES.find((s) => s.id === id) ?? SCENES[0];
