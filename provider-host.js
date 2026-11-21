(() => {
  const settings = globalThis.missionBasemapSettings;
  let initialized = false;
  const resultStates = new Set(["ready", "load-error", "conversion-error"]);

  window.addEventListener("message", async event => {
    if (initialized || event.source !== window.parent ||
        event.origin !== "https://missions.ingress.com" ||
        event.data?.type !== "ingress-preview-map" || event.ports.length !== 1) return;
    initialized = true;
    const [parentPort] = event.ports;
    const { token, preview } = event.data;

    try {
      const access = await chrome.runtime.sendMessage({ type: "open-preview", token });
      if (!access) {
        parentPort.postMessage("missing-credentials");
        parentPort.close();
        return;
      }

      const { source, credentials } = access;
      const frame = document.createElement("iframe");
      frame.src = "provider-map.html";
      frame.title = `${settings.sources[source]} basemap`;
      frame.setAttribute("allow", "fullscreen");
      const messages = new MessageChannel();
      messages.port1.onmessage = ({ data }) => {
        if (!resultStates.has(data)) return;
        parentPort.postMessage(data);
        parentPort.close();
        messages.port1.close();
      };
      frame.addEventListener("load", () => {
        // Manifest sandbox pages have opaque origins. Only this bundled child
        // receives the credentials, via the frame window created above.
        frame.contentWindow.postMessage({ source, credentials, preview }, "*", [messages.port2]);
      }, { once: true });
      document.body.append(frame);
    } catch {
      parentPort.postMessage("load-error");
      parentPort.close();
    }
  });
})();
