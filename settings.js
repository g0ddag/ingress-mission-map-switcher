globalThis.missionBasemapSettings = (() => {
  const key = "basemap";
  const credentialsKey = "previewProviderCredentials";
  const events = {
    config: "ingress-mission-basemap:config",
    status: "ingress-mission-basemap:status",
    requestStatus: "ingress-mission-basemap:request-status",
  };
  // Amap is the English name of 高德 (Gaode): the road tiles and the SDK preview are one provider.
  const sources = {
    google: "Google Maps",
    osm: "OpenStreetMap",
    gaode: "Amap Roads",
    amap: "Amap SDK",
  };

  // Settings saved by earlier versions may name a source that no longer exists.
  function normalize(data) {
    const source = Object.hasOwn(sources, data?.source) ? data.source : "google";
    return { source, fixGoogleOffset: data?.fixGoogleOffset !== false };
  }

  function providerCredentials(source, data) {
    if (source !== "amap") return null;
    const key = String(data?.key ?? "").trim();
    const securityCode = String(data?.securityCode ?? "").trim();
    const code = /^[a-z0-9_-]{1,128}$/i;
    return code.test(key) && code.test(securityCode) ? { key, securityCode } : null;
  }

  return { key, credentialsKey, events, sources, normalize, providerCredentials };
})();
