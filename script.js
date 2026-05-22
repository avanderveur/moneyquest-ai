const THEME_STORAGE_KEY = "moneyQuestAITheme";
const SETUP_STORAGE_KEY = "moneyQuestAISetup";
const CATEGORIES_STORAGE_KEY = "moneyQuestAICategories";
const TRANSACTIONS_STORAGE_KEY = "moneyQuestAITransactions";
const GOALS_STORAGE_KEY = "moneyQuestAIGoals";
const DEBTS_STORAGE_KEY = "moneyQuestAIDebts";

let moneySetup = JSON.parse(localStorage.getItem(SETUP_STORAGE_KEY)) || {
  budgetMonth: "",
  monthlyIncome: 0,
  monthlySavingsTarget: 0,
  emergencyFundTarget: 0,
  budgetStyle: "Balanced",
  moneyNotes: ""
};

let categories = JSON.parse(localStorage.getItem(CATEGORIES_STORAGE_KEY)) || [];
let transactions = JSON.parse(localStorage.getItem(TRANSACTIONS_STORAGE_KEY)) || [];
let goals = JSON.parse(localStorage.getItem(GOALS_STORAGE_KEY)) || [];
let debts = JSON.parse(localStorage.getItem(DEBTS_STORAGE_KEY)) || [];

let editState = {
  categoryId: null,
  transactionId: null,
  goalId: null,
  debtId: null
};

function saveSetup() {
  localStorage.setItem(SETUP_STORAGE_KEY, JSON.stringify(moneySetup));
}

function saveCategories() {
  localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
}

function saveTransactions() {
  localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
}

function saveGoals() {
  localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
}

function saveDebts() {
  localStorage.setItem(DEBTS_STORAGE_KEY, JSON.stringify(debts));
}

function makeId() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return String(Date.now()) + Math.random().toString(16).slice(2);
}

function escapeHTML(value) {
  if (!value) {
    return "";
  }

  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatCurrency(value) {
  const amount = Number(value) || 0;

  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  });
}

function formatPercent(value) {
  const number = Number(value) || 0;
  return Math.round(number) + "%";
}

function getTodayDateString() {
  return new Date().toISOString().split("T")[0];
}

function getCurrentMonthString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function getFutureDate(daysFromToday) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().split("T")[0];
}

function formatDate(dateString) {
  if (!dateString) {
    return "Not set";
  }

  const date = new Date(dateString + "T00:00:00");

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function getPriorityScore(priority) {
  if (priority === "High") {
    return 3;
  }

  if (priority === "Medium") {
    return 2;
  }

  return 1;
}

function setEditMode(type, id) {
  editState[`${type}Id`] = id;

  const submitButtonMap = {
    category: "categorySubmitButton",
    transaction: "transactionSubmitButton",
    goal: "goalSubmitButton",
    debt: "debtSubmitButton"
  };

  const cancelButtonMap = {
    category: "cancelCategoryEditButton",
    transaction: "cancelTransactionEditButton",
    goal: "cancelGoalEditButton",
    debt: "cancelDebtEditButton"
  };

  const submitTextMap = {
    category: "Update Category",
    transaction: "Update Transaction",
    goal: "Update Goal",
    debt: "Update Debt"
  };

  document.getElementById(submitButtonMap[type]).textContent = submitTextMap[type];
  document.getElementById(cancelButtonMap[type]).classList.remove("hidden");
}

function clearEditMode(type) {
  editState[`${type}Id`] = null;

  const submitButtonMap = {
    category: "categorySubmitButton",
    transaction: "transactionSubmitButton",
    goal: "goalSubmitButton",
    debt: "debtSubmitButton"
  };

  const cancelButtonMap = {
    category: "cancelCategoryEditButton",
    transaction: "cancelTransactionEditButton",
    goal: "cancelGoalEditButton",
    debt: "cancelDebtEditButton"
  };

  const submitTextMap = {
    category: "Add Category",
    transaction: "Add Transaction",
    goal: "Add Goal",
    debt: "Add Debt"
  };

  document.getElementById(submitButtonMap[type]).textContent = submitTextMap[type];
  document.getElementById(cancelButtonMap[type]).classList.add("hidden");
}

function clearAllEditModes() {
  clearEditMode("category");
  clearEditMode("transaction");
  clearEditMode("goal");
  clearEditMode("debt");
}

function showToast(message, type = "success") {
  const toastContainer = document.getElementById("toastContainer");

  if (!toastContainer) {
    return;
  }

  const iconMap = {
    success: "✓",
    warning: "!",
    error: "!"
  };

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  toast.innerHTML = `
    <span class="toast-icon">${iconMap[type] || "✓"}</span>
    <p>${escapeHTML(message)}</p>
  `;

  toastContainer.appendChild(toast);

  setTimeout(function () {
    toast.classList.add("show");
  }, 10);

  setTimeout(function () {
    toast.classList.remove("show");

    setTimeout(function () {
      toast.remove();
    }, 250);
  }, 3200);
}

function getTotalSpending() {
  return transactions.reduce(function (total, item) {
    return total + (Number(item.transactionAmount) || 0);
  }, 0);
}

function getRemainingCash() {
  return (Number(moneySetup.monthlyIncome) || 0) - getTotalSpending();
}

function getBudgetedTotal() {
  return categories.reduce(function (total, category) {
    return total + (Number(category.categoryLimit) || 0);
  }, 0);
}

function getCategorySpent(categoryName) {
  const normalizedCategory = normalizeText(categoryName);

  return transactions
    .filter(function (transaction) {
      return normalizeText(transaction.transactionCategory) === normalizedCategory;
    })
    .reduce(function (total, transaction) {
      return total + (Number(transaction.transactionAmount) || 0);
    }, 0);
}

function getTypeBudgetTotal(type) {
  return categories
    .filter(function (category) {
      return category.categoryType === type;
    })
    .reduce(function (total, category) {
      return total + (Number(category.categoryLimit) || 0);
    }, 0);
}

function getTotalDebtBalance() {
  return debts.reduce(function (total, debt) {
    return total + (Number(debt.debtBalance) || 0);
  }, 0);
}

function getMonthlyDebtPaymentTotal() {
  return debts.reduce(function (total, debt) {
    return total + (Number(debt.debtMinimum) || 0) + (Number(debt.debtExtra) || 0);
  }, 0);
}

function getImpulseSpending() {
  return transactions
    .filter(function (transaction) {
      return transaction.transactionNeedLevel === "Impulse";
    })
    .reduce(function (total, transaction) {
      return total + (Number(transaction.transactionAmount) || 0);
    }, 0);
}

function getSavingsProgress() {
  const totalTarget = goals.reduce(function (total, goal) {
    return total + (Number(goal.goalTarget) || 0);
  }, 0);

  const totalSaved = goals.reduce(function (total, goal) {
    return total + (Number(goal.goalSaved) || 0);
  }, 0);

  if (totalTarget <= 0) {
    return 0;
  }

  return Math.min((totalSaved / totalTarget) * 100, 100);
}

function getSavingsRate() {
  const income = Number(moneySetup.monthlyIncome) || 0;
  const savingsTarget = Number(moneySetup.monthlySavingsTarget) || 0;

  if (income <= 0) {
    return 0;
  }

  return (savingsTarget / income) * 100;
}

function getFinancialClarityScore() {
  let score = 0;

  if (moneySetup.budgetMonth && Number(moneySetup.monthlyIncome) > 0) {
    score += 20;
  }

  if (categories.length > 0) {
    score += Math.min(categories.length * 5, 20);
  }

  if (transactions.length > 0) {
    score += Math.min(transactions.length * 4, 20);
  }

  if (goals.length > 0) {
    score += 15;
  }

  if (debts.length > 0) {
    score += 10;
  }

  if (getRemainingCash() >= 0 && Number(moneySetup.monthlyIncome) > 0) {
    score += 8;
  }

  if (Number(moneySetup.monthlySavingsTarget) > 0) {
    score += 5;
  }

  if (transactions.length > 0 && getImpulseSpending() === 0) {
    score += 2;
  }

  return Math.max(0, Math.min(score, 100));
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);

  const themeButton = document.getElementById("themeToggleButton");

  if (!themeButton) {
    return;
  }

  const themeIcon = themeButton.querySelector(".theme-icon");
  const themeLabel = themeButton.querySelector(".theme-label");

  if (theme === "dark") {
    themeIcon.textContent = "☀️";
    themeLabel.textContent = "Light";
    themeButton.setAttribute("aria-label", "Switch to light mode");
  } else {
    themeIcon.textContent = "🌙";
    themeLabel.textContent = "Dark";
    themeButton.setAttribute("aria-label", "Switch to dark mode");
  }
}

