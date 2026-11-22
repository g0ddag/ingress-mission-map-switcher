# Ingress Mission Map Switcher privacy policy

Last updated November 22, 2026

This policy describes the Chrome extension operated by the publisher of Ingress Mission Map Switcher. The extension switches the basemap and displays mission waypoints in the Ingress Mission Authoring Tool.

## Data used by the extension

- The extension reads the map center, zoom level, and, for an Amap or Baidu preview, waypoint coordinates and display order from `missions.ingress.com`.
- Chrome’s local extension storage retains the selected basemap, custom tile settings, and optional provider credentials entered by the user. Credentials include the Amap JS API key and security code or the Baidu browser AK. A configured custom tile URL may contain a browser client token.

## Map requests

- OpenStreetMap, Gaode (AutoNavi), or the selected custom tile host receives tile coordinates for the visible map area. Gaode Roads, available from version 1.2.0, computes its map projection on the device. A custom tile host receives any client token included in its configured URL.
- Amap or Baidu receives the corresponding provider credentials to authenticate map requests and the preview’s waypoint coordinates to align the markers. An explicit **Open map center in a new tab** action sends the center coordinates to the provider selected for that action.
- Google Maps is provided by the Ingress Mission Authoring Tool. Each map provider processes its requests under its own privacy policy. Network requests may include information normally sent by the browser, such as IP address and referrer.

The extension uses this information to display the selected map and its waypoints. It has no developer-operated data collection endpoint or analytics integration. Its use and transfer of user data adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.

## Retention and control

Settings and provider credentials stay in local extension storage until they are changed or the extension is removed. Switching providers controls where new map requests go. The extension’s developer has no access to a user’s locally stored credentials.

## Contact

Questions about the extension can be raised in the project’s [GitHub Issues](https://github.com/g0ddag/ingress-mission-map-switcher/issues). Keep credentials and private mission details out of public issue reports.
