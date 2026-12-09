const { sources, normalize, validateCustom } = globalThis.missionBasemapSettings;
delete globalThis.missionBasemapSettings;

const storageKey = "missionBasemap";
const eventPrefix = "ingress-mission-userscript:";
const previewSelector = ".preview-mission .panel-container > .map";
let config = normalize();
let activePreview;
let scanQueued = false;

function startMapRuntime() {
  if (window.angular || (typeof unsafeWindow !== "undefined" && unsafeWindow === window)) {
    installMapRuntime();
    return;
  }
  const code = `(${installMapRuntime.toString()})();`;
  // Greasemonkey exposes the page global through unsafeWindow. Pass only the static map runtime.
  const page = typeof unsafeWindow === "undefined" ? window.wrappedJSObject : unsafeWindow;
  try {
    if (typeof page?.eval === "function" && page !== window) {
      page.eval(code);
      return;
    }
  } catch {
    // The page may allow inline script elements but restrict eval.
  }
  const runtime = document.createElement("script");
  runtime.textContent = code;
  (document.head ?? document.documentElement).append(runtime);
  runtime.remove();
}
startMapRuntime();

const host = document.createElement("div");
const root = host.attachShadow({ mode: "open" });
root.innerHTML = `
  <style>
    :host { all: initial; position: fixed; right: 16px; bottom: 16px; z-index: 10000; color-scheme: dark; font: 14px system-ui, sans-serif; color: #eef7f6; }
    details { width: min(300px, calc(100vw - 32px)); }
    details:not([open]) { width: max-content; margin-left: auto; }
    summary, section { background: #10181a; border: 1px solid #73d0bf; border-radius: 8px; }
    summary { cursor: pointer; padding: 9px 12px; }
    section { position: absolute; bottom: 44px; right: 0; width: 100%; box-sizing: border-box; padding: 12px; }
    label { display: grid; gap: 4px; }
    select, input, button { font: inherit; width: 100%; min-width: 0; box-sizing: border-box; padding: 6px; }
    p { margin: 8px 0 0; font-size: 12px; color: #bbd0ce; }
    .version { margin-top: 8px; text-align: right; font: 500 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: #8ea7a4; }
    form { display: grid; gap: 7px; margin-top: 10px; }
    [hidden] { display: none; }
  </style>
  <details>
    <summary>Mission maps</summary>
    <section>
      <label>Basemap
        <select id="source">
          <option value="google">Google Maps</option>
          <option value="osm">OpenStreetMap</option>
          <option value="gaode">Gaode Roads 高德</option>
          <option value="custom">Custom tiles</option>
          <option value="amap">Amap SDK (preview)</option>
          <option value="baidu">Baidu (preview)</option>
        </select>
      </label>
      <form hidden>
        <label>HTTPS XYZ tile URL<input name="template" type="text" placeholder="https://tiles.example.com/{z}/{x}/{y}.png" maxlength="2048" required></label>
        <label>Map attribution<input name="credit" type="text" maxlength="120" required></label>
        <label>Attribution link (optional)<input name="creditUrl" type="url" maxlength="2048"></label>
        <label>Maximum tile zoom<input name="maxZoom" type="number" min="0" max="22" value="19" required></label>
        <button type="submit">Save and apply</button>
      </form>
      <p id="status" role="status"></p>
      <button id="retry" type="button" hidden>Reload preview map</button>
      <p class="version">v${scriptVersion}</p>
    </section>
  </details>`;
document.documentElement.append(host);
const menu = root.querySelector("details");
const selected = root.querySelector("#source");
const form = root.querySelector("form");
const status = root.querySelector("#status");
const retry = root.querySelector("#retry");
selected.disabled = true;

function request(target, name, response) {
  let result;
  function receive(event) {
    try {
      result = JSON.parse(event.detail);
    } catch {
      // The page did not return map data.
    }
  }
  target.addEventListener(eventPrefix + response, receive, { once: true });
  target.dispatchEvent(new Event(eventPrefix + name, { bubbles: true }));
  target.removeEventListener(eventPrefix + response, receive);
  return result;
}

function readPreview(target) {
  const data = request(target, "request-preview", "preview");
  if (!Array.isArray(data?.points) || data.points.length < 1 || data.points.length > 100) return null;
  const valid = data.points.every(point => Number.isInteger(point?.number) && point.number >= 1 &&
    point.number <= 100 && Number.isFinite(point.lat) && Math.abs(point.lat) <= 90 &&
    Number.isFinite(point.lng) && Math.abs(point.lng) <= 180);
  return valid ? {
    points: data.points.map(({ number, lat, lng }) => ({ number, lat, lng })),
    sequential: data.sequential === true,
  } : null;
}

function removePreview() {
  if (!activePreview) return;
  const { target, frame, port, timer, nativeMap, nativeWasInert, oldPosition } = activePreview;
  clearTimeout(timer);
  port.close();
  frame.remove();
  if (oldPosition !== undefined) target.style.position = oldPosition;
  if (nativeMap) nativeMap.inert = nativeWasInert;
  activePreview = null;
}