function setupThemeToggle() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const startingTheme = savedTheme || "light";

  applyTheme(startingTheme);

  document.getElementById("themeToggleButton").addEventListener("click", function () {
    const currentTheme =
      document.documentElement.getAttribute("data-theme") || "light";

    const nextTheme = currentTheme === "dark" ? "light" : "dark";

    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);

    applyTheme(nextTheme);
  });
}

function updateSetupForm() {
  document.getElementById("budgetMonth").value =
    moneySetup.budgetMonth || getCurrentMonthString();

  document.getElementById("monthlyIncome").value =
    moneySetup.monthlyIncome || "";

  document.getElementById("monthlySavingsTarget").value =
    moneySetup.monthlySavingsTarget || "";

  document.getElementById("emergencyFundTarget").value =
    moneySetup.emergencyFundTarget || "";

  document.getElementById("budgetStyle").value =
    moneySetup.budgetStyle || "Balanced";

  document.getElementById("moneyNotes").value =
    moneySetup.moneyNotes || "";
}

function updateSnapshot() {
  const clarityScore = getFinancialClarityScore();

  document.getElementById("clarityScoreDisplay").textContent = clarityScore;
  document.getElementById("monthlyIncomeDisplay").textContent =
    formatCurrency(moneySetup.monthlyIncome);

  document.getElementById("totalSpendingDisplay").textContent =
    formatCurrency(getTotalSpending());

  document.getElementById("remainingCashDisplay").textContent =
    formatCurrency(getRemainingCash());

  document.getElementById("savingsProgressDisplay").textContent =
    formatPercent(getSavingsProgress());

  document.getElementById("totalDebtDisplay").textContent =
    formatCurrency(getTotalDebtBalance());

  document.getElementById("budgetedTotalDisplay").textContent =
    formatCurrency(getBudgetedTotal());

  document.getElementById("savingsRateDisplay").textContent =
    formatPercent(getSavingsRate());

  document.getElementById("impulseSpendingDisplay").textContent =
    formatCurrency(getImpulseSpending());

  document.getElementById("monthlyDebtPaymentDisplay").textContent =
    formatCurrency(getMonthlyDebtPaymentTotal());

  const clarityMessage = document.getElementById("clarityMessage");

  if (clarityScore >= 85) {
    clarityMessage.textContent =
      "Your money system is strong. Keep tracking spending, protecting savings, and reviewing debt strategy.";
  } else if (clarityScore >= 65) {
    clarityMessage.textContent =
      "You have a solid financial picture. Add more details or reduce risk areas to improve clarity.";
  } else if (clarityScore >= 40) {
    clarityMessage.textContent =
      "You have started building your money map. Add spending, goals, and debts for better recommendations.";
  } else if (clarityScore > 0) {
    clarityMessage.textContent =
      "Your setup is started, but MoneyQuest needs more data before it can guide your plan confidently.";
  } else {
    clarityMessage.textContent =
      "Add income, budget categories, transactions, goals, or debts to calculate your financial clarity score.";
  }
}

function updateInsights() {
  const moneyCoachInsight = document.getElementById("moneyCoachInsight");
  const spendingSignalInsight = document.getElementById("spendingSignalInsight");
  const savingsStrategyInsight = document.getElementById("savingsStrategyInsight");
  const debtFocusInsight = document.getElementById("debtFocusInsight");

  const income = Number(moneySetup.monthlyIncome) || 0;
  const spending = getTotalSpending();
  const remaining = getRemainingCash();
  const impulse = getImpulseSpending();
  const savingsTarget = Number(moneySetup.monthlySavingsTarget) || 0;
  const totalDebt = getTotalDebtBalance();

  if (income <= 0) {
    moneyCoachInsight.textContent =
      "Start by entering your monthly income. That gives MoneyQuest a baseline for spending, saving, and debt decisions.";
  } else if (remaining < 0) {
    moneyCoachInsight.textContent =
      "Your tracked spending is currently above your income. Pause optional spending and review categories that can be reduced first.";
  } else if (savingsTarget > 0 && remaining < savingsTarget) {
    moneyCoachInsight.textContent =
      "You have money left, but not enough to fully protect your savings target yet. Review wants, impulse spending, and flexible expenses.";
  } else if (totalDebt > 0 && getMonthlyDebtPaymentTotal() <= 0) {
    moneyCoachInsight.textContent =
      "You added debt but no payoff payment yet. Add a minimum or extra payment so your debt strategy becomes measurable.";
  } else if (goals.length > 0 && getSavingsProgress() < 25) {
    moneyCoachInsight.textContent =
      "Your goals are started, but progress is still early. Pick one high-priority savings goal and fund it first.";
  } else {
    moneyCoachInsight.textContent =
      "Your money map is taking shape. Keep tracking spending, protect savings, and review your financial snapshot weekly.";
  }

  if (transactions.length === 0) {
    spendingSignalInsight.textContent =
      "Spending patterns will appear here after you track expenses.";
  } else if (impulse > 0) {
    spendingSignalInsight.textContent =
      `You have ${formatCurrency(impulse)} marked as impulse spending. Review whether that money should move toward savings or debt payoff.`;
  } else if (spending > income && income > 0) {
    spendingSignalInsight.textContent =
      "Spending is above income. This is the highest-risk signal in your budget right now.";
  } else {
    spendingSignalInsight.textContent =
      "Your spending is being tracked. Keep categorizing expenses so your budget becomes more accurate.";
  }

  if (goals.length === 0) {
    savingsStrategyInsight.textContent =
      "Add at least one savings goal, such as an emergency fund, trip fund, car fund, or starter investing goal.";
  } else if (getSavingsProgress() >= 75) {
    savingsStrategyInsight.textContent =
      "Your savings goals show strong progress. Consider increasing your next target or protecting your emergency fund.";
  } else {
    savingsStrategyInsight.textContent =
      `Your savings goals are ${formatPercent(getSavingsProgress())} funded overall. Focus on the highest-priority goal first.`;
  }

  if (debts.length === 0) {
    debtFocusInsight.textContent =
      "No debts are tracked. If you have debt, add balances and payments to create a payoff strategy.";
  } else {
    const highestAprDebt = [...debts].sort(function (a, b) {
      return (Number(b.debtApr) || 0) - (Number(a.debtApr) || 0);
    })[0];

    debtFocusInsight.textContent =
      `${highestAprDebt.debtName} has the highest APR at ${Number(highestAprDebt.debtApr) || 0}%. Consider prioritizing it after minimum payments are covered.`;
  }
}

