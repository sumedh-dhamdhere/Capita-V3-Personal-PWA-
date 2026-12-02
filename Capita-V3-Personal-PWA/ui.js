/* =========================================================
   CAPITA — UI Rendering Module
   Handles all DOM updates and rendering
   ========================================================= */

const UI = {
  charts: {},
  cashFlowMode: "combined",

  categoryEmoji: {
    food: "🍔",
    bills: "💡",
    shopping: "🛍️",
    transport: "🚗",
    entertainment: "🎮",
    health: "🏥",
    salary: "💼",
    transfer: "🔄",
    other: "📍",
  },

  categoryColor: {
    food: "#FF6B6B",
    bills: "#4ECDC4",
    shopping: "#FFE66D",
    transport: "#95E1D3",
    entertainment: "#C7CEEA",
    health: "#FF85A1",
    salary: "#34D399",
    transfer: "#60A5FA",
    other: "#A78BFA",
  },

  formatMoney(amount) {
    const locale = Data.currency === "INR" ? "en-IN" : "en-US";
    const options = Data.showCurrency
      ? { style: "currency", currency: Data.currency }
      : { style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return new Intl.NumberFormat(locale, options).format(Number(amount) || 0);
  },

  // Short form for chart axis ticks only (e.g. $1.2K). Card and table amounts always use formatMoney.
  formatCompactMoney(amount) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: Data.currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  },

  updateStats() {
    const stats = Data.getStats();
    document.getElementById("totalIncome").textContent = this.formatMoney(stats.income);
    document.getElementById("totalExpenses").textContent = this.formatMoney(stats.expenses);
    document.getElementById("netBalance").textContent = this.formatMoney(stats.net);
    document.getElementById("txCount").textContent = stats.count;

    const netElement = document.getElementById("netBalance");
    if (stats.net < 0) {
      netElement.style.color = "var(--danger)";
    } else {
      netElement.style.color = "var(--success)";
    }
  },

  renderTable(txs = Data.getAll()) {
    const tbody = document.getElementById("txTableBody");
    const emptyMsg = document.getElementById("emptyMessage");
    tbody.innerHTML = "";

    if (txs.length === 0) {
      const none = Data.getAll().length === 0;
      const phone = window.matchMedia("(max-width: 820px)").matches;
      emptyMsg.textContent = !none ? "No transactions match your filters." : phone ? "No transactions yet. Tap + to add your first one." : "No transactions yet. Add your first one from the Dashboard.";
      emptyMsg.hidden = false;
      return;
    }

    emptyMsg.hidden = true;
    txs.forEach((tx, idx) => {
      const row = document.createElement("tr");
      row.style.animationDelay = Math.min(idx, 10) * 0.03 + "s";
      row.innerHTML = `
        <td>${tx.date}</td>
        <td><span class="row-emoji" aria-hidden="true">${this.categoryEmoji[tx.category] || this.categoryEmoji.other}</span>${this.escapeHtml(tx.desc)}</td>
        <td>
          <span class="cat-tag"><span class="ce">${this.categoryEmoji[tx.category] || this.categoryEmoji.other}</span> ${tx.category}</span>
        </td>
        <td class="right" style="color: ${tx.type === "income" ? "var(--success)" : "var(--text-primary)"}">
          ${tx.type === "income" ? "+" : "-"}${this.formatMoney(tx.amount)}
        </td>
        <td class="center">
          <button type="button" class="edit-btn" data-id="${tx.id}" title="Edit transaction" aria-label="Edit ${this.escapeHtml(tx.desc)}">✎</button>
          <button type="button" class="del-btn" data-id="${tx.id}" title="Delete transaction" aria-label="Delete ${this.escapeHtml(tx.desc)}">🗑</button>
        </td>
      `;
      tbody.appendChild(row);
    });
  },

  renderChart(mode = "pie") {
    const data = Data.getCategoryTotals();
    const canvas = document.getElementById("mainChart");
    const empty = document.getElementById("chartEmpty");

    if (this.charts.main) {
      this.charts.main.destroy();
      this.charts.main = null;
    }

    if (data.length === 0) {
      canvas.hidden = true;
      empty.hidden = false;
      empty.textContent = "Add expense transactions to see your spending breakdown.";
      return;
    }

    canvas.hidden = false;
    if (typeof Chart === "undefined") {
      canvas.hidden = true;
      empty.hidden = false;
      empty.textContent = "Charts are temporarily unavailable offline. Your transaction records are still available.";
      return;
    }
    empty.hidden = true;

    const emoji = (c) => this.categoryEmoji[c] || this.categoryEmoji.other;
    const color = (c) => this.categoryColor[c] || this.categoryColor.other;
    const compact = window.matchMedia("(max-width: 820px)").matches;
    const labels = data.map(d => emoji(d.category) + " " + d.category);
    const amounts = data.map(d => d.amount);
    const colors = data.map(d => color(d.category));
    const tickColor = "#C3C8CE";
    // Chart.js draws on canvas, so it cannot read CSS variables: use the real surface colour.
    const surface = "#171E24";

    const ctx = canvas.getContext("2d");
    const chartConfig = {
      type: mode === "pie" ? "pie" : mode === "doughnut" ? "doughnut" : "bar",
      data: {
        labels: labels,
        datasets: [{
          data: amounts,
          backgroundColor: colors,
          borderColor: surface,
          borderWidth: mode === "bar" ? 0 : 2,
          borderRadius: mode === "bar" ? 6 : 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          // On phones the slices are too small to tap, so show a legend under pie and doughnut charts.
          legend: {
            display: compact && mode !== "bar",
            position: "bottom",
            labels: { color: tickColor, boxWidth: 12, padding: 10, font: { size: 12 } },
          },
          tooltip: {
            callbacks: {
              label: (c) => {
                // Pie/doughnut report a number; the horizontal bar reports {x, y} where x is the amount.
                const value = typeof c.parsed === "number" ? c.parsed : (c.parsed.x ?? c.parsed.y);
                return `${c.label}: ${this.formatMoney(value)}`;
              },
            },
          },
        },
        ...(mode === "bar" && {
          indexAxis: "y",
          scales: {
            x: {
              ticks: { color: tickColor, maxTicksLimit: compact ? 4 : 8, callback: (v) => this.formatCompactMoney(v) },
              grid: { color: "rgba(255,255,255,.06)" },
            },
            y: { ticks: { color: tickColor }, grid: { display: false } },
          },
        }),
        ...(mode === "doughnut" && { cutout: "65%" }),
      },
    };

    this.charts.main = new Chart(ctx, chartConfig);
  },

  renderCashFlowChart(mode = "combined", weeks = 18, granularity = "weekly") {
    const canvas = document.getElementById("cashFlowChart");
    const empty = document.getElementById("cashFlowEmpty");
    if (!canvas || !empty) return;

    const horizon = Math.max(1, Math.min(18, Number(weeks) || 18));
    const live = Data.getWeeklyCashFlow(horizon);
    const hasLiveData = live.income.some(value => value > 0) || live.expenses.some(value => value > 0);

    if (this.charts.cashFlow) {
      this.charts.cashFlow.destroy();
      this.charts.cashFlow = null;
    }

    if (!hasLiveData) {
      canvas.hidden = true;
      empty.hidden = false;
      empty.textContent = "No income or expense entries in this recent period yet. Add transactions to build your cash-flow chart.";
      return;
    }

    canvas.hidden = false;
    if (typeof Chart === "undefined") {
      canvas.hidden = true;
      empty.hidden = false;
      empty.textContent = "Charts are temporarily unavailable offline. Your transaction records are still available.";
      return;
    }
    empty.hidden = true;

    let labels;
    let income;
    let expenses;
    if (granularity === "monthly") {
      const groups = [];
      for (let i = 0; i < live.income.length; i += 4) {
        groups.push({
          income: live.income.slice(i, i + 4).reduce((a, b) => a + b, 0),
          expenses: live.expenses.slice(i, i + 4).reduce((a, b) => a + b, 0),
        });
      }
      labels = groups.map((_, i) => `Period ${i + 1}`);
      income = groups.map(group => group.income);
      expenses = groups.map(group => group.expenses);
    } else {
      labels = live.income.map((_, i) => `Week ${i + 1}`);
      income = live.income;
      expenses = live.expenses;
    }

    const cumulativeIncome = income.map((_, i) => income.slice(0, i + 1).reduce((a, b) => a + b, 0));
    const cumulativeExpenses = expenses.map((_, i) => expenses.slice(0, i + 1).reduce((a, b) => a + b, 0));
    const phone = window.matchMedia("(max-width: 600px)").matches;
    const showBars = mode !== "lines";
    const showLines = mode !== "bars";

    this.charts.cashFlow = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            type: "bar",
            label: "Income",
            data: income,
            backgroundColor: "rgba(94, 234, 212, 0.55)",
            borderColor: "#5eead4",
            borderWidth: 1,
            borderRadius: 6,
            hidden: !showBars,
            order: 2,
          },
          {
            type: "bar",
            label: "Expenses",
            data: expenses,
            backgroundColor: "rgba(249, 168, 212, 0.55)",
            borderColor: "#f9a8d4",
            borderWidth: 1,
            borderRadius: 6,
            hidden: !showBars,
            order: 2,
          },
          {
            type: "line",
            label: "Cumulative Income",
            data: cumulativeIncome,
            borderColor: "#5eead4",
            backgroundColor: "rgba(94, 234, 212, 0.05)",
            pointBackgroundColor: "#5eead4",
            pointBorderColor: "#5eead4",
            pointRadius: 3,
            pointHoverRadius: 5,
            borderWidth: 3,
            tension: 0.3,
            fill: false,
            hidden: !showLines,
            yAxisID: "y1",
            order: 1,
          },
          {
            type: "line",
            label: "Cumulative Expenses",
            data: cumulativeExpenses,
            borderColor: "#f9a8d4",
            backgroundColor: "rgba(249, 168, 212, 0.05)",
            pointBackgroundColor: "#f9a8d4",
            pointBorderColor: "#f9a8d4",
            pointRadius: 3,
            pointHoverRadius: 5,
            borderWidth: 3,
            borderDash: [7, 5],
            tension: 0.3,
            fill: false,
            hidden: !showLines,
            yAxisID: "y1",
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        animation: { duration: 500, easing: "easeOutQuart" },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => labels[items?.[0]?.dataIndex ?? 0] || "Cash flow",
              label: (ctx) => `${ctx.dataset.label}: ${this.formatMoney(ctx.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: "#a9a0c2" },
            title: { display: !phone, text: granularity === "monthly" ? "Four-week periods" : "Recent weeks", color: "#a9a0c2" },
          },
          y: {
            beginAtZero: true,
            position: "left",
            ticks: { color: "#a9a0c2", maxTicksLimit: phone ? 5 : 8, callback: (value) => phone ? this.formatCompactMoney(value) : this.formatMoney(value) },
            grid: { color: "rgba(167,139,250,.10)" },
            title: { display: !phone, text: "Period amount", color: "#a9a0c2" },
          },
          y1: {
            beginAtZero: true,
            position: "right",
            display: !phone,
            grid: { drawOnChartArea: false },
            ticks: { color: "#c4b5fd", callback: (value) => this.formatMoney(value) },
            title: { display: true, text: "Cumulative amount", color: "#c4b5fd" },
          },
        },
      },
    });
  },

  renderCategoryStats() {
    const data = Data.getCategoryTotals();
    const container = document.getElementById("categoryStats");
    container.innerHTML = data.map(d => `
      <div class="category-item">
        <span class="category-name">
          <span class="cat-emoji">${this.categoryEmoji[d.category] || this.categoryEmoji.other}</span>
          <span>${d.category}</span>
        </span>
        <span class="category-amount">${this.formatMoney(d.amount)}</span>
      </div>
    `).join("");
  },

  renderTopTransactions() {
    const txs = Data.getTopTransactions(5);
    const container = document.getElementById("topTransactions");
    container.innerHTML = txs.map(t => `
      <div class="top-item">
        <span class="top-name">
          <span class="cat-emoji">${this.categoryEmoji[t.category] || this.categoryEmoji.other}</span>
          <span>${this.escapeHtml(t.desc)}</span>
        </span>
        <span class="top-amount" style="color: ${t.type === "income" ? "var(--success)" : "var(--text-primary)"}">
          ${t.type === "income" ? "+" : "-"}${this.formatMoney(t.amount)}
        </span>
      </div>
    `).join("");
  },

  updateAll() {
    this.updateStats();
    // Keep the ledger's active search/date/type filters after add, edit and delete.
    this.renderTable(typeof App !== "undefined" && App.getFilteredTx ? App.getFilteredTx() : Data.getAll());
    const mode = document.querySelector(".chart-mode-btn.active")?.dataset.mode || "pie";
    this.renderChart(mode);
    this.renderCategoryStats();
    this.renderTopTransactions();
    if (this.charts.cashFlow) {
      this.renderCashFlowChart(
        this.cashFlowMode || "combined",
        parseInt(document.getElementById("cashFlowWeeks")?.value || "18", 10),
        document.getElementById("cashFlowGranularity")?.value || "weekly"
      );
    }
  },

  updateAnalytics() {
    this.renderCashFlowChart(
      this.cashFlowMode || "combined",
      parseInt(document.getElementById("cashFlowWeeks")?.value || "18", 10),
      document.getElementById("cashFlowGranularity")?.value || "weekly"
    );
    this.renderCategoryStats();
    this.renderTopTransactions();
  },

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  },

  // One toast at a time. opts.action = { label, onClick } adds a button (used for Undo).
  showNotification(message, type = "success", opts = {}) {
    document.querySelectorAll(".notification").forEach(n => n.remove());
    const notif = document.createElement("div");
    notif.className = `notification notification-${type}`;
    notif.setAttribute("role", type === "error" ? "alert" : "status");
    const text = document.createElement("span");
    text.textContent = message;
    notif.appendChild(text);
    if (opts.action) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "notification-action";
      btn.textContent = opts.action.label;
      btn.addEventListener("click", () => { opts.action.onClick(); notif.remove(); });
      notif.appendChild(btn);
    }
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), opts.duration || (opts.action ? 6000 : 3000));
  },

  // Confirmation sheet with named actions. Resolves true when the person confirms.
  confirm({ title, message, confirmLabel, cancelLabel }) {
    const dlg = document.getElementById("confirmSheet");
    if (!dlg) return Promise.resolve(window.confirm(title));
    dlg.querySelector("#confirmTitle").textContent = title;
    dlg.querySelector("#confirmMessage").textContent = message;
    const ok = dlg.querySelector("#confirmOk");
    const cancel = dlg.querySelector("#confirmCancel");
    ok.textContent = confirmLabel;
    cancel.textContent = cancelLabel;
    return new Promise(resolve => {
      const done = (value) => {
        ok.removeEventListener("click", onOk);
        cancel.removeEventListener("click", onCancel);
        dlg.removeEventListener("close", onClose);
        if (dlg.open) dlg.close();
        document.body.classList.remove("sheet-open");
        resolve(value);
      };
      const onOk = () => done(true);
      const onCancel = () => done(false);
      const onClose = () => done(false);
      ok.addEventListener("click", onOk);
      cancel.addEventListener("click", onCancel);
      dlg.addEventListener("close", onClose);
      document.body.classList.add("sheet-open");
      dlg.showModal();
    });
  },
};

