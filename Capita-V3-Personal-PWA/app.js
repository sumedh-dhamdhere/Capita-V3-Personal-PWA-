/* =========================================================
   CAPITA — Main Application Logic
   Handles user interactions and app flow
   ========================================================= */

const App = {
  currentView: "dashboard",

  init() {
    this.setupTheme();
    this.setupHomeLogo();
    this.setupTopbarTools();
    this.setupInteractions();
    this.setupNavigation();
    this.setupForm();
    this.setupTransactions();
    this.setupTransactionTransfer();
    this.setupAnalytics();
    this.setupCollapsibles();
    this.setupCurrencyCalculator();
    this.setupSettings();
    this.setupTxSheet();
    this.setupPWA();
    document.body.dataset.view = this.currentView;
    UI.updateAll();
    if (!Data.storageAvailable) {
      UI.showNotification("Browser storage is unavailable. Export a backup before closing this tab.", "error", { duration: 8000 });
    }
  },

  scrollToTop(smooth = true) {
    const behavior = smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto";
    window.scrollTo({ top: 0, behavior });
    document.querySelector(".main-content")?.scrollTo({ top: 0, behavior });
  },

  // The logo takes you to the dashboard (it used to reload the whole page).
  setupHomeLogo() {
    const goHome = () => {
      if (this.currentView !== "dashboard") {
        document.querySelector('.nav-link[data-view="dashboard"]')?.click();
      } else {
        this.scrollToTop();
      }
    };
    document.getElementById("logoHome")?.addEventListener("click", goHome);
    document.getElementById("topbarHome")?.addEventListener("click", goHome);
  },

  setupTheme() {
    document.documentElement.setAttribute("data-theme", "dark");
  },

  setupInteractions() {
    // Premium cursor: subtle ring + dot that follows the pointer.
    const dot = document.querySelector(".cursor-dot");
    const ring = document.querySelector(".cursor-ring");
    if (dot && ring && window.matchMedia("(pointer:fine)").matches) {
      let mouseX = -100, mouseY = -100;
      let ringX = mouseX, ringY = mouseY;

      const moveCursor = (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.left = mouseX + "px";
        dot.style.top = mouseY + "px";
        document.body.classList.add("cursor-ready");
      };
      const animateRing = () => {
        ringX += (mouseX - ringX) * 0.18;
        ringY += (mouseY - ringY) * 0.18;
        ring.style.left = ringX + "px";
        ring.style.top = ringY + "px";
        requestAnimationFrame(animateRing);
      };
      document.addEventListener("mousemove", moveCursor);
      animateRing();

      document.addEventListener("mouseover", (e) => {
        if (e.target.closest("button, input, select, a, .card")) {
          document.body.classList.add("cursor-hover");
        }
      });
      document.addEventListener("mouseout", (e) => {
        if (e.target.closest("button, input, select, a, .card")) {
          document.body.classList.remove("cursor-hover");
        }
      });
    }

    // Ripple feedback for clickable controls.
    document.addEventListener("click", (e) => {
      const target = e.target.closest("button, .btn");
      if (!target || target.disabled) return;
      const rect = target.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.left = (e.clientX - rect.left) + "px";
      ripple.style.top = (e.clientY - rect.top) + "px";
      target.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  },

  setupNavigation() {
    const navLinks = document.querySelectorAll(".nav-link");
    const views = document.querySelectorAll(".view");
    let isTransitioning = false;
    const compact = window.matchMedia("(max-width: 820px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const markActive = (viewName) => {
      navLinks.forEach(l => {
        const on = l.dataset.view === viewName;
        l.classList.toggle("active", on);
        if (on) l.setAttribute("aria-current", "page"); else l.removeAttribute("aria-current");
      });
      document.body.dataset.view = viewName;
    };

    navLinks.forEach(link => {
      link.addEventListener("click", () => {
        const viewName = link.dataset.view;
        if (isTransitioning) return;
        // Tapping the current tab scrolls back to the top.
        if (viewName === this.currentView) { this.scrollToTop(); return; }

        const currentView = document.getElementById(this.currentView + "View");
        const nextView = document.getElementById(viewName + "View");
        if (!nextView) return;

        // Phones and reduced-motion: swap views at once with a short fade, so the page never
        // shows two views stacked during a slide, and start the new view at the top.
        if (compact.matches || reduced.matches) {
          views.forEach(v => v.classList.remove("active", "view-fade", "slide-in-left", "slide-in-right", "slide-out-left", "slide-out-right"));
          nextView.classList.add("active", "view-fade");
          setTimeout(() => nextView.classList.remove("view-fade"), 220);
          this.currentView = viewName;
          markActive(viewName);
          this.scrollToTop(false);
          if (viewName === "analytics") UI.updateAnalytics();
          else if (viewName === "dashboard") UI.updateAll();
          return;
        }

        isTransitioning = true;

        // Update nav immediately.
        markActive(viewName);

        // Slide the current dashboard out, then slide the selected view in.
        const direction = [...views].indexOf(nextView) > [...views].indexOf(currentView) ? "left" : "right";
        views.forEach(v => {
          v.classList.remove("slide-in-left", "slide-in-right", "slide-out-left", "slide-out-right");
        });

        currentView.classList.add("active", `slide-out-${direction}`);
        nextView.classList.add("active", `slide-in-${direction}`);

        setTimeout(() => {
          currentView.classList.remove("active", `slide-out-${direction}`);
          nextView.classList.remove(`slide-in-${direction}`);
          this.currentView = viewName;
          isTransitioning = false;
          this.scrollToTop(false);

          if (viewName === "analytics") {
            UI.updateAnalytics();
          } else if (viewName === "dashboard") {
            UI.updateAll();
          }
        }, 450);
      });
    });
  },

  setupForm() {
    const quickDate = document.getElementById("quickDate");
    if (quickDate) quickDate.value = new Date().toISOString().split("T")[0];
    const form = document.getElementById("quickForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const desc = document.getElementById("quickDesc").value.trim();
      const amount = parseFloat(document.getElementById("quickAmount").value);
      const category = document.getElementById("quickCategory").value;
      const type = document.getElementById("quickType").value;
      const date = document.getElementById("quickDate").value || new Date().toISOString().split("T")[0];

      if (!desc || !amount || amount <= 0) {
        UI.showNotification("Add a description and an amount above 0.", "error");
        return;
      }

      Data.add(desc, amount, category, type, date);
      UI.updateAll();
      UI.showNotification("Transaction added", "success");

      form.reset();
    });

    // Chart mode buttons
    const chartModes = document.getElementById("chartModes");
    chartModes.addEventListener("click", (e) => {
      const btn = e.target.closest(".chart-mode-btn");
      if (!btn) return;

      chartModes.querySelectorAll(".chart-mode-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const mode = btn.dataset.mode;
      UI.renderChart(mode);
    });
  },

  setupTransactions() {
    const searchInput = document.getElementById("txSearch");
    const dateFrom = document.getElementById("txDateFrom");
    const dateTo = document.getElementById("txDateTo");
    const filterBtns = document.querySelectorAll(".filter-btn");

    this.getFilteredTx = () => Data.filter({
      search: searchInput.value,
      dateFrom: dateFrom.value,
      dateTo: dateTo.value,
      type: this.currentFilterType,
    });
    const updateFiltered = () => UI.renderTable(this.getFilteredTx());

    searchInput.addEventListener("input", updateFiltered);
    dateFrom.addEventListener("change", updateFiltered);
    dateTo.addEventListener("change", updateFiltered);

    filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        filterBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.currentFilterType = btn.dataset.filter === "all" ? null : btn.dataset.filter;
        updateFiltered();
      });
    });

    this.currentFilterType = null;
  },

  setupTransactionTransfer() {
    const download = (content, filename, type) => {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 800);
    };

    const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");

    document.getElementById("downloadTransactionsJson")?.addEventListener("click", () => {
      download(Data.export(), `capita-transactions-${stamp()}.json`, "application/json");
      UI.showNotification("Transactions downloaded as JSON", "success");
    });

    document.getElementById("downloadTransactionsXls")?.addEventListener("click", () => {
      download(Data.exportXLS(), `capita-transactions-${stamp()}.xls`, "application/vnd.ms-excel");
      UI.showNotification("Transactions downloaded as XLS", "success");
    });

    document.getElementById("downloadTransactionsPdf")?.addEventListener("click", () => {
      download(Data.exportPDF(), `capita-transactions-${stamp()}.pdf`, "application/pdf");
      UI.showNotification("Transactions downloaded as PDF", "success");
    });

    document.getElementById("downloadTransactionsCsv")?.addEventListener("click", () => {
      download(Data.exportCSV(), `capita-transactions-${stamp()}.csv`, "text/csv;charset=utf-8");
      UI.showNotification("Transactions downloaded as CSV", "success");
    });

    const input = document.getElementById("transactionUploadFile");
    const choose = document.getElementById("uploadTransactionsBtn");
    const name = document.getElementById("transactionUploadName");
    choose?.addEventListener("click", () => input?.click());
    input?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      name.textContent = `Selected: ${file.name}`;
      try {
        const lower = file.name.toLowerCase();
        let imported = false;
        if (lower.endsWith(".csv")) {
          imported = Data.importCSV(await file.text());
        } else if (lower.endsWith(".xls")) {
          imported = Data.importXLS(await file.text());
        } else if (lower.endsWith(".pdf")) {
          imported = Data.importPDF(await file.arrayBuffer());
        } else {
          imported = Data.import(await file.text());
        }
        if (!imported) throw new Error(lower.endsWith(".pdf") ? "Only Capita-generated transaction PDFs can be imported." : "The file format or transaction rows are invalid.");
        UI.updateAll();
        this.addNotification(`Imported ${file.name}`);
        UI.showNotification(`${file.name} uploaded successfully`, "success");
      } catch (err) {
        UI.showNotification(err.message || "Unable to upload transactions", "error");
      } finally {
        input.value = "";
      }
    });
  },

  addNotification(message) {
    const current = JSON.parse(sessionStorage.getItem("capita_notifications") || "[]");
    current.unshift({ message, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
    sessionStorage.setItem("capita_notifications", JSON.stringify(current.slice(0, 8)));
    this.renderNotificationPanel();
  },

  renderNotificationPanel() {
    const list = document.getElementById("notificationList");
    const badge = document.getElementById("notificationBadge");
    if (!list) return;
    const current = JSON.parse(sessionStorage.getItem("capita_notifications") || "[]");
    const base = current.slice(0, 6);
    list.innerHTML = base.length
      ? base.map(item => `<div class="notification-item"><span class="notification-dot"></span><div><strong>${UI.escapeHtml(item.message)}</strong><small>${UI.escapeHtml(item.time)}</small></div></div>`).join("")
      : '<p class="popover-empty">No recent activity on this device.</p>';
    if (badge) {
      badge.textContent = Math.min(9, base.length);
      badge.hidden = base.length === 0;
    }
  },

  setupTopbarTools() {
    const panels = {
      search: document.getElementById("topbarSearchPanel"),
      notifications: document.getElementById("topbarNotificationsPanel"),
      profile: document.getElementById("topbarProfilePanel")
    };
    const buttons = {
      search: document.getElementById("topbarSearch"),
      notifications: document.getElementById("topbarNotifications"),
      profile: document.getElementById("topbarProfile")
    };
    const closeAll = () => Object.values(panels).forEach(panel => { if (panel) panel.hidden = true; });
    const toggle = (key) => {
      const panel = panels[key];
      if (!panel) return;
      const wasOpen = !panel.hidden;
      closeAll();
      if (!wasOpen) {
        panel.hidden = false;
        panel.classList.remove("panel-open");
        requestAnimationFrame(() => panel.classList.add("panel-open"));
        if (key === "search") setTimeout(() => document.getElementById("globalSearchInput")?.focus(), 80);
      }
    };
    buttons.search?.addEventListener("click", () => toggle("search"));
    buttons.notifications?.addEventListener("click", () => { this.renderNotificationPanel(); toggle("notifications"); });
    buttons.profile?.addEventListener("click", () => toggle("profile"));
    document.querySelectorAll("[data-close-panel]").forEach(btn => btn.addEventListener("click", closeAll));
    document.addEventListener("click", (e) => {
      if (e.target.closest(".topbar-popover, .topbar-icon")) return;
      closeAll();
    });

    const search = document.getElementById("globalSearchInput");
    const results = document.getElementById("globalSearchResults");
    search?.addEventListener("input", () => {
      const q = search.value.trim();
      if (!q) { results.innerHTML = `<span class="popover-empty">Start typing to search your ledger.</span>`; return; }
      const matches = Data.filter({ search: q }).slice(0, 6);
      if (!matches.length) { results.innerHTML = `<span class="popover-empty">No matching transactions.</span>`; return; }
      results.innerHTML = matches.map(tx => `<button type="button" class="global-search-item" data-search-tx="${tx.id}"><span><strong>${UI.escapeHtml(tx.desc)}</strong><small>${UI.escapeHtml(tx.category)} · ${UI.escapeHtml(tx.date)}</small></span><b class="${tx.type}">${tx.type === "income" ? "+" : "−"}${UI.formatMoney(tx.amount)}</b></button>`).join("");
    });
    results?.addEventListener("click", (e) => {
      const item = e.target.closest("[data-search-tx]");
      if (!item) return;
      const nav = document.querySelector('.nav-link[data-view="transactions"]');
      nav?.click();
      closeAll();
      const txSearch = document.getElementById("txSearch");
      const tx = Data.getAll().find(t => String(t.id) === item.dataset.searchTx);
      if (tx && txSearch) { txSearch.value = tx.desc; txSearch.dispatchEvent(new Event("input")); }
    });
    document.querySelector("[data-profile-settings]")?.addEventListener("click", () => {
      document.querySelector('.nav-link[data-view="settings"]')?.click();
      closeAll();
    });
    this.renderNotificationPanel();
  },

  // ---- Add / edit sheet (one form for both) ----
  setupTxSheet() {
    const dlg = document.getElementById("txSheet");
    const form = document.getElementById("txForm");
    if (!dlg || !form) return;

    const el = {
      title: document.getElementById("txSheetTitle"),
      submit: document.getElementById("txSheetSubmit"),
      desc: document.getElementById("sheetDesc"),
      amount: document.getElementById("sheetAmount"),
      date: document.getElementById("sheetDate"),
      category: document.getElementById("sheetCategory"),
      error: document.getElementById("txSheetError"),
    };
    let editingId = null;

    // Local calendar date (toISOString would give the UTC date, which can be yesterday).
    const localToday = () => {
      const d = new Date();
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split("T")[0];
    };
    const showError = (message, field) => {
      el.error.textContent = message;
      el.error.hidden = false;
      field?.focus();
    };
    const closeSheet = () => { if (dlg.open) dlg.close(); };

    this.openTxSheet = (tx = null) => {
      editingId = tx ? tx.id : null;
      form.reset();
      el.error.hidden = true;
      el.title.textContent = tx ? "Edit transaction" : "Add transaction";
      el.submit.textContent = tx ? "Save changes" : "Add transaction";
      el.desc.value = tx ? tx.desc : "";
      el.amount.value = tx ? tx.amount : "";
      el.date.value = tx ? tx.date : localToday();

      // Imported files can carry categories that are not in the list.
      const cat = tx ? tx.category : "food";
      if (![...el.category.options].some(o => o.value === cat)) {
        el.category.add(new Option(cat.charAt(0).toUpperCase() + cat.slice(1), cat));
      }
      el.category.value = cat;
      form.querySelector(`input[name="sheetType"][value="${tx ? tx.type : "expense"}"]`).checked = true;

      document.body.classList.add("sheet-open");
      dlg.showModal();
      // Only auto-focus where there is no on-screen keyboard to cover the form.
      if (window.matchMedia("(pointer:fine)").matches) el.desc.focus();
    };

    document.getElementById("fabAdd")?.addEventListener("click", () => this.openTxSheet());
    dlg.querySelectorAll("[data-sheet-close]").forEach(b => b.addEventListener("click", closeSheet));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) closeSheet(); });
    dlg.addEventListener("close", () => document.body.classList.remove("sheet-open"));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const desc = el.desc.value.trim();
      const amount = parseFloat(el.amount.value);
      const date = el.date.value;
      const type = form.querySelector('input[name="sheetType"]:checked').value;

      if (!desc) return showError("Add a description.", el.desc);
      if (!Number.isFinite(amount) || amount <= 0) return showError("Enter an amount above 0.", el.amount);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showError("Pick a date.", el.date);

      if (editingId !== null) {
        Data.update(editingId, desc, amount, el.category.value, type, date);
      } else {
        Data.add(desc, amount, el.category.value, type, date);
      }
      const message = editingId !== null ? "Changes saved" : "Transaction added";
      closeSheet();
      UI.updateAll();
      UI.showNotification(message, "success");
    });
  },

  setupCollapsibles() {
    document.querySelectorAll("[data-collapse]").forEach((btn) => {
      const box = btn.closest(".collapsible");
      const label = btn.querySelector(".ct-label");
      btn.addEventListener("click", () => {
        const open = box.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(open));
        if (label && btn.dataset.labelOpen) label.textContent = open ? btn.dataset.labelOpen : btn.dataset.labelClosed;
      });
    });
    // A dot on "Filters" tells you a date range is still applied while the dates are tucked away.
    const dot = () => document.querySelector(".filters-toggle")?.classList.toggle("has-value",
      !!(document.getElementById("txDateFrom").value || document.getElementById("txDateTo").value));
    ["txDateFrom", "txDateTo"].forEach((id) => document.getElementById(id)?.addEventListener("change", dot));
  },

  setupAnalytics() {
    const modeWrap = document.getElementById("cashFlowModes");
    const weekSelect = document.getElementById("cashFlowWeeks");
    const granularitySelect = document.getElementById("cashFlowGranularity");
    if (!modeWrap || !weekSelect || !granularitySelect) return;
    // Phones start on 6 weeks: 18 columns do not fit on a 360px screen.
    if (window.matchMedia("(max-width: 600px)").matches && weekSelect.value === "18") weekSelect.value = "6";

    modeWrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".cash-flow-mode");
      if (!btn) return;
      modeWrap.querySelectorAll(".cash-flow-mode").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      UI.cashFlowMode = btn.dataset.cashMode || "combined";
      UI.renderCashFlowChart(UI.cashFlowMode, parseInt(weekSelect.value, 10), granularitySelect.value);
    });

    weekSelect.addEventListener("change", () => {
      UI.renderCashFlowChart(UI.cashFlowMode || "combined", parseInt(weekSelect.value, 10), granularitySelect.value);
    });

    granularitySelect.addEventListener("change", () => {
      UI.renderCashFlowChart(UI.cashFlowMode || "combined", parseInt(weekSelect.value, 10), granularitySelect.value);
    });
  },

  setupCurrencyCalculator() {
    const amount = document.getElementById("calcAmount");
    const from = document.getElementById("calcFrom");
    const to = document.getElementById("calcTo");
    const result = document.getElementById("calcResult");
    const rateLabel = document.getElementById("calcRate");
    const rateSource = document.getElementById("calcRateSource");
    const convertBtn = document.getElementById("calcConvert");
    const swapBtn = document.getElementById("calcSwap");
    const resetBtn = document.getElementById("calcReset");
    if (!amount || !from || !to || !result || !rateLabel || !convertBtn || !swapBtn) return;

    const rateStorageKey = "capita_exchange_rates_v1";
    let ratesPerEur = null;
    let rateDate = "";
    let usingSavedRates = false;
    const symbols = { USD: "$", EUR: "€", GBP: "£", INR: "₹", JPY: "¥" };

    const readSavedRates = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(rateStorageKey) || "null");
        if (saved && saved.rates && ["EUR", "USD", "GBP", "INR", "JPY"].every(code => Number.isFinite(Number(saved.rates[code])) && Number(saved.rates[code]) > 0)) {
          return saved;
        }
      } catch (error) {
        console.warn("Saved currency reference rates are unavailable.", error);
      }
      return null;
    };

    const calculate = () => {
      const value = Number.parseFloat(amount.value);
      if (!Number.isFinite(value) || value < 0) {
        result.textContent = "—";
        rateLabel.textContent = "Enter a valid amount.";
        return;
      }
      const fromCode = from.value;
      const toCode = to.value;
      if (fromCode === toCode) {
        result.textContent = `${symbols[toCode] || ""}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        rateLabel.textContent = `1 ${fromCode} = 1 ${toCode}`;
        if (rateSource) rateSource.textContent = "Same-currency calculation";
        return;
      }
      if (!ratesPerEur) {
        result.textContent = "—";
        rateLabel.textContent = "Reference rates are not available yet.";
        if (rateSource) rateSource.textContent = "Connect to the internet once to load reference rates.";
        return;
      }
      const rate = Number(ratesPerEur[toCode]) / Number(ratesPerEur[fromCode]);
      const converted = value * rate;
      result.textContent = `${symbols[toCode] || ""}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      rateLabel.textContent = `1 ${fromCode} ≈ ${rate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 5 })} ${toCode}`;
      if (rateSource) {
        rateSource.textContent = `${usingSavedRates ? "Saved offline reference" : "Reference rate"}${rateDate ? ` · ${rateDate}` : ""} · not a live dealing quote`;
      }
    };

    const loadRates = async () => {
      const saved = readSavedRates();
      if (saved) {
        ratesPerEur = saved.rates;
        rateDate = saved.date || "";
        usingSavedRates = true;
        calculate();
      }
      try {
        const response = await fetch("https://api.frankfurter.dev/v2/rates?base=EUR&quotes=USD,GBP,INR,JPY", { cache: "no-store" });
        if (!response.ok) throw new Error(`Rates service returned ${response.status}`);
        const rows = await response.json();
        if (!Array.isArray(rows) || rows.length < 4) throw new Error("Rates service returned incomplete data.");
        const freshRates = { EUR: 1 };
        rows.forEach(row => {
          if (row && row.quote && Number.isFinite(Number(row.rate)) && Number(row.rate) > 0) freshRates[row.quote] = Number(row.rate);
        });
        if (!["USD", "GBP", "INR", "JPY"].every(code => Number.isFinite(freshRates[code]))) throw new Error("Some reference rates are missing.");
        rateDate = rows[0].date || new Date().toISOString().slice(0, 10);
        ratesPerEur = freshRates;
        usingSavedRates = false;
        try {
          localStorage.setItem(rateStorageKey, JSON.stringify({ date: rateDate, rates: freshRates, savedAt: new Date().toISOString() }));
        } catch (storageError) {
          console.warn("Could not save the latest exchange rates for offline use.", storageError);
        }
        calculate();
      } catch (error) {
        console.info("Using the most recently saved currency reference rates when available.", error);
        if (!ratesPerEur) {
          if (rateSource) rateSource.textContent = "No saved reference rates. Connect to the internet to update.";
        }
        calculate();
      }
    };

    [amount, from, to].forEach(element => {
      element.addEventListener("input", calculate);
      element.addEventListener("change", calculate);
    });
    convertBtn.addEventListener("click", calculate);
    swapBtn.addEventListener("click", () => {
      const oldFrom = from.value;
      from.value = to.value;
      to.value = oldFrom;
      calculate();
    });
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        amount.value = "100";
        from.value = "INR";
        to.value = "USD";
        calculate();
        UI.showNotification("Calculator reset", "success");
      });
    }
    calculate();
    loadRates();
  },

  setupSettings() {
    // Export
    document.getElementById("exportBtn").addEventListener("click", () => {
      const json = Data.export();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `capita-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      UI.showNotification("Data exported!", "success");
    });

    // Recover the most recent non-empty local snapshot.
    const recoverButton = document.getElementById("recoverBackupBtn");
    const backupStatus = document.getElementById("backupStatus");
    const refreshBackupStatus = () => {
      const backup = Data.getRecoveryBackup();
      if (recoverButton) recoverButton.disabled = !backup;
      if (backupStatus) {
        backupStatus.textContent = backup
          ? `A recovery copy from ${new Date(backup.savedAt).toLocaleString()} is available on this device.`
          : "A recovery copy will be created after you have saved transactions.";
      }
    };
    refreshBackupStatus();
    window.addEventListener("capita:storage-updated", refreshBackupStatus);
    recoverButton?.addEventListener("click", async () => {
      const backup = Data.getRecoveryBackup();
      if (!backup) return UI.showNotification("No recovery copy is available on this device.", "error");
      const ok = await UI.confirm({
        title: "Restore previous transactions?",
        message: `This replaces the current ledger with the recovery copy containing ${backup.transactions.length} transactions. Export your current data first if you need it.`,
        confirmLabel: "Restore backup",
        cancelLabel: "Cancel",
      });
      if (!ok) return;
      if (Data.restoreBackup()) {
        UI.updateAll();
        refreshBackupStatus();
        UI.showNotification("Previous transactions restored", "success");
      } else {
        UI.showNotification("The recovery copy could not be restored.", "error");
      }
    });

    // Import
    const importFile = document.getElementById("importFile");
    document.getElementById("importBtn").addEventListener("click", () => {
      importFile.click();
    });

    importFile.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        if (Data.import(event.target.result)) {
          UI.updateAll();
          refreshBackupStatus();
          UI.showNotification("Data imported successfully!", "success");
        } else {
          UI.showNotification("Error importing file", "error");
        }
      };
      reader.readAsText(file);
      importFile.value = "";
    });

    // Clear all
    document.getElementById("clearBtn").addEventListener("click", async () => {
      const count = Data.getAll().length;
      const ok = await UI.confirm({
        title: `Delete all ${count} transaction${count === 1 ? "" : "s"}?`,
        message: "This can't be undone. Download a backup first if you might need these records.",
        confirmLabel: "Delete all",
        cancelLabel: "Keep data",
      });
      if (ok) {
        Data.clearAll();
        UI.updateAll();
        refreshBackupStatus();
        UI.showNotification("All transactions deleted", "success");
      }
    });

    // Currency
    const currencySelect = document.getElementById("currencySelect");
    const showCurrencyCheckbox = document.getElementById("showCurrency");

    currencySelect.addEventListener("change", (e) => {
      Data.currency = e.target.value;
      UI.updateAll();
      try { localStorage.setItem("capita_currency", Data.currency); } catch (error) { UI.showNotification("Could not save this setting in browser storage.", "error"); }
    });

    showCurrencyCheckbox.addEventListener("change", (e) => {
      Data.showCurrency = e.target.checked;
      UI.updateAll();
      try { localStorage.setItem("capita_showCurrency", Data.showCurrency); } catch (error) { UI.showNotification("Could not save this setting in browser storage.", "error"); }
    });

    // Load saved settings
    let savedCurrency = "INR";
    let savedShowCurrency = true;
    try {
      savedCurrency = localStorage.getItem("capita_currency") || "INR";
      savedShowCurrency = localStorage.getItem("capita_showCurrency") !== "false";
      if (!localStorage.getItem("capita_currency")) localStorage.setItem("capita_currency", "INR");
      if (!localStorage.getItem("capita_showCurrency")) localStorage.setItem("capita_showCurrency", "true");
    } catch (error) {
      console.warn("Capita settings will remain temporary in this browser session.", error);
    }
    Data.currency = ["USD", "EUR", "GBP", "INR", "JPY"].includes(savedCurrency) ? savedCurrency : "INR";
    Data.showCurrency = savedShowCurrency;
    currencySelect.value = Data.currency;
    showCurrencyCheckbox.checked = savedShowCurrency;
    refreshBackupStatus();
  },

  setupPWA() {
    const installButton = document.getElementById("installAppBtn");
    const installStatus = document.getElementById("installStatus");
    let installPrompt = null;
    const isInstalled = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

    if (isInstalled && installStatus) installStatus.textContent = "Capita is installed on this device.";
    else if (installStatus) installStatus.textContent = "On Windows or Android, use the browser's Install option. On iPhone, use Safari → Share → Add to Home Screen.";

    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      installPrompt = event;
      if (installButton) installButton.hidden = false;
      if (installStatus) installStatus.textContent = "This device can install Capita directly from the browser.";
    });

    installButton?.addEventListener("click", async () => {
      if (!installPrompt) {
        if (installStatus) installStatus.textContent = "Use your browser menu to install Capita, or Safari Share → Add to Home Screen on iPhone.";
        return;
      }
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (installStatus) installStatus.textContent = choice.outcome === "accepted" ? "Installation accepted by the browser." : "Installation was not completed. You can try again from the browser menu.";
      installPrompt = null;
      installButton.hidden = true;
    });

    window.addEventListener("appinstalled", () => {
      if (installStatus) installStatus.textContent = "Capita was installed on this device.";
      if (installButton) installButton.hidden = true;
      installPrompt = null;
    });

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js", { scope: "./" })
        .then(() => console.info("Capita offline support is ready."))
        .catch(error => {
          console.warn("Capita could not register offline support.", error);
          if (installStatus) installStatus.textContent = "Offline support could not be enabled. Open Capita from a secure HTTPS address.";
        });
    } else if (installStatus && location.protocol === "file:") {
      installStatus.textContent = "Open Capita through localhost or an HTTPS website to enable installation and offline support.";
    }
  },
};


// Edit transaction: opens the same sheet used for adding (no more chained prompt() boxes).
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".edit-btn");
  if (!btn) return;
  const id = parseInt(btn.dataset.id, 10);
  const tx = Data.getAll().find(item => item.id === id);
  if (tx) App.openTxSheet(tx);
});

// Delete transaction: remove at once, then offer Undo (a confirm() box is awkward on a phone).
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".del-btn");
  if (!btn) return;
  const id = parseInt(btn.dataset.id, 10);
  const index = Data.getAll().findIndex(t => t.id === id);
  if (index < 0) return;
  const tx = { ...Data.getAll()[index] };
  Data.delete(id);
  UI.updateAll();
  UI.showNotification("Transaction deleted", "success", {
    action: {
      label: "Undo",
      onClick: () => {
        Data.restore(tx, index);
        UI.updateAll();
      },
    },
  });
});

// Initialize on ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => App.init());
} else {
  App.init();
}