function showPreview(target, preview) {
  const frame = document.createElement("iframe");
  frame.title = `${sources[config.source]} mission preview map`;
  frame.setAttribute("sandbox", "allow-scripts allow-popups allow-forms");
  frame.setAttribute("allow", "fullscreen");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.srcdoc = previewDocument;
  frame.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;z-index:2;opacity:0;pointer-events:none";
  const channels = new MessageChannel();
  const nativeMap = target.querySelector("google-map");
  const oldPosition = getComputedStyle(target).position === "static" ? target.style.position : undefined;
  const entry = { target, frame, nativeMap, oldPosition, nativeWasInert: nativeMap?.inert,
    port: channels.port1, state: "opening", source: config.source };
  activePreview = entry;
  if (oldPosition !== undefined) target.style.position = "relative";
  frame.addEventListener("load", () => {
    if (activePreview !== entry) return;
    // The opaque sandbox receives only the preview coordinates. Keys are entered inside it.
    frame.contentWindow.postMessage({
      type: eventPrefix + "provider", source: entry.source, preview,
    }, "*", [channels.port2]);
  }, { once: true });
  entry.port.onmessage = ({ data }) => {
    if (activePreview !== entry ||
        !["credentials", "loading", "ready", "load-error", "conversion-error"].includes(data)) return;
    if (data === "credentials") {
      clearTimeout(entry.timer);
      if (nativeMap) nativeMap.inert = true;
      frame.style.opacity = "1";
      frame.style.pointerEvents = "auto";
      frame.removeAttribute("aria-hidden");
      frame.removeAttribute("tabindex");
    }
    entry.state = data;
    updateStatus();
  };
  entry.timer = setTimeout(() => {
    entry.state = "load-error";
    entry.port.close();
    updateStatus();
  }, 10000);
  target.append(frame);
}

function isPreviewSource() {
  return config.source === "amap" || config.source === "baidu";
}

function findPreview() {
  return [...document.querySelectorAll(previewSelector)].find(target => target.getClientRects().length);
}

function updateStatus() {
  retry.hidden = !activePreview || !["load-error", "conversion-error"].includes(activePreview.state);
  if (isPreviewSource()) {
    const name = sources[config.source];
    const labels = {
      "opening": `Opening the ${name} preview…`,
      "credentials": `Enter your ${name} credentials on the preview map.`,
      "loading": `Loading ${name} and aligning waypoints…`,
      "ready": `Showing ${name} in the mission preview.`,
      "load-error": `${name} failed to load.`,
      "conversion-error": `${name} could not convert the waypoints.`,
    };
    status.textContent = activePreview
      ? labels[activePreview.state]
      : findPreview() ? "Waiting for numbered waypoints…" : `Open the mission Preview to use ${name}.`;
    return;
  }
  const view = request(document, "request-status", "status");
  if (view === undefined) {
    status.textContent = "The map script could not start on this page.";
  } else if (view?.tileError) {
    status.textContent = "Some map tiles failed to load.";
  } else {
    status.textContent = view ? `Showing ${sources[view.source]}.` : "Open a mission map to see your selection.";
  }
}

function refreshPreview() {
  const target = isPreviewSource() ? findPreview() : null;
  if (activePreview && (activePreview.target !== target || activePreview.source !== config.source)) {
    removePreview();
  }
  if (target && !activePreview) {
    const preview = readPreview(target);
    if (preview) showPreview(target, preview);
  }
  if (menu.open) updateStatus();
}

const observer = new MutationObserver(() => {
  if (scanQueued || !isPreviewSource() || activePreview?.frame.isConnected) return;
  scanQueued = true;
  requestAnimationFrame(() => {
    scanQueued = false;
    if (activePreview && !activePreview.frame.isConnected) removePreview();
    refreshPreview();
  });
});
observer.observe(document, { childList: true, subtree: true });

function apply() {
  document.dispatchEvent(new CustomEvent(eventPrefix + "config", { detail: JSON.stringify(config) }));
  refreshPreview();
}

async function save(next) {
  selected.disabled = true;
  try {
    await GM.setValue(storageKey, JSON.stringify(next));
    config = next;
    apply();
  } catch {
    selected.value = config.source;
    form.hidden = config.source !== "custom";
    status.textContent = "The map preference could not be saved.";
  } finally {
    selected.disabled = false;
  }
}

selected.addEventListener("change", () => {
  const source = selected.value;
  form.hidden = source !== "custom";
  if (source === "custom" && !config.custom) {
    form.elements.template.focus();
    return;
  }
  void save({ ...config, source });
});
form.addEventListener("submit", event => {
  event.preventDefault();
  try {
    const custom = validateCustom(Object.fromEntries(new FormData(form)));
    void save({ source: "custom", custom });
  } catch (error) {
    status.textContent = error.message;
  }
});
menu.addEventListener("toggle", () => {
  if (menu.open) refreshPreview();
});
retry.addEventListener("click", () => {
  removePreview();
  refreshPreview();
});

async function start() {
  try {
    const stored = JSON.parse(await GM.getValue(storageKey, "{}"));
    config = normalize(stored);
  } catch {
    // Start with Google Maps when saved settings are unavailable.
  }
  selected.value = config.source;
  form.hidden = config.source !== "custom";
  for (const [name, value] of Object.entries(config.custom ?? {})) form.elements[name].value = value;
  selected.disabled = false;
  apply();
}
void start();
