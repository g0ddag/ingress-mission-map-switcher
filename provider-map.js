const renderMissionProviderMap = (() => {
  const target = document.querySelector("#map");
  const markerSize = 26;
  const padding = [36, 54, 36, 36];

  function loadSdk(source, credentials) {
    const callback = "ingressMissionMapSdkReady";
    const isAmap = source === "amap";
    const url = new URL(isAmap ? "https://webapi.amap.com/maps" : "https://api.map.baidu.com/api");
    url.searchParams.set("v", isAmap ? "2.0" : "4.0");
    url.searchParams.set(isAmap ? "key" : "ak", credentials.key);
    url.searchParams.set("callback", callback);
    if (isAmap) window._AMapSecurityConfig = { securityJsCode: credentials.securityCode };
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      window[callback] = () => {
        delete window[callback];
        const sdk = isAmap ? window.AMap : window.BMap;
        if (typeof sdk?.Map === "function") resolve(sdk);
        else reject(new Error("SDK unavailable"));
      };
      script.addEventListener("error", reject, { once: true });
      script.src = url.href;
      document.head.append(script);
    });
  }

  function amapBatch(sdk, points) {
    return new Promise((resolve, reject) => {
      sdk.convertFrom(points.map(({ lng, lat }) => [lng, lat]), "gps", (status, result) => {
        const locations = result?.locations;
        if (status === "complete" && Array.isArray(locations) && locations.length === points.length &&
            locations.every(point => Number.isFinite(point?.getLng?.()) && Number.isFinite(point?.getLat?.()))) {
          resolve(locations);
        } else {
          reject(new Error("Amap coordinate conversion failed"));
        }
      });
    });
  }

  function baiduBatch(sdk, points) {
    return new Promise((resolve, reject) => {
      const convertor = new sdk.Convertor();
      const wgs84 = points.map(({ lng, lat }) => new sdk.Point(lng, lat));
      convertor.translate(wgs84, 1, 5, result => {
        if (result?.status === 0 && Array.isArray(result.points) && result.points.length === points.length &&
            result.points.every(point => Number.isFinite(point?.lng) && Number.isFinite(point?.lat))) {
          resolve(result.points);
        } else {
          reject(new Error("Baidu coordinate conversion failed"));
        }
      });
    });
  }

  async function convertWaypoints(source, sdk, waypoints) {
    const batchSize = source === "amap" ? 40 : 10;
    const convert = source === "amap" ? amapBatch : baiduBatch;
    const converted = [];
    for (let index = 0; index < waypoints.length; index += batchSize) {
      const batch = waypoints.slice(index, index + batchSize);
      converted.push(...await convert(sdk, batch));
    }
    return converted;
  }

  function renderAmap(sdk, waypoints, coords, sequential, onReady) {
    const map = new sdk.Map(target.id, { center: coords[0], zoom: 17, viewMode: "2D", resizeEnable: true });
    map.on("complete", onReady);
    const markers = waypoints.map(({ number }, index) => {
      const badge = document.createElement("span");
      badge.className = "mission-waypoint";
      badge.textContent = String(number);
      return new sdk.Marker({ position: coords[index], anchor: "center", content: badge, zIndex: 120 });
    });
    if (sequential && coords.length > 1) {
      map.add(new sdk.Polyline({ path: coords, strokeColor: "#167a70", strokeWeight: 3 }));
    }
    map.add(markers);
    function fit() {
      map.setFitView(markers, true, padding, 18);
    }
    fit();
    return { fit, zoomBy: delta => map.setZoom(map.getZoom() + delta) };
  }

  function renderBaidu(sdk, waypoints, coords, sequential, onReady) {
    const map = new sdk.Map(target.id);
    map.addEventListener("tilesloaded", onReady);
    map.centerAndZoom(coords[0], 17);
    map.enableScrollWheelZoom();
    if (sequential && coords.length > 1) {
      map.addOverlay(new sdk.Polyline(coords, { strokeColor: "#167a70", strokeWeight: 3 }));
    }
    waypoints.forEach(({ number }, index) => {
      const label = new sdk.Label(String(number), {
        position: coords[index],
        offset: new sdk.Size(-markerSize / 2, -markerSize / 2),
      });
      label.setStyle({
        boxSizing: "border-box", width: `${markerSize}px`, height: `${markerSize}px`,
        textAlign: "center", lineHeight: "22px", border: "2px solid #9af7e8",
        borderRadius: "50%", backgroundColor: "#154c47", color: "#fff",
        fontSize: "12px", fontWeight: "bold",
      });
      map.addOverlay(label);
    });
    function fit() {
      map.setViewport(coords, { enableAnimation: false, margins: padding });
    }
    fit();
    return { fit, zoomBy: delta => map.setZoom(map.getZoom() + delta) };
  }

  function bindControls(map) {
    document.querySelector("#zoom-in").addEventListener("click", () => map.zoomBy(1));
    document.querySelector("#zoom-out").addEventListener("click", () => map.zoomBy(-1));
    document.querySelector("#fit").addEventListener("click", map.fit);
    const fullscreen = document.querySelector("#fullscreen");
    fullscreen.hidden = !document.fullscreenEnabled;
    fullscreen.addEventListener("click", () => {
      const action = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();
      action.catch(() => {});
    });
  }

  async function loadMap({ source, credentials, preview }, onStatus) {
    let state = "load-error";
    try {
      const sdk = await loadSdk(source, credentials);
      state = "conversion-error";
      const coords = await convertWaypoints(source, sdk, preview.points);
      state = "load-error";
      const render = source === "amap" ? renderAmap : renderBaidu;
      const map = render(sdk, preview.points, coords, preview.sequential, () => onStatus("ready"));
      bindControls(map);
    } catch {
      onStatus(state);
    }
  }

  return loadMap;
})();

(() => {
  let initialized = false;
  window.addEventListener("message", event => {
    if (initialized || event.source !== parent || !event.origin.startsWith("chrome-extension://") ||
        event.ports.length !== 1 || !["amap", "baidu"].includes(event.data?.source)) return;
    initialized = true;
    const [port] = event.ports;
    void renderMissionProviderMap(event.data, state => {
      port.postMessage(state);
      port.close();
    });
  });
})();
