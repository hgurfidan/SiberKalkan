/**
 * Siber Kalkan — Bilim Fuarı Etkileşimli Kiosk İstemci Mantığı
 * Harici kütüphane içermez; internetsiz fuar ortamında Flask backend ile doğrudan çalışır.
 */

(() => {
  "use strict";

  const CATEGORY_LABELS = {
    email: "Oltalama E-posta Analizi",
    website: "Sahte / Klon Web Sitesi Kontrolü",
    password: "Parola Güvenliği Değerlendirmesi",
  };

  const COMMON_PATTERNS = [
    "1234",
    "12345",
    "123456",
    "qwerty",
    "asdf",
    "password",
    "parola",
    "sifre",
    "admin",
    "0000",
    "1111",
    "abcd",
  ];

  const PANIC_DURATION_SEC = 15;
  const PANIC_LAST_QUESTIONS = 3;
  const HACKED_OVERLAY_MS = 2500;

  // Uygulama Durumu (State)
  const state = {
    participantName: "",
    scenarios: [],
    currentIndex: 0,
    isChecking: false,
    isAnswered: false,
    isCompleting: false,
    linkPinned: false,
    soundEnabled: true,
    currentActualUrl: "",
    panicIntervalId: null,
    panicRemaining: PANIC_DURATION_SEC,
    hackedTimeoutId: null,
    categoryScores: {
      email: 0,
      website: 0,
      password: 0,
    },
  };

  let audioCtx = null;

  function playAnswerFeedback(isCorrect) {
    if (!state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }

      const playTone = (freq, startTime, duration, peakGain, type) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.02);
      };

      const now = audioCtx.currentTime;
      if (isCorrect) {
        // Yumuşak yükselen iki nota (C5 -> E5)
        playTone(523.25, now, 0.14, 0.075, "sine");
        playTone(659.25, now + 0.09, 0.2, 0.075, "sine");
      } else {
        // Yumuşak alçalan iki nota (E4 -> C4)
        playTone(329.63, now, 0.14, 0.065, "triangle");
        playTone(261.63, now + 0.1, 0.22, 0.065, "sine");
      }
    } catch {
      // Ses desteği kapalı ortamlarda sessizce devam et
    }
  }

  // DOM Referansları
  const dom = {
    btnHeaderReset: document.getElementById("btn-header-reset"),

    // Ekranlar
    screenWelcome: document.getElementById("screen-welcome"),
    screenSimulation: document.getElementById("screen-simulation"),
    screenPasswordLab: document.getElementById("screen-password-lab"),
    screenReport: document.getElementById("screen-report"),

    // Ekran 1: Karşılama
    welcomeForm: document.getElementById("welcome-start-form"),
    participantNameInput: document.getElementById("participant-name-input"),
    participantNameError: document.getElementById("participant-name-error"),
    statParticipants: document.getElementById("stat-participants"),
    statAverage: document.getElementById("stat-average"),
    btnStart: document.getElementById("btn-start"),

    // Ekran 2: Simülasyon
    scenarioCard: document.querySelector("#screen-simulation .scenario-card"),
    panicTimerBar: document.getElementById("panic-timer-bar"),
    panicTimerSeconds: document.getElementById("panic-timer-seconds"),
    panicTimerFill: document.getElementById("panic-timer-fill"),
    simParticipantName: document.getElementById("sim-participant-name"),
    simParticipantSep: document.getElementById("sim-participant-sep"),
    simProgressText: document.getElementById("sim-progress-text"),
    simCategoryLabel: document.getElementById("sim-category-label"),
    simProgressBar: document.getElementById("sim-progress-bar"),
    simProgressFill: document.getElementById("sim-progress-fill"),
    simTitle: document.getElementById("sim-title"),
    btnToggleSound: document.getElementById("btn-toggle-sound"),
    btnToggleClue: document.getElementById("btn-toggle-clue"),
    simClueBox: document.getElementById("sim-clue-box"),
    simClueText: document.getElementById("sim-clue-text"),

    // Aşama 2A: E-posta
    stageEmail: document.getElementById("stage-email"),
    emailSender: document.getElementById("email-sender"),
    emailSubject: document.getElementById("email-subject"),
    emailBody: document.getElementById("email-body"),
    emailLinkBtn: document.getElementById("email-link-btn"),
    emailLinkText: document.getElementById("email-link-text"),
    emailUrlPreview: document.getElementById("email-url-preview"),
    emailActualUrl: document.getElementById("email-actual-url"),

    // Aşama 2B: Website
    stageWebsite: document.getElementById("stage-website"),
    webTabTitle: document.getElementById("web-tab-title"),
    webHttpsIndicator: document.getElementById("web-https-indicator"),
    webHttpsText: document.getElementById("web-https-text"),
    webUrl: document.getElementById("web-url"),
    webPageTitle: document.getElementById("web-page-title"),
    webDescription: document.getElementById("web-description"),

    // Aşama 2C: Parola
    stagePassword: document.getElementById("stage-password"),
    pwdSample: document.getElementById("pwd-sample"),
    pwdContext: document.getElementById("pwd-context"),
    pwdFacts: document.getElementById("pwd-facts"),

    // Karar ve Geri Bildirim
    btnChoiceSafe: document.getElementById("btn-choice-safe"),
    btnChoiceUnsafe: document.getElementById("btn-choice-unsafe"),
    btnChoiceUnsafeLabel: document.getElementById("btn-choice-unsafe-label"),
    simFeedback: document.getElementById("sim-feedback"),
    feedbackStatus: document.getElementById("feedback-status"),
    feedbackVerdict: document.getElementById("feedback-verdict"),
    feedbackExplanation: document.getElementById("feedback-explanation"),
    feedbackClue: document.getElementById("feedback-clue"),
    btnNext: document.getElementById("btn-next"),
    btnNextLabel: document.getElementById("btn-next-label"),

    // Ekran 3: Parola Laboratuvarı
    labInput: document.getElementById("lab-password-input"),
    labToggleVisibility: document.getElementById("lab-toggle-visibility"),
    labStrengthLabel: document.getElementById("lab-strength-label"),
    labCrackTime: document.getElementById("lab-crack-time"),
    labStrengthFill: document.getElementById("lab-strength-fill"),
    labChecklist: document.getElementById("lab-checklist"),
    labFeedbackList: document.getElementById("lab-feedback-list"),
    btnFinishLab: document.getElementById("btn-finish-lab"),

    // Ekran 4: Sonuç Raporu
    reportParticipantEyebrow: document.getElementById("report-participant-eyebrow"),
    reportHeading: document.getElementById("report-heading"),
    reportSummaryLine: document.getElementById("report-summary-line"),
    reportScore: document.getElementById("report-score"),
    reportEmailText: document.getElementById("report-email-text"),
    reportEmailBar: document.getElementById("report-email-bar"),
    reportWebsiteText: document.getElementById("report-website-text"),
    reportWebsiteBar: document.getElementById("report-website-bar"),
    reportPasswordText: document.getElementById("report-password-text"),
    reportPasswordBar: document.getElementById("report-password-bar"),
    reportAdvice: document.getElementById("report-advice"),
    reportStatParticipants: document.getElementById("report-stat-participants"),
    reportStatAverage: document.getElementById("report-stat-average"),
    btnRestartVisitor: document.getElementById("btn-restart-visitor"),

    // Zararsız Hacklendiniz Overlay
    hackedOverlay: document.getElementById("hacked-overlay"),
    btnCloseHackedOverlay: document.getElementById("btn-close-hacked-overlay"),
  };

  /* =========================================================================
     Ekran Yönetimi
     ========================================================================= */

  function showScreen(targetScreen) {
    const allScreens = [
      dom.screenWelcome,
      dom.screenSimulation,
      dom.screenPasswordLab,
      dom.screenReport,
    ];
    allScreens.forEach((screen) => {
      if (screen) {
        screen.classList.toggle("is-active", screen === targetScreen);
      }
    });

    if (dom.btnHeaderReset) {
      dom.btnHeaderReset.classList.toggle("hidden", targetScreen === dom.screenWelcome);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* =========================================================================
     API Yardımcıları
     ========================================================================= */

  async function fetchStats() {
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      updateStatsDisplay(data.total_participants, data.average_score);
    } catch (error) {
      console.error("Stant istatistikleri alınamadı:", error);
    }
  }

  function updateStatsDisplay(participants, averageScore) {
    const safeParticipants = Number.isFinite(Number(participants)) ? Number(participants) : 0;
    const safeAverage = Number.isFinite(Number(averageScore)) ? Number(averageScore) : 0;

    if (dom.statParticipants) dom.statParticipants.textContent = String(safeParticipants);
    if (dom.statAverage) dom.statAverage.textContent = String(safeAverage);
    if (dom.reportStatParticipants) {
      dom.reportStatParticipants.textContent = String(safeParticipants);
    }
    if (dom.reportStatAverage) {
      dom.reportStatAverage.textContent = String(safeAverage);
    }
  }

  function showParticipantNameError(message) {
    if (dom.participantNameError) {
      dom.participantNameError.textContent = message;
      dom.participantNameError.classList.remove("hidden");
    }
    if (dom.participantNameInput) {
      dom.participantNameInput.classList.add("has-error");
      dom.participantNameInput.focus();
    }
  }

  function clearParticipantNameError() {
    if (dom.participantNameError) {
      dom.participantNameError.textContent = "";
      dom.participantNameError.classList.add("hidden");
    }
    if (dom.participantNameInput) {
      dom.participantNameInput.classList.remove("has-error");
    }
  }

  function updateParticipantDisplay() {
    const hasName = Boolean(state.participantName);
    if (dom.simParticipantName) {
      dom.simParticipantName.textContent = hasName
        ? `Katılımcı: ${state.participantName}`
        : "";
      dom.simParticipantName.classList.toggle("hidden", !hasName);
    }
    if (dom.simParticipantSep) {
      dom.simParticipantSep.classList.toggle("hidden", !hasName);
    }
  }

  async function startSimulation(event) {
    if (event) {
      event.preventDefault();
    }

    const rawName = dom.participantNameInput ? dom.participantNameInput.value : "";
    const cleanedName = rawName.trim().replace(/\s+/g, " ").slice(0, 28);

    if (cleanedName.length < 2) {
      showParticipantNameError(
        "Lütfen başlamak için adını veya en az 2 karakterli bir takma ad yaz."
      );
      return;
    }

    clearParticipantNameError();
    state.participantName = cleanedName;
    updateParticipantDisplay();

    dom.btnStart.disabled = true;
    try {
      const response = await fetch("/api/scenarios", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Senaryo listesi yüklenemedi.");
      }
      const scenarios = await response.json();
      if (!Array.isArray(scenarios) || scenarios.length === 0) {
        throw new Error("Gösterilecek senaryo bulunamadı.");
      }

      state.scenarios = scenarios;
      state.currentIndex = 0;
      state.categoryScores = { email: 0, website: 0, password: 0 };
      state.isAnswered = false;
      state.isChecking = false;

      showScreen(dom.screenSimulation);
      renderCurrentScenario();
    } catch (error) {
      console.error(error);
      dom.simTitle.textContent = "Senaryolar yüklenirken bir hata oluştu. Lütfen tekrar deneyin.";
    } finally {
      dom.btnStart.disabled = false;
    }
  }

  /* =========================================================================
     Ekran 2: Senaryo Çizimi (Kategoriye Göre Dinamik Şablon)
     ========================================================================= */

  function renderCurrentScenario() {
    const scenario = state.scenarios[state.currentIndex];
    if (!scenario) return;

    const total = state.scenarios.length;
    const step = state.currentIndex + 1;
    const progressPercent = Math.round((step / total) * 100);

    // Eski zamanlayıcıları ve overlay'i güvenli biçimde temizle
    stopPanicTimer();
    hideHackedOverlay();

    // Durum sıfırlama
    state.isAnswered = false;
    state.isChecking = false;
    state.linkPinned = false;
    state.currentActualUrl = "";

    // Üst ilerleme çubuğu ve başlık
    dom.simProgressText.textContent = `Soru ${step} / ${total}`;
    dom.simCategoryLabel.textContent = CATEGORY_LABELS[scenario.category] || scenario.category;
    dom.simProgressFill.style.width = `${progressPercent}%`;
    dom.simProgressBar.setAttribute("aria-valuenow", String(progressPercent));
    dom.simTitle.textContent = scenario.title;

    // İpucu kutusunu gizle
    dom.simClueText.textContent = scenario.clue || "";
    dom.simClueBox.classList.add("hidden");
    dom.btnToggleClue.textContent = "İpucu Göster";

    // Geri bildirim kutusunu gizle ve butonları aç
    dom.simFeedback.classList.add("hidden");
    dom.simFeedback.classList.remove("is-correct", "is-wrong");
    dom.btnChoiceSafe.disabled = false;
    dom.btnChoiceUnsafe.disabled = false;
    dom.btnChoiceUnsafeLabel.textContent =
      scenario.category === "password" ? "Zayıf" : "Şüpheli";

    // Tüm kategori panellerini gizle, yalnızca ilgili olanı doldurup aç
    dom.stageEmail.classList.add("hidden");
    dom.stageWebsite.classList.add("hidden");
    dom.stagePassword.classList.add("hidden");

    if (scenario.category === "email") {
      renderEmailStage(scenario.content);
    } else if (scenario.category === "website") {
      renderWebsiteStage(scenario.content);
    } else if (scenario.category === "password") {
      renderPasswordStage(scenario.content);
    }

    // Son 3 soruda Panik Modu sayacını başlat
    if (state.currentIndex >= total - PANIC_LAST_QUESTIONS) {
      startPanicTimer();
    } else if (dom.panicTimerBar) {
      dom.panicTimerBar.classList.add("hidden");
      dom.panicTimerBar.classList.remove("is-urgent");
    }
  }

  function renderEmailStage(content) {
    dom.emailSender.textContent = content.sender || "";
    dom.emailSubject.textContent = content.subject || "";
    dom.emailBody.textContent = content.body || "";
    dom.emailLinkText.textContent = content.link_text || "Bağlantıyı İncele";

    state.currentActualUrl = content.actual_url || "";
    dom.emailActualUrl.textContent = "Bağlantının üzerine gelin veya dokunun...";
    dom.stageEmail.classList.remove("hidden");
  }

  function renderWebsiteStage(content) {
    const isHttps = Boolean(content.has_https);
    dom.webTabTitle.textContent = content.page_title || "Web Sayfası";
    dom.webPageTitle.textContent = content.page_title || "";
    dom.webDescription.textContent = content.description || "";
    dom.webUrl.textContent = content.url || "";

    dom.webHttpsIndicator.classList.toggle("is-secure", isHttps);
    dom.webHttpsIndicator.classList.toggle("is-insecure", !isHttps);
    dom.webHttpsText.textContent = isHttps ? "HTTPS" : "Güvenli Değil (HTTP)";
    dom.stageWebsite.classList.remove("hidden");
  }

  function renderPasswordStage(content) {
    const sample = content.sample_password || "";
    dom.pwdSample.textContent = sample;
    dom.pwdContext.textContent = content.context || "";

    // Biçimsel özet bilgileri (cevap anahtarını vermeden)
    dom.pwdFacts.textContent = "";
    const facts = [
      `Uzunluk: ${sample.length} karakter`,
      /[A-ZÇĞİÖŞÜ]/.test(sample) ? "Büyük harf var" : "Büyük harf yok",
      /\d/.test(sample) ? "Rakam var" : "Rakam yok",
      /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(sample) ? "Özel sembol var" : "Özel sembol yok",
    ];
    facts.forEach((text) => {
      const chip = document.createElement("span");
      chip.className = "fact-chip";
      chip.textContent = text;
      dom.pwdFacts.appendChild(chip);
    });

    dom.stagePassword.classList.remove("hidden");
  }

  /* =========================================================================
     E-posta Bağlantısı Hover / Status Bar Efekti
     ========================================================================= */

  function revealEmailActualUrl() {
    if (!state.currentActualUrl) return;
    dom.emailActualUrl.textContent = state.currentActualUrl;
  }

  function hideEmailActualUrl() {
    if (state.linkPinned) return;
    dom.emailActualUrl.textContent = "Bağlantının üzerine gelin veya dokunun...";
  }

  /* =========================================================================
     Özellik 1 & 2 Yardımcıları: Hacklendiniz Overlay + Panik Modu Sayacı
     ========================================================================= */

  function showHackedOverlay() {
    if (!dom.hackedOverlay) return;
    hideHackedOverlay();
    dom.hackedOverlay.classList.remove("hidden");
    state.hackedTimeoutId = window.setTimeout(() => {
      hideHackedOverlay();
    }, HACKED_OVERLAY_MS);
  }

  function hideHackedOverlay() {
    if (state.hackedTimeoutId !== null) {
      window.clearTimeout(state.hackedTimeoutId);
      state.hackedTimeoutId = null;
    }
    if (dom.hackedOverlay) {
      dom.hackedOverlay.classList.add("hidden");
    }
  }

  function stopPanicTimer() {
    if (state.panicIntervalId !== null) {
      window.clearInterval(state.panicIntervalId);
      state.panicIntervalId = null;
    }
    if (dom.panicTimerBar) {
      dom.panicTimerBar.classList.remove("is-urgent");
    }
  }

  function updatePanicTimerUI() {
    if (!dom.panicTimerBar || !dom.panicTimerSeconds || !dom.panicTimerFill) return;
    const clamped = Math.max(0, state.panicRemaining);
    const pct = Math.round((clamped / PANIC_DURATION_SEC) * 100);
    dom.panicTimerSeconds.textContent = `${clamped} sn`;
    dom.panicTimerFill.style.width = `${pct}%`;
    dom.panicTimerBar.classList.toggle("is-urgent", clamped <= 5 && clamped > 0);
  }

  function startPanicTimer() {
    stopPanicTimer();
    if (!dom.panicTimerBar) return;

    state.panicRemaining = PANIC_DURATION_SEC;
    dom.panicTimerBar.classList.remove("hidden", "is-urgent");
    updatePanicTimerUI();

    state.panicIntervalId = window.setInterval(() => {
      state.panicRemaining -= 1;
      updatePanicTimerUI();

      if (state.panicRemaining <= 0) {
        stopPanicTimer();
        handlePanicTimeout();
      }
    }, 1000);
  }

  async function handlePanicTimeout() {
    const scenario = state.scenarios[state.currentIndex];
    if (!scenario || state.isAnswered || state.isChecking) return;

    state.isChecking = true;
    state.isAnswered = true;
    dom.btnChoiceSafe.disabled = true;
    dom.btnChoiceUnsafe.disabled = true;
    playAnswerFeedback(false);

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario_id: scenario.id,
          user_choice: false,
          timed_out: true,
        }),
      });
      if (!response.ok) {
        throw new Error("Açıklama alınamadı.");
      }
      const result = await response.json();

      dom.simFeedback.classList.remove("hidden", "is-correct", "is-wrong");
      dom.simFeedback.classList.add("is-wrong");

      dom.feedbackStatus.textContent = "Süre Doldu!";
      const correctLabel = result.correct_answer
        ? "Güvenli"
        : scenario.category === "password"
        ? "Zayıf Parola"
        : "Şüpheli / Oltalama";
      dom.feedbackVerdict.textContent = `Doğru Sonuç: ${correctLabel}`;
      dom.feedbackExplanation.textContent =
        `Süre Doldu! Saldırganlar düşünmenizi engellemek için tam da bu aciliyet hissini kullanır. ${result.explanation || ""}`;
      dom.feedbackClue.textContent = result.clue || "";

      const isLastQuestion = state.currentIndex >= state.scenarios.length - 1;
      dom.btnNextLabel.textContent = isLastQuestion
        ? "Parola Laboratuvarına Geç"
        : "Sonraki Soru";

      dom.simFeedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (error) {
      console.error("Süre aşımı kontrol hatası:", error);
    } finally {
      state.isChecking = false;
    }
  }

  /* =========================================================================
     Cevap Kontrolü (/api/check)
     ========================================================================= */

  async function submitChoice(userChoiceSafe) {
    const scenario = state.scenarios[state.currentIndex];
    if (!scenario || state.isAnswered || state.isChecking) return;

    // Karar verildiği anda Panik Modu sayacını durdur
    stopPanicTimer();

    state.isChecking = true;
    dom.btnChoiceSafe.disabled = true;
    dom.btnChoiceUnsafe.disabled = true;

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario_id: scenario.id,
          user_choice: userChoiceSafe,
        }),
      });

      if (!response.ok) {
        throw new Error("Cevap doğrulanamadı.");
      }

      const result = await response.json();
      state.isAnswered = true;
      playAnswerFeedback(Boolean(result.is_correct));

      if (result.is_correct && Object.prototype.hasOwnProperty.call(state.categoryScores, scenario.category)) {
        state.categoryScores[scenario.category] += 1;
      }

      // Doğru/Yanlış renkleri ve metinleri
      dom.simFeedback.classList.remove("hidden", "is-correct", "is-wrong");
      dom.simFeedback.classList.add(result.is_correct ? "is-correct" : "is-wrong");

      dom.feedbackStatus.textContent = result.is_correct
        ? "Doğru Tespit!"
        : "Dikkat: Yanlış Karar";

      const correctLabel = result.correct_answer
        ? "Güvenli"
        : scenario.category === "password"
        ? "Zayıf Parola"
        : "Şüpheli / Oltalama";
      dom.feedbackVerdict.textContent = `Doğru Sonuç: ${correctLabel}`;
      dom.feedbackExplanation.textContent = result.explanation || "";
      dom.feedbackClue.textContent = result.clue || "";

      const isLastQuestion = state.currentIndex >= state.scenarios.length - 1;
      dom.btnNextLabel.textContent = isLastQuestion
        ? "Parola Laboratuvarına Geç"
        : "Sonraki Soru";

      // Yalnızca tehlikeli (is_safe: false) senaryoya "Güvenli" denildiğinde overlay aç
      if (userChoiceSafe === true && result.correct_answer === false) {
        showHackedOverlay();
      } else {
        dom.simFeedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    } catch (error) {
      console.error(error);
      dom.btnChoiceSafe.disabled = false;
      dom.btnChoiceUnsafe.disabled = false;
    } finally {
      state.isChecking = false;
    }
  }

  let isFlipping = false;

  function handleNextStep() {
    if (!state.isAnswered || isFlipping) return;

    stopPanicTimer();
    hideHackedOverlay();

    if (state.currentIndex < state.scenarios.length - 1) {
      const card = dom.scenarioCard;
      const prefersReduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!card || prefersReduced) {
        state.currentIndex += 1;
        renderCurrentScenario();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      isFlipping = true;
      card.classList.remove("is-flipping-in");
      card.classList.add("is-flipping-out");

      window.setTimeout(() => {
        state.currentIndex += 1;
        renderCurrentScenario();
        card.classList.remove("is-flipping-out");
        card.classList.add("is-flipping-in");
        window.scrollTo({ top: 0, behavior: "smooth" });

        window.setTimeout(() => {
          card.classList.remove("is-flipping-in");
          isFlipping = false;
        }, 270);
      }, 170);
    } else {
      resetPasswordLab();
      showScreen(dom.screenPasswordLab);
    }
  }

  /* =========================================================================
     Ekran 3: Gerçek Zamanlı Parola Laboratuvarı (Entropi & Kırılma Süresi)
     ========================================================================= */

  function formatCrackDuration(seconds) {
    if (seconds < 1) return "1 saniyeden kısa";
    if (seconds < 60) return `${Math.round(seconds)} saniye`;
    if (seconds < 3600) return `${Math.round(seconds / 60)} dakika`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)} saat`;
    if (seconds < 86400 * 365) return `${Math.round(seconds / 86400)} gün`;
    const years = seconds / (86400 * 365);
    if (years < 1000) return `${Math.round(years)} yıl`;
    if (years < 1e6) return `${Math.round(years / 1000)} bin yıl`;
    if (years < 1e9) return `${Math.round(years / 1e6)} milyon yıl`;
    return "Milyarlarca yıl";
  }

  function analyzePasswordRealtime(password) {
    const lengthOk = password.length >= 12;
    const upperOk = /[A-ZÇĞİÖŞÜ]/.test(password);
    const lowerOk = /[a-zçğıöşü]/.test(password);
    const digitOk = /\d/.test(password);
    const symbolOk = /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(password);

    const lowerPassword = password.toLowerCase();
    const hasCommonPattern = COMMON_PATTERNS.some((pattern) =>
      lowerPassword.includes(pattern)
    );
    const patternOk = password.length > 0 && !hasCommonPattern;

    // Kriter listesini güncelle
    const ruleStates = {
      length: lengthOk,
      upper: upperOk,
      lower: lowerOk,
      digit: digitOk,
      symbol: symbolOk,
      pattern: patternOk,
    };

    dom.labChecklist.querySelectorAll("li[data-rule]").forEach((li) => {
      const ruleName = li.getAttribute("data-rule");
      li.classList.toggle("is-met", Boolean(ruleStates[ruleName]));
    });

    // Boş durum
    if (!password) {
      dom.labStrengthLabel.textContent = "Henüz girilmedi";
      dom.labStrengthLabel.className = "strength-label";
      dom.labStrengthFill.style.width = "0%";
      dom.labStrengthFill.className = "strength-fill";
      dom.labCrackTime.textContent = "—";
      renderLabTips(["Analizi görmek için yukarıya bir deneme parolası yaz."]);
      return;
    }

    // Basit entropi hesabı: H = L * log2(N)
    let charsetSize = 0;
    if (lowerOk) charsetSize += 26;
    if (upperOk) charsetSize += 26;
    if (digitOk) charsetSize += 10;
    if (symbolOk) charsetSize += 32;
    if (charsetSize === 0) charsetSize = 26;

    let entropyBits = password.length * Math.log2(charsetSize);
    if (hasCommonPattern) {
      entropyBits = Math.max(12, entropyBits * 0.45);
    }

    // Saniyede 10^10 (10 milyar) kaba kuvvet denemesi varsayımıyla tahmini kırılma süresi
    const estimatedGuesses = Math.pow(2, Math.min(entropyBits, 100)) / 2;
    const estimatedSeconds = estimatedGuesses / 1e10;
    dom.labCrackTime.textContent = formatCrackDuration(estimatedSeconds);

    // Güç seviyesi sınıflandırması (Zayıf / Orta / Güçlü)
    let levelClass = "level-weak";
    let levelText = "Zayıf";
    let fillPercent = 30;

    if (entropyBits >= 65 && lengthOk && !hasCommonPattern) {
      levelClass = "level-strong";
      levelText = "Güçlü";
      fillPercent = 100;
    } else if (entropyBits >= 42 && password.length >= 8 && !hasCommonPattern) {
      levelClass = "level-medium";
      levelText = "Orta";
      fillPercent = 65;
    }

    dom.labStrengthLabel.textContent = `${levelText} (${Math.round(entropyBits)} bit)`;
    dom.labStrengthLabel.className = `strength-label ${levelClass}`;
    dom.labStrengthFill.style.width = `${fillPercent}%`;
    dom.labStrengthFill.className = `strength-fill ${levelClass}`;

    // Anlık iyileştirme önerileri
    const tips = [];
    if (!lengthOk) {
      tips.push("En az 12 karakter kullan; ilgisiz 3 kelimeyi sembollerle birleştirmek en kolay güçlü yöntemdir.");
    }
    if (!upperOk) tips.push("En az bir büyük harf ekle.");
    if (!lowerOk) tips.push("En az bir küçük harf ekle.");
    if (!digitOk) tips.push("Doğum yılın dışında rastgele rakamlar ekle.");
    if (!symbolOk) tips.push("#, !, -, ? gibi özel semboller ekleyerek karakter havuzunu büyüt.");
    if (hasCommonPattern) {
      tips.push("Klavye sırası (qwerty, 1234) veya yaygın sözcük kalıplarını parolandan çıkar.");
    }
    if (tips.length === 0) {
      tips.push("Mükemmel! Uzunluğu ve karakter çeşitliliği sayesinde kaba kuvvet saldırılarına karşı çok güçlü.");
    }

    renderLabTips(tips);
  }

  function renderLabTips(tips) {
    dom.labFeedbackList.textContent = "";
    tips.forEach((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      dom.labFeedbackList.appendChild(li);
    });
  }

  function resetPasswordLab() {
    dom.labInput.value = "";
    dom.labInput.type = "text";
    dom.labToggleVisibility.textContent = "Gizle";
    analyzePasswordRealtime("");
  }

  /* =========================================================================
     Ekran 4: Testi Tamamlama (/api/complete) ve Sonuç Raporu
     ========================================================================= */

  function buildPersonalAdvice(categoryResults, score) {
    const emailPct = categoryResults.email ? categoryResults.email.percentage : 0;
    const webPct = categoryResults.website ? categoryResults.website.percentage : 0;
    const pwdPct = categoryResults.password ? categoryResults.password.percentage : 0;

    if (score >= 85 && emailPct >= 80 && webPct >= 75 && pwdPct >= 66) {
      return "Harika bir siber güvenlik refleksine sahipsin! Gönderici alan adlarını, gizli bağlantı hedeflerini ve parola kalıplarını başarıyla analiz ettin. Günlük hayatta tüm önemli hesaplarında iki adımlı doğrulamayı (2FA) açık tutmayı unutma.";
    }

    const weakest = [
      {
        pct: emailPct,
        advice:
          "Oltalama e-postalarında aciliyet baskısına kapılmadan önce gönderici alan adı uzantısını ve bağlantının gerçek hedef URL adresini mutlaka kontrol etmelisin.",
      },
      {
        pct: webPct,
        advice:
          "Web sitelerinde yalnızca HTTPS kilit simgesine güvenmemeli, alan adındaki harf oyunlarını (ör. '0' ile 'O' farkı) ve alt alan adı hilelerini dikkatle incelemelisin.",
      },
      {
        pct: pwdPct,
        advice:
          "Parolalarında doğum yılı veya klavye dizilimleri yerine en az 12 karakterli, her hesap için benzersiz ve özel sembollü parola cümleleri tercih etmelisin.",
      },
    ].sort((a, b) => a.pct - b.pct);

    return weakest[0].advice;
  }

  async function completeAndShowReport() {
    if (state.isCompleting) return;
    state.isCompleting = true;
    dom.btnFinishLab.disabled = true;

    try {
      const response = await fetch("/api/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_scores: state.categoryScores,
        }),
      });

      if (!response.ok) {
        throw new Error("Sonuç raporu hesaplanamadı.");
      }

      const data = await response.json();
      const results = data.category_results || {};

      if (dom.reportParticipantEyebrow) {
        dom.reportParticipantEyebrow.textContent = state.participantName
          ? `${state.participantName} · Farkındalık Raporun Hazır`
          : "Farkındalık Raporun Hazır";
      }
      dom.reportHeading.textContent = data.awareness_level || "Farkındalık Raporu";
      dom.reportSummaryLine.textContent = state.participantName
        ? `${state.participantName}, ${data.total_questions} senaryodan ${data.total_correct} tanesini doğru analiz ettin.`
        : `${data.total_questions} senaryodan ${data.total_correct} tanesini doğru analiz ettin.`;
      dom.reportScore.textContent = String(data.score ?? 0);

      // Kategori başarı çubukları
      if (results.email) {
        dom.reportEmailText.textContent = `${results.email.correct} / ${results.email.total} (%${results.email.percentage})`;
        dom.reportEmailBar.style.width = `${results.email.percentage}%`;
      }
      if (results.website) {
        dom.reportWebsiteText.textContent = `${results.website.correct} / ${results.website.total} (%${results.website.percentage})`;
        dom.reportWebsiteBar.style.width = `${results.website.percentage}%`;
      }
      if (results.password) {
        dom.reportPasswordText.textContent = `${results.password.correct} / ${results.password.total} (%${results.password.percentage})`;
        dom.reportPasswordBar.style.width = `${results.password.percentage}%`;
      }

      dom.reportAdvice.textContent = buildPersonalAdvice(results, data.score ?? 0);

      if (data.stats) {
        updateStatsDisplay(data.stats.total_participants, data.stats.average_score);
      }

      showScreen(dom.screenReport);
    } catch (error) {
      console.error("Rapor oluşturma hatası:", error);
    } finally {
      state.isCompleting = false;
      dom.btnFinishLab.disabled = false;
    }
  }

  /* =========================================================================
     Yeni Ziyaretçi (Başa Dön)
     ========================================================================= */

  function resetForNewVisitor() {
    stopPanicTimer();
    hideHackedOverlay();

    state.participantName = "";
    state.scenarios = [];
    state.currentIndex = 0;
    state.isChecking = false;
    state.isAnswered = false;
    state.isCompleting = false;
    state.linkPinned = false;
    state.currentActualUrl = "";
    state.categoryScores = { email: 0, website: 0, password: 0 };

    if (dom.participantNameInput) {
      dom.participantNameInput.value = "";
    }
    clearParticipantNameError();
    updateParticipantDisplay();

    if (dom.panicTimerBar) {
      dom.panicTimerBar.classList.add("hidden");
    }

    resetPasswordLab();
    showScreen(dom.screenWelcome);
    fetchStats();
  }

  /* =========================================================================
     Olay Dinleyicileri (Event Listeners)
     ========================================================================= */

  function bindEvents() {
    if (dom.welcomeForm) {
      dom.welcomeForm.addEventListener("submit", startSimulation);
    } else if (dom.btnStart) {
      dom.btnStart.addEventListener("click", startSimulation);
    }
    if (dom.participantNameInput) {
      dom.participantNameInput.addEventListener("input", () => {
        if (dom.participantNameInput.value.trim().length >= 2) {
          clearParticipantNameError();
        }
      });
    }
    dom.btnHeaderReset.addEventListener("click", resetForNewVisitor);
    dom.btnRestartVisitor.addEventListener("click", resetForNewVisitor);

    // İpucu aç/kapa
    dom.btnToggleClue.addEventListener("click", () => {
      const isHidden = dom.simClueBox.classList.toggle("hidden");
      dom.btnToggleClue.textContent = isHidden ? "İpucu Göster" : "İpucunu Gizle";
    });

    // Sesli geri bildirim aç/kapa
    if (dom.btnToggleSound) {
      dom.btnToggleSound.addEventListener("click", () => {
        state.soundEnabled = !state.soundEnabled;
        dom.btnToggleSound.textContent = state.soundEnabled ? "Ses: Açık" : "Ses: Kapalı";
        dom.btnToggleSound.setAttribute("aria-pressed", String(state.soundEnabled));
      });
    }

    // E-posta bağlantısı hover & dokunma ile gerçek URL önizleme
    dom.emailLinkBtn.addEventListener("mouseenter", revealEmailActualUrl);
    dom.emailLinkBtn.addEventListener("focus", revealEmailActualUrl);
    dom.emailLinkBtn.addEventListener("mouseleave", hideEmailActualUrl);
    dom.emailLinkBtn.addEventListener("blur", hideEmailActualUrl);
    dom.emailLinkBtn.addEventListener("click", () => {
      state.linkPinned = !state.linkPinned;
      if (state.linkPinned) {
        revealEmailActualUrl();
      } else {
        hideEmailActualUrl();
      }
    });

    // Güvenli / Şüpheli karar butonları
    dom.btnChoiceSafe.addEventListener("click", () => submitChoice(true));
    dom.btnChoiceUnsafe.addEventListener("click", () => submitChoice(false));
    dom.btnNext.addEventListener("click", handleNextStep);

    // Parola laboratuvarı gerçek zamanlı analiz
    dom.labInput.addEventListener("input", (event) => {
      analyzePasswordRealtime(event.target.value);
    });

    dom.labToggleVisibility.addEventListener("click", () => {
      const isText = dom.labInput.type === "text";
      dom.labInput.type = isText ? "password" : "text";
      dom.labToggleVisibility.textContent = isText ? "Göster" : "Gizle";
    });

    // Raporu tamamla
    dom.btnFinishLab.addEventListener("click", completeAndShowReport);

    // Hacklendiniz overlay kapatma butonu
    if (dom.btnCloseHackedOverlay) {
      dom.btnCloseHackedOverlay.addEventListener("click", () => {
        hideHackedOverlay();
        dom.simFeedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  }

  // Başlangıç
  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    fetchStats();
  });
})();
