(() => {
  const key = "basemap";
  const credentialsKey = "previewProviderCredentials";
  const preview = globalThis.missionProviderPreview;
  delete globalThis.missionProviderPreview;
  const events = {
    config: "ingress-mission-basemap:config",
    status: "ingress-mission-basemap:status",
    requestStatus: "ingress-mission-basemap:request-status",
  };

  let source;
  function apply(config, credentialsChanged = false, retry = false) {
    // Strings pass between the isolated extension and page worlds.
    const { source: selected, fixGoogleOffset } = config ?? {};
    source = selected;
    document.dispatchEvent(new CustomEvent(events.config, { detail: JSON.stringify({ source, fixGoogleOffset }) }));
    preview.apply(source, credentialsChanged, retry);
  }

  let receivedUpdate = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes[key]) {
      receivedUpdate = true;
      apply(changes[key].newValue, Boolean(changes[credentialsKey]));
    } else if (changes[credentialsKey]) {
      preview.apply(source, true);
    }
  });

  function requestStatus() {
    let status = null;
    function receive(event) {
      try {
        status = JSON.parse(event.detail);
      } catch {
        // The page did not provide a usable response.
      }
    }
    document.addEventListener(events.status, receive, { once: true });
    document.dispatchEvent(new Event(events.requestStatus));
    document.removeEventListener(events.status, receive);
    const provider = preview.status();
    return provider ? { ...status, provider } : status;
  }

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id) return;
    if (message.type === "status" || message.type === "apply-basemap") {
      if (message.type === "apply-basemap") apply(message.config, false, true);
      respond(requestStatus());
    }
  });

  chrome.storage.local.get(key).then(settings => {
    if (!receivedUpdate) apply(settings[key]);
  });
})();
