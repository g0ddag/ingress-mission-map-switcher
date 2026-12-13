(() => {
  const { events, normalize, sources } = globalThis.missionBasemapSettings;
  delete globalThis.missionBasemapSettings;
  const mapSelector = ".angular-google-map-container";
  const group = "ingress-mission-basemap-";
  const builtInTiles = {
    osm: {
      template: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      credit: "© OpenStreetMap contributors",
      creditUrl: "https://www.openstreetmap.org/copyright",
      maxZoom: 19,
    },
    gaode: globalThis.missionGaodeTiles,
  };
  delete globalThis.missionGaodeTiles;
  const tileSize = 256;
  const maps = new Map();
  let config = normalize();

  // Google's road map of mainland China is drawn in GCJ-02 while the editor's waypoints are WGS-84,
  // so the two sit a few hundred metres apart. Giving Google's own road map types the projection the
  // Amap tiles use moves the tiles under the waypoints. Satellite imagery is already WGS-84, and
  // hybrid mixes both, so those two are left alone.
  const offsetTypes = ["roadmap", "terrain"];
  const refreshId = group + "refresh";
  const nativeProjections = new WeakMap();
  let offsetProjection;

  function setGoogleOffset(entry) {
    const { map } = entry;
    const wanted = config.fixGoogleOffset;
    let changed = false;
    for (const id of offsetTypes) {
      const type = map.mapTypes.get(id);
      if (!type || typeof type !== "object") continue;
      const patched = nativeProjections.has(type);
      if (wanted && !patched) {
        offsetProjection ??= builtInTiles.gaode.createProjection(google.maps);
        nativeProjections.set(type, type.projection);
        type.projection = offsetProjection;
      } else if (!wanted && patched) {
        type.projection = nativeProjections.get(type);
        nativeProjections.delete(type);
      }
      changed ||= wanted !== patched;
    }
    if (!changed && entry.googleOffset === wanted) return;
    entry.googleOffset = wanted;

    // A map reads a type's projection only when the type is selected, so reselect the one on show.
    const current = map.getMapTypeId();
    if (!offsetTypes.includes(current)) return;
    if (!map.mapTypes.get(refreshId)) {
      map.mapTypes.set(refreshId, {
        name: "", alt: "", maxZoom: 22, tileSize: new google.maps.Size(tileSize, tileSize),
        getTile: (coord, zoom, ownerDocument) => ownerDocument.createElement("div"),
        releaseTile() {},
      });
    }
    entry.refreshing = true;
    map.setMapTypeId(refreshId);
    map.setMapTypeId(current);
    entry.refreshing = false;
  }

  function mapInstance(container) {
    // Angular Google Maps 1.2.1 exposes the native map on the googleMap controller.
    const directive = container.closest("google-map, [google-map], [data-google-map]") ?? container;
    const map = window.angular?.element(directive)?.controller("googleMap")?.getMap?.();
    return map?.getDiv?.() && container.contains(map.getDiv()) ? map : null;
  }

  function tileLayer(entry, id, provider, name) {
    const projection = provider.createProjection?.(google.maps);
    return {
      name,
      alt: name,
      minZoom: provider.minZoom ?? 0,
      maxZoom: 22,
      ...(projection && { projection }),
      tileSize: new google.maps.Size(tileSize, tileSize),

      getTile(coord, zoom, ownerDocument) {
        const tile = ownerDocument.createElement("div");
        tile.style.cssText = "width:256px;height:256px;position:relative;overflow:hidden";
        const world = 2 ** zoom;
        if (coord.y < 0 || coord.y >= world) return tile;

        const x = ((coord.x % world) + world) % world;
        // Reuse the corresponding portion of a parent tile above the provider's limit.
        const nativeZoom = Math.min(zoom, provider.maxZoom);
        const scale = 2 ** (zoom - nativeZoom);
        const image = ownerDocument.createElement("img");
        image.alt = "";
        image.draggable = false;
        image.referrerPolicy = "strict-origin-when-cross-origin";
        image.style.cssText = "position:absolute;max-width:none;max-height:none;pointer-events:none";
        image.style.width = image.style.height = `${tileSize * scale}px`;
        image.style.left = `-${(x % scale) * tileSize}px`;
        image.style.top = `-${(coord.y % scale) * tileSize}px`;
        image.addEventListener("error", () => {
          if (!tile.isConnected || entry.map.getMapTypeId() !== id) return;
          entry.tileError = true;
          entry.creditStatus.textContent = "Some tiles failed to load";
        }, { once: true });
        image.src = provider.template
          .replaceAll("{z}", nativeZoom)
          .replaceAll("{x}", Math.floor(x / scale))
          .replaceAll("{y}", Math.floor(coord.y / scale));
        tile.append(image);
        return tile;
      },

      releaseTile(tile) {
        tile.replaceChildren();
      },
    };
  }

  function restoreGoogleControls(entry) {
    if (!entry.googleControls) return;
    // Use MVCObject.set to restore undefined values as well as explicit options.
    for (const [name, value] of Object.entries(entry.googleControls)) entry.map.set(name, value);
    entry.googleControls = null;
  }

  function updateMapPresentation(entry) {
    if (entry.refreshing) return;
    const active = Boolean(entry.layerId) && entry.map.getMapTypeId() === entry.layerId;
    entry.credit.hidden = !active;
    if (active && !entry.googleControls) {
      const { map } = entry;
      entry.googleControls = {
        mapTypeControl: map.get("mapTypeControl"),
        streetViewControl: map.get("streetViewControl"),
      };
      map.setOptions({ mapTypeControl: false, streetViewControl: false });
      const streetView = map.getStreetView();
      if (streetView?.getVisible()) streetView.setVisible(false);
    } else if (!active) {
      restoreGoogleControls(entry);
      entry.tileError = false;
    }
  }

  function apply(entry) {
    const { map } = entry;
    const current = map.getMapTypeId();
    if (typeof current === "string" && !current.startsWith(group)) entry.nativeType = current;
    setGoogleOffset(entry);
    const provider = builtInTiles[config.source];
    if (!provider) {
      if (current?.startsWith(group)) map.setMapTypeId(entry.nativeType);
      updateMapPresentation(entry);
      return;
    }

    const id = group + config.source;
    if (!entry.providers.has(id)) {
      map.mapTypes.set(id, tileLayer(entry, id, provider, sources[config.source]));
      entry.providers.add(id);
    }

    const creditLabel = document.createElement(provider.creditUrl ? "a" : "span");
    creditLabel.textContent = provider.credit;
    if (provider.creditUrl) {
      creditLabel.href = provider.creditUrl;
      creditLabel.target = "_blank";
      creditLabel.rel = "noopener noreferrer";
      creditLabel.style.color = "inherit";
    }
    if (current !== id) {
      entry.tileError = false;
      entry.creditStatus.textContent = "";
    }
    entry.layerId = id;
    entry.credit.replaceChildren(creditLabel, entry.creditStatus);
    if (current !== id) map.setMapTypeId(id);
    updateMapPresentation(entry);
  }

  function disconnect(entry) {
    entry.listener.remove();
    restoreGoogleControls(entry);
    const index = entry.controls.getArray().indexOf(entry.credit);
    if (index >= 0) entry.controls.removeAt(index);
  }

  function scan() {
    for (const [container, entry] of maps) {
      if (!container.isConnected || !container.contains(entry.map.getDiv())) {
        disconnect(entry);
        maps.delete(container);
      }
    }
    for (const container of document.querySelectorAll(mapSelector)) {
      const map = mapInstance(container);
      const previous = maps.get(container);
      if (!map || previous?.map === map || !map.controls || !map.mapTypes) continue;
      if (previous) disconnect(previous);
      const credit = document.createElement("div");
      credit.hidden = true;
      credit.style.cssText = "margin:0 6px 4px;padding:2px 5px;border-radius:2px;background:#fff;color:#222;font:11px Arial,sans-serif";
      const creditStatus = document.createElement("div");
      creditStatus.style.color = "#922";
      const controls = map.controls[google.maps.ControlPosition.LEFT_BOTTOM];
      const entry = { map, credit, creditStatus, controls, nativeType: "roadmap", providers: new Set() };
      entry.listener = map.addListener("maptypeid_changed", () => updateMapPresentation(entry));
      controls.push(credit);
      maps.set(container, entry);
      apply(entry);
    }
  }

  let scanQueued = false;
  function scheduleScan() {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      scan();
    });
  }

  // Angular creates and removes maps as the user moves between editor steps.
  const observedElements = `${mapSelector}, .gm-style`;
  new MutationObserver(mutations => {
    if ([...maps.keys()].some(container => !container.isConnected)) {
      scheduleScan();
      return;
    }
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE &&
            (node.matches(observedElements) || node.querySelector(observedElements))) {
          scheduleScan();
          return;
        }
      }
    }
  }).observe(document, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", scheduleScan, { once: true });

  document.addEventListener(events.config, event => {
    if (typeof event.detail !== "string") return;
    let next;
    try {
      next = normalize(JSON.parse(event.detail));
    } catch {
      return;
    }
    config = next;
    scan();
    for (const entry of maps.values()) apply(entry);
  });

  document.addEventListener(events.requestStatus, () => {
    scan();
    const entry = [...maps.entries()].find(([container]) => container.getClientRects().length)?.[1];
    const id = entry?.map.getMapTypeId() ?? "";
    const source = Object.hasOwn(builtInTiles, id.slice(group.length)) && id.startsWith(group)
      ? id.slice(group.length) : "google";
    const center = entry?.map.getCenter();
    const detail = entry ? {
      source,
      // True while Google's own road map is on show with the offset correction applied.
      offsetFixed: source === "google" && config.fixGoogleOffset && offsetTypes.includes(id),
      tileError: Boolean(entry.tileError),
      center: center ? { lat: center.lat(), lng: center.lng(), zoom: entry.map.getZoom() } : null,
    } : null;
    document.dispatchEvent(new CustomEvent(events.status, { detail: JSON.stringify(detail) }));
  });

  // The preview publishes only the map inputs already used by its numbered markers.
  document.addEventListener("ingress-mission-basemap:request-preview", event => {
    const preview = event.target.closest?.(".preview-mission");
    if (!preview) return;
    const scope = window.angular?.element(preview)?.isolateScope();
    if (!Array.isArray(scope?.waypointMarkers)) return;
    const points = scope.waypointMarkers.map(marker => ({
      number: Number(marker.options?.labelContent),
      lat: marker.location?.latitude,
      lng: marker.location?.longitude,
    }));
    const detail = JSON.stringify({ points, sequential: scope.mission?.definition?._sequential === true });
    event.target.dispatchEvent(new CustomEvent("ingress-mission-basemap:preview", { detail }));
  });
})();
