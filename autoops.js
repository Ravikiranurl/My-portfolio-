(function () {
  "use strict";

  const STAGES = [
    "Intake",
    "Inspection",
    "Insurance Approval",
    "Parts Wait",
    "In Repair",
    "Ready"
  ];

  const DEFAULT_JOBS = [
    {
      id: "JOB-2401",
      customer: "Demo Customer A",
      vehicle: "Maruti Swift Dzire · KA01MJ4021",
      type: "Body Shop",
      stage: "Insurance Approval",
      tech: "Bay 4 — Body Team",
      estimate: 18400,
      eta: "Tomorrow, 5:00 PM",
      escalated: false,
      summary: "Rear bumper dent repair, right quarter panel repaint & surveyor photo sign-off.",
      notes: ["Surveyor inspection uploaded; awaiting approval confirmation."]
    },
    {
      id: "JOB-2402",
      customer: "Demo Customer B",
      vehicle: "Hyundai Creta SX · KA03NB8821",
      type: "Periodic Service",
      stage: "In Repair",
      tech: "Bay 2 — Mechanical",
      estimate: 9250,
      eta: "Today, 6:00 PM",
      escalated: false,
      summary: "40,000 km periodic service, oil & air filter replacement, brake pad check.",
      notes: ["Brake pads at 45% — advised customer for next service cycle."]
    },
    {
      id: "JOB-2403",
      customer: "Demo Customer C",
      vehicle: "Tata Nexon EV · KA05ET1904",
      type: "Insurance Claim",
      stage: "Parts Wait",
      tech: "Bay 5 — EV Body",
      estimate: 26800,
      eta: "In 2 Days",
      escalated: true,
      summary: "Front-left fender replacement and headlamp bracket alignment under claim.",
      notes: ["Bracket backordered from depot; ETA update promised to customer at 4 PM."]
    },
    {
      id: "JOB-2404",
      customer: "Demo Customer D",
      vehicle: "Toyota Innova Crysta · KA04KR3318",
      type: "Periodic Service",
      stage: "Ready",
      tech: "Bay 1 — Express",
      estimate: 12400,
      eta: "Ready Now",
      escalated: false,
      summary: "Wheel alignment, coolant flush, AC cabin filter replacement & final road test.",
      notes: ["Quality check & exterior wash completed. Final invoice ready."]
    },
    {
      id: "JOB-2405",
      customer: "Demo Customer E",
      vehicle: "Honda Activa 6G · KA02HZ7120",
      type: "Periodic Service",
      stage: "Inspection",
      tech: "Bay 6 — Two-Wheeler",
      estimate: 2350,
      eta: "Today, 4:30 PM",
      escalated: false,
      summary: "Rear brake adjustment, CVT belt inspection, engine oil change.",
      notes: ["Awaiting customer confirmation on front tyre check."]
    },
    {
      id: "JOB-2406",
      customer: "Demo Customer F",
      vehicle: "Maruti Baleno · KA51AC5509",
      type: "Body Shop",
      stage: "Intake",
      tech: "Unassigned",
      estimate: 7800,
      eta: "In 2 Days",
      escalated: false,
      summary: "Left front door scratch touch-up and mirror cap replacement.",
      notes: ["Walk-around photos captured at intake."]
    }
  ];

  const DEFAULT_PROMPTS = [
    {
      id: "p-escalation",
      category: "Customer Care",
      title: "Calm Escalation Reply",
      desc: "Turn an upset delay or billing issue into a calm, reassuring message.",
      tip: "Paste the customer's exact complaint in the issue field so the AI acknowledges it specifically.",
      vars: {
        customer_name: "Arun",
        vehicle_or_item: "Tata Nexon EV",
        issue_summary: "delay in spare part arrival",
        new_eta: "Wednesday, 5:00 PM",
        language: "English"
      },
      template:
        "Act as a calm, dependable service advisor in Bengaluru. Write a polite, empathetic update to {{customer_name}} about their {{vehicle_or_item}} regarding {{issue_summary}}.\n\nRequirements:\n- Acknowledge the frustration without making excuses.\n- State the realistic revised timeline: {{new_eta}}.\n- Confirm one clear next action our team is taking now.\n- Keep it concise (under 90 words) and suitable for WhatsApp.\n- Write the reply in {{language}}."
    },
    {
      id: "p-handover",
      category: "Service & Retail",
      title: "Daily Shift Handover Summary",
      desc: "Convert messy floor notes into a structured handover the next team can act on immediately.",
      tip: "Dictate rough bullet notes at closing time and run this prompt before leaving.",
      vars: {
        shift_date: "Today Evening",
        team_name: "Service Floor & Body Shop",
        raw_notes: "3 cars ready, Baleno waiting for mirror cap, Creta bill pending UPI check, Bay 2 compressor noisy"
      },
      template:
        "Convert the rough shift notes below for {{team_name}} ({{shift_date}}) into a clean, scannable handover report.\n\nRaw notes:\n{{raw_notes}}\n\nFormat with these sections:\n1. Ready for Delivery / Billing\n2. Pending Approvals or Parts\n3. Urgent Escalations / Safety Checks\n4. First Action for Next Shift (Priority Order)\nKeep every line crisp and action-focused."
    },
    {
      id: "p-delay",
      category: "Customer Care",
      title: "Parts / Insurance Delay Explanation",
      desc: "Explain surveyor approvals or backordered parts clearly with zero jargon.",
      tip: "Always give a specific check-in time—even if the final delivery date is still pending.",
      vars: {
        customer_name: "Priya",
        vehicle_model: "Swift Dzire",
        reason: "insurance surveyor approval pending for quarter panel",
        next_update_time: "tomorrow at 11:00 AM",
        language: "English"
      },
      template:
        "Draft a transparent, respectful WhatsApp update to {{customer_name}} for their {{vehicle_model}} explaining that progress is paused due to: {{reason}}.\n\nInclude:\n- Plain-language explanation (no technical jargon).\n- Exact next update commitment: {{next_update_time}}.\n- Reassurance that our team is tracking it closely.\n- Language: {{language}}."
    },
    {
      id: "p-excel",
      category: "Reporting & Excel",
      title: "Excel Formula & Sheet Cleanup",
      desc: "Generate exact Excel formulas and clean messy tracking columns fast.",
      tip: "Mention the exact column letters (e.g., Col A = Job ID, Col D = Status) for copy-paste accuracy.",
      vars: {
        sheet_columns: "Col A: Job ID, Col B: Type, Col C: Stage, Col D: Amount (INR)",
        goal: "Sum total Amount only for rows where Stage is 'Ready' or 'In Repair'"
      },
      template:
        "I am tracking workshop/retail operations in Microsoft Excel with these columns:\n{{sheet_columns}}\n\nGoal: {{goal}}\n\nProvide:\n1. The exact copy-paste Excel formula (compatible with Excel 2019 / Microsoft 365).\n2. A 2-line plain explanation of how it works.\n3. One common error to watch for (e.g. extra spaces or text-formatted numbers)."
    },
    {
      id: "p-inventory",
      category: "Service & Retail",
      title: "Inventory Discrepancy Audit Checklist",
      desc: "Diagnose mismatches between physical shelf stock and billing logs systematically.",
      tip: "Run this before adjusting stock numbers so billing and returns are accounted for first.",
      vars: {
        item_name: "Synthetic Engine Oil 5W-30 (1L)",
        system_count: "24",
        physical_count: "21"
      },
      template:
        "We found a stock mismatch during retail/parts checking:\n- Item: {{item_name}}\n- System count: {{system_count}}\n- Physical count: {{physical_count}}\n\nCreate a structured 6-step reconciliation checklist covering pending invoices, returns, floor transfers, unlogged samples, and escalation notes—plus a 3-line summary note format for the manager log."
    },
    {
      id: "p-followup",
      category: "Customer Care",
      title: "Post-Service Follow-Up Note",
      desc: "Friendly check-in message 24–48 hours after delivery to boost repeat visits.",
      tip: "Keep it warm and ask a single easy-to-reply question.",
      vars: {
        customer_name: "Karthik",
        vehicle_or_product: "Hyundai Creta",
        language: "English"
      },
      template:
        "Write a short, warm post-service follow-up message (under 60 words) to {{customer_name}} 24 hours after picking up their {{vehicle_or_product}}. Ask if everything is running smoothly and invite them to reply directly if anything needs attention. Do not sound pushy. Language: {{language}}."
    },
    {
      id: "p-meeting",
      category: "Reporting & Excel",
      title: "Call / Meeting Action Extractor",
      desc: "Turn raw notes into an Owner / Action / Deadline table immediately.",
      tip: "Ideal after morning floor huddles or vendor follow-up calls.",
      vars: {
        meeting_topic: "Morning Workshop Bay Review",
        notes: "Suresh to finish Creta brake check by 3pm. Call parts vendor about Nexon bracket at 11am. Follow up with surveyor for Dzire claim."
      },
      template:
        "Extract clear action items from the notes below for '{{meeting_topic}}':\n{{notes}}\n\nOutput a compact markdown table with columns: Priority | Action Item | Owner | Deadline. Flag any unclear owners or missing deadlines separately."
    },
    {
      id: "p-it",
      category: "IT & Admin",
      title: "Floor IT Troubleshooting Triage",
      desc: "Calm step-by-step triage for billing PC, thermal printer, or Wi-Fi issues.",
      tip: "Share the exact error message shown on screen if one appears.",
      vars: {
        device_issue: "Billing counter printer offline / stuck queue",
        urgency: "High — customers waiting at checkout"
      },
      template:
        "Act as a practical IT support coordinator. Create a fast, safe 5-minute troubleshooting checklist for:\n- Issue: {{device_issue}}\n- Urgency: {{urgency}}\n\nOrder steps from quickest physical checks to software restarts, state when to escalate to vendor/IT admin, and add a 2-line log entry format for record-keeping."
    }
  ];

  const EST_PRESETS = {
    periodic: {
      customer: "Demo Customer — KA03NB8821",
      vehicle: "Hyundai Creta SX (40k Service)",
      deductible: 0,
      depreciation: 0,
      items: [
        { desc: "Synthetic Engine Oil (4.5L)", cat: "Parts", qty: 1, rate: 3400, gst: 18, ins: false },
        { desc: "Oil, Air & Cabin Filters", cat: "Parts", qty: 1, rate: 1950, gst: 18, ins: false },
        { desc: "Periodic Service Labor", cat: "Labor", qty: 1, rate: 2100, gst: 18, ins: false },
        { desc: "Wheel Alignment & Consumables", cat: "Consumables", qty: 1, rate: 850, gst: 18, ins: false }
      ]
    },
    body: {
      customer: "Demo Claim — KA01MJ4021",
      vehicle: "Maruti Swift Dzire (Rear Body Claim)",
      deductible: 1000,
      depreciation: 20,
      items: [
        { desc: "Rear Bumper Assembly", cat: "Parts", qty: 1, rate: 6200, gst: 28, ins: true },
        { desc: "Quarter Panel Denting & Painting", cat: "Body", qty: 1, rate: 8500, gst: 18, ins: true },
        { desc: "Fitting & Alignment Labor", cat: "Labor", qty: 1, rate: 2400, gst: 18, ins: true },
        { desc: "Polish & Clips / Consumables", cat: "Consumables", qty: 1, rate: 900, gst: 18, ins: false }
      ]
    },
    clear: {
      customer: "",
      vehicle: "",
      deductible: 0,
      depreciation: 0,
      items: [{ desc: "", cat: "Parts", qty: 1, rate: 0, gst: 18, ins: false }]
    }
  };

  /* ----------------------------------------------------------
   * Storage & State
   * ---------------------------------------------------------- */
  const STORAGE_KEYS = {
    jobs: "autoops_jobs_v1",
    prompts: "autoops_custom_prompts_v1",
    favs: "autoops_prompt_favs_v1"
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  const state = {
    jobs: loadJson(STORAGE_KEYS.jobs, DEFAULT_JOBS.map((j) => ({ ...j, notes: [...j.notes] }))),
    customPrompts: loadJson(STORAGE_KEYS.prompts, []),
    favs: new Set(loadJson(STORAGE_KEYS.favs, ["p-escalation", "p-handover"])),
    jobFilter: "all",
    jobSearch: "",
    jobView: "board",
    estItems: EST_PRESETS.body.items.map((x) => ({ ...x })),
    promptFilter: "all",
    promptSearch: "",
    activePromptId: DEFAULT_PROMPTS[0].id,
    promptValues: { ...DEFAULT_PROMPTS[0].vars }
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");

  let toastTimer = 0;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    toast(label || "Copied to clipboard");
  }

  function makeEl(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* ----------------------------------------------------------
   * Tab Switching (with URL hash deep-linking: #board / #estimator / #prompts)
   * ---------------------------------------------------------- */
  function activateTab(target, updateHash = false) {
    const valid = ["board", "estimator", "prompts"];
    const name = valid.includes(target) ? target : "board";
    $$(".tab-btn").forEach((b) => {
      const active = b.dataset.tab === name;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    $$(".tab-panel").forEach((panel) => {
      panel.hidden = panel.id !== `tab-${name}`;
    });
    if (updateHash) {
      history.replaceState(null, "", `#${name}`);
    }
  }

  $$(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab, true));
  });

  window.addEventListener("hashchange", () => {
    const h = window.location.hash.replace("#", "");
    if (h) activateTab(h, false);
  });

  /* ----------------------------------------------------------
   * TAB 1: Service Floor Kanban & Table
   * ---------------------------------------------------------- */
  function badgeClass(type) {
    if (type === "Body Shop") return "badge badge-body";
    if (type === "Insurance Claim") return "badge badge-insurance";
    return "badge badge-service";
  }

  function getFilteredJobs() {
    const q = state.jobSearch.trim().toLowerCase();
    return state.jobs.filter((j) => {
      if (state.jobFilter === "escalated" && !j.escalated) return false;
      if (state.jobFilter !== "all" && state.jobFilter !== "escalated" && j.type !== state.jobFilter) return false;
      if (!q) return true;
      return `${j.id} ${j.customer} ${j.vehicle} ${j.tech} ${j.summary}`.toLowerCase().includes(q);
    });
  }

  function updateKpis() {
    $("#kpiTotal").textContent = String(state.jobs.length);
    $("#kpiReady").textContent = String(state.jobs.filter((j) => j.stage === "Ready").length);
    $("#kpiInsurance").textContent = String(state.jobs.filter((j) => j.stage === "Insurance Approval").length);
    $("#kpiParts").textContent = String(state.jobs.filter((j) => j.stage === "Parts Wait").length);
    const totalVal = state.jobs.reduce((acc, j) => acc + (Number(j.estimate) || 0), 0);
    $("#kpiValue").textContent = inr(totalVal);
  }

  function moveJob(id, dir) {
    const job = state.jobs.find((j) => j.id === id);
    if (!job) return;
    const idx = STAGES.indexOf(job.stage);
    const next = idx + dir;
    if (next < 0 || next >= STAGES.length) return;
    job.stage = STAGES[next];
    if (job.stage === "Ready") job.eta = "Ready Now";
    saveJson(STORAGE_KEYS.jobs, state.jobs);
    renderJobs();
    toast(`${job.id} → ${job.stage}`);
  }

  function renderJobs() {
    updateKpis();
    const list = getFilteredJobs();
    const board = $("#kanbanBoard");
    const tableWrap = $("#jobTableWrap");
    board.hidden = state.jobView !== "board";
    tableWrap.hidden = state.jobView !== "list";

    // Board View
    board.innerHTML = "";
    STAGES.forEach((stage, sIdx) => {
      const colJobs = list.filter((j) => j.stage === stage);
      const col = makeEl("div", "kanban-col");
      const head = makeEl("div", "col-head");
      head.appendChild(makeEl("span", "col-title", stage));
      head.appendChild(makeEl("span", "col-count", String(colJobs.length)));
      col.appendChild(head);

      colJobs.forEach((job) => {
        const card = makeEl("article", `job-card${job.escalated ? " is-escalated" : ""}`);
        card.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          openJobDialog(job.id);
        });

        const top = makeEl("div", "job-top");
        top.appendChild(makeEl("span", "job-id", job.id));
        top.appendChild(makeEl("span", job.escalated ? "badge badge-escalated" : badgeClass(job.type), job.escalated ? "Escalated" : job.type));
        card.appendChild(top);

        card.appendChild(makeEl("div", "job-vehicle", job.vehicle));
        card.appendChild(makeEl("div", "job-desc", job.summary));

        const meta = makeEl("div", "job-meta-row");
        meta.appendChild(makeEl("span", "", job.eta));
        meta.appendChild(makeEl("span", "", inr(job.estimate)));
        card.appendChild(meta);

        const moveRow = makeEl("div", "job-move");
        const prev = makeEl("button", "mini-btn", "← Prev");
        prev.type = "button";
        prev.disabled = sIdx === 0;
        prev.addEventListener("click", () => moveJob(job.id, -1));
        const openBtn = makeEl("button", "mini-btn", "Update");
        openBtn.type = "button";
        openBtn.addEventListener("click", () => openJobDialog(job.id));
        const next = makeEl("button", "mini-btn", "Next →");
        next.type = "button";
        next.disabled = sIdx === STAGES.length - 1;
        next.addEventListener("click", () => moveJob(job.id, 1));
        moveRow.append(prev, openBtn, next);
        card.appendChild(moveRow);

        col.appendChild(card);
      });

      board.appendChild(col);
    });

    // Table View
    const tbody = $("#jobTableBody");
    tbody.innerHTML = "";
    list.forEach((job) => {
      const tr = document.createElement("tr");
      tr.appendChild(makeEl("td", "mono", job.id));
      const vtd = document.createElement("td");
      vtd.appendChild(makeEl("strong", "", job.vehicle));
      vtd.appendChild(makeEl("div", "job-desc", `${job.customer} · ${job.summary}`));
      tr.appendChild(vtd);
      tr.appendChild(makeEl("td", "", job.type));
      tr.appendChild(makeEl("td", "", job.stage));
      tr.appendChild(makeEl("td", "mono", job.eta));
      tr.appendChild(makeEl("td", "mono", inr(job.estimate)));
      const atd = document.createElement("td");
      const btn = makeEl("button", "btn btn-secondary btn-sm", "Open");
      btn.type = "button";
      btn.addEventListener("click", () => openJobDialog(job.id));
      atd.appendChild(btn);
      tr.appendChild(atd);
      tbody.appendChild(tr);
    });
  }

  /* ----------------------------------------------------------
   * Multi-Lingual Customer Update Generator (EN / KN / HI / TA)
   * ---------------------------------------------------------- */
  function buildCustomerMessage(job, tpl, lang) {
    const v = job.vehicle;
    const c = job.customer;
    const eta = job.eta;
    const est = inr(job.estimate);

    const templates = {
      English: {
        status: `Hello ${c}, quick update from our service team on your ${v} (${job.id}). Current stage: ${job.stage}. Expected delivery: ${eta}. Estimated total: ${est}. Please reply if you have any questions.`,
        delay: `Hello ${c}, thank you for your patience regarding your ${v} (${job.id}). Work is currently in "${job.stage}". Our revised realistic timeline is ${eta}. We are actively coordinating with the team and will update you on the next milestone.`,
        estimate: `Hello ${c}, the inspection estimate for your ${v} (${job.id}) is ready at approximately ${est}. This covers the planned work summary: ${job.summary}. Please confirm so we can proceed smoothly.`,
        ready: `Good news ${c}! Your ${v} (${job.id}) is READY for delivery after final inspection. Estimated payable total: ${est}. You may visit the service desk to collect your vehicle. Thank you!`
      },
      Kannada: {
        status: `ನಮಸ್ಕಾರ ${c}, ನಿಮ್ಮ ${v} (${job.id}) ವಾಹನದ ಸೇವಾ ಸ್ಥಿತಿ: ${job.stage}. ನಿರೀಕ್ಷಿತ ವಿತರಣಾ ಸಮಯ: ${eta}. ಅಂದಾಜು ಮೊತ್ತ: ${est}. ಯಾವುದೇ ಪ್ರಶ್ನೆಗಳಿದ್ದರೆ ದಯವಿಟ್ಟು ತಿಳಿಸಿ.`,
        delay: `ನಮಸ್ಕಾರ ${c}, ನಿಮ್ಮ ${v} (${job.id}) ಬಗ್ಗೆ ತಾಳ್ಮೆಗೆ ಧನ್ಯವಾದಗಳು. ಸದ್ಯ ಕೆಲಸ "${job.stage}" ಹಂತದಲ್ಲಿದೆ. ಹೊಸ ನಿರೀಕ್ಷಿತ ಸಮಯ: ${eta}. ನಮ್ಮ ತಂಡ ನಿರಂತರವಾಗಿ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡುತ್ತಿದೆ.`,
        estimate: `ನಮಸ್ಕಾರ ${c}, ನಿಮ್ಮ ${v} (${job.id}) ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಂಡಿದ್ದು ಅಂದಾಜು ಮೊತ್ತ ${est} ಆಗಿದೆ. ಕೆಲಸದ ವಿವರ: ${job.summary}. ದಯವಿಟ್ಟು ಮುಂದುವರೆಯಲು ಅನುಮೋದಿಸಿ.`,
        ready: `ಶುಭ ಸುದ್ದಿ ${c}! ನಿಮ್ಮ ${v} (${job.id}) ವಾಹನವು ವಿತರಣೆಗೆ ಸಿದ್ಧವಾಗಿದೆ. ಅಂದಾಜು ಮೊತ್ತ: ${est}. ದಯವಿಟ್ಟು ಸೇವಾ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ ಪಡೆದುಕೊಳ್ಳಿ. ಧನ್ಯವಾದಗಳು!`
      },
      Hindi: {
        status: `नमस्ते ${c}, आपकी ${v} (${job.id}) का सर्विस अपडेट: वर्तमान स्थिति "${job.stage}" है। संभावित डिलीवरी समय: ${eta}। अनुमानित राशि: ${est}। किसी भी प्रश्न के लिए कृपया संपर्क करें।`,
        delay: `नमस्ते ${c}, आपकी ${v} (${job.id}) के लिए धैर्य रखने हेतु धन्यवाद। कार्य अभी "${job.stage}" चरण में है। नया संभावित समय: ${eta} है। हमारी टीम इस पर लगातार काम कर रही है।`,
        estimate: `नमस्ते ${c}, आपकी ${v} (${job.id}) का अनुमानित खर्च ${est} तैयार है। कार्य विवरण: ${job.summary}। कृपया काम आगे बढ़ाने के लिए अपनी सहमति दें।`,
        ready: `अच्छी खबर ${c}! आपकी ${v} (${job.id}) फाइनल जांच के बाद डिलीवरी के लिए तैयार है। अनुमानित देय राशि: ${est}। कृपया सर्विस डेस्क से वाहन प्राप्त करें। धन्यवाद!`
      },
      Tamil: {
        status: `வணக்கம் ${c}, உங்கள் ${v} (${job.id}) சர்வீஸ் நிலை: "${job.stage}". எதிர்பார்க்கப்படும் விநியோக நேரம்: ${eta}. மதிப்பிடப்பட்ட தொகை: ${est}. கேள்விகள் இருந்தால் தயவுசெய்து தொடர்பு கொள்ளுங்கள்.`,
        delay: `வணக்கம் ${c}, உங்கள் ${v} (${job.id}) குறித்த பொறுமைக்கு நன்றி. பணி தற்போது "${job.stage}" நிலையில் உள்ளது. திருத்தப்பட்ட நேரம்: ${eta}. எங்கள் குழு தொடர்ந்து கண்காணித்து வருகிறது.`,
        estimate: `வணக்கம் ${c}, உங்கள் ${v} (${job.id}) பரிசோதனை மதிப்பீடு சுமார் ${est} ஆகும். பணி விவரம்: ${job.summary}. பணியைத் தொடர உங்கள் ஒப்புதலைத் தெரிவிக்கவும்.`,
        ready: `நல்ல செய்தி ${c}! உங்கள் ${v} (${job.id}) இறுதிப் பரிசோதனை முடிந்து விநியோகத்திற்கு தயாராக உள்ளது. மதிப்பிடப்பட்ட தொகை: ${est}. சர்வீஸ் மையத்தில் பெற்றுக்கொள்ளலாம். நன்றி!`
      }
    };

    return (templates[lang] && templates[lang][tpl]) || templates.English.status;
  }

  function openJobDialog(id) {
    const job = state.jobs.find((j) => j.id === id);
    if (!job) return;
    const dialog = $("#jobDialog");
    $("#jobDialogId").textContent = job.id;
    $("#jobDialogTitle").textContent = job.vehicle;

    const body = $("#jobDialogBody");
    body.innerHTML = "";

    // Edit Controls
    const grid = makeEl("div", "form-grid");
    grid.style.display = "grid";
    grid.style.gap = "12px";

    const stageField = makeEl("label", "field");
    stageField.appendChild(makeEl("span", "", "Workflow Stage"));
    const stageSel = document.createElement("select");
    STAGES.forEach((s) => {
      const opt = makeEl("option", "", s);
      opt.value = s;
      opt.selected = s === job.stage;
      stageSel.appendChild(opt);
    });
    stageSel.addEventListener("change", () => {
      job.stage = stageSel.value;
      saveJson(STORAGE_KEYS.jobs, state.jobs);
      renderJobs();
      updateMsg();
    });
    stageField.appendChild(stageSel);

    const etaField = makeEl("label", "field");
    etaField.appendChild(makeEl("span", "", "Promised ETA"));
    const etaInp = document.createElement("input");
    etaInp.type = "text";
    etaInp.value = job.eta;
    etaInp.addEventListener("input", () => {
      job.eta = etaInp.value;
      saveJson(STORAGE_KEYS.jobs, state.jobs);
      renderJobs();
      updateMsg();
    });
    etaField.appendChild(etaInp);

    const escField = makeEl("label", "field");
    escField.appendChild(makeEl("span", "", "Priority / Escalation"));
    const escBtn = makeEl("button", job.escalated ? "btn btn-danger btn-sm" : "btn btn-secondary btn-sm", job.escalated ? "Escalated — Click to Clear" : "Flag as Escalated");
    escBtn.type = "button";
    escBtn.addEventListener("click", () => {
      job.escalated = !job.escalated;
      escBtn.className = job.escalated ? "btn btn-danger btn-sm" : "btn btn-secondary btn-sm";
      escBtn.textContent = job.escalated ? "Escalated — Click to Clear" : "Flag as Escalated";
      saveJson(STORAGE_KEYS.jobs, state.jobs);
      renderJobs();
    });
    escField.appendChild(escBtn);

    const infoField = makeEl("div", "field");
    infoField.appendChild(makeEl("span", "", "Customer & Estimate"));
    infoField.appendChild(makeEl("strong", "mono", `${job.customer} · ${inr(job.estimate)}`));

    grid.append(stageField, etaField, escField, infoField);
    body.appendChild(grid);

    // Multi-Lingual Customer Update Generator
    const updWrap = makeEl("div", "card");
    updWrap.style.padding = "14px";
    updWrap.appendChild(makeEl("span", "kicker mono", "MULTI-LINGUAL CUSTOMER UPDATE"));

    const ctrlRow = makeEl("div", "form-grid");
    ctrlRow.style.display = "grid";
    ctrlRow.style.gap = "10px";
    ctrlRow.style.margin = "8px 0 10px";

    const tplSel = document.createElement("select");
    [["status", "Status Update"], ["delay", "Delay / Parts Wait (Calm)"], ["estimate", "Cost Estimate Ready"], ["ready", "Vehicle Ready"]].forEach(([v, l]) => {
      const o = makeEl("option", "", l);
      o.value = v;
      if (job.stage === "Ready" && v === "ready") o.selected = true;
      if (job.stage === "Parts Wait" && v === "delay") o.selected = true;
      tplSel.appendChild(o);
    });

    const langSel = document.createElement("select");
    ["English", "Kannada", "Hindi", "Tamil"].forEach((l) => {
      const o = makeEl("option", "", l);
      o.value = l;
      langSel.appendChild(o);
    });

    const f1 = makeEl("label", "field"); f1.appendChild(makeEl("span", "", "Message Template")); f1.appendChild(tplSel);
    const f2 = makeEl("label", "field"); f2.appendChild(makeEl("span", "", "Language")); f2.appendChild(langSel);
    ctrlRow.append(f1, f2);
    updWrap.appendChild(ctrlRow);

    const preview = makeEl("div", "msg-preview", "");
    updWrap.appendChild(preview);

    function updateMsg() {
      preview.textContent = buildCustomerMessage(job, tplSel.value, langSel.value);
    }
    tplSel.addEventListener("change", updateMsg);
    langSel.addEventListener("change", updateMsg);
    updateMsg();

    const mBtns = makeEl("div", "modal-actions");
    const copyMsgBtn = makeEl("button", "btn btn-primary btn-sm", "Copy Message");
    copyMsgBtn.type = "button";
    copyMsgBtn.addEventListener("click", () => copy(preview.textContent, `${langSel.value} update copied`));
    mBtns.appendChild(copyMsgBtn);
    updWrap.appendChild(mBtns);
    body.appendChild(updWrap);

    // Internal Workshop Notes
    const notesWrap = makeEl("div");
    notesWrap.appendChild(makeEl("span", "kicker mono", "WORKSHOP NOTES LOG"));
    const noteList = makeEl("div", "note-list");
    function renderNotes() {
      noteList.innerHTML = "";
      job.notes.forEach((n) => noteList.appendChild(makeEl("div", "note-item", n)));
    }
    renderNotes();
    notesWrap.appendChild(noteList);

    const addNoteRow = makeEl("div", "");
    addNoteRow.style.display = "flex";
    addNoteRow.style.gap = "8px";
    addNoteRow.style.marginTop = "8px";
    const noteInp = document.createElement("input");
    noteInp.type = "text";
    noteInp.placeholder = "Add timestamped floor note...";
    noteInp.style.flex = "1";
    noteInp.style.background = "#060a12";
    noteInp.style.border = "1px solid var(--border)";
    noteInp.style.borderRadius = "8px";
    noteInp.style.color = "var(--text)";
    noteInp.style.padding = "8px 10px";
    const addNoteBtn = makeEl("button", "btn btn-secondary btn-sm", "Add Note");
    addNoteBtn.type = "button";
    addNoteBtn.addEventListener("click", () => {
      if (!noteInp.value.trim()) return;
      const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      job.notes.unshift(`[${stamp}] ${noteInp.value.trim()}`);
      noteInp.value = "";
      saveJson(STORAGE_KEYS.jobs, state.jobs);
      renderNotes();
    });
    addNoteRow.append(noteInp, addNoteBtn);
    notesWrap.appendChild(addNoteRow);
    body.appendChild(notesWrap);

    // Delete row
    const footRow = makeEl("div", "modal-actions");
    const delBtn = makeEl("button", "btn btn-danger btn-sm", "Delete Job Card");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => {
      state.jobs = state.jobs.filter((j) => j.id !== job.id);
      saveJson(STORAGE_KEYS.jobs, state.jobs);
      renderJobs();
      dialog.close();
      toast(`Deleted ${job.id}`);
    });
    footRow.appendChild(delBtn);
    body.appendChild(footRow);

    dialog.showModal();
  }

  /* ----------------------------------------------------------
   * TAB 2: Cost & Insurance Split Estimator
   * ---------------------------------------------------------- */
  function calcEstimator() {
    const dep = Math.max(0, Math.min(100, Number($("#estDepreciation").value) || 0)) / 100;
    const deductible = Math.max(0, Number($("#estDeductible").value) || 0);

    let parts = 0, body = 0, labor = 0, consumables = 0, gstTotal = 0, insEligible = 0;

    state.estItems.forEach((it) => {
      const base = (Number(it.qty) || 0) * (Number(it.rate) || 0);
      const gst = base * ((Number(it.gst) || 0) / 100);
      const lineGross = base + gst;
      gstTotal += gst;

      if (it.cat === "Parts") parts += base;
      else if (it.cat === "Body") body += base;
      else if (it.cat === "Labor") labor += base;
      else consumables += base;

      if (it.ins) {
        insEligible += it.cat === "Parts" ? lineGross * (1 - dep) : lineGross;
      }
    });

    const gross = parts + body + labor + consumables + gstTotal;
    const insCover = Math.max(0, insEligible - deductible);
    const custPay = Math.max(0, gross - insCover);

    $("#sumVehicleTitle").textContent = $("#estVehicle").value.trim() || "Service Estimate";
    $("#sumParts").textContent = inr(parts);
    $("#sumBody").textContent = inr(body);
    $("#sumLabor").textContent = inr(labor);
    $("#sumConsumables").textContent = inr(consumables);
    $("#sumGst").textContent = inr(gstTotal);
    $("#sumGross").textContent = inr(gross);
    $("#sumIns").textContent = inr(insCover);
    $("#sumCustomer").textContent = inr(custPay);

    return { parts, body, labor, consumables, gstTotal, gross, insCover, custPay };
  }

  function renderEstLines() {
    const tbody = $("#estLinesBody");
    tbody.innerHTML = "";
    state.estItems.forEach((it, idx) => {
      const tr = document.createElement("tr");

      const dInp = document.createElement("input");
      dInp.type = "text"; dInp.value = it.desc; dInp.placeholder = "Part or work description";
      dInp.addEventListener("input", () => { it.desc = dInp.value; });

      const cSel = document.createElement("select");
      ["Parts", "Body", "Labor", "Consumables"].forEach((c) => {
        const o = makeEl("option", "", c); o.value = c; o.selected = it.cat === c; cSel.appendChild(o);
      });
      cSel.addEventListener("change", () => { it.cat = cSel.value; calcEstimator(); });

      const qInp = document.createElement("input");
      qInp.type = "number"; qInp.min = "0"; qInp.value = it.qty; qInp.style.width = "58px";
      qInp.addEventListener("input", () => { it.qty = Number(qInp.value) || 0; calcEstimator(); });

      const rInp = document.createElement("input");
      rInp.type = "number"; rInp.min = "0"; rInp.step = "50"; rInp.value = it.rate; rInp.style.width = "90px";
      rInp.addEventListener("input", () => { it.rate = Number(rInp.value) || 0; calcEstimator(); });

      const gSel = document.createElement("select");
      [0, 12, 18, 28].forEach((g) => {
        const o = makeEl("option", "", `${g}%`); o.value = String(g); o.selected = Number(it.gst) === g; gSel.appendChild(o);
      });
      gSel.addEventListener("change", () => { it.gst = Number(gSel.value) || 0; calcEstimator(); });

      const insCb = document.createElement("input");
      insCb.type = "checkbox"; insCb.checked = Boolean(it.ins);
      insCb.addEventListener("change", () => { it.ins = insCb.checked; calcEstimator(); });

      const rem = makeEl("button", "remove-row", "×");
      rem.type = "button"; rem.title = "Remove line";
      rem.addEventListener("click", () => {
        state.estItems.splice(idx, 1);
        renderEstLines();
      });

      [dInp, cSel, qInp, rInp, gSel, insCb, rem].forEach((ctrl) => {
        const td = document.createElement("td");
        td.appendChild(ctrl);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    calcEstimator();
  }

  /* ----------------------------------------------------------
   * TAB 3: AI Ops Prompt Workbench
   * ---------------------------------------------------------- */
  function allPrompts() {
    return [...state.customPrompts, ...DEFAULT_PROMPTS];
  }

  function extractVars(template) {
    const matches = template.match(/\{\{([a-zA-Z0-9_]+)\}\}/g) || [];
    return Array.from(new Set(matches.map((m) => m.slice(2, -2))));
  }

  function renderPrompts() {
    const listWrap = $("#promptList");
    const q = state.promptSearch.trim().toLowerCase();
    const list = allPrompts().filter((p) => {
      if (state.promptFilter === "favorites" && !state.favs.has(p.id)) return false;
      if (state.promptFilter !== "all" && state.promptFilter !== "favorites" && p.category !== state.promptFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.desc} ${p.category} ${p.template}`.toLowerCase().includes(q);
    });

    listWrap.innerHTML = "";
    list.forEach((p) => {
      const btn = makeEl("button", `prompt-item${p.id === state.activePromptId ? " is-active" : ""}`);
      btn.type = "button";
      const top = makeEl("div", "prompt-item-top");
      top.appendChild(makeEl("span", "prompt-cat", p.category));
      top.appendChild(makeEl("span", "", state.favs.has(p.id) ? "★" : "☆"));
      btn.appendChild(top);
      btn.appendChild(makeEl("strong", "", p.title));
      btn.appendChild(makeEl("p", "", p.desc));
      btn.addEventListener("click", () => {
        state.activePromptId = p.id;
        state.promptValues = { ...(p.vars || {}) };
        renderPrompts();
      });
      listWrap.appendChild(btn);
    });

    const cur = allPrompts().find((p) => p.id === state.activePromptId) || list[0] || DEFAULT_PROMPTS[0];
    const builder = $("#promptBuilder");
    builder.innerHTML = "";

    const head = makeEl("div", "card-head-row");
    const hLeft = makeEl("div");
    hLeft.appendChild(makeEl("span", "kicker mono", cur.category));
    hLeft.appendChild(makeEl("h2", "", cur.title));
    head.appendChild(hLeft);

    const favBtn = makeEl("button", "btn btn-ghost btn-sm", state.favs.has(cur.id) ? "★ Saved" : "☆ Save");
    favBtn.type = "button";
    favBtn.addEventListener("click", () => {
      if (state.favs.has(cur.id)) state.favs.delete(cur.id);
      else state.favs.add(cur.id);
      saveJson(STORAGE_KEYS.favs, Array.from(state.favs));
      renderPrompts();
    });
    head.appendChild(favBtn);
    builder.appendChild(head);

    builder.appendChild(makeEl("p", "lead", cur.desc));

    const varNames = extractVars(cur.template);
    const outBox = makeEl("div", "prompt-output", "");

    function refreshOutput() {
      let text = cur.template;
      varNames.forEach((k) => {
        const val = state.promptValues[k] || `[${k.replace(/_/g, " ")}]`;
        text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), val);
      });
      outBox.textContent = text;
    }

    if (varNames.length) {
      const varsGrid = makeEl("div", "prompt-vars");
      varNames.forEach((k) => {
        const lbl = makeEl("label", "field");
        lbl.appendChild(makeEl("span", "", k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())));
        if (k === "language") {
          const sel = document.createElement("select");
          ["English", "Kannada", "Hindi", "Tamil"].forEach((l) => {
            const o = makeEl("option", "", l); o.value = l; o.selected = (state.promptValues[k] || "English") === l; sel.appendChild(o);
          });
          sel.addEventListener("change", () => { state.promptValues[k] = sel.value; refreshOutput(); });
          lbl.appendChild(sel);
        } else {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.value = state.promptValues[k] || "";
          inp.addEventListener("input", () => { state.promptValues[k] = inp.value; refreshOutput(); });
          lbl.appendChild(inp);
        }
        varsGrid.appendChild(lbl);
      });
      builder.appendChild(varsGrid);
    }

    builder.appendChild(makeEl("span", "kicker mono", "READY-TO-PASTE PROMPT"));
    refreshOutput();
    builder.appendChild(outBox);

    const actions = makeEl("div", "modal-actions");
    actions.style.marginTop = "12px";
    const copyPromptBtn = makeEl("button", "btn btn-primary", "Copy Prompt");
    copyPromptBtn.type = "button";
    copyPromptBtn.addEventListener("click", () => copy(outBox.textContent, "Prompt copied — ready for AI"));
    actions.appendChild(copyPromptBtn);
    builder.appendChild(actions);

    if (cur.tip) {
      builder.appendChild(makeEl("p", "prompt-tip", `Pro tip: ${cur.tip}`));
    }
  }

  /* ----------------------------------------------------------
   * Global Event Bindings
   * ---------------------------------------------------------- */
  function bindEvents() {
    $("#jobSearch").addEventListener("input", (e) => { state.jobSearch = e.target.value; renderJobs(); });
    $$("#typeFilters .filter-chip").forEach((c) => c.addEventListener("click", () => {
      state.jobFilter = c.dataset.filter;
      $$("#typeFilters .filter-chip").forEach((x) => x.classList.toggle("is-active", x === c));
      renderJobs();
    }));
    $$(".view-btn").forEach((v) => v.addEventListener("click", () => {
      state.jobView = v.dataset.view;
      $$(".view-btn").forEach((x) => x.classList.toggle("is-active", x === v));
      renderJobs();
    }));

    $("#exportCsvBtn").addEventListener("click", () => {
      const rows = [["Job ID", "Customer", "Vehicle", "Type", "Stage", "Technician", "ETA", "Estimate INR", "Escalated"]];
      state.jobs.forEach((j) => rows.push([j.id, j.customer, j.vehicle, j.type, j.stage, j.tech, j.eta, j.estimate, j.escalated ? "Yes" : "No"]));
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "autoops-service-floor.csv";
      a.click(); URL.revokeObjectURL(url);
      toast("CSV exported");
    });

    $("#resetDemoBtn").addEventListener("click", () => {
      state.jobs = DEFAULT_JOBS.map((j) => ({ ...j, notes: [...j.notes] }));
      saveJson(STORAGE_KEYS.jobs, state.jobs);
      renderJobs();
      toast("Demo board reset");
    });

    // Dialogs
    const jobDlg = $("#jobDialog");
    $("#closeJobDialog").addEventListener("click", () => jobDlg.close());
    jobDlg.addEventListener("click", (e) => { if (e.target === jobDlg) jobDlg.close(); });

    const createDlg = $("#createJobDialog");
    $("#newJobBtn").addEventListener("click", () => createDlg.showModal());
    $("#closeCreateJob").addEventListener("click", () => createDlg.close());
    $("#cancelCreateJob").addEventListener("click", () => createDlg.close());
    createDlg.addEventListener("click", (e) => { if (e.target === createDlg) createDlg.close(); });

    $("#createJobForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const nextNum = 2407 + state.jobs.length;
      state.jobs.unshift({
        id: `JOB-${nextNum}`,
        customer: String(fd.get("customer")).trim(),
        vehicle: String(fd.get("vehicle")).trim(),
        type: String(fd.get("type")),
        stage: "Intake",
        tech: String(fd.get("tech")).trim() || "Unassigned",
        estimate: Number(fd.get("estimate")) || 0,
        eta: String(fd.get("eta")).trim(),
        escalated: false,
        summary: String(fd.get("summary")).trim(),
        notes: ["Created at intake."]
      });
      saveJson(STORAGE_KEYS.jobs, state.jobs);
      e.target.reset();
      createDlg.close();
      renderJobs();
      toast(`Created JOB-${nextNum}`);
    });

    // Estimator controls
    $("#addLineBtn").addEventListener("click", () => {
      state.estItems.push({ desc: "", cat: "Parts", qty: 1, rate: 0, gst: 18, ins: false });
      renderEstLines();
    });
    $("#estDeductible").addEventListener("input", calcEstimator);
    $("#estDepreciation").addEventListener("input", calcEstimator);
    $("#estVehicle").addEventListener("input", calcEstimator);

    $$("[data-preset]").forEach((btn) => btn.addEventListener("click", () => {
      const p = EST_PRESETS[btn.dataset.preset];
      if (!p) return;
      $("#estCustomer").value = p.customer;
      $("#estVehicle").value = p.vehicle;
      $("#estDeductible").value = p.deductible;
      $("#estDepreciation").value = p.depreciation;
      state.estItems = p.items.map((x) => ({ ...x }));
      renderEstLines();
      toast(`Loaded ${btn.dataset.preset} preset`);
    }));

    $("#copyQuoteBtn").addEventListener("click", () => {
      const s = calcEstimator();
      const quote = `Service Estimate — ${$("#estVehicle").value || "Vehicle"}\nRef: ${$("#estCustomer").value || "Customer"}\n\nParts: ${inr(s.parts)}\nBody / Paint: ${inr(s.body)}\nLabor: ${inr(s.labor)}\nConsumables: ${inr(s.consumables)}\nGST Total: ${inr(s.gstTotal)}\n-----------------------\nGross Estimate: ${inr(s.gross)}\nEst. Insurance Share: ${inr(s.insCover)}\nEst. Customer Payable: ${inr(s.custPay)}\n\n*Illustrative estimate subject to final surveyor/workshop inspection.`;
      copy(quote, "Customer quote copied");
    });

    $("#printQuoteBtn").addEventListener("click", () => window.print());

    // Prompts controls
    $("#promptSearch").addEventListener("input", (e) => { state.promptSearch = e.target.value; renderPrompts(); });
    $$("#promptCats .filter-chip").forEach((c) => c.addEventListener("click", () => {
      state.promptFilter = c.dataset.pcat;
      $$("#promptCats .filter-chip").forEach((x) => x.classList.toggle("is-active", x === c));
      renderPrompts();
    }));

    const cpDlg = $("#customPromptDialog");
    $("#newCustomPromptBtn").addEventListener("click", () => cpDlg.showModal());
    $("#closeCustomPrompt").addEventListener("click", () => cpDlg.close());
    $("#cancelCustomPrompt").addEventListener("click", () => cpDlg.close());
    cpDlg.addEventListener("click", (e) => { if (e.target === cpDlg) cpDlg.close(); });

    $("#customPromptForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const id = "custom-" + Date.now();
      const np = {
        id,
        category: String(fd.get("category")),
        title: String(fd.get("title")).trim(),
        desc: String(fd.get("desc")).trim(),
        template: String(fd.get("template")).trim(),
        vars: {},
        tip: "Custom prompt saved locally in your browser."
      };
      state.customPrompts.unshift(np);
      saveJson(STORAGE_KEYS.prompts, state.customPrompts);
      state.activePromptId = id;
      state.promptValues = {};
      e.target.reset();
      cpDlg.close();
      renderPrompts();
      toast("Custom prompt saved");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    renderJobs();
    renderEstLines();
    renderPrompts();
    const initialHash = window.location.hash.replace("#", "");
    if (initialHash) activateTab(initialHash, false);
  });
})();
