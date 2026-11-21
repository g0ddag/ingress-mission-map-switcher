# Ingress Mission Map Switcher

Switch maps in the [Ingress Mission Authoring Tool](https://missions.ingress.com/) from the extension’s toolbar menu. OpenStreetMap and custom tiles use the editor’s existing map. Amap and Baidu render a provider map inside the mission preview and place the numbered waypoints on it.

## Install in Chrome or Brave

1. Open the browser’s **Extensions** → **Manage Extensions** page.
2. Turn on **Developer mode** and click **Load unpacked**.
3. Select this folder, which contains `manifest.json`.
4. Open a mission map. If the tab was open before installation, reload it after saving any edits.
5. Open **Ingress Mission Map Switcher** from the toolbar or the Extensions menu and choose a map source. Choose **Google Maps** to return to the editor’s original map.

If you already loaded this folder, click **Reload** on the extension’s card, then reload the mission tab after saving any edits.

## Amap and Baidu credentials

Open a mission’s **Preview** step, then open the extension and expand **Configure Amap and Baidu**. The credentials are stored locally in the browser’s extension storage.

| Provider | Enter in the extension |
| --- | --- |
| Amap (高德) | A **Web / JS API 2.0 key** (`Web端 (JS API)`) and its **JS security code** (`安全密钥`). Use credentials for local browser development. [Create an Amap key](https://lbs.amap.com/api/javascript-api-v2/prerequisites) · [Security code setup](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode) |
| Baidu (百度) | A **browser AK** (`浏览器端`) with **JavaScript API** enabled. [Baidu JSAPI 4.0 setup](https://lbsyun.baidu.com/docs/jsapi?title=jsapi4%2Fguide%2Fconcepts%2Fload) · [Baidu key console](https://lbs.baidu.com/apiconsole/key) |

After saving a key, the extension sends the preview’s waypoint coordinates to the selected provider’s official conversion API. The provider draws the numbered markers and any sequential route using the converted coordinates. Amap uses GCJ‑02 and Baidu uses BD‑09. The maps run in a sandboxed frame. The mission title, descriptions, and portal details stay on the Ingress page. [Amap coordinate conversion](https://lbs.amap.com/api/javascript-api-v2/guide/transform/convertfrom) · [Baidu coordinate conversion](https://lbsyun.baidu.com/docs/jsapi?title=jsapi4%2Fguide%2Fconcept%2Fcoord)

The preview keeps its original map available while the provider loads. If the SDK rejects the credentials, check that the key type and browser usage restrictions allow the extension’s map frame. Amap and Baidu are preview options. Use Google Maps, OpenStreetMap, or custom tiles during waypoint search and selection.

## Map sources

- **OpenStreetMap** loads standard raster tiles and shows attribution on the map. The tile service receives the visible tile coordinates. It uses the browser’s HTTP cache and requests tiles as they are displayed. [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
- **Custom tiles** accepts an HTTPS Web Mercator raster XYZ endpoint, such as `https://tiles.example.com/{z}/{x}/{y}.png`. Enter your provider’s attribution and maximum tile zoom. Use a provider-authorized browser URL with a public client token if the provider requires one. Tile URLs are visible to the mission page and the browser. Tiles above the configured maximum zoom are enlarged from their parent tiles.
- The **Open map center in a new tab** links still open Amap or Baidu with the original map’s center when the native preview is visible. [Amap URI API](https://lbs.amap.com/api/uri-api/guide/mobile-web/point) · [Baidu URI API](https://lbsyun.baidu.com/docs/webapi?title=mapadjustment/uri/web)

The active basemap is saved locally in the browser. OpenStreetMap and custom tiles need the editor’s Google Maps JavaScript API to initialize. Amap and Baidu need Ingress to load the preview’s waypoint model.
