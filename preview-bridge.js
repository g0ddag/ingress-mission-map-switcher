globalThis.missionProviderPreview = (() => {
  const previewMap = ".preview-mission .panel-container > .map";
  const providerNames = { amap: "Amap", baidu: "Baidu" };
  const extensionOrigin = `chrome-extension://${chrome.runtime.id}`;
  let source;
  let active;
  let scanQueued = false;

  function getWaypoints(target) {
    let preview = null;
    function receive(event) {
      try {
        const data = JSON.parse(event.detail);
        if (!Array.isArray(data.points) || !data.points.length || data.points.length > 100) return;
        if (!data.points.every(({ number, lat, lng }) =>
          Number.isInteger(number) && number > 0 && number <= 100 &&
          Number.isFinite(lat) && Math.abs(lat) <= 90 &&
          Number.isFinite(lng) && Math.abs(lng) <= 180)) return;
        preview = { points: data.points.map(({ number, lat, lng }) => ({ number, lat, lng })),
          sequential: data.sequential === true };
      } catch {
        // Wait for the Angular preview to populate its model.
      }
    }
    target.addEventListener("ingress-mission-basemap:preview", receive, { once: true });
    target.dispatchEvent(new Event("ingress-mission-basemap:request-preview", { bubbles: true }));
    target.removeEventListener("ingress-mission-basemap:preview", receive);
    return preview;
  }

  function remove() {
    if (!active) return;
    clearTimeout(active.timer);
    active.port.close();
    active.frame.remove();
    if (active.changedPosition) active.target.style.position = active.oldPosition;
    if (active.nativeMap && active.state === "ready") active.nativeMap.inert = active.nativeWasInert;
    active = null;
  }

  function show(target, preview) {
    const frame = document.createElement("iframe");
    frame.src = chrome.runtime.getURL("provider-host.html");
    frame.title = `${providerNames[source]} mission preview map`;
    frame.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;z-index:2;opacity:0;pointer-events:none";
    frame.tabIndex = -1;
    frame.setAttribute("allow", "fullscreen");
    frame.setAttribute("aria-hidden", "true");
    const messages = new MessageChannel();
    const entry = {
      target, frame, source, port: messages.port1, state: "loading",
      nativeMap: target.querySelector("google-map"),
      oldPosition: target.style.position,
      changedPosition: getComputedStyle(target).position === "static",
    };
    active = entry;
    if (entry.changedPosition) target.style.position = "relative";

    function finish(state) {
      if (active !== entry || entry.state !== "loading") return;
      clearTimeout(entry.timer);
      entry.state = state;
      entry.port.close();
      if (state !== "ready") {
        frame.remove();
        return;
      }
      entry.nativeWasInert = entry.nativeMap?.inert;
      if (entry.nativeMap) entry.nativeMap.inert = true;
      frame.style.opacity = "1";
      frame.style.pointerEvents = "auto";
      frame.removeAttribute("aria-hidden");
      frame.removeAttribute("tabindex");
    }

    entry.port.onmessage = ({ data }) => {
      if (["ready", "missing-credentials", "load-error", "conversion-error"].includes(data)) finish(data);
    };
    frame.addEventListener("load", async () => {
      if (active !== entry || entry.state !== "loading") return;
      try {
        const token = await chrome.runtime.sendMessage({ type: "authorize-preview", source: entry.source });
        if (active !== entry || entry.state !== "loading") return;
        if (!token) {
          finish("load-error");
          return;
        }
        frame.contentWindow.postMessage({ type: "ingress-preview-map", token, preview },
          extensionOrigin, [messages.port2]);
      } catch {
        finish("load-error");
      }
    }, { once: true });
    entry.timer = setTimeout(() => finish("load-error"), 35000);
    target.append(frame);
  }

  function findTarget() {
    return [...document.querySelectorAll(previewMap)].find(node => node.getClientRects().length);
  }

  function scan() {
    if (!source) return;
    const target = findTarget();
    if (active && active.target === target && active.source === source) return;
    remove();
    if (!target) return;
    const preview = getWaypoints(target);
    if (preview) show(target, preview);
  }

  function scheduleScan() {
    if (!source || scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      scan();
    });
  }

  new MutationObserver(() => {
    if (!active || !active.target.isConnected) scheduleScan();
  }).observe(document, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", scheduleScan, { once: true });

  function apply(next, force = false, retry = false) {
    const selected = Object.hasOwn(providerNames, next) ? next : null;
    const failed = active && active.state !== "ready" && active.state !== "loading";
    if (selected !== source || force || (retry && failed)) remove();
    source = selected;
    scan();
  }

  function status() {
    if (!source) return null;
    scan();
    return { source, state: active?.state ?? (findTarget() ? "waiting" : "preview-only") };
  }

  return { apply, status };
})();
