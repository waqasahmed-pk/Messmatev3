/* =========================================================
   MessMate2.0 — State, Persistence & Calculation Engine
   ========================================================= */

window.MM = window.MM || {};

const STORAGE_KEY = 'messmate2_state_v1';
const SNAPSHOT_KEY = 'messmate2_pre_sync_snapshot';
const FB_CONFIG_KEY = 'messmate2_fb_config_v1';

MM.uid = function(prefix = 'id') {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
};

MM.todayISO = function() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

MM.fmtDateShort = function(iso) {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const mIdx = parseInt(parts[1], 10) - 1;
  return `${parseInt(parts[2], 10)} ${months[mIdx] || parts[1]}`;
};

MM.esc = function(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

MM.round2 = function(num) {
  return Math.round((Number(num) || 0) * 100) / 100;
};

MM.fmtNum = function(num) {
  const n = MM.round2(num);
  const isInt = Math.abs(n - Math.round(n)) < 0.001;
  return n.toLocaleString('en-US', {
    minimumFractionDigits: isInt ? 0 : 2,
    maximumFractionDigits: 2
  });
};

MM.fmtMoney = function(num, showSign = false) {
  const cur = (MM.state && MM.state.settings && MM.state.settings.currency) || 'Rs.';
  const n = MM.round2(num);
  if (n < 0) {
    return `-${cur} ${MM.fmtNum(Math.abs(n))}`;
  }
  const prefix = showSign && n > 0 ? '+' : '';
  return `${prefix}${cur} ${MM.fmtNum(n)}`;
};

MM.createDefaultState = function() {
  const today = MM.todayISO();
  const defaultMembers = [
    { id: 'm_1', name: 'Waqas' },
    { id: 'm_2', name: 'Member 2' },
    { id: 'm_3', name: 'Member 3' },
    { id: 'm_4', name: 'Member 4' },
    { id: 'm_5', name: 'Member 5' },
    { id: 'm_6', name: 'Member 6' },
    { id: 'm_7', name: 'Member 7' },
    { id: 'm_8', name: 'Member 8' }
  ];

  const defaultDeposits = defaultMembers.map((m) => ({
    id: MM.uid('dep'),
    memberId: m.id,
    amount: 1000,
    date: today,
    note: 'Initial Pool',
    type: 'deposit'
  }));

  return {
    version: 2,
    updatedAt: Date.now(),
    settings: {
      theme: 'night',
      currency: 'Rs.',
      pin: '',
      tabs: [
        { id: 'mess', label: '8-Friends Mess', icon: '👥', type: 'mess' },
        { id: 'personal', label: 'Personal Finance', icon: '💳', type: 'personal' },
        { id: 'notes', label: 'Important Details', icon: '📌', type: 'notes' },
        { id: 'settings', label: 'Settings', icon: '⚙️', type: 'settings' }
      ]
    },
    mess: {
      members: defaultMembers,
      deposits: defaultDeposits,
      categories: ['Milk', 'Roti', 'Vegetables', 'Chicken', 'Custom'],
      expenses: []
    },
    personal: {
      accounts: [
        { id: 'acc_bank', name: 'Bank', icon: '🏦', budget: 0 },
        { id: 'acc_cash', name: 'Cash', icon: '💵', budget: 0 },
        { id: 'acc_wallet', name: 'EasyPaisa / JazzCash', icon: '📱', budget: 0 }
      ],
      incomeCategories: ['Salary', 'Bonus', 'Freelance', 'Gift', 'Refund', 'Other'],
      expenseCategories: ['Food', 'Bike / Fuel', 'Bills', 'Shopping', 'Health', 'Education', 'Other'],
      transactions: []
    },
    notes: {
      items: [
        {
          id: MM.uid('note'),
          title: 'Welcome to MessMate2.0',
          type: 'checklist',
          content: '',
          checklist: [
            { text: 'Rename members in 8-Friends Mess', done: false },
            { text: 'Add Bank / Cash balances in Personal Finance', done: false },
            { text: 'Export JSON backup or connect Gmail Cloud Sync in Settings', done: false }
          ],
          tag: 'General',
          pinned: true,
          updatedAt: Date.now()
        }
      ]
    },
    customTabsData: {}
  };
};

MM.normalizeState = function(raw) {
  const def = MM.createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const s = Object.assign({}, def, raw);
  s.settings = Object.assign({}, def.settings, raw.settings || {});
  if (!Array.isArray(s.settings.tabs) || s.settings.tabs.length === 0) {
    s.settings.tabs = def.settings.tabs;
  }
  // Ensure core tabs exist
  ['mess', 'personal', 'notes', 'settings'].forEach((coreId) => {
    if (!s.settings.tabs.some(t => t.id === coreId)) {
      const found = def.settings.tabs.find(t => t.id === coreId);
      if (found) s.settings.tabs.push(found);
    }
  });

  s.mess = Object.assign({}, def.mess, raw.mess || {});
  if (!Array.isArray(s.mess.members)) s.mess.members = def.mess.members;
  if (!Array.isArray(s.mess.deposits)) s.mess.deposits = [];
  if (!Array.isArray(s.mess.categories) || s.mess.categories.length === 0) {
    s.mess.categories = def.mess.categories;
  }
  if (!Array.isArray(s.mess.expenses)) s.mess.expenses = [];

  s.personal = Object.assign({}, def.personal, raw.personal || {});
  if (!Array.isArray(s.personal.accounts) || s.personal.accounts.length === 0) {
    s.personal.accounts = def.personal.accounts;
  }
  if (!Array.isArray(s.personal.incomeCategories)) s.personal.incomeCategories = def.personal.incomeCategories;
  if (!Array.isArray(s.personal.expenseCategories)) s.personal.expenseCategories = def.personal.expenseCategories;
  if (!Array.isArray(s.personal.transactions)) s.personal.transactions = [];

  s.notes = Object.assign({}, def.notes, raw.notes || {});
  if (!Array.isArray(s.notes.items)) s.notes.items = [];

  if (!s.customTabsData || typeof s.customTabsData !== 'object') {
    s.customTabsData = {};
  }
  return s;
};

MM.loadState = function() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      MM.state = MM.createDefaultState();
      MM.hasLocalUserData = false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(MM.state));
    } else {
      MM.state = MM.normalizeState(JSON.parse(raw));
      MM.hasLocalUserData = true;
    }
  } catch (e) {
    console.error('Failed to load state:', e);
    MM.state = MM.createDefaultState();
    MM.hasLocalUserData = false;
  }
  return MM.state;
};

