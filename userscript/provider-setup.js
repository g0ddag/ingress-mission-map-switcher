(() => {
  const controls = document.querySelector("#controls");
  controls.hidden = true;

  function showSetup({ source, preview }, port) {
    const amap = source === "amap";
    const name = amap ? "Amap" : "Baidu";
    const form = document.createElement("form");
    form.style.cssText = "position:absolute;inset:0;z-index:101;display:grid;align-content:center;gap:8px;padding:20px;overflow:auto;background:#10181a;color:#eef7f6;font:14px system-ui";
    form.innerHTML = `
      <strong>${name} preview</strong>
      <span>Waypoint coordinates are sent to ${name} to align the markers.</span>
      <label for="map-key">${amap ? "Web JS API key" : "Browser AK"}</label>
      <input id="map-key" name="key" type="password" required maxlength="128" autocomplete="off">
      ${amap ? '<label for="security-code">JS security code</label><input id="security-code" name="securityCode" type="password" required maxlength="128" autocomplete="off">' : ""}
      <button type="submit">Load ${name}</button>
      <span role="status"></span>`;
    document.body.append(form);
    port.postMessage("credentials");
    const status = form.querySelector('[role="status"]');
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fields = new FormData(form);
      const key = fields.get("key").trim();
      const securityCode = fields.get("securityCode")?.trim();
      if (!key || (amap && !securityCode)) {
        status.textContent = "Enter the credentials issued by the map provider.";
        return;
      }
      form.reset();
      for (const field of form.elements) field.disabled = true;
      status.textContent = `Loading ${name} and aligning waypoints…`;
      port.postMessage("loading");
      let finished = false;
      const timer = setTimeout(() => finish("load-error"), 35000);
      function finish(state) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        port.postMessage(state);
        port.close();
        if (state === "ready") {
          controls.hidden = false;
          form.remove();
        } else {
          status.textContent = state === "conversion-error"
            ? "Waypoint conversion failed. Select the provider again to retry."
            : "The map could not load. Check the key and select the provider again to retry.";
        }
      }
      void renderMissionProviderMap({ source, preview, credentials: { key, securityCode } }, finish);
    });
  }

  let initialized = false;
  window.addEventListener("message", event => {
    if (initialized || event.source !== parent || event.origin !== "https://missions.ingress.com" ||
        event.data?.type !== "ingress-mission-userscript:provider" ||
        !["amap", "baidu"].includes(event.data.source) || event.ports.length !== 1) return;
    initialized = true;
    showSetup(event.data, event.ports[0]);
  });
})();