function buildPriorityItems() {
  const priorityItems = [];
  const income = Number(moneySetup.monthlyIncome) || 0;
  const remaining = getRemainingCash();
  const impulse = getImpulseSpending();

  if (income <= 0) {
    priorityItems.push({
      title: "Add monthly income",
      text: "Income is the base of your money map.",
      tag: "Setup",
      score: 100
    });
  }

  if (remaining < 0) {
    priorityItems.push({
      title: "Fix overspending",
      text: `You are ${formatCurrency(Math.abs(remaining))} over your tracked income.`,
      tag: "Urgent",
      score: 95
    });
  }

  categories.forEach(function (category) {
    const spent = getCategorySpent(category.categoryName);
    const limit = Number(category.categoryLimit) || 0;

    if (limit > 0 && spent > limit) {
      priorityItems.push({
        title: `${category.categoryName} is over budget`,
        text: `${formatCurrency(spent)} spent out of ${formatCurrency(limit)} planned.`,
        tag: "Over Limit",
        score: 88
      });
    }
  });

  if (impulse > 0) {
    priorityItems.push({
      title: "Review impulse spending",
      text: `${formatCurrency(impulse)} is marked as impulse spending.`,
      tag: "Spending",
      score: 75
    });
  }

  if (goals.length === 0 && Number(moneySetup.monthlySavingsTarget) > 0) {
    priorityItems.push({
      title: "Create a savings goal",
      text: "You set a monthly savings target but have not created a savings goal yet.",
      tag: "Savings",
      score: 70
    });
  }

  debts.forEach(function (debt) {
    if ((Number(debt.debtApr) || 0) >= 20) {
      priorityItems.push({
        title: `High APR debt: ${debt.debtName}`,
        text: `APR is ${Number(debt.debtApr)}%. Consider an aggressive payoff strategy.`,
        tag: "Debt",
        score: 82
      });
    }

    if ((Number(debt.debtMinimum) || 0) <= 0) {
      priorityItems.push({
        title: `Add payment for ${debt.debtName}`,
        text: "A debt needs a minimum or extra payment to become trackable.",
        tag: "Debt",
        score: 78
      });
    }
  });

  if (priorityItems.length === 0 && income > 0) {
    priorityItems.push({
      title: "Keep tracking weekly",
      text: "Your money system is set up. Keep logging transactions and reviewing goals.",
      tag: "Maintain",
      score: 40
    });
  }

  return priorityItems.sort(function (a, b) {
    return b.score - a.score;
  });
}

function renderPriorityList() {
  const priorityList = document.getElementById("priorityList");
  const items = buildPriorityItems().slice(0, 5);

  priorityList.innerHTML = "";

  if (items.length === 0) {
    priorityList.innerHTML = `
      <div class="empty-priority">
        Add money data to build your priority queue.
      </div>
    `;
    return;
  }

  items.forEach(function (item, index) {
    const priorityItem = document.createElement("div");
    priorityItem.className = "priority-item";

    priorityItem.innerHTML = `
      <div class="priority-rank">${index + 1}</div>

      <div>
        <h4>${escapeHTML(item.title)}</h4>
        <p>${escapeHTML(item.text)}</p>
      </div>

      <span class="priority-tag">${escapeHTML(item.tag)}</span>
    `;

    priorityList.appendChild(priorityItem);
  });
}

function renderEnvelopeBoard() {
  const listMap = {
    Needs: document.getElementById("needsList"),
    Wants: document.getElementById("wantsList"),
    Savings: document.getElementById("savingsList"),
    Debt: document.getElementById("debtBudgetList")
  };

  document.getElementById("needsTotalDisplay").textContent =
    formatCurrency(getTypeBudgetTotal("Needs"));

  document.getElementById("wantsTotalDisplay").textContent =
    formatCurrency(getTypeBudgetTotal("Wants"));

  document.getElementById("savingsBudgetDisplay").textContent =
    formatCurrency(getTypeBudgetTotal("Savings"));

  document.getElementById("debtBudgetDisplay").textContent =
    formatCurrency(getTypeBudgetTotal("Debt"));

  Object.keys(listMap).forEach(function (type) {
    const list = listMap[type];

    const matchingCategories = categories.filter(function (category) {
      return category.categoryType === type;
    });

    list.innerHTML = "";

    if (matchingCategories.length === 0) {
      list.innerHTML = `<div class="empty-state">No ${type.toLowerCase()} categories yet.</div>`;
      return;
    }

    matchingCategories.forEach(function (category) {
      const limit = Number(category.categoryLimit) || 0;
      const spent = getCategorySpent(category.categoryName);
      const percent = limit > 0 ? Math.min((spent / limit) * 100, 150) : 0;

      let progressClass = "";

      if (percent >= 100) {
        progressClass = "danger";
      } else if (percent >= 80) {
        progressClass = "warning";
      }

      const card = document.createElement("article");
      card.className = "envelope-card";

      card.innerHTML = `
        <div class="envelope-card-header">
          <div>
            <h4>${escapeHTML(category.categoryName)}</h4>
            <p>${formatCurrency(spent)} spent of ${formatCurrency(limit)}</p>
          </div>
        </div>

        <div class="progress-track">
          <div class="progress-fill ${progressClass}" style="width: ${Math.min(percent, 100)}%"></div>
        </div>

        <div class="pill-row">
          <span class="pill pill-${category.categoryType.toLowerCase()}">${escapeHTML(category.categoryType)}</span>
          <span class="pill pill-${category.categoryPriority.toLowerCase()}">${escapeHTML(category.categoryPriority)}</span>
        </div>
      `;

      list.appendChild(card);
    });
  });
}

function renderGoals() {
  const goalList = document.getElementById("goalList");

  goalList.innerHTML = "";

  if (goals.length === 0) {
    goalList.innerHTML = `<div class="empty-state">No savings goals yet.</div>`;
    return;
  }

  goals.forEach(function (goal) {
    const target = Number(goal.goalTarget) || 0;
    const saved = Number(goal.goalSaved) || 0;
    const percent = target > 0 ? Math.min((saved / target) * 100, 100) : 0;

    const card = document.createElement("article");
    card.className = "goal-card";

    card.innerHTML = `
      <div class="goal-card-header">
        <div>
          <h4>${escapeHTML(goal.goalName)}</h4>
          <p>${formatCurrency(saved)} saved of ${formatCurrency(target)}</p>
        </div>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width: ${percent}%"></div>
      </div>

      <p>${formatPercent(percent)} funded · Deadline: ${formatDate(goal.goalDeadline)}</p>

      <div class="pill-row">
        <span class="pill pill-${goal.goalPriority.toLowerCase()}">${escapeHTML(goal.goalPriority)} Priority</span>
      </div>
    `;

    goalList.appendChild(card);
  });
}

