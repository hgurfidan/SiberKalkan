/**
 * Siber Kalkan — İkinci Ekran Canlı Fuar İstatistik Panosu
 * Her 5 saniyede bir /api/dashboard-stats verisini çekerek ekranı yenilemeden günceller.
 */

(() => {
  "use strict";

  const POLL_INTERVAL_MS = 5000;

  const dom = {
    lastUpdated: document.getElementById("dash-last-updated"),
    participants: document.getElementById("dash-participants"),
    average: document.getElementById("dash-average"),

    badgesEmpty: document.getElementById("dash-badges-empty"),
    detectiveMeta: document.getElementById("badge-detective-meta"),
    detectiveBar: document.getElementById("badge-detective-bar"),
    carefulMeta: document.getElementById("badge-careful-meta"),
    carefulBar: document.getElementById("badge-careful-bar"),
    rookieMeta: document.getElementById("badge-rookie-meta"),
    rookieBar: document.getElementById("badge-rookie-bar"),

    trapsEmpty: document.getElementById("dash-traps-empty"),
    trapsList: document.getElementById("dash-traps-list"),
  };

  function formatTimeNow() {
    const now = new Date();
    return now.toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  function updateBadgeRow(metaEl, barEl, count, total) {
    const safeCount = Math.max(0, Number(count) || 0);
    const pct = total > 0 ? Math.round((safeCount / total) * 100) : 0;
    if (metaEl) {
      metaEl.textContent = `${safeCount} kişi (%${pct})`;
    }
    if (barEl) {
      barEl.style.width = `${pct}%`;
    }
  }

  function renderTopTraps(traps) {
    if (!dom.trapsList || !dom.trapsEmpty) return;

    if (!Array.isArray(traps) || traps.length === 0) {
      dom.trapsEmpty.classList.remove("hidden");
      dom.trapsList.classList.add("hidden");
      dom.trapsList.textContent = "";
      return;
    }

    dom.trapsEmpty.classList.add("hidden");
    dom.trapsList.classList.remove("hidden");
    dom.trapsList.textContent = "";

    traps.slice(0, 3).forEach((trap, index) => {
      const rate = Math.min(100, Math.max(0, Math.round(Number(trap.mistake_rate) || 0)));
      const attempts = Math.max(0, Number(trap.attempts) || 0);

      const item = document.createElement("article");
      item.className = "trap-item";

      const topRow = document.createElement("div");
      topRow.className = "trap-top";

      const titleGroup = document.createElement("div");
      titleGroup.className = "trap-title-group";

      const rankEl = document.createElement("span");
      rankEl.className = "trap-rank";
      rankEl.textContent = `#${index + 1}`;

      const titleEl = document.createElement("span");
      titleEl.className = "trap-title";
      titleEl.textContent = trap.title || "Senaryo";

      const categoryEl = document.createElement("span");
      categoryEl.className = "trap-category";
      categoryEl.textContent = `· ${trap.category_label || trap.category || ""}`;

      titleGroup.appendChild(rankEl);
      titleGroup.appendChild(titleEl);
      titleGroup.appendChild(categoryEl);

      const rateGroup = document.createElement("div");
      rateGroup.className = "trap-rate-group";

      const attemptsEl = document.createElement("span");
      attemptsEl.className = "trap-attempts";
      attemptsEl.textContent = `${attempts} deneme`;

      const rateEl = document.createElement("strong");
      rateEl.className = "trap-rate";
      rateEl.textContent = `%${rate} Yanılma Oranı`;

      rateGroup.appendChild(attemptsEl);
      rateGroup.appendChild(rateEl);

      topRow.appendChild(titleGroup);
      topRow.appendChild(rateGroup);

      const barTrack = document.createElement("div");
      barTrack.className = "trap-bar-track";
      barTrack.setAttribute("aria-hidden", "true");

      const barFill = document.createElement("div");
      barFill.className = "trap-bar-fill";
      barFill.style.width = `${rate}%`;
      barTrack.appendChild(barFill);

      item.appendChild(topRow);
      item.appendChild(barTrack);
      dom.trapsList.appendChild(item);
    });
  }

  function renderDashboard(data) {
    const totalParticipants = Math.max(0, Number(data.total_participants) || 0);
    const averageScore = Math.round(Math.max(0, Number(data.average_score) || 0));

    if (dom.participants) {
      dom.participants.textContent = String(totalParticipants);
    }
    if (dom.average) {
      dom.average.textContent = `%${averageScore}`;
    }

    const badges = data.badges || {};
    const detectiveCount = Number(badges["Siber Dedektif"]) || 0;
    const carefulCount = Number(badges["Dikkatli Kullanıcı"]) || 0;
    const rookieCount = Number(badges["Siber Çaylak"]) || 0;
    const badgeTotal = detectiveCount + carefulCount + rookieCount;

    if (dom.badgesEmpty) {
      dom.badgesEmpty.textContent =
        badgeTotal > 0
          ? `Toplam ${badgeTotal} unvan verildi`
          : "İlk ziyaretçi bekleniyor...";
    }

    updateBadgeRow(dom.detectiveMeta, dom.detectiveBar, detectiveCount, badgeTotal);
    updateBadgeRow(dom.carefulMeta, dom.carefulBar, carefulCount, badgeTotal);
    updateBadgeRow(dom.rookieMeta, dom.rookieBar, rookieCount, badgeTotal);

    renderTopTraps(data.top_traps || []);

    if (dom.lastUpdated) {
      dom.lastUpdated.textContent = `Son güncelleme: ${formatTimeNow()}`;
    }
  }

  async function fetchDashboardStats() {
    try {
      const response = await fetch("/api/dashboard-stats", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      renderDashboard(data);
    } catch (error) {
      console.error("Dashboard verileri güncellenemedi:", error);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    fetchDashboardStats();
    window.setInterval(fetchDashboardStats, POLL_INTERVAL_MS);
  });
})();
