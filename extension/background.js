// CamShield background service worker (Manifest V3).
// Passively scans every top-level page the user visits, colours the toolbar
// badge (green / amber / red), and warns on dangerous pages. Reuses the
// existing Django endpoints — POST /scan/url and /auth/login|refresh.

const DEFAULT_API = "http://localhost:8000/api";

// In-memory verdict cache (per URL). Service workers can be recycled; that's
// fine — the next navigation re-scans.
const cache = new Map();

async function getConfig() {
  const s = await chrome.storage.local.get(["apiBase", "access", "refresh"]);
  return {
    apiBase: s.apiBase || DEFAULT_API,
    access: s.access || null,
    refresh: s.refresh || null,
  };
}

const BADGE = {
  red: { color: "#DC2626", text: "!" },
  amber: { color: "#D97706", text: "?" },
  green: { color: "#059669", text: "OK" },
  unknown: { color: "#64748B", text: "" },
};

function setBadge(tabId, level) {
  const b = BADGE[level] || BADGE.unknown;
  chrome.action.setBadgeText({ tabId, text: b.text });
  chrome.action.setBadgeBackgroundColor({ tabId, color: b.color });
}

function levelOf(result) {
  if (!result) return "unknown";
  if (result.risk_level === "red" || result.risk_level === "amber" || result.risk_level === "green") {
    return result.risk_level;
  }
  if (!result.is_threat) return "green";
  return result.probability >= 0.7 ? "red" : "amber";
}

function scannable(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

async function apiScan(url) {
  const { apiBase, access } = await getConfig();
  if (!access) return { error: "auth" };

  const doFetch = (token) =>
    fetch(`${apiBase}/scan/url`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url }),
    });

  try {
    let res = await doFetch(access);
    if (res.status === 401) {
      const refreshed = await refreshToken();
      if (!refreshed) return { error: "auth" };
      res = await doFetch(refreshed);
    }
    if (!res.ok) return { error: `http_${res.status}` };
    return await res.json();
  } catch (e) {
    return { error: "network" };
  }
}

async function refreshToken() {
  const { apiBase, refresh } = await getConfig();
  if (!refresh) return null;
  try {
    const res = await fetch(`${apiBase}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    await chrome.storage.local.set({ access: data.access });
    return data.access;
  } catch {
    return null;
  }
}

async function scanTab(tabId, url) {
  if (!scannable(url)) {
    setBadge(tabId, "unknown");
    return;
  }
  if (cache.has(url)) {
    const cached = cache.get(url);
    setBadge(tabId, levelOf(cached));
    maybeWarn(tabId, cached);
    return;
  }
  const result = await apiScan(url);
  if (result.error) {
    setBadge(tabId, "unknown");
    return;
  }
  cache.set(url, result);
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  setBadge(tabId, levelOf(result));
  maybeWarn(tabId, result);
}

function maybeWarn(tabId, result) {
  if (result && result.is_threat && levelOf(result) === "red") {
    chrome.tabs.sendMessage(tabId, { type: "CAMSHIELD_WARN", result }, () => {
      // ignore "no receiver" errors on pages without the content script
      void chrome.runtime.lastError;
    });
  }
}

// Scan when a tab finishes loading a new page.
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status === "complete" && tab.url) {
    scanTab(tabId, tab.url);
  }
});

// Popup / content script requests the verdict for a URL.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "CAMSHIELD_GET") {
    const url = msg.url;
    if (cache.has(url)) {
      sendResponse({ result: cache.get(url) });
    } else {
      apiScan(url).then((result) => {
        if (!result.error) cache.set(url, result);
        sendResponse({ result });
      });
      return true; // async
    }
  }
});