function renderDebts() {
  const trackedDebtList = document.getElementById("trackedDebtList");

  trackedDebtList.innerHTML = "";

  if (debts.length === 0) {
    trackedDebtList.innerHTML = `<div class="empty-state">No debts tracked yet.</div>`;
    return;
  }

  debts.forEach(function (debt) {
    const balance = Number(debt.debtBalance) || 0;
    const minimum = Number(debt.debtMinimum) || 0;
    const extra = Number(debt.debtExtra) || 0;
    const monthlyPayment = minimum + extra;
    const estimatedMonths = monthlyPayment > 0 ? Math.ceil(balance / monthlyPayment) : null;

    const card = document.createElement("article");
    card.className = "debt-card-item";

    card.innerHTML = `
      <div class="debt-card-header">
        <div>
          <h4>${escapeHTML(debt.debtName)}</h4>
          <p>${formatCurrency(balance)} balance · ${Number(debt.debtApr) || 0}% APR</p>
        </div>
      </div>

      <div class="record-details">
        <div class="detail-box">
          <span class="detail-label">Minimum</span>
          <span class="detail-value">${formatCurrency(minimum)}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Extra</span>
          <span class="detail-value">${formatCurrency(extra)}</span>
        </div>
      </div>

      <p>
        ${estimatedMonths ? `Estimated payoff pace: about ${estimatedMonths} month(s) at current payment.` : "Add a payment amount to estimate payoff pace."}
      </p>
    `;

    trackedDebtList.appendChild(card);
  });
}

function getSearchTerm() {
  return normalizeText(document.getElementById("searchInput").value);
}

function matchesSearch(text) {
  const searchTerm = getSearchTerm();

  if (!searchTerm) {
    return true;
  }

  return normalizeText(text).includes(searchTerm);
}

function getRecordAmount(record, type) {
  if (type === "category") {
    return Number(record.categoryLimit) || 0;
  }

  if (type === "transaction") {
    return Number(record.transactionAmount) || 0;
  }

  if (type === "goal") {
    return Number(record.goalTarget) || 0;
  }

  if (type === "debt") {
    return Number(record.debtBalance) || 0;
  }

  return 0;
}

function sortRecords(records, type) {
  const sortSelect = document.getElementById("sortSelect").value;

  return records.sort(function (a, b) {
    if (sortSelect === "oldest") {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }

    if (sortSelect === "highest") {
      return getRecordAmount(b, type) - getRecordAmount(a, type);
    }

    if (sortSelect === "lowest") {
      return getRecordAmount(a, type) - getRecordAmount(b, type);
    }

    if (sortSelect === "priority") {
      return getPriorityScore(b.categoryPriority || b.goalPriority || "Low") -
        getPriorityScore(a.categoryPriority || a.goalPriority || "Low");
    }

    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}

function renderCategoryRecords() {
  const list = document.getElementById("categoryRecordList");
  const dataType = document.getElementById("dataTypeFilter").value;

  list.innerHTML = "";

  if (dataType !== "All" && dataType !== "Categories") {
    list.innerHTML = `<div class="empty-state">Categories are hidden by the current filter.</div>`;
    return;
  }

  const filtered = sortRecords(
    categories.filter(function (category) {
      return matchesSearch(
        `${category.categoryName} ${category.categoryType} ${category.categoryPriority}`
      );
    }),
    "category"
  );

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state">No matching categories.</div>`;
    return;
  }

  filtered.forEach(function (category) {
    const spent = getCategorySpent(category.categoryName);

    const card = document.createElement("article");
    card.className = "record-card";

    card.innerHTML = `
      <div class="record-card-header">
        <div>
          <h4>${escapeHTML(category.categoryName)}</h4>
          <p>${escapeHTML(category.categoryType)} · ${escapeHTML(category.categoryPriority)} Priority</p>
        </div>
      </div>

      <div class="record-details">
        <div class="detail-box">
          <span class="detail-label">Limit</span>
          <span class="detail-value">${formatCurrency(category.categoryLimit)}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Spent</span>
          <span class="detail-value">${formatCurrency(spent)}</span>
        </div>
      </div>

      <div class="card-actions">
        <button class="edit-button" type="button" data-action="edit" data-record-type="category" data-id="${category.id}">
          Edit
        </button>

        <button class="delete-button" type="button" data-action="delete" data-record-type="category" data-id="${category.id}">
          Delete
        </button>
      </div>
    `;

    list.appendChild(card);
  });
}

function renderTransactionRecords() {
  const list = document.getElementById("transactionRecordList");
  const dataType = document.getElementById("dataTypeFilter").value;

  list.innerHTML = "";

  if (dataType !== "All" && dataType !== "Transactions") {
    list.innerHTML = `<div class="empty-state">Transactions are hidden by the current filter.</div>`;
    return;
  }

  const filtered = sortRecords(
    transactions.filter(function (transaction) {
      return matchesSearch(
        `${transaction.transactionName} ${transaction.transactionCategory} ${transaction.transactionNeedLevel} ${transaction.transactionNotes}`
      );
    }),
    "transaction"
  );

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state">No matching transactions.</div>`;
    return;
  }

  filtered.forEach(function (transaction) {
    const card = document.createElement("article");
    card.className = "record-card";

    card.innerHTML = `
      <div class="record-card-header">
        <div>
          <h4>${escapeHTML(transaction.transactionName)}</h4>
          <p>${formatDate(transaction.transactionDate)} · ${escapeHTML(transaction.transactionCategory)}</p>
        </div>

        <strong>${formatCurrency(transaction.transactionAmount)}</strong>
      </div>

      <div class="pill-row">
        <span class="pill pill-${transaction.transactionNeedLevel.toLowerCase()}">${escapeHTML(transaction.transactionNeedLevel)}</span>
      </div>

      <p>${escapeHTML(transaction.transactionNotes || "No notes added.")}</p>

      <div class="card-actions">
        <button class="edit-button" type="button" data-action="edit" data-record-type="transaction" data-id="${transaction.id}">
          Edit
        </button>

        <button class="delete-button" type="button" data-action="delete" data-record-type="transaction" data-id="${transaction.id}">
          Delete
        </button>
      </div>
    `;

    list.appendChild(card);
  });
}

