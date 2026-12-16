<div align="center">

<img src="icons/icon-128.png" width="128" alt="Ingress Mission Map Switcher logo">

# Ingress Mission Map Switcher

**Switch basemaps in the Ingress Mission Authoring Tool via browser extension or userscript.**

[![Version](https://img.shields.io/badge/version-1.3.1-0ea5e9?style=flat-square)](manifest.json)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-4285f4?style=flat-square&logo=googlechrome&logoColor=white)](manifest.json)
[![Userscript](https://img.shields.io/badge/Userscript-Tampermonkey_·_Greasemonkey-00485b?style=flat-square)](ingress-mission-map-switcher.user.js)
[![Privacy Policy](https://img.shields.io/badge/privacy-local_only-22c55e?style=flat-square)](PRIVACY.md)

[Browser Extension](#browser-extension) · [Userscript](#tampermonkey-and-greasemonkey) · [Amap SDK Setup](#amap-sdk-credentials) · [Map Sources](#map-sources) · [Privacy](#privacy)

</div>

---

Fix and switch maps in the [Ingress Mission Authoring Tool](https://missions.ingress.com/) from the browser extension's toolbar menu or the userscript's **Mission maps** menu.

- **Google Maps, with the China offset fixed.** Google's road map of mainland China sits a few hundred metres away from the editor's waypoints. The switcher moves the road map under them.
- **OpenStreetMap** and **Amap Roads 高德** as alternative basemaps on the editor's existing map.
- **Amap SDK 高德** as a provider map in the mission preview.

> [!NOTE]
> **Amap and Gaode are the same provider.** Amap is the English name of 高德 (Gaode, also AutoNavi). Earlier versions called the road tiles "Gaode Roads"; they are now **Amap Roads**, next to **Amap SDK**.

---

## Browser Extension

Requires Chrome 111+ or a compatible Chromium browser (such as Brave).

1. Open the browser's **Extensions** → **Manage Extensions** page.
2. Turn on **Developer mode** and click **Load unpacked**.
3. Select this folder, which contains `manifest.json`.
4. Open a mission map. If the tab was open before installation, reload it after saving any edits.
5. Open **Ingress Mission Map Switcher** from the toolbar or the Extensions menu and choose a map source. Choose **Google Maps** to return to the editor's original map.

### Update an Unpacked Installation

1. Update the folder you originally loaded. If you cloned this repository, run `git pull --ff-only` in that folder.
2. Open `brave://extensions` in Brave or `chrome://extensions` in Chrome and click **Reload** on the **Ingress Mission Map Switcher** card.
3. Save any in-progress mission edits, then refresh the mission tab. Open the extension menu to choose a basemap.

### Fix the China Offset on Google Maps

Keep **Google Maps** selected and leave **Fix the China offset on Google Maps** ticked (it is on by default). In mainland China the road map and terrain views then line up with the waypoints. Outside the offset region nothing changes, so the option is safe to leave on everywhere.

- **Map** and **Terrain** are corrected.
- **Satellite** imagery already matches the waypoints and is left as it is.
- **Satellite with labels** mixes aligned imagery with offset road labels, so its labels stay offset.

The correction is the one IITC-CE applies to Google Maps ([fix-china-map-offset](https://github.com/IITC-CE/ingress-intel-total-conversion/blob/master/plugins/fix-china-map-offset.js)): waypoints keep their real coordinates and only the map tiles move.

### Use Amap Roads

In the mission editor's **Choose Waypoints** step, open the toolbar menu and select **Amap Roads 高德**. This option works without an API key. The **Amap SDK** option draws Amap's own map in the mission preview and requires the credentials below.

In a live Brave test with version 1.2.0, all six waypoints in a mission near Shekou Sea World stayed in place when switching between OpenStreetMap and Amap Roads (then named Gaode Roads). The surrounding roads and waterfront lined up visually on both basemaps. Map/Satellite and Street View were visible on Google Maps and hidden on Amap Roads.

---

## Tampermonkey and Greasemonkey

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Greasemonkey for Firefox](https://addons.mozilla.org/firefox/addon/greasemonkey/).
2. Open the [installable userscript](https://raw.githubusercontent.com/ngaicde/ingress-mission-map-switcher/master/ingress-mission-map-switcher.user.js) and confirm the install in your script manager.
3. Reload the [Ingress Mission Authoring Tool](https://missions.ingress.com/) and open **Mission maps** in the bottom-right corner.

Choose Google Maps, OpenStreetMap, or Amap Roads while editing, and tick **Fix the China offset on Google Maps** to line Google's road map up with the waypoints. **Amap Roads 高德** needs no key. For the Amap SDK, open the mission **Preview**, choose **Amap SDK**, then enter the credentials listed below inside the preview map. The userscript stores the selected map and the offset setting in the script manager. It asks for SDK credentials each time it opens the Amap preview, and Amap receives the credentials and waypoint coordinates when you click **Load**.

> [!TIP]
> Use one version at a time so a single switcher manages the map. On Chrome or Brave, enable **Allow User Scripts** in Tampermonkey's extension details if the browser requires it ([Tampermonkey setup](https://www.tampermonkey.net/faq.php#Q209)).

To rebuild the installable script after changing its source, run `node userscript/build.mjs` from the repository root.

---

## Amap SDK Credentials

In the browser extension, open a mission's **Preview** step, then expand **Configure Amap SDK** in the toolbar popup. The browser extension stores credentials locally.

| Provider | Enter in the extension |
| --- | --- |
| Amap (高德) | A **Web / JS API 2.0 key** (`Web端 (JS API)`) and its **JS security code** (`安全密钥`). Use credentials for local browser development. [Create an Amap key](https://lbs.amap.com/api/javascript-api-v2/prerequisites) · [Security code setup](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode) |

After saving a key, the extension sends the preview's waypoint coordinates to Amap's official conversion API. Amap draws the numbered markers and any sequential route using the converted GCJ‑02 coordinates. The map runs in a sandboxed frame, and the mission title, descriptions, and portal details stay on the Ingress page ([Amap coordinate conversion](https://lbs.amap.com/api/javascript-api-v2/guide/transform/convertfrom)).

The preview keeps its original map available while Amap loads. If the SDK rejects the credentials, check that the key type and browser usage restrictions allow the extension's map frame. The Amap SDK is a preview option; Google Maps, OpenStreetMap, and Amap Roads are available during waypoint search and selection.

---

## Map Sources

- **Google Maps:** The editor's own map. With the offset fix on, the road map and terrain types use an approximate GCJ‑02 projection computed locally, so their tiles sit under the editor's WGS‑84 waypoints in mainland China. No extra requests are made, and turning the option off restores Google's projection ([Offset correction](https://github.com/IITC-CE/ingress-intel-total-conversion/blob/master/plugins/fix-china-map-offset.js)).
- **OpenStreetMap:** Loads standard raster tiles and shows attribution on the map. The tile service receives visible tile coordinates, uses the browser's HTTP cache, and requests tiles as they are displayed ([OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)).
- **Amap Roads 高德:** Uses the Chinese road tiles from the IITC-CE Gaode plugin and applies the same approximate GCJ‑02 projection to align the basemap with the waypoints. Alignment can vary near the offset region's boundary, and the unofficial tile endpoint can change ([IITC-CE Gaode plugin](https://github.com/IITC-CE/ingress-intel-total-conversion/blob/master/plugins/basemap-gaode.js)).
- **Amap SDK 高德:** Amap's official JS API map, shown in the mission preview with your own key.
- **External map link:** The browser extension's **Open map center in a new tab** link opens Amap with the original map's center when the native preview is visible ([Amap URI API](https://lbs.amap.com/api/uri-api/guide/mobile-web/point)).

The active basemap and the offset setting are saved locally in the browser. OpenStreetMap and Amap Roads need the editor's Google Maps JavaScript API to initialize, and the Amap SDK option needs Ingress to load the preview's waypoint model.

OpenStreetMap and Amap Roads hide the Google Map/Satellite, Terrain, and Street View controls. They keep the editor's navigation controls and display attribution for the renderer and tile source. Switching back to **Google Maps** restores the original controls.

### Removed in 1.3.0

Baidu previews and custom tile URLs are no longer supported. After updating, a saved Baidu or custom selection falls back to Google Maps, and the extension deletes the stored Baidu key and custom tile settings.

---

## Privacy

See the [Chrome extension privacy policy](PRIVACY.md) for local storage and map provider data handling.

---

## License

Source code is licensed under the [MIT License](LICENSE). `gaode.js` is based on [IITC-CE](https://github.com/IITC-CE/ingress-intel-total-conversion) and keeps its ISC License (see [NOTICE](NOTICE)).
