(() => {
  const { key, credentialsKey, sources, normalize, providerCredentials } = globalThis.missionBasemapSettings;
  const status = document.querySelector("#status");
  const versionLabel = document.querySelector("#version");
  if (versionLabel && typeof chrome?.runtime?.getManifest === "function") {
    versionLabel.textContent = `v${chrome.runtime.getManifest().version}`;
  }
  const external = document.querySelector("#external");
  const buttons = [...document.querySelectorAll("[data-source]")];
  const offsetOption = document.querySelector("#fix-google-offset");
  const providerForms = [...document.querySelectorAll("form[data-provider]")];
  const saveButtons = [...document.querySelectorAll("form .save")];
  let config = normalize();
  let credentials = {};
  let activeTab;
  let updateTimer;
  let updateGeneration = 0;

  async function tabMessage(message) {
    if (activeTab?.id == null) return null;
    try {
      return await chrome.tabs.sendMessage(activeTab.id, message);
    } catch {
      return null;
    }
  }

  function updateExternalLinks(center) {
    external.hidden = !Number.isFinite(center?.lat) || !Number.isFinite(center?.lng);
    if (external.hidden) return;

    const { lat, lng } = center;
    const amap = new URL("https://uri.amap.com/marker");
    amap.search = new URLSearchParams({
      position: `${lng.toFixed(6)},${lat.toFixed(6)}`,
      name: "Mission map center",
      coordinate: "wgs84",
      src: "ingress-mission-map-switcher",
      callnative: "0",
    });
    document.querySelector("#amap").href = amap;
  }

  function render(view) {
    const provider = view?.provider;
    const effective = provider?.source ??
      (view && Object.hasOwn(sources, view.source) ? view.source : config.source);
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.source === effective));
    }
    if (provider) {
      const name = sources[effective];
      const labels = {
        "ready": `Showing ${name} in the mission preview`,
        "waiting": "Waiting for preview waypoints…",
        "loading": `Loading ${name} and aligning waypoints…`,
        "preview-only": `Open a mission preview to see ${name}.`,
        "missing-credentials": `Add your ${name} credentials to load the preview.`,
        "load-error": `${name} failed to load. Check the key, domain restrictions, and network.`,
        "conversion-error": `${name} could not convert the waypoint coordinates.`,
      };
      status.textContent = labels[provider.state];
      if (provider.state === "loading" || provider.state === "waiting") {
        const generation = updateGeneration;
        clearTimeout(updateTimer);
        updateTimer = setTimeout(async () => {
          const next = await tabMessage({ type: "status" });
          if (generation === updateGeneration) render(next);
        }, 600);
      }
    } else {
      status.textContent = view
        ? view.tileError ? "Some tiles failed to load. Try another basemap."
          : `Showing ${sources[effective]}${view.offsetFixed ? ", China offset fixed" : ""}`
        : `${sources[config.source]} selected. Open a mission map to see it.`;
    }
    updateExternalLinks(provider?.state === "ready" ? null : view?.center);
  }

  function setBusy(busy) {
    for (const control of [...buttons, ...saveButtons, offsetOption]) control.disabled = busy;
  }

  async function save(next, nextCredentials) {
    clearTimeout(updateTimer);
    updateGeneration++;
    setBusy(true);
    try {
      const updates = { [key]: next };
      if (nextCredentials) updates[credentialsKey] = nextCredentials;
      await chrome.storage.local.set(updates);
      config = next;
      if (nextCredentials) credentials = nextCredentials;
      render(await tabMessage({ type: "apply-basemap", config }));
    } catch {
      offsetOption.checked = config.fixGoogleOffset;
      status.textContent = "The basemap preference could not be saved.";
    } finally {
      setBusy(false);
    }
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const { source } = button.dataset;
      if (source === "amap" && !providerCredentials(source, credentials[source])) {
        document.querySelector("#provider-settings").open = true;
        document.querySelector(`#${source}-key`).focus();
        return;
      }
      void save({ ...config, source });
    });
  }

  offsetOption.addEventListener("change", () => {
    void save({ ...config, fixGoogleOffset: offsetOption.checked });
  });

  for (const form of providerForms) {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const source = form.dataset.provider;
      const result = providerCredentials(source, Object.fromEntries(new FormData(form)));
      const error = form.querySelector(".form-error");
      error.textContent = result ? "" : "Enter the browser credentials issued by the map provider.";
      if (result) {
        document.querySelector("#provider-settings").open = false;
        void save({ ...config, source }, { ...credentials, [source]: result });
      }
    });
  }

  async function start() {
    setBusy(true);
    try {
      const [stored, tabs] = await Promise.all([
        chrome.storage.local.get([key, credentialsKey]),
        chrome.tabs.query({ active: true, currentWindow: true }),
      ]);
      config = normalize(stored[key]);
      credentials = stored[credentialsKey] ?? {};
      [activeTab] = tabs;
      offsetOption.checked = config.fixGoogleOffset;
      for (const form of providerForms) {
        const saved = providerCredentials(form.dataset.provider, credentials[form.dataset.provider]);
        for (const [field, value] of Object.entries(saved ?? {})) form.elements[field].value = value;
      }
      render(await tabMessage({ type: "status" }));
    } catch {
      status.textContent = "The basemap preference could not be loaded.";
    } finally {
      setBusy(false);
    }
  }

  void start();
})();
