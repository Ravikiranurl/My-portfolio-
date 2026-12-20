(function () {
  "use strict";

  const data = window.RAVI_PORTFOLIO;
  if (!data) return;

  /* ----------------------------------------------------------
   * State & DOM Helpers
   * ---------------------------------------------------------- */
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const appState = {
    activePillar: data.pillars[0].id,
    activeExpIndex: 0,
    expMode: "focus",
    activePreset: "assembly",
    activeMood: "amber",
    autoRotate: true,
    reduceMotion: prefersReduced,
    activeChapter: "hero"
  };

  let sceneApi = null;
  let toastTimer = 0;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(label || "Copied to clipboard");
      return true;
    } catch {
      showToast("Copy blocked — please copy manually");
      return false;
    }
  }

  /* ----------------------------------------------------------
   * Hydrate Static Profile, Credentials & Resume Dialog
   * ---------------------------------------------------------- */
  function hydrateHeroAndCredentials() {
    $("#heroName").textContent = data.profile.name;
    $("#heroRoleLine").textContent = data.profile.roleLine;
    $("#heroSummary").textContent = data.profile.summary;
    const availEl = $("#heroAvailability");
    if (availEl && data.profile.availability) {
      availEl.textContent = data.profile.availability;
    }
    $("#additionalDetailsText").textContent = data.profile.additionalDetails;

    // Certifications
    const certList = $("#certificationsList");
    certList.innerHTML = "";
    data.certifications.forEach((cert) => {
      const card = el("div", "cert-card");
      card.style.setProperty("--cert-accent", cert.accent);
      card.appendChild(el("span", "cert-code", cert.code));
      card.appendChild(el("h3", "cert-title", cert.title));
      card.appendChild(el("p", "cert-detail", cert.detail));
      certList.appendChild(card);
    });

    // Education
    const eduList = $("#educationList");
    eduList.innerHTML = "";
    data.education.forEach((edu) => {
      const item = el("div", "edu-item");
      item.appendChild(el("h3", "", edu.degree));
      item.appendChild(el("p", "", edu.institution));
      eduList.appendChild(item);
    });

    // Languages
    const langGrid = $("#languagesGrid");
    langGrid.innerHTML = "";
    data.languages.forEach((lang) => {
      const tile = el("div", "lang-tile");
      tile.appendChild(el("span", "lang-script", lang.script));
      tile.appendChild(el("span", "lang-name", lang.name));
      tile.appendChild(el("span", "lang-note", lang.note));
      langGrid.appendChild(tile);
    });

    // Resume Modal Body
    const body = $("#resumeDialogBody");
    body.innerHTML = "";

    const head = el("div", "resume-sheet-header");
    head.appendChild(el("strong", "", data.profile.roleLine));
    head.appendChild(
      el(
        "p",
        "mono",
        `${data.profile.location} · ${data.profile.phone} · ${data.profile.email} · ${data.profile.website}`
      )
    );
    head.appendChild(el("p", "", data.profile.summary));
    body.appendChild(head);

    // Core Skills in Resume
    const skillSec = el("div");
    skillSec.appendChild(el("h3", "resume-section-title", "Core Skills"));
    data.pillars.forEach((p) => {
      const row = el("p", "body-muted");
      row.innerHTML = "";
      const b = el("strong", "", `${p.title}: `);
      b.style.color = "#f8fafc";
      row.appendChild(b);
      row.appendChild(document.createTextNode(p.skills.join(", ")));
      row.style.marginBottom = "6px";
      skillSec.appendChild(row);
    });
    body.appendChild(skillSec);

    // Experience in Resume
    const expSec = el("div");
    expSec.appendChild(el("h3", "resume-section-title", "Experience"));
    data.experience.forEach((r) => {
      const entry = el("div", "resume-role-entry");
      const top = el("div", "resume-role-top");
      top.appendChild(el("span", "", `${r.role} – ${r.company}`));
      top.appendChild(el("span", "mono muted-caption", `${r.period} | ${r.location}`));
      entry.appendChild(top);
      const ul = el("ul");
      r.highlights.forEach((h) => ul.appendChild(el("li", "", h)));
      entry.appendChild(ul);
      expSec.appendChild(entry);
    });
    body.appendChild(expSec);

    // Education + Certs + Languages in Resume
    const bottomSec = el("div");
    bottomSec.appendChild(el("h3", "resume-section-title", "Education & Certifications"));
    data.education.forEach((e) => {
      const p = el("p", "body-muted", `${e.degree} — ${e.institution}`);
      p.style.marginBottom = "4px";
      bottomSec.appendChild(p);
    });
    const certsLine = el(
      "p",
      "body-muted",
      `Certifications: ${data.certifications.map((c) => `${c.title} (${c.detail})`).join(" • ")}`
    );
    certsLine.style.marginTop = "10px";
    bottomSec.appendChild(certsLine);
    const langsLine = el(
      "p",
      "body-muted",
      `Languages: ${data.languages.map((l) => l.name).join(", ")}`
    );
    langsLine.style.marginTop = "6px";
    bottomSec.appendChild(langsLine);
    body.appendChild(bottomSec);
  }

  /* ----------------------------------------------------------
   * Interactive Core Pillars Section
   * ---------------------------------------------------------- */
  function renderPillars() {
    const tabsWrap = $("#pillarTabs");
    const detailWrap = $("#pillarDetail");
    tabsWrap.innerHTML = "";

    data.pillars.forEach((pillar) => {
      const active = pillar.id === appState.activePillar;
      const btn = el("button", `pillar-tab${active ? " is-active" : ""}`);
      btn.type = "button";
      btn.role = "tab";
      btn.setAttribute("aria-selected", String(active));
      btn.style.setProperty("--tab-accent", pillar.accent);
      btn.appendChild(el("span", "pillar-tab-index", pillar.index));
      btn.appendChild(el("span", "pillar-tab-title", pillar.title));
      btn.addEventListener("click", () => selectPillar(pillar.id));
      tabsWrap.appendChild(btn);
    });

    const cur = data.pillars.find((p) => p.id === appState.activePillar) || data.pillars[0];
    detailWrap.innerHTML = "";

    const head = el("div", "pillar-detail-head");
    const badge = el("span", "pillar-badge", `${cur.index} · ${cur.shortTitle}`);
    badge.style.color = cur.accent;
    head.appendChild(badge);
    detailWrap.appendChild(head);

    detailWrap.appendChild(el("h3", "pillar-tagline", cur.tagline));
    detailWrap.appendChild(el("p", "pillar-desc", cur.description));

    const tags = el("div", "skill-tags");
    cur.skills.forEach((skill) => {
      tags.appendChild(el("span", "skill-tag", skill));
    });
    detailWrap.appendChild(tags);

    const foot = el("div", "pillar-foot");
    foot.appendChild(el("span", "mono muted-caption", `3D Subsystem: ${cur.shortTitle}`));
    const focusBtn = el("button", "control-chip is-active", "Inspect in 3D →");
    focusBtn.type = "button";
    focusBtn.addEventListener("click", () => {
      if (sceneApi) sceneApi.setPreset(cur.focusPreset);
      appState.activePreset = cur.focusPreset;
      updateStudioControlsUI();
      $("#inspector").scrollIntoView({ behavior: appState.reduceMotion ? "auto" : "smooth" });
    });
    foot.appendChild(focusBtn);
    detailWrap.appendChild(foot);
  }

  function selectPillar(id) {
    appState.activePillar = id;
    document.documentElement.style.setProperty(
      "--accent",
      (data.pillars.find((p) => p.id === id) || data.pillars[0]).accent
    );
    renderPillars();
    if (sceneApi) {
      sceneApi.setFocus(id);
    }
  }

  /* ----------------------------------------------------------
   * Interactive Experience Section
   * ---------------------------------------------------------- */
  function renderExperience() {
    const selector = $("#experienceSelector");
    const activeCard = $("#experienceActiveCard");
    const timeline = $("#experienceTimelineView");
    const focusView = $("#experienceFocusView");

    focusView.hidden = appState.expMode !== "focus";
    timeline.hidden = appState.expMode !== "all";
    $("#expModeFocus").classList.toggle("is-active", appState.expMode === "focus");
    $("#expModeFocus").setAttribute("aria-selected", String(appState.expMode === "focus"));
    $("#expModeAll").classList.toggle("is-active", appState.expMode === "all");
    $("#expModeAll").setAttribute("aria-selected", String(appState.expMode === "all"));

    selector.innerHTML = "";
    data.experience.forEach((role, idx) => {
      const active = idx === appState.activeExpIndex;
      const pill = el("button", `exp-pill${active ? " is-active" : ""}`);
      pill.type = "button";
      pill.role = "tab";
      pill.setAttribute("aria-selected", String(active));
      pill.style.setProperty("--exp-accent", role.accent);
      pill.appendChild(el("span", "exp-pill-num", role.index));
      pill.appendChild(el("span", "exp-pill-name", role.shortCompany || role.company));
      pill.addEventListener("click", () => selectExperience(idx));
      selector.appendChild(pill);
    });

    const cur = data.experience[appState.activeExpIndex] || data.experience[0];
    activeCard.innerHTML = "";

    const meta = el("div", "exp-meta-row");
    const period = el("span", "exp-period", cur.period);
    meta.appendChild(period);
    meta.appendChild(el("span", "exp-location", `// ${cur.location}`));
    activeCard.appendChild(meta);

    activeCard.appendChild(el("h3", "exp-role-title", cur.role));
    const companyEl = el("p", "exp-company", cur.company);
    companyEl.style.color = cur.accent;
    activeCard.appendChild(companyEl);

    const ul = el("ul", "exp-list");
    cur.highlights.forEach((h) => ul.appendChild(el("li", "", h)));
    activeCard.appendChild(ul);

    const navRow = el("div", "exp-nav-row");
    const prevBtn = el("button", "control-chip", "← Previous");
    prevBtn.type = "button";
    prevBtn.addEventListener("click", () =>
      selectExperience((appState.activeExpIndex - 1 + data.experience.length) % data.experience.length)
    );
    const counter = el("span", "mono muted-caption", `${cur.index} / 0${data.experience.length}`);
    const nextBtn = el("button", "control-chip", "Next Role →");
    nextBtn.type = "button";
    nextBtn.addEventListener("click", () =>
      selectExperience((appState.activeExpIndex + 1) % data.experience.length)
    );
    navRow.append(prevBtn, counter, nextBtn);
    activeCard.appendChild(navRow);

    // Full Timeline View
    if (!timeline.childElementCount) {
      data.experience.forEach((r, idx) => {
        const card = el("article", "glass-card timeline-item");
        card.style.borderLeft = `3px solid ${r.accent}`;
        const top = el("div", "timeline-item-head");
        const left = el("div");
        left.appendChild(el("h3", "", r.role));
        const comp = el("span", "muted", r.company);
        comp.style.fontSize = "0.88rem";
        left.appendChild(comp);
        top.appendChild(left);
        top.appendChild(el("span", "exp-period", `${r.period} · ${r.location}`));
        card.appendChild(top);

        const list = el("ul", "exp-list");
        r.highlights.forEach((h) => list.appendChild(el("li", "", h)));
        card.appendChild(list);

        card.addEventListener("click", () => {
          appState.expMode = "focus";
          selectExperience(idx);
        });
        card.style.cursor = "pointer";
        timeline.appendChild(card);
      });
    }
  }

  function selectExperience(idx) {
    appState.activeExpIndex = idx;
    renderExperience();
    if (sceneApi) sceneApi.setExperience(idx);
  }

  /* ----------------------------------------------------------
   * 3D Studio Controls Dock
   * ---------------------------------------------------------- */
  function renderStudioControls() {
    const presetWrap = $("#presetButtons");
    presetWrap.innerHTML = "";
    Object.entries(data.cameraPresets).forEach(([key, preset]) => {
      const btn = el("button", `control-chip${appState.activePreset === key ? " is-active" : ""}`, preset.label);
      btn.type = "button";
      btn.dataset.preset = key;
      btn.addEventListener("click", () => {
        appState.activePreset = key;
        if (sceneApi) sceneApi.setPreset(key);
        updateStudioControlsUI();
      });
      presetWrap.appendChild(btn);
    });

    const moodWrap = $("#moodButtons");
    moodWrap.innerHTML = "";
    Object.entries(data.lightingMoods).forEach(([key, mood]) => {
      const btn = el("button", `control-chip${appState.activeMood === key ? " is-active" : ""}`, mood.label);
      btn.type = "button";
      btn.dataset.mood = key;
      btn.addEventListener("click", () => {
        appState.activeMood = key;
        if (sceneApi) sceneApi.setMood(key);
        document.documentElement.style.setProperty("--accent", mood.accentHex);
        updateStudioControlsUI();
      });
      moodWrap.appendChild(btn);
    });

    const slider = $("#explodeSlider");
    const sliderVal = $("#explodeValue");
    slider.addEventListener("input", () => {
      const pct = Number(slider.value);
      sliderVal.textContent = `${pct}%`;
      if (sceneApi) sceneApi.setExplode(pct / 100);
    });

    const autoBtn = $("#autoRotateBtn");
    autoBtn.addEventListener("click", () => {
      appState.autoRotate = !appState.autoRotate;
      autoBtn.classList.toggle("is-active", appState.autoRotate);
      autoBtn.setAttribute("aria-pressed", String(appState.autoRotate));
      if (sceneApi) sceneApi.setAutoRotate(appState.autoRotate);
    });

    $("#resetCameraBtn").addEventListener("click", () => {
      appState.activePreset = "assembly";
      slider.value = "15";
      sliderVal.textContent = "15%";
      if (sceneApi) sceneApi.resetView();
      updateStudioControlsUI();
      showToast("Replaying galaxy zoom");
    });
  }

  function updateStudioControlsUI() {
    $$("#presetButtons .control-chip").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.preset === appState.activePreset);
    });
    $$("#moodButtons .control-chip").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.mood === appState.activeMood);
    });
  }

  /* ----------------------------------------------------------
   * Motion Toggle & Scroll Choreography
   * ---------------------------------------------------------- */
  function applyMotionPreference() {
    document.body.classList.toggle("reduce-motion", appState.reduceMotion);
    const btn = $("#motionToggleBtn");
    const label = $("#motionToggleLabel");
    if (btn) btn.setAttribute("aria-pressed", String(appState.reduceMotion));
    if (label) label.textContent = appState.reduceMotion ? "Motion Off" : "Motion On";
    if (sceneApi) sceneApi.setReduceMotion(appState.reduceMotion);
  }

  function setupScrollObservers() {
    const sections = $$("main .section");
    const dots = $$(".chapter-dot");
    const navLinks = $$(".main-nav a, .mobile-dock a");
    const header = $("#siteHeader");
    const progressBar = $("#scrollProgressBar");
    const canvas = $("#sceneCanvas");

    // Reveal animations
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.14 }
    );
    $$(".reveal").forEach((node) => revealObs.observe(node));

    // Chapter tracking for 3D camera choreography
    const chapterObs = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) best = entry;
          }
        }
        if (!best) return;
        const chapter = best.target.dataset.chapter;
        if (!chapter || chapter === appState.activeChapter) return;
        appState.activeChapter = chapter;

        dots.forEach((d) => d.classList.toggle("is-active", d.dataset.target === chapter));
        navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.nav === chapter));
        canvas.classList.toggle("free-orbit", chapter === "inspector");

        if (sceneApi) {
          sceneApi.setChapter(chapter);
          const cfg = data.cameraChapters[chapter];
          if (cfg && $("#explodeSlider")) {
            const pct = Math.round(cfg.explode * 100);
            $("#explodeSlider").value = String(pct);
            $("#explodeValue").textContent = `${pct}%`;
          }
        }
      },
      { threshold: [0.25, 0.45, 0.65] }
    );
    sections.forEach((sec) => chapterObs.observe(sec));

    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const target = document.getElementById(dot.dataset.target);
        if (target) target.scrollIntoView({ behavior: appState.reduceMotion ? "auto" : "smooth" });
      });
    });

    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY || 0;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        progressBar.style.width = `${Math.min(100, (y / max) * 100)}%`;
        header.classList.toggle("is-scrolled", y > 40);
      },
      { passive: true }
    );
  }

  /* ----------------------------------------------------------
   * Contact, Resume Dialog & Copy Actions
   * ---------------------------------------------------------- */
  function setupActionsAndDialog() {
    $("#motionToggleBtn").addEventListener("click", () => {
      appState.reduceMotion = !appState.reduceMotion;
      applyMotionPreference();
      showToast(appState.reduceMotion ? "Reduced motion enabled" : "Smooth motion enabled");
    });

    $("#heroCopyEmailBtn").addEventListener("click", () => {
      copyText(data.profile.email, "Email copied: " + data.profile.email);
    });

    $$("[data-copy-value]").forEach((btn) => {
      btn.addEventListener("click", () => {
        copyText(btn.dataset.copyValue, btn.dataset.copyLabel || "Copied");
      });
    });

    $("#expModeFocus").addEventListener("click", () => {
      appState.expMode = "focus";
      renderExperience();
    });
    $("#expModeAll").addEventListener("click", () => {
      appState.expMode = "all";
      renderExperience();
    });

    // Resume native <dialog>
    const dialog = $("#resumeDialog");
    const openDialog = () => {
      if (dialog && typeof dialog.showModal === "function") dialog.showModal();
    };
    const closeDialog = () => {
      if (dialog && typeof dialog.close === "function") dialog.close();
    };
    $("#openResumeBtn").addEventListener("click", openDialog);
    $("#footerResumeBtn").addEventListener("click", openDialog);
    $("#closeResumeBtn").addEventListener("click", closeDialog);
    $("#printResumeBtn").addEventListener("click", () => window.print());

    // Backdrop light-dismiss fallback for browsers lacking closedby
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) closeDialog();
    });

    // Quick Message Composer
    const form = $("#contactForm");
    const feedback = $("#formFeedback");

    function buildDraft() {
      const name = $("#senderName").value.trim() || "Hiring Team";
      const topic = $("#senderRole").value.trim() || "Role Opportunity in Bengaluru";
      const msg = $("#senderMessage").value.trim();
      const body = `${msg || "Hi Ravi, I saw your 3D portfolio and would like to connect regarding an opportunity."}\n\n— ${name}`;
      return { subject: topic, body };
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!$("#senderMessage").value.trim()) {
        feedback.textContent = "Please add a short message first.";
        $("#senderMessage").focus();
        return;
      }
      const { subject, body } = buildDraft();
      const mailto = `mailto:${data.profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailto;
      feedback.textContent = "Opening your email client with the draft…";
    });

    $("#copyDraftBtn").addEventListener("click", () => {
      const { subject, body } = buildDraft();
      const full = `To: ${data.profile.email}\nSubject: ${subject}\n\n${body}`;
      copyText(full, "Message draft copied");
      feedback.textContent = "Draft copied — ready to paste into email or WhatsApp.";
    });
  }

  /* ----------------------------------------------------------
   * Initialize 3D Engine (WebGL Three.js → Pure Canvas Fallback)
   * ---------------------------------------------------------- */
  function initScene() {
    const canvas = $("#sceneCanvas");
    const tooltip = $("#sceneTooltip");
    const tooltipText = $("#sceneTooltipText");
    const engineEl = $("#telemetryEngine");
    const fpsEl = $("#telemetryFps");
    const anglesEl = $("#telemetryAngles");

    const callbacks = {
      onHover(info) {
        if (!info) {
          tooltip.hidden = true;
          return;
        }
        tooltip.hidden = false;
        tooltipText.textContent = info.label;
        tooltip.style.left = `${info.x}px`;
        tooltip.style.top = `${info.y}px`;
      },
      onSelect(action) {
        if (action.type === "pillar") {
          selectPillar(action.id);
          showToast(`Focused: ${action.id.toUpperCase()} subsystem`);
        } else if (action.type === "experience") {
          appState.expMode = "focus";
          selectExperience(action.index);
          const role = data.experience[action.index];
          showToast(`Role ${role.index}: ${role.company}`);
        }
      },
      onTelemetry(info) {
        if (engineEl) engineEl.textContent = info.engine;
        if (fpsEl) fpsEl.textContent = `${info.fps} FPS`;
        if (anglesEl) anglesEl.textContent = info.angles;
      }
    };

    if (typeof window.createThreeScene === "function") {
      sceneApi = window.createThreeScene(canvas, data, callbacks);
    }
    if (!sceneApi && typeof window.createFallbackScene === "function") {
      sceneApi = window.createFallbackScene(canvas, data, callbacks);
    }
    if (sceneApi && engineEl) {
      engineEl.textContent = sceneApi.engineName;
      sceneApi.setReduceMotion(appState.reduceMotion);
      sceneApi.setChapter("hero");
    }
  }

  /* ----------------------------------------------------------
   * Boot
   * ---------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    hydrateHeroAndCredentials();
    renderPillars();
    renderExperience();
    renderStudioControls();
    setupActionsAndDialog();
    applyMotionPreference();
    initScene();
    setupScrollObservers();
  });
})();