MM.saveSnapshot = function() {
  try {
    if (MM.state) {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(MM.state));
    }
  } catch (e) {}
};

MM.saveState = function(options = {}) {
  const { skipCloud = false, reRender = true } = options;
  MM.state.updatedAt = Date.now();
  MM.hasLocalUserData = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(MM.state));
  } catch (e) {
    console.error('LocalStorage save failed:', e);
    if (MM.toast) MM.toast('Storage full! Please export a JSON backup.', true);
  }
  if (!skipCloud && MM.sync && MM.sync.schedulePush) {
    MM.sync.schedulePush();
  }
  if (reRender && MM.render) {
    MM.render();
  }
};

MM.getFirebaseConfig = function() {
  try {
    const saved = localStorage.getItem(FB_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    }
  } catch (e) {}
  if (window.MESSMATE_FIREBASE_CONFIG && window.MESSMATE_FIREBASE_CONFIG.apiKey) {
    return window.MESSMATE_FIREBASE_CONFIG;
  }
  return null;
};

MM.setFirebaseConfig = function(cfg) {
  if (!cfg) {
    localStorage.removeItem(FB_CONFIG_KEY);
  } else {
    localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(cfg));
  }
};

/* ---------- 8-Friends Mess Calculation Engine ---------- */
MM.calcMessSummary = function() {
  const members = MM.state.mess.members;
  const deposits = MM.state.mess.deposits;
  const expenses = MM.state.mess.expenses;
  const memberCount = members.length || 1;

  const wallets = {};
  members.forEach((m) => {
    wallets[m.id] = {
      id: m.id,
      name: m.name,
      deposited: 0,
      adjustments: 0,
      mealCount: 0,
      mealSpent: 0,
      grocerySpent: 0,
      remaining: 0
    };
  });

  let totalPoolCollected = 0;
  deposits.forEach((d) => {
    const amt = Number(d.amount) || 0;
    totalPoolCollected += amt;
    if (wallets[d.memberId]) {
      if (d.type === 'adjustment') {
        wallets[d.memberId].adjustments += amt;
      } else {
        wallets[d.memberId].deposited += amt;
      }
    }
  });

  let totalMeals = 0;
  let totalGroceries = 0;

  expenses.forEach((exp) => {
    const items = Array.isArray(exp.items) ? exp.items : [];
    let expMeal = 0;
    let expGroc = 0;
    items.forEach((it) => {
      const amt = Number(it.amount) || 0;
      if (it.type === 'grocery') expGroc += amt;
      else expMeal += amt;
    });

    totalMeals += expMeal;
    totalGroceries += expGroc;

    // Filter presentIds to existing members
    const validPresent = (exp.presentIds || []).filter(id => !!wallets[id]);
    const presentCount = validPresent.length;

    if (expMeal !== 0 && presentCount > 0) {
      const mealPerHead = expMeal / presentCount;
      validPresent.forEach((id) => {
        wallets[id].mealSpent += mealPerHead;
        wallets[id].mealCount += 1;
      });
    }

    if (expGroc !== 0 && memberCount > 0) {
      const grocPerHead = expGroc / memberCount;
      members.forEach((m) => {
        wallets[m.id].grocerySpent += grocPerHead;
      });
    }
  });

  const memberList = members.map((m) => {
    const w = wallets[m.id];
    const totalIn = w.deposited + w.adjustments;
    const totalOut = w.mealSpent + w.grocerySpent;
    w.remaining = MM.round2(totalIn - totalOut);
    w.deposited = MM.round2(w.deposited);
    w.adjustments = MM.round2(w.adjustments);
    w.mealSpent = MM.round2(w.mealSpent);
    w.grocerySpent = MM.round2(w.grocerySpent);
    return w;
  });

  const totalExpense = MM.round2(totalMeals + totalGroceries);
  const netRemaining = MM.round2(totalPoolCollected - totalExpense);

  return {
    totalPoolCollected: MM.round2(totalPoolCollected),
    totalMeals: MM.round2(totalMeals),
    totalGroceries: MM.round2(totalGroceries),
    totalExpense,
    netRemaining,
    wallets: memberList
  };
};

