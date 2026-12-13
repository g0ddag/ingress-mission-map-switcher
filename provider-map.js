const renderMissionProviderMap = (() => {
  const target = document.querySelector("#map");
  const padding = [36, 54, 36, 36];

  function loadSdk(credentials) {
    const callback = "ingressMissionMapSdkReady";
    const url = new URL("https://webapi.amap.com/maps");
    url.searchParams.set("v", "2.0");
    url.searchParams.set("key", credentials.key);
    url.searchParams.set("callback", callback);
    window._AMapSecurityConfig = { securityJsCode: credentials.securityCode };
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      window[callback] = () => {
        delete window[callback];
        if (typeof window.AMap?.Map === "function") resolve(window.AMap);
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

  async function convertWaypoints(sdk, waypoints) {
    const batchSize = 40;
    const converted = [];
    for (let index = 0; index < waypoints.length; index += batchSize) {
      converted.push(...await amapBatch(sdk, waypoints.slice(index, index + batchSize)));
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

  async function loadMap({ credentials, preview }, onStatus) {
    let state = "load-error";
    try {
      const sdk = await loadSdk(credentials);
      state = "conversion-error";
      const coords = await convertWaypoints(sdk, preview.points);
      state = "load-error";
      const map = renderAmap(sdk, preview.points, coords, preview.sequential, () => onStatus("ready"));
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
        event.ports.length !== 1 || event.data?.source !== "amap") return;
    initialized = true;
    const [port] = event.ports;
    void renderMissionProviderMap(event.data, state => {
      port.postMessage(state);
      port.close();
    });
  });
})();
