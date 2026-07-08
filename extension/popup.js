const DEFAULT_API = "http://localhost:8000/api";
const $ = (id) => document.getElementById(id);

const COLORS = { red: "#DC2626", amber: "#D97706", green: "#059669", unknown: "#64748B" };

function show(view) {
  ["verdict-view", "login-view", "settings-view"].forEach((v) =>
    $(v).classList.toggle("hidden", v !== view));
}

function levelOf(r) {
  if (!r) return "unknown";
  if (["red", "amber", "green"].includes(r.risk_level)) return r.risk_level;
  if (!r.is_threat) return "green";
  return r.probability >= 0.7 ? "red" : "amber";
}

async function getState() {
  return chrome.storage.local.get(["apiBase", "access", "refresh"]);
}

async function currentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function renderVerdict(url, result) {
  const level = levelOf(result);
  const color = COLORS[level];
  const pct = result ? Math.round((result.probability || 0) * 100) : 0;
  const deg = (pct / 100) * 360;

  $("ring").style.background =
    `conic-gradient(${color} ${deg}deg, #e2e8f0 ${deg}deg)`;
  $("ring-pct").textContent = result ? `${pct}%` : "–";
  $("ring-pct").style.color = color;

  const label = {
    red: "Site dangereux", amber: "Site suspect",
    green: "Site sûr", unknown: "Non analysé",
  }[level];
  $("status").textContent = label;
  $("status").style.color = color;
  $("url").textContent = url;
  $("explanation").textContent = result
    ? (result.explanation || "")
    : "Impossible d'analyser ce site (serveur injoignable ou page interne).";
  $("report").disabled = !url || !/^https?:/i.test(url);
}

async function scanCurrent() {
  const tab = await currentTab();
  const url = tab ? tab.url : "";
  if (!/^https?:\/\//i.test(url || "")) {
    renderVerdict(url || "—", null);
    return;
  }
  chrome.runtime.sendMessage({ type: "CAMSHIELD_GET", url }, (resp) => {
    void chrome.runtime.lastError;
    renderVerdict(url, resp && resp.result && !resp.result.error ? resp.result : null);
  });
}

async function init() {
  const st = await getState();
  if (!st.access) {
    $("apibase").value = st.apiBase || DEFAULT_API;
    show("login-view");
    return;
  }
  show("verdict-view");
  scanCurrent();
}

// ---- login ----
$("login").addEventListener("click", async () => {
  const username = $("username").value.trim();
  const password = $("password").value;
  const apiBase = ($("apibase").value.trim() || DEFAULT_API).replace(/\/+$/, "");
  $("login-error").classList.add("hidden");
  if (!username || !password) return;
  $("login").disabled = true;
  $("login").textContent = "Connexion…";
  try {
    const res = await fetch(`${apiBase}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) throw new Error("bad");
    const data = await res.json();
    await chrome.storage.local.set({
      apiBase, access: data.access, refresh: data.refresh,
    });
    show("verdict-view");
    scanCurrent();
  } catch {
    $("login-error").textContent = "Identifiants incorrects ou serveur injoignable.";
    $("login-error").classList.remove("hidden");
  } finally {
    $("login").disabled = false;
    $("login").textContent = "Se connecter";
  }
});

// ---- report ----
$("report").addEventListener("click", async () => {
  const tab = await currentTab();
  const st = await getState();
  const apiBase = (st.apiBase || DEFAULT_API).replace(/\/+$/, "");
  $("report").disabled = true;
  try {
    const res = await fetch(`${apiBase}/reports`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${st.access}`,
      },
      body: JSON.stringify({ report_type: "url", content: tab.url, category: "" }),
    });
    const msg = $("report-msg");
    msg.classList.remove("hidden");
    if (res.ok) {
      msg.textContent = "✓ Merci ! Signalement envoyé à la communauté.";
    } else {
      msg.style.background = "#fee2e2"; msg.style.color = "#dc2626";
      msg.textContent = "Envoi impossible. Réessayez.";
    }
  } catch {
    const msg = $("report-msg");
    msg.classList.remove("hidden");
    msg.style.background = "#fee2e2"; msg.style.color = "#dc2626";
    msg.textContent = "Serveur injoignable.";
  } finally {
    $("report").disabled = false;
  }
});

// ---- settings ----
$("gear").addEventListener("click", async () => {
  const st = await getState();
  $("settings-api").value = st.apiBase || DEFAULT_API;
  show("settings-view");
});
$("save-settings").addEventListener("click", async () => {
  const apiBase = ($("settings-api").value.trim() || DEFAULT_API).replace(/\/+$/, "");
  await chrome.storage.local.set({ apiBase });
  show("verdict-view");
  scanCurrent();
});
$("logout").addEventListener("click", async () => {
  await chrome.storage.local.remove(["access", "refresh"]);
  show("login-view");
});

init();