function renderGoalDebtRecords() {
  const list = document.getElementById("goalDebtRecordList");
  const dataType = document.getElementById("dataTypeFilter").value;

  list.innerHTML = "";

  const showGoals = dataType === "All" || dataType === "Goals";
  const showDebts = dataType === "All" || dataType === "Debts";

  let hasRecords = false;

  if (showGoals) {
    const filteredGoals = sortRecords(
      goals.filter(function (goal) {
        return matchesSearch(`${goal.goalName} ${goal.goalPriority}`);
      }),
      "goal"
    );

    filteredGoals.forEach(function (goal) {
      hasRecords = true;

      const card = document.createElement("article");
      card.className = "record-card";

      card.innerHTML = `
        <div class="record-card-header">
          <div>
            <h4>${escapeHTML(goal.goalName)}</h4>
            <p>Savings Goal · ${escapeHTML(goal.goalPriority)} Priority</p>
          </div>

          <strong>${formatCurrency(goal.goalTarget)}</strong>
        </div>

        <p>${formatCurrency(goal.goalSaved)} saved · Deadline: ${formatDate(goal.goalDeadline)}</p>

        <div class="card-actions">
          <button class="edit-button" type="button" data-action="edit" data-record-type="goal" data-id="${goal.id}">
            Edit
          </button>

          <button class="delete-button" type="button" data-action="delete" data-record-type="goal" data-id="${goal.id}">
            Delete
          </button>
        </div>
      `;

      list.appendChild(card);
    });
  }

  if (showDebts) {
    const filteredDebts = sortRecords(
      debts.filter(function (debt) {
        return matchesSearch(`${debt.debtName} ${debt.debtApr}`);
      }),
      "debt"
    );

    filteredDebts.forEach(function (debt) {
      hasRecords = true;

      const card = document.createElement("article");
      card.className = "record-card";

      card.innerHTML = `
        <div class="record-card-header">
          <div>
            <h4>${escapeHTML(debt.debtName)}</h4>
            <p>Debt · ${Number(debt.debtApr) || 0}% APR</p>
          </div>

          <strong>${formatCurrency(debt.debtBalance)}</strong>
        </div>

        <p>Minimum: ${formatCurrency(debt.debtMinimum)} · Extra: ${formatCurrency(debt.debtExtra)}</p>

        <div class="card-actions">
          <button class="edit-button" type="button" data-action="edit" data-record-type="debt" data-id="${debt.id}">
            Edit
          </button>

          <button class="delete-button" type="button" data-action="delete" data-record-type="debt" data-id="${debt.id}">
            Delete
          </button>
        </div>
      `;

      list.appendChild(card);
    });
  }

  if (!hasRecords) {
    list.innerHTML = `<div class="empty-state">No matching goals or debts.</div>`;
  }
}

function renderRecords() {
  renderCategoryRecords();
  renderTransactionRecords();
  renderGoalDebtRecords();
}

function renderApp() {
  updateSetupForm();
  updateSnapshot();
  updateInsights();
  renderPriorityList();
  renderEnvelopeBoard();
  renderGoals();
  renderDebts();
  renderRecords();
}

function handleMoneySetupSubmit(event) {
  event.preventDefault();

  moneySetup = {
    budgetMonth: document.getElementById("budgetMonth").value || getCurrentMonthString(),
    monthlyIncome: Number(document.getElementById("monthlyIncome").value) || 0,
    monthlySavingsTarget: Number(document.getElementById("monthlySavingsTarget").value) || 0,
    emergencyFundTarget: Number(document.getElementById("emergencyFundTarget").value) || 0,
    budgetStyle: document.getElementById("budgetStyle").value,
    moneyNotes: document.getElementById("moneyNotes").value.trim()
  };

  saveSetup();
  renderApp();

  showToast("Money map saved. Your financial snapshot has been updated.", "success");
}

function handleCategorySubmit(event) {
  event.preventDefault();

  const categoryName = document.getElementById("categoryName").value.trim();
  const categoryLimit = Number(document.getElementById("categoryLimit").value) || 0;

  if (!categoryName || categoryLimit <= 0) {
    showToast("Enter a category name and monthly limit greater than 0.", "error");
    return;
  }

  const categoryData = {
    categoryName: categoryName,
    categoryLimit: categoryLimit,
    categoryType: document.getElementById("categoryType").value,
    categoryPriority: document.getElementById("categoryPriority").value
  };

  if (editState.categoryId) {
    categories = categories.map(function (category) {
      if (category.id !== editState.categoryId) {
        return category;
      }

      return {
        ...category,
        ...categoryData,
        updatedAt: new Date().toISOString()
      };
    });

    saveCategories();
    document.getElementById("categoryForm").reset();
    clearEditMode("category");
    renderApp();

    showToast("Budget category updated.", "success");
    return;
  }

  const newCategory = {
    id: makeId(),
    ...categoryData,
    createdAt: new Date().toISOString()
  };

  categories.unshift(newCategory);
  saveCategories();

  document.getElementById("categoryForm").reset();

  renderApp();

  showToast("Budget category added.", "success");
}

function handleTransactionSubmit(event) {
  event.preventDefault();

  const transactionName = document.getElementById("transactionName").value.trim();
  const transactionCategory = document.getElementById("transactionCategory").value.trim();
  const transactionAmount = Number(document.getElementById("transactionAmount").value) || 0;

  if (!transactionName || !transactionCategory || transactionAmount <= 0) {
    showToast("Enter a transaction name, category, and amount greater than 0.", "error");
    return;
  }

  const transactionData = {
    transactionDate: document.getElementById("transactionDate").value || getTodayDateString(),
    transactionName: transactionName,
    transactionCategory: transactionCategory,
    transactionAmount: transactionAmount,
    transactionNeedLevel: document.getElementById("transactionNeedLevel").value,
    transactionNotes: document.getElementById("transactionNotes").value.trim()
  };

  if (editState.transactionId) {
    transactions = transactions.map(function (transaction) {
      if (transaction.id !== editState.transactionId) {
        return transaction;
      }

      return {
        ...transaction,
        ...transactionData,
        updatedAt: new Date().toISOString()
      };
    });

    saveTransactions();
    document.getElementById("transactionForm").reset();
    document.getElementById("transactionDate").value = getTodayDateString();
    clearEditMode("transaction");
    renderApp();

    showToast("Transaction updated.", "success");
    return;
  }

  const newTransaction = {
    id: makeId(),
    ...transactionData,
    createdAt: new Date().toISOString()
  };

  transactions.unshift(newTransaction);
  saveTransactions();

  document.getElementById("transactionForm").reset();
  document.getElementById("transactionDate").value = getTodayDateString();

  renderApp();

  showToast("Transaction added. Spending totals updated.", "success");
}

function handleGoalSubmit(event) {
  event.preventDefault();

  const goalName = document.getElementById("goalName").value.trim();
  const goalTarget = Number(document.getElementById("goalTarget").value) || 0;
  const goalSaved = Number(document.getElementById("goalSaved").value) || 0;

  if (!goalName || goalTarget <= 0) {
    showToast("Enter a goal name and target amount greater than 0.", "error");
    return;
  }

  const goalData = {
    goalName: goalName,
    goalTarget: goalTarget,
    goalSaved: goalSaved,
    goalDeadline: document.getElementById("goalDeadline").value,
    goalPriority: document.getElementById("goalPriority").value
  };

  if (editState.goalId) {
    goals = goals.map(function (goal) {
      if (goal.id !== editState.goalId) {
        return goal;
      }

      return {
        ...goal,
        ...goalData,
        updatedAt: new Date().toISOString()
      };
    });

    saveGoals();
    document.getElementById("goalForm").reset();
    clearEditMode("goal");
    renderApp();

    showToast("Savings goal updated.", "success");
    return;
  }

  const newGoal = {
    id: makeId(),
    ...goalData,
    createdAt: new Date().toISOString()
  };

  goals.unshift(newGoal);
  saveGoals();

  document.getElementById("goalForm").reset();

  renderApp();

  showToast("Savings goal added.", "success");
}

