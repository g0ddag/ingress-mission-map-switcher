importScripts("settings.js");

const settings = globalThis.missionBasemapSettings;
const pending = new Map();
const missionOrigin = "https://missions.ingress.com";
const hostUrl = chrome.runtime.getURL("provider-host.html");

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.tab?.id == null) return;
  const tab = sender.tab.id;

  if (message?.type === "authorize-preview" && sender.origin === missionOrigin && sender.frameId === 0) {
    if (message.source !== "amap" && message.source !== "baidu") return;
    const token = crypto.randomUUID();
    pending.set(tab, { token, source: message.source, expires: Date.now() + 20000 });
    respond(token);
  }

  if (message?.type === "open-preview" && sender.url === hostUrl && sender.frameId > 0) {
    const authorization = pending.get(tab);
    if (!authorization || authorization.token !== message.token || authorization.expires < Date.now()) return;
    pending.delete(tab);
    const { source } = authorization;
    chrome.storage.local.get([settings.key, settings.credentialsKey]).then(stored => {
      const credentials = settings.providerCredentials(source, stored[settings.credentialsKey]?.[source]);
      respond(stored[settings.key]?.source === source && credentials ? { source, credentials } : null);
    }, () => respond(null));
    return true;
  }
});

chrome.tabs.onRemoved.addListener(tab => pending.delete(tab));
