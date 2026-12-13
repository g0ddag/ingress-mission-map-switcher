<div align="center">

<img src="icons/icon-128.png" width="128" alt="Ingress Mission Map Switcher logo">

# Ingress Mission Map Switcher

**Switch basemaps in the Ingress Mission Authoring Tool via browser extension or userscript.**

[![Version](https://img.shields.io/badge/version-1.2.1-0ea5e9?style=flat-square)](manifest.json)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-4285f4?style=flat-square&logo=googlechrome&logoColor=white)](manifest.json)
[![Userscript](https://img.shields.io/badge/Userscript-Tampermonkey_·_Greasemonkey-00485b?style=flat-square)](ingress-mission-map-switcher.user.js)
[![Privacy Policy](https://img.shields.io/badge/privacy-local_only-22c55e?style=flat-square)](PRIVACY.md)

[Browser Extension](#browser-extension) · [Userscript](#tampermonkey-and-greasemonkey) · [Amap & Baidu Setup](#amap-and-baidu-credentials) · [Map Sources](#map-sources) · [Privacy](#privacy)

</div>

---

Switch maps in the [Ingress Mission Authoring Tool](https://missions.ingress.com/) from the browser extension's toolbar menu or the userscript's **Mission maps** menu. OpenStreetMap, Gaode Roads, and custom tiles use the editor's existing map. The Amap and Baidu SDK options render a provider map in the mission preview.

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

### Use Gaode Roads

In the mission editor's **Choose Waypoints** step, open the toolbar menu and select **Gaode Roads 高德**. This option works without an API key. The **Amap** option uses the provider's SDK in the mission preview and requires the credentials below.

In a live Brave test with version 1.2.0, all six waypoints in a mission near Shekou Sea World stayed in place when switching between OpenStreetMap and Gaode Roads. The surrounding roads and waterfront lined up visually on both basemaps. Map/Satellite and Street View were visible on Google Maps and hidden on Gaode Roads.

---

## Tampermonkey and Greasemonkey

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Greasemonkey for Firefox](https://addons.mozilla.org/firefox/addon/greasemonkey/).
2. Open the [installable userscript](https://raw.githubusercontent.com/g0ddag/ingress-mission-map-switcher/master/ingress-mission-map-switcher.user.js) and confirm the install in your script manager.
3. Reload the [Ingress Mission Authoring Tool](https://missions.ingress.com/) and open **Mission maps** in the bottom-right corner.

Choose Google Maps, OpenStreetMap, Gaode Roads, or a compatible custom HTTPS XYZ tile source while editing. **Gaode Roads 高德** needs no key. For the Amap or Baidu SDK, open the mission **Preview**, choose the provider, then enter the credentials listed below inside the preview map. The userscript stores the selected map and custom tile settings in the script manager. It asks for SDK credentials each time it opens that provider's preview, and the provider receives the credentials and waypoint coordinates when you click **Load**.

> [!TIP]
> Use one version at a time so a single switcher manages the map. On Chrome or Brave, enable **Allow User Scripts** in Tampermonkey's extension details if the browser requires it ([Tampermonkey setup](https://www.tampermonkey.net/faq.php#Q209)).

To rebuild the installable script after changing its source, run `node userscript/build.mjs` from the repository root.

---

## Amap and Baidu Credentials

In the browser extension, open a mission's **Preview** step, then expand **Configure Amap and Baidu** in the toolbar popup. The browser extension stores credentials locally.

| Provider | Enter in the extension |
| --- | --- |
| Amap (高德) | A **Web / JS API 2.0 key** (`Web端 (JS API)`) and its **JS security code** (`安全密钥`). Use credentials for local browser development. [Create an Amap key](https://lbs.amap.com/api/javascript-api-v2/prerequisites) · [Security code setup](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode) |
| Baidu (百度) | A **browser AK** (`浏览器端`) with **JavaScript API** enabled. [Baidu JSAPI 4.0 setup](https://lbsyun.baidu.com/docs/jsapi?title=jsapi4%2Fguide%2Fconcepts%2Fload) · [Baidu key console](https://lbs.baidu.com/apiconsole/key) |

After saving a key, the extension sends the preview's waypoint coordinates to the selected provider's official conversion API. The provider draws the numbered markers and any sequential route using the converted coordinates (Amap uses GCJ‑02 and Baidu uses BD‑09). The maps run in a sandboxed frame, and the mission title, descriptions, and portal details stay on the Ingress page ([Amap coordinate conversion](https://lbs.amap.com/api/javascript-api-v2/guide/transform/convertfrom) · [Baidu coordinate conversion](https://lbsyun.baidu.com/docs/jsapi?title=jsapi4%2Fguide%2Fconcept%2Fcoord)).

The preview keeps its original map available while the provider loads. If the SDK rejects the credentials, check that the key type and browser usage restrictions allow the extension's map frame. The Amap and Baidu SDKs are preview options; Google Maps, OpenStreetMap, Gaode Roads, and custom tiles are available during waypoint search and selection.

---

## Map Sources

- **OpenStreetMap:** Loads standard raster tiles and shows attribution on the map. The tile service receives visible tile coordinates, uses the browser's HTTP cache, and requests tiles as they are displayed ([OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)).
- **Gaode Roads 高德:** Uses the Chinese road tiles from the IITC-CE Gaode plugin and applies an approximate GCJ‑02 projection locally to align the basemap with the editor's existing WGS‑84 waypoints. Alignment can vary near the offset region's boundary, and the unofficial tile endpoint can change ([IITC-CE Gaode plugin](https://github.com/IITC-CE/ingress-intel-total-conversion/blob/master/plugins/basemap-gaode.js) · [Offset correction](https://github.com/IITC-CE/ingress-intel-total-conversion/blob/master/plugins/fix-china-map-offset.js)).
- **Custom tiles:** Accepts an HTTPS Web Mercator raster XYZ endpoint, such as `https://tiles.example.com/{z}/{x}/{y}.png`. Enter your provider's attribution and maximum tile zoom. Use a provider-authorized browser URL with a public client token if the provider requires one. Tile URLs are visible to the mission page and the browser; tiles above the configured maximum zoom are enlarged from their parent tiles.
- **External map links:** The browser extension's **Open map center in a new tab** links open Amap or Baidu with the original map's center when the native preview is visible ([Amap URI API](https://lbs.amap.com/api/uri-api/guide/mobile-web/point) · [Baidu URI API](https://lbsyun.baidu.com/docs/webapi?title=mapadjustment/uri/web)).

The active basemap is saved locally in the browser. OpenStreetMap, Gaode Roads, and custom tiles need the editor's Google Maps JavaScript API to initialize, and the Amap and Baidu SDK options need Ingress to load the preview's waypoint model.

OpenStreetMap, Gaode Roads, and custom tiles hide the Google Map/Satellite, Terrain, and Street View controls. They keep the editor's navigation controls and display attribution for the renderer and tile source. Switching back to **Google Maps** restores the original controls.

---

## Privacy

See the [Chrome extension privacy policy](PRIVACY.md) for local storage and map provider data handling.