function handleDebtSubmit(event) {
  event.preventDefault();

  const debtName = document.getElementById("debtName").value.trim();
  const debtBalance = Number(document.getElementById("debtBalance").value) || 0;

  if (!debtName || debtBalance <= 0) {
    showToast("Enter a debt name and balance greater than 0.", "error");
    return;
  }

  const debtData = {
    debtName: debtName,
    debtBalance: debtBalance,
    debtApr: Number(document.getElementById("debtApr").value) || 0,
    debtMinimum: Number(document.getElementById("debtMinimum").value) || 0,
    debtExtra: Number(document.getElementById("debtExtra").value) || 0
  };

  if (editState.debtId) {
    debts = debts.map(function (debt) {
      if (debt.id !== editState.debtId) {
        return debt;
      }

      return {
        ...debt,
        ...debtData,
        updatedAt: new Date().toISOString()
      };
    });

    saveDebts();
    document.getElementById("debtForm").reset();
    clearEditMode("debt");
    renderApp();

    showToast("Debt updated.", "success");
    return;
  }

  const newDebt = {
    id: makeId(),
    ...debtData,
    createdAt: new Date().toISOString()
  };

  debts.unshift(newDebt);
  saveDebts();

  document.getElementById("debtForm").reset();

  renderApp();

  showToast("Debt added to payoff strategy.", "success");
}

function startEditCategory(id) {
  const category = categories.find(function (item) {
    return item.id === id;
  });

  if (!category) {
    showToast("Category not found.", "error");
    return;
  }

  document.getElementById("categoryName").value = category.categoryName;
  document.getElementById("categoryLimit").value = category.categoryLimit;
  document.getElementById("categoryType").value = category.categoryType;
  document.getElementById("categoryPriority").value = category.categoryPriority;

  setEditMode("category", id);

  document.getElementById("budget-lab").scrollIntoView({
    behavior: "smooth"
  });

  showToast("Category loaded for editing.", "success");
}

function startEditTransaction(id) {
  const transaction = transactions.find(function (item) {
    return item.id === id;
  });

  if (!transaction) {
    showToast("Transaction not found.", "error");
    return;
  }

  document.getElementById("transactionDate").value = transaction.transactionDate;
  document.getElementById("transactionName").value = transaction.transactionName;
  document.getElementById("transactionCategory").value = transaction.transactionCategory;
  document.getElementById("transactionAmount").value = transaction.transactionAmount;
  document.getElementById("transactionNeedLevel").value = transaction.transactionNeedLevel;
  document.getElementById("transactionNotes").value = transaction.transactionNotes;

  setEditMode("transaction", id);

  document.getElementById("budget-lab").scrollIntoView({
    behavior: "smooth"
  });

  showToast("Transaction loaded for editing.", "success");
}

function startEditGoal(id) {
  const goal = goals.find(function (item) {
    return item.id === id;
  });

  if (!goal) {
    showToast("Goal not found.", "error");
    return;
  }

  document.getElementById("goalName").value = goal.goalName;
  document.getElementById("goalTarget").value = goal.goalTarget;
  document.getElementById("goalSaved").value = goal.goalSaved;
  document.getElementById("goalDeadline").value = goal.goalDeadline;
  document.getElementById("goalPriority").value = goal.goalPriority;

  setEditMode("goal", id);

  document.getElementById("savings-vault").scrollIntoView({
    behavior: "smooth"
  });

  showToast("Savings goal loaded for editing.", "success");
}

function startEditDebt(id) {
  const debt = debts.find(function (item) {
    return item.id === id;
  });

  if (!debt) {
    showToast("Debt not found.", "error");
    return;
  }

  document.getElementById("debtName").value = debt.debtName;
  document.getElementById("debtBalance").value = debt.debtBalance;
  document.getElementById("debtApr").value = debt.debtApr;
  document.getElementById("debtMinimum").value = debt.debtMinimum;
  document.getElementById("debtExtra").value = debt.debtExtra;

  setEditMode("debt", id);

  document.getElementById("debt-strategy").scrollIntoView({
    behavior: "smooth"
  });

  showToast("Debt loaded for editing.", "success");
}

function handleRecordAction(event) {
  const button = event.target.closest(".delete-button, .edit-button");

  if (!button) {
    return;
  }

  const recordType = button.dataset.recordType;
  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "edit") {
    if (recordType === "category") {
      startEditCategory(id);
    }

    if (recordType === "transaction") {
      startEditTransaction(id);
    }

    if (recordType === "goal") {
      startEditGoal(id);
    }

    if (recordType === "debt") {
      startEditDebt(id);
    }

    return;
  }

  const confirmed = confirm("Delete this item?");

  if (!confirmed) {
    return;
  }

  if (recordType === "category") {
    categories = categories.filter(function (item) {
      return item.id !== id;
    });

    if (editState.categoryId === id) {
      document.getElementById("categoryForm").reset();
      clearEditMode("category");
    }

    saveCategories();
  }

  if (recordType === "transaction") {
    transactions = transactions.filter(function (item) {
      return item.id !== id;
    });

    if (editState.transactionId === id) {
      document.getElementById("transactionForm").reset();
      document.getElementById("transactionDate").value = getTodayDateString();
      clearEditMode("transaction");
    }

    saveTransactions();
  }

  if (recordType === "goal") {
    goals = goals.filter(function (item) {
      return item.id !== id;
    });

    if (editState.goalId === id) {
      document.getElementById("goalForm").reset();
      clearEditMode("goal");
    }

    saveGoals();
  }

  if (recordType === "debt") {
    debts = debts.filter(function (item) {
      return item.id !== id;
    });

    if (editState.debtId === id) {
      document.getElementById("debtForm").reset();
      clearEditMode("debt");
    }

    saveDebts();
  }

  renderApp();

  showToast("Item deleted.", "success");
}

function handleClearAll() {
  const confirmed = confirm(
    "Reset all MoneyQuest data? This will remove setup, categories, transactions, goals, and debts."
  );

  if (!confirmed) {
    return;
  }

  moneySetup = {
    budgetMonth: getCurrentMonthString(),
    monthlyIncome: 0,
    monthlySavingsTarget: 0,
    emergencyFundTarget: 0,
    budgetStyle: "Balanced",
    moneyNotes: ""
  };

  categories = [];
  transactions = [];
  goals = [];
  debts = [];

  saveSetup();
  saveCategories();
  saveTransactions();
  saveGoals();
  saveDebts();

  document.getElementById("categoryForm").reset();
  document.getElementById("transactionForm").reset();
  document.getElementById("goalForm").reset();
  document.getElementById("debtForm").reset();

  document.getElementById("transactionDate").value = getTodayDateString();

  clearAllEditModes();
  renderApp();

  showToast("All MoneyQuest data has been reset.", "success");
}

