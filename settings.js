globalThis.missionBasemapSettings = (() => {
  const key = "basemap";
  const credentialsKey = "previewProviderCredentials";
  const events = {
    config: "ingress-mission-basemap:config",
    status: "ingress-mission-basemap:status",
    requestStatus: "ingress-mission-basemap:request-status",
  };
  const sources = {
    google: "Google Maps",
    osm: "OpenStreetMap",
    gaode: "Gaode Roads",
    custom: "Custom tiles",
    amap: "Amap",
    baidu: "Baidu",
  };

  function httpsUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === "https:" && !url.username && !url.password) return url;
    } catch {
      // Report invalid URLs through the form's validation message.
    }
    return null;
  }

  function validateCustom(data) {
    const template = String(data?.template ?? "").trim();
    const credit = String(data?.credit ?? "").trim();
    const creditUrl = String(data?.creditUrl ?? "").trim();
    const maxZoom = Number(data?.maxZoom);
    const tokens = ["{z}", "{x}", "{y}"];
    const pathAndQuery = /^https:\/\/[^/?#]+([/?][^#]*)/i.exec(template)?.[1] ?? "";
    const url = httpsUrl(template.replace(/\{[zxy]\}/g, "0"));
    if (template.length > 2048 || !url || !tokens.every(token => pathAndQuery.includes(token))) {
      throw new Error("Enter an HTTPS tile URL with {z}, {x}, and {y} in the path or query.");
    }
    if (!credit || credit.length > 120) {
      throw new Error("Enter the tile provider’s attribution, up to 120 characters.");
    }
    if (creditUrl && !httpsUrl(creditUrl)) throw new Error("Enter an HTTPS attribution link.");
    if (!Number.isInteger(maxZoom) || maxZoom < 0 || maxZoom > 22 ||
        data.maxZoom == null || String(data.maxZoom).trim() === "") {
      throw new Error("Enter a maximum tile zoom between 0 and 22.");
    }
    return { template, credit, creditUrl, maxZoom };
  }

  function normalize(data) {
    let custom = null;
    if (data?.custom) {
      try {
        custom = validateCustom(data.custom);
      } catch {
        // Ignore incomplete or obsolete settings.
      }
    }
    const source = Object.hasOwn(sources, data?.source) && (data.source !== "custom" || custom)
      ? data.source
      : "google";
    return { source, custom };
  }

  function providerCredentials(source, data) {
    if (source !== "amap" && source !== "baidu") return null;
    const key = String(data?.key ?? "").trim();
    const securityCode = String(data?.securityCode ?? "").trim();
    const code = /^[a-z0-9_-]{1,128}$/i;
    if (!code.test(key) || (source === "amap" && !code.test(securityCode))) return null;
    return source === "amap" ? { key, securityCode } : { key };
  }

  return { key, credentialsKey, events, sources, validateCustom, normalize, providerCredentials };
})();
