# Ingress Mission Map Switcher privacy policy

Last updated December 14, 2026

This policy describes the Chrome extension operated by the publisher of Ingress Mission Map Switcher. The extension switches the basemap and displays mission waypoints in the Ingress Mission Authoring Tool.

## Data used by the extension

- The extension reads the map center, zoom level, and, for an Amap SDK preview, waypoint coordinates and display order from `missions.ingress.com`.
- Chrome’s local extension storage retains the selected basemap, the Google Maps offset setting, and the optional Amap JS API key and security code entered by the user. From version 1.3.0 the extension no longer supports Baidu or custom tiles, and updating to it deletes any Baidu key and custom tile settings stored by earlier versions.

## Map requests

- OpenStreetMap or Amap (高德, AutoNavi) receives tile coordinates for the visible map area. Amap Roads and the Google Maps offset fix compute their map projection on the device and send nothing extra.
- For an Amap SDK preview, Amap receives the user’s Amap credentials to authenticate map requests and the preview’s waypoint coordinates to align the markers. An explicit **Open map center in a new tab** action sends the center coordinates to Amap.
- Google Maps is provided by the Ingress Mission Authoring Tool. Each map provider processes its requests under its own privacy policy. Network requests may include information normally sent by the browser, such as IP address and referrer.

The extension uses this information to display the selected map and its waypoints. It has no developer-operated data collection endpoint or analytics integration. Its use and transfer of user data adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.

## Retention and control

Settings and provider credentials stay in local extension storage until they are changed or the extension is removed. Switching basemaps controls where new map requests go. The extension’s developer has no access to a user’s locally stored credentials.

## Contact

Questions about the extension can be raised in the project’s [GitHub Issues](https://github.com/ngaicde/ingress-mission-map-switcher/issues). Keep credentials and private mission details out of public issue reports.