function convertToCSV() {
  const rows = [
    ["Type", "Name", "Group", "Amount", "Secondary Amount", "Priority or Need", "Date", "Notes"]
  ];

  categories.forEach(function (category) {
    rows.push([
      "Category",
      category.categoryName,
      category.categoryType,
      category.categoryLimit,
      "",
      category.categoryPriority,
      "",
      ""
    ]);
  });

  transactions.forEach(function (transaction) {
    rows.push([
      "Transaction",
      transaction.transactionName,
      transaction.transactionCategory,
      transaction.transactionAmount,
      "",
      transaction.transactionNeedLevel,
      transaction.transactionDate,
      transaction.transactionNotes
    ]);
  });

  goals.forEach(function (goal) {
    rows.push([
      "Savings Goal",
      goal.goalName,
      "Goal",
      goal.goalTarget,
      goal.goalSaved,
      goal.goalPriority,
      goal.goalDeadline,
      ""
    ]);
  });

  debts.forEach(function (debt) {
    rows.push([
      "Debt",
      debt.debtName,
      "Debt",
      debt.debtBalance,
      (Number(debt.debtMinimum) || 0) + (Number(debt.debtExtra) || 0),
      `${Number(debt.debtApr) || 0}% APR`,
      "",
      ""
    ]);
  });

  return rows
    .map(function (row) {
      return row
        .map(function (value) {
          const stringValue = String(value || "");
          return `"${stringValue.replaceAll('"', '""')}"`;
        })
        .join(",");
    })
    .join("\n");
}

function handleExportCSV() {
  if (
    categories.length === 0 &&
    transactions.length === 0 &&
    goals.length === 0 &&
    debts.length === 0
  ) {
    showToast("Add money data before exporting CSV.", "warning");
    return;
  }

  const csvContent = convertToCSV();

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);

  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = "moneyquest-ai-financial-data.csv";
  downloadLink.click();

  URL.revokeObjectURL(url);

  showToast("CSV exported.", "success");
}

function getBackupData() {
  return {
    appName: "MoneyQuest AI",
    backupVersion: "1.0",
    exportedAt: new Date().toISOString(),
    moneySetup: moneySetup,
    categories: categories,
    transactions: transactions,
    goals: goals,
    debts: debts
  };
}

function handleExportBackup() {
  const backupData = getBackupData();

  const backupContent = JSON.stringify(backupData, null, 2);

  const blob = new Blob([backupContent], {
    type: "application/json;charset=utf-8;"
  });

  const today = getTodayDateString();

  const url = URL.createObjectURL(blob);

  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = `moneyquest-ai-backup-${today}.json`;
  downloadLink.click();

  URL.revokeObjectURL(url);

  document.getElementById("backupStatusText").textContent =
    `Backup exported on ${formatDate(today)}. Save this file somewhere safe.`;

  showToast("Backup exported. Your money plan is protected.", "success");
}

function handleImportBackupClick() {
  document.getElementById("backupFileInput").click();
}

function isValidBackupData(data) {
  return (
    data &&
    typeof data === "object" &&
    data.moneySetup &&
    Array.isArray(data.categories) &&
    Array.isArray(data.transactions) &&
    Array.isArray(data.goals) &&
    Array.isArray(data.debts)
  );
}

function handleImportBackup(event) {
  const file = event.target.files[0];

  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.onload = function (loadEvent) {
    try {
      const importedData = JSON.parse(loadEvent.target.result);

      if (!isValidBackupData(importedData)) {
        showToast("This file does not look like a valid MoneyQuest backup.", "error");
        event.target.value = "";
        return;
      }

      const confirmed = confirm(
        "Import this backup? This will replace your current MoneyQuest data."
      );

      if (!confirmed) {
        event.target.value = "";
        return;
      }

      moneySetup = {
        budgetMonth: importedData.moneySetup.budgetMonth || getCurrentMonthString(),
        monthlyIncome: Number(importedData.moneySetup.monthlyIncome) || 0,
        monthlySavingsTarget: Number(importedData.moneySetup.monthlySavingsTarget) || 0,
        emergencyFundTarget: Number(importedData.moneySetup.emergencyFundTarget) || 0,
        budgetStyle: importedData.moneySetup.budgetStyle || "Balanced",
        moneyNotes: importedData.moneySetup.moneyNotes || ""
      };

      categories = importedData.categories.map(function (category) {
        return {
          id: category.id || makeId(),
          categoryName: category.categoryName || "Untitled Category",
          categoryLimit: Number(category.categoryLimit) || 0,
          categoryType: category.categoryType || "Needs",
          categoryPriority: category.categoryPriority || "Medium",
          createdAt: category.createdAt || new Date().toISOString(),
          updatedAt: category.updatedAt || ""
        };
      });

      transactions = importedData.transactions.map(function (transaction) {
        return {
          id: transaction.id || makeId(),
          transactionDate: transaction.transactionDate || getTodayDateString(),
          transactionName: transaction.transactionName || "Untitled Transaction",
          transactionCategory: transaction.transactionCategory || "Uncategorized",
          transactionAmount: Number(transaction.transactionAmount) || 0,
          transactionNeedLevel: transaction.transactionNeedLevel || "Useful",
          transactionNotes: transaction.transactionNotes || "",
          createdAt: transaction.createdAt || new Date().toISOString(),
          updatedAt: transaction.updatedAt || ""
        };
      });

      goals = importedData.goals.map(function (goal) {
        return {
          id: goal.id || makeId(),
          goalName: goal.goalName || "Untitled Goal",
          goalTarget: Number(goal.goalTarget) || 0,
          goalSaved: Number(goal.goalSaved) || 0,
          goalDeadline: goal.goalDeadline || "",
          goalPriority: goal.goalPriority || "Medium",
          createdAt: goal.createdAt || new Date().toISOString(),
          updatedAt: goal.updatedAt || ""
        };
      });

      debts = importedData.debts.map(function (debt) {
        return {
          id: debt.id || makeId(),
          debtName: debt.debtName || "Untitled Debt",
          debtBalance: Number(debt.debtBalance) || 0,
          debtApr: Number(debt.debtApr) || 0,
          debtMinimum: Number(debt.debtMinimum) || 0,
          debtExtra: Number(debt.debtExtra) || 0,
          createdAt: debt.createdAt || new Date().toISOString(),
          updatedAt: debt.updatedAt || ""
        };
      });

      saveSetup();
      saveCategories();
      saveTransactions();
      saveGoals();
      saveDebts();

      clearAllEditModes();
      renderApp();

      document.getElementById("backupStatusText").textContent =
        `Backup imported successfully. Restored ${categories.length} categories, ${transactions.length} transactions, ${goals.length} goals, and ${debts.length} debts.`;

      showToast("Backup imported. Your MoneyQuest data has been restored.", "success");
    } catch (error) {
      showToast("Import failed. Please choose a valid MoneyQuest backup file.", "error");
    }

    event.target.value = "";
  };

  reader.readAsText(file);
}