/* ---------- Personal Finance Calculation Engine ---------- */
MM.calcPersonalSummary = function(filterAccountId = 'all') {
  const accounts = MM.state.personal.accounts;
  const txs = MM.state.personal.transactions;

  const accMap = {};
  accounts.forEach((a) => {
    accMap[a.id] = {
      id: a.id,
      name: a.name,
      icon: a.icon || '💳',
      budget: Number(a.budget) || 0,
      credits: 0,
      expenses: 0,
      balance: 0
    };
  });

  const categoryExpenses = {};
  let totalCredits = 0;
  let totalExpenses = 0;

  txs.forEach((t) => {
    const amt = Number(t.amount) || 0;
    const fromAcc = accMap[t.accountId];
    const toAcc = accMap[t.toAccountId];

    if (t.type === 'credit') {
      if (fromAcc) {
        fromAcc.credits += amt;
        fromAcc.balance += amt;
      }
      if (filterAccountId === 'all' || filterAccountId === t.accountId) {
        totalCredits += amt;
      }
    } else if (t.type === 'expense') {
      if (fromAcc) {
        fromAcc.expenses += amt;
        fromAcc.balance -= amt;
      }
      if (filterAccountId === 'all' || filterAccountId === t.accountId) {
        totalExpenses += amt;
        const cat = t.category || 'Other';
        categoryExpenses[cat] = (categoryExpenses[cat] || 0) + amt;
      }
    } else if (t.type === 'adjustment') {
      if (fromAcc) {
        if (amt >= 0) fromAcc.credits += amt;
        else fromAcc.expenses += Math.abs(amt);
        fromAcc.balance += amt;
      }
      if (filterAccountId === 'all' || filterAccountId === t.accountId) {
        if (amt >= 0) totalCredits += amt;
        else totalExpenses += Math.abs(amt);
      }
    } else if (t.type === 'transfer') {
      if (fromAcc) fromAcc.balance -= amt;
      if (toAcc) toAcc.balance += amt;
    }
  });

  const accountList = accounts.map((a) => {
    const d = accMap[a.id];
    d.credits = MM.round2(d.credits);
    d.expenses = MM.round2(d.expenses);
    d.balance = MM.round2(d.balance);
    return d;
  });

  let remainingBalance = 0;
  let totalBudget = 0;
  if (filterAccountId === 'all') {
    remainingBalance = accountList.reduce((sum, a) => sum + a.balance, 0);
    totalBudget = accountList.reduce((sum, a) => sum + a.budget, 0);
  } else if (accMap[filterAccountId]) {
    remainingBalance = accMap[filterAccountId].balance;
    totalBudget = accMap[filterAccountId].budget;
  }

  return {
    accounts: accountList,
    totalCredits: MM.round2(totalCredits),
    totalExpenses: MM.round2(totalExpenses),
    remainingBalance: MM.round2(remainingBalance),
    totalBudget: MM.round2(totalBudget),
    categoryExpenses
  };
};
