// Injects a dismissible warning banner when CamShield flags the current page
// as dangerous (red). Passive and non-blocking.
(function () {
  if (window.__camshieldInjected) return;
  window.__camshieldInjected = true;

  function showBanner(result) {
    if (document.getElementById("camshield-banner")) return;
    const bar = document.createElement("div");
    bar.id = "camshield-banner";
    bar.innerHTML = `
      <div class="cs-inner">
        <span class="cs-icon">🛡️</span>
        <div class="cs-text">
          <strong>CamShield — Attention, site à risque</strong>
          <span>${(result && result.explanation) ? escapeHtml(result.explanation) : "Ce site présente des caractéristiques de phishing. Ne saisissez aucune information personnelle."}</span>
        </div>
        <button class="cs-close" title="Fermer">✕</button>
      </div>`;
    document.documentElement.appendChild(bar);
    bar.querySelector(".cs-close").addEventListener("click", () => bar.remove());
  }

  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === "CAMSHIELD_WARN") showBanner(msg.result);
  });

  // Ask the background for a verdict in case the scan finished before we loaded.
  chrome.runtime.sendMessage({ type: "CAMSHIELD_GET", url: location.href }, (resp) => {
    void chrome.runtime.lastError;
    if (resp && resp.result && resp.result.is_threat &&
        (resp.result.risk_level === "red" ||
         (!resp.result.risk_level && resp.result.probability >= 0.7))) {
      showBanner(resp.result);
    }
  });
})();