function loadDemoData() {
  clearAllEditModes();

  moneySetup = {
    budgetMonth: getCurrentMonthString(),
    monthlyIncome: 3200,
    monthlySavingsTarget: 650,
    emergencyFundTarget: 5000,
    budgetStyle: "Balanced",
    moneyNotes:
      "Demo budget focused on saving, reducing impulse spending, paying down debt, and building a financial cushion."
  };

  categories = [
    {
      id: makeId(),
      categoryName: "Rent",
      categoryLimit: 900,
      categoryType: "Needs",
      categoryPriority: "High",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      categoryName: "Groceries",
      categoryLimit: 450,
      categoryType: "Needs",
      categoryPriority: "High",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      categoryName: "Gas",
      categoryLimit: 280,
      categoryType: "Needs",
      categoryPriority: "High",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      categoryName: "Dining Out",
      categoryLimit: 160,
      categoryType: "Wants",
      categoryPriority: "Medium",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      categoryName: "Fun Money",
      categoryLimit: 120,
      categoryType: "Wants",
      categoryPriority: "Low",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      categoryName: "Emergency Fund",
      categoryLimit: 250,
      categoryType: "Savings",
      categoryPriority: "High",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      categoryName: "Vacation Savings",
      categoryLimit: 400,
      categoryType: "Savings",
      categoryPriority: "High",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      categoryName: "Credit Card Payment",
      categoryLimit: 200,
      categoryType: "Debt",
      categoryPriority: "High",
      createdAt: new Date().toISOString()
    }
  ];

  transactions = [
    {
      id: makeId(),
      transactionDate: getTodayDateString(),
      transactionName: "Grocery Run",
      transactionCategory: "Groceries",
      transactionAmount: 92.47,
      transactionNeedLevel: "Essential",
      transactionNotes: "Food for the week.",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      transactionDate: getFutureDate(-1),
      transactionName: "Gas Fill-Up",
      transactionCategory: "Gas",
      transactionAmount: 58.25,
      transactionNeedLevel: "Essential",
      transactionNotes: "Commute fuel.",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      transactionDate: getFutureDate(-2),
      transactionName: "Coffee",
      transactionCategory: "Dining Out",
      transactionAmount: 7.85,
      transactionNeedLevel: "Optional",
      transactionNotes: "Small treat.",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      transactionDate: getFutureDate(-3),
      transactionName: "DoorDash Dinner",
      transactionCategory: "Dining Out",
      transactionAmount: 32.18,
      transactionNeedLevel: "Impulse",
      transactionNotes: "Could meal prep next time.",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      transactionDate: getFutureDate(-4),
      transactionName: "Credit Card Payment",
      transactionCategory: "Credit Card Payment",
      transactionAmount: 150,
      transactionNeedLevel: "Essential",
      transactionNotes: "Debt payoff progress.",
      createdAt: new Date().toISOString()
    }
  ];

  goals = [
    {
      id: makeId(),
      goalName: "Emergency Fund",
      goalTarget: 5000,
      goalSaved: 850,
      goalDeadline: getFutureDate(180),
      goalPriority: "High",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      goalName: "Vacation Fund",
      goalTarget: 6000,
      goalSaved: 1500,
      goalDeadline: getFutureDate(240),
      goalPriority: "High",
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      goalName: "Starter Investment Fund",
      goalTarget: 500,
      goalSaved: 75,
      goalDeadline: getFutureDate(90),
      goalPriority: "Medium",
      createdAt: new Date().toISOString()
    }
  ];

  debts = [
    {
      id: makeId(),
      debtName: "Credit Card",
      debtBalance: 1200,
      debtApr: 24.99,
      debtMinimum: 50,
      debtExtra: 100,
      createdAt: new Date().toISOString()
    },
    {
      id: makeId(),
      debtName: "Laptop Financing",
      debtBalance: 650,
      debtApr: 0,
      debtMinimum: 75,
      debtExtra: 25,
      createdAt: new Date().toISOString()
    }
  ];

  saveSetup();
  saveCategories();
  saveTransactions();
  saveGoals();
  saveDebts();

  document.getElementById("categoryForm").reset();
  document.getElementById("transactionForm").reset();
  document.getElementById("goalForm").reset();
  document.getElementById("debtForm").reset();

  document.getElementById("transactionDate").value = getTodayDateString();

  renderApp();

  showToast("Demo financial plan loaded.", "success");

  document.getElementById("wealth-command").scrollIntoView({
    behavior: "smooth"
  });
}

function setupEventListeners() {
  document.getElementById("moneySetupForm").addEventListener("submit", handleMoneySetupSubmit);
  document.getElementById("categoryForm").addEventListener("submit", handleCategorySubmit);
  document.getElementById("transactionForm").addEventListener("submit", handleTransactionSubmit);
  document.getElementById("goalForm").addEventListener("submit", handleGoalSubmit);
  document.getElementById("debtForm").addEventListener("submit", handleDebtSubmit);

  document.getElementById("loadDemoButton").addEventListener("click", loadDemoData);
  document.getElementById("exportCsvButton").addEventListener("click", handleExportCSV);
  document.getElementById("clearAllButton").addEventListener("click", handleClearAll);

  document.getElementById("backupExportButton").addEventListener("click", handleExportBackup);
  document.getElementById("backupImportButton").addEventListener("click", handleImportBackupClick);
  document.getElementById("backupFileInput").addEventListener("change", handleImportBackup);

  document.getElementById("scrollToMoneyMapButton").addEventListener("click", function () {
    document.getElementById("money-map").scrollIntoView({
      behavior: "smooth"
    });
  });

  document.getElementById("scrollToBudgetButton").addEventListener("click", function () {
    document.getElementById("budget-lab").scrollIntoView({
      behavior: "smooth"
    });
  });

  document.getElementById("searchInput").addEventListener("input", renderRecords);
  document.getElementById("dataTypeFilter").addEventListener("change", renderRecords);
  document.getElementById("sortSelect").addEventListener("change", renderRecords);

  document.getElementById("money-report").addEventListener("click", handleRecordAction);

  document.getElementById("cancelCategoryEditButton").addEventListener("click", function () {
    document.getElementById("categoryForm").reset();
    clearEditMode("category");
    showToast("Category edit cancelled.", "warning");
  });

  document.getElementById("cancelTransactionEditButton").addEventListener("click", function () {
    document.getElementById("transactionForm").reset();
    document.getElementById("transactionDate").value = getTodayDateString();
    clearEditMode("transaction");
    showToast("Transaction edit cancelled.", "warning");
  });

  document.getElementById("cancelGoalEditButton").addEventListener("click", function () {
    document.getElementById("goalForm").reset();
    clearEditMode("goal");
    showToast("Goal edit cancelled.", "warning");
  });

  document.getElementById("cancelDebtEditButton").addEventListener("click", function () {
    document.getElementById("debtForm").reset();
    clearEditMode("debt");
    showToast("Debt edit cancelled.", "warning");
  });
}

function initializeApp() {
  setupThemeToggle();
  setupEventListeners();

  document.getElementById("transactionDate").value = getTodayDateString();
  document.getElementById("budgetMonth").value =
    moneySetup.budgetMonth || getCurrentMonthString();

  renderApp();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp);
} else {
  initializeApp();
}