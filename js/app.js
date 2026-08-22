/* ============================================================
   Finance Tracker — app.js
   Chosen optional challenges:
     1. Custom categories
     2. Sort transactions by amount or category
     3. Dark / light mode toggle
   ============================================================ */

'use strict';

// ── Constants & Keys ──────────────────────────────────────────
const STORAGE_KEYS = {
  transactions: 'ft_transactions',
  categories:   'ft_categories',
  theme:        'ft_theme',
  limit:        'ft_limit',
};

const DEFAULT_CATEGORIES = [
  { id: 'c_food',       name: 'Food & Drinks', type: 'expense' },
  { id: 'c_transport',  name: 'Transport',     type: 'expense' },
  { id: 'c_housing',    name: 'Housing',       type: 'expense' },
  { id: 'c_health',     name: 'Health',        type: 'expense' },
  { id: 'c_shopping',   name: 'Shopping',      type: 'expense' },
  { id: 'c_entertainment', name: 'Entertainment', type: 'expense' },
  { id: 'c_education',  name: 'Education',     type: 'both'    },
  { id: 'c_salary',     name: 'Salary',        type: 'income'  },
  { id: 'c_freelance',  name: 'Freelance',     type: 'income'  },
  { id: 'c_investment', name: 'Investment',    type: 'income'  },
  { id: 'c_other',      name: 'Other',         type: 'both'    },
];

const CATEGORY_ICONS = {
  'Food & Drinks': '🍔', Transport: '🚌', Housing: '🏠',
  Health: '❤️', Shopping: '🛍️', Entertainment: '🎮',
  Education: '📚', Salary: '💼', Freelance: '💻',
  Investment: '📈', Other: '✨',
};

function getCategoryIcon(name) {
  return CATEGORY_ICONS[name] || '💰';
}

// ── State ──────────────────────────────────────────────────────
let state = {
  transactions: [],
  categories:   [],
  theme:        'light',
  limit:        0,
};

// ── LocalStorage helpers ───────────────────────────────────────
function saveState() {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(state.transactions));
  localStorage.setItem(STORAGE_KEYS.categories,   JSON.stringify(state.categories));
  localStorage.setItem(STORAGE_KEYS.theme,        state.theme);
  localStorage.setItem(STORAGE_KEYS.limit,        state.limit);
}

function loadState() {
  const txRaw   = localStorage.getItem(STORAGE_KEYS.transactions);
  const catRaw  = localStorage.getItem(STORAGE_KEYS.categories);
  const theme   = localStorage.getItem(STORAGE_KEYS.theme);
  const limit   = localStorage.getItem(STORAGE_KEYS.limit);

  state.transactions = txRaw  ? JSON.parse(txRaw)  : [];
  state.categories   = catRaw ? JSON.parse(catRaw)  : [...DEFAULT_CATEGORIES];
  state.theme        = theme  || 'light';
  state.limit        = limit  ? Number(limit)        : 0;
}

// ── Formatting helpers ─────────────────────────────────────────
function formatRupiah(amount) {
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── DOM references ─────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

const dom = {
  totalBalance:     $('totalBalance'),
  totalIncome:      $('totalIncome'),
  totalExpense:     $('totalExpense'),
  transactionList:  $('transactionList'),
  emptyState:       $('emptyState'),
  limitBanner:      $('limitBanner'),
  limitInfo:        $('limitInfo'),
  // form
  transactionForm:  $('transactionForm'),
  description:      $('description'),
  amount:           $('amount'),
  type:             $('type'),
  category:         $('category'),
  date:             $('date'),
  formError:        $('formError'),
  // categories
  newCatName:       $('newCatName'),
  newCatType:       $('newCatType'),
  addCategoryBtn:   $('addCategoryBtn'),
  categoryList:     $('categoryList'),
  // controls
  filterType:       $('filterType'),
  filterCategory:   $('filterCategory'),
  sortBy:           $('sortBy'),
  // limit
  spendingLimit:    $('spendingLimit'),
  saveLimitBtn:     $('saveLimitBtn'),
  // theme
  themeToggle:      $('themeToggle'),
  themeIcon:        $('themeIcon'),
  themeLabel:       $('themeLabel'),
  // modal
  deleteModal:      $('deleteModal'),
  cancelDelete:     $('cancelDelete'),
  confirmDelete:    $('confirmDelete'),
};

// ── Summary ────────────────────────────────────────────────────
function calcSummary() {
  const income  = state.transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = state.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  dom.totalBalance.textContent = formatRupiah(balance);
  dom.totalIncome.textContent  = formatRupiah(income);
  dom.totalExpense.textContent = formatRupiah(expense);

  // Spending limit check
  if (state.limit > 0 && expense > state.limit) {
    dom.limitBanner.classList.remove('hidden');
    dom.limitInfo.textContent = `Current spending: ${formatRupiah(expense)} / Limit: ${formatRupiah(state.limit)}`;
    dom.limitInfo.style.color = 'var(--color-danger)';
  } else {
    dom.limitBanner.classList.add('hidden');
    if (state.limit > 0) {
      dom.limitInfo.textContent = `Spending: ${formatRupiah(expense)} / Limit: ${formatRupiah(state.limit)}`;
      dom.limitInfo.style.color = 'var(--color-income)';
    } else {
      dom.limitInfo.textContent = 'No limit set.';
      dom.limitInfo.style.color = '';
    }
  }
}

// ── Render Transactions ────────────────────────────────────────
function getFilteredSorted() {
  const filterType = dom.filterType.value;
  const filterCat  = dom.filterCategory.value;
  const sortBy     = dom.sortBy.value;

  let list = [...state.transactions];

  // Filter
  if (filterType !== 'all') list = list.filter(t => t.type === filterType);
  if (filterCat  !== 'all') list = list.filter(t => t.category === filterCat);

  // Sort
  list.sort((a, b) => {
    switch (sortBy) {
      case 'date-desc':     return new Date(b.date) - new Date(a.date);
      case 'date-asc':      return new Date(a.date) - new Date(b.date);
      case 'amount-desc':   return b.amount - a.amount;
      case 'amount-asc':    return a.amount - b.amount;
      case 'category-asc':  return a.category.localeCompare(b.category);
      default:              return 0;
    }
  });

  return list;
}

function renderTransactions() {
  const list = getFilteredSorted();
  const currentExpense = state.transactions
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  // Clear existing items (keep emptyState node)
  Array.from(dom.transactionList.children).forEach(child => {
    if (child.id !== 'emptyState') child.remove();
  });

  if (list.length === 0) {
    dom.emptyState.classList.remove('hidden');
    return;
  }

  dom.emptyState.classList.add('hidden');

  list.forEach(tx => {
    const isOverLimit = state.limit > 0 && tx.type === 'expense' && currentExpense > state.limit;
    const icon = getCategoryIcon(tx.category);
    const sign = tx.type === 'income' ? '+' : '-';

    const li = document.createElement('li');
    li.className = `transaction-item transaction-item--${tx.type}${isOverLimit ? ' transaction-item--over-limit' : ''}`;
    li.dataset.id = tx.id;
    li.innerHTML = `
      <span class="tx-icon" aria-hidden="true">${icon}</span>
      <div class="tx-info">
        <p class="tx-description">${escapeHtml(tx.description)}</p>
        <p class="tx-meta">${escapeHtml(tx.category)} &bull; ${formatDate(tx.date)}</p>
      </div>
      <span class="tx-amount tx-amount--${tx.type}" aria-label="${tx.type} ${formatRupiah(tx.amount)}">
        ${sign}${formatRupiah(tx.amount)}
      </span>
      <div class="tx-actions">
        <button class="btn btn--icon btn--ghost delete-btn" data-id="${tx.id}" aria-label="Delete transaction ${escapeHtml(tx.description)}">🗑️</button>
      </div>
    `;
    dom.transactionList.appendChild(li);
  });
}

// ── Render Category Selects & List ────────────────────────────
function getCategoriesForType(type) {
  return state.categories.filter(c => c.type === type || c.type === 'both');
}

function renderCategorySelects() {
  const currentType = dom.type.value;
  const cats = getCategoriesForType(currentType);
  const prevValue = dom.category.value;

  dom.category.innerHTML = '';
  cats.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = c.name;
    dom.category.appendChild(opt);
  });

  // Restore previous selection if still valid
  if (cats.some(c => c.name === prevValue)) dom.category.value = prevValue;
}

function renderFilterCategorySelect() {
  const prevValue = dom.filterCategory.value;
  dom.filterCategory.innerHTML = '<option value="all">All Categories</option>';
  state.categories.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = c.name;
    dom.filterCategory.appendChild(opt);
  });
  if (dom.filterCategory.querySelector(`option[value="${prevValue}"]`)) {
    dom.filterCategory.value = prevValue;
  }
}

function renderCategoryList() {
  dom.categoryList.innerHTML = '';
  state.categories.forEach(c => {
    const li = document.createElement('li');
    li.className = 'category-item';
    li.innerHTML = `
      <span>
        <span class="category-item__name">${escapeHtml(c.name)}</span>
        <span class="category-item__type badge--${c.type}">${c.type}</span>
      </span>
      ${!DEFAULT_CATEGORIES.some(d => d.id === c.id)
        ? `<button class="btn btn--icon btn--ghost remove-cat-btn" data-id="${c.id}" aria-label="Remove category ${escapeHtml(c.name)}">✕</button>`
        : ''}
    `;
    dom.categoryList.appendChild(li);
  });
}

// ── Add Transaction ────────────────────────────────────────────
function addTransaction(e) {
  e.preventDefault();

  const description = dom.description.value.trim();
  const amount      = parseFloat(dom.amount.value);
  const type        = dom.type.value;
  const category    = dom.category.value;
  const date        = dom.date.value;

  // Validation
  if (!description) return showFormError('Please enter a description.');
  if (!amount || amount <= 0) return showFormError('Please enter a valid amount greater than 0.');
  if (!date) return showFormError('Please select a date.');

  hideFormError();

  const tx = {
    id:          `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    description,
    amount,
    type,
    category,
    date,
  };

  state.transactions.push(tx);
  saveState();
  renderAll();

  // Reset form
  dom.transactionForm.reset();
  dom.date.value = getTodayStr();
  renderCategorySelects();
}

function showFormError(msg) {
  dom.formError.textContent = msg;
  dom.formError.classList.remove('hidden');
}

function hideFormError() {
  dom.formError.textContent = '';
  dom.formError.classList.add('hidden');
}

// ── Delete Transaction ─────────────────────────────────────────
let pendingDeleteId = null;

function openDeleteModal(id) {
  pendingDeleteId = id;
  dom.deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
  pendingDeleteId = null;
  dom.deleteModal.classList.add('hidden');
}

function confirmDelete() {
  if (!pendingDeleteId) return;
  state.transactions = state.transactions.filter(t => t.id !== pendingDeleteId);
  saveState();
  renderAll();
  closeDeleteModal();
}

// ── Add Category ───────────────────────────────────────────────
function addCategory() {
  const name = dom.newCatName.value.trim();
  const type = dom.newCatType.value;

  if (!name) return alert('Please enter a category name.');
  if (state.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
    return alert('A category with this name already exists.');
  }

  state.categories.push({
    id:   `c_custom_${Date.now()}`,
    name,
    type,
  });

  dom.newCatName.value = '';
  saveState();
  renderCategorySelects();
  renderFilterCategorySelect();
  renderCategoryList();
}

function removeCategory(id) {
  const cat = state.categories.find(c => c.id === id);
  if (!cat) return;

  // Check if any transactions use this category
  const inUse = state.transactions.some(t => t.category === cat.name);
  if (inUse) {
    return alert(`Cannot remove "${cat.name}" — it is used by existing transactions.`);
  }

  state.categories = state.categories.filter(c => c.id !== id);
  saveState();
  renderCategorySelects();
  renderFilterCategorySelect();
  renderCategoryList();
}

// ── Spending Limit ─────────────────────────────────────────────
function saveLimit() {
  const val = parseFloat(dom.spendingLimit.value);
  state.limit = isNaN(val) || val < 0 ? 0 : val;
  saveState();
  renderAll();
}

// ── Theme Toggle ───────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'dark') {
    dom.themeIcon.textContent  = '☀️';
    dom.themeLabel.textContent = 'Light Mode';
  } else {
    dom.themeIcon.textContent  = '🌙';
    dom.themeLabel.textContent = 'Dark Mode';
  }
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  applyTheme(state.theme);
  saveState();
}

// ── Render All ─────────────────────────────────────────────────
function renderAll() {
  calcSummary();
  renderCategorySelects();
  renderFilterCategorySelect();
  renderCategoryList();
  renderTransactions();
}

// ── Utility ───────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

// ── Event Listeners ────────────────────────────────────────────
function bindEvents() {
  // Form submit
  dom.transactionForm.addEventListener('submit', addTransaction);

  // Type change → refresh category options
  dom.type.addEventListener('change', renderCategorySelects);

  // Filter / sort change
  dom.filterType.addEventListener('change', renderTransactions);
  dom.filterCategory.addEventListener('change', renderTransactions);
  dom.sortBy.addEventListener('change', renderTransactions);

  // Delete (event delegation on list)
  dom.transactionList.addEventListener('click', (e) => {
    const btn = e.target.closest('.delete-btn');
    if (btn) openDeleteModal(btn.dataset.id);
  });

  // Modal actions
  dom.cancelDelete.addEventListener('click', closeDeleteModal);
  dom.confirmDelete.addEventListener('click', confirmDelete);
  dom.deleteModal.addEventListener('click', (e) => {
    if (e.target === dom.deleteModal) closeDeleteModal();
  });

  // Close modal with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDeleteModal();
  });

  // Add category
  dom.addCategoryBtn.addEventListener('click', addCategory);
  dom.newCatName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addCategory(); }
  });

  // Remove category (event delegation)
  dom.categoryList.addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-cat-btn');
    if (btn) removeCategory(btn.dataset.id);
  });

  // Spending limit
  dom.saveLimitBtn.addEventListener('click', saveLimit);
  dom.spendingLimit.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveLimit();
  });

  // Theme toggle
  dom.themeToggle.addEventListener('click', toggleTheme);
}

// ── Init ───────────────────────────────────────────────────────
function init() {
  loadState();
  applyTheme(state.theme);

  // Pre-fill date field with today
  dom.date.value = getTodayStr();

  // Pre-fill spending limit input
  if (state.limit > 0) dom.spendingLimit.value = state.limit;

  bindEvents();
  renderAll();
}

document.addEventListener('DOMContentLoaded', init);
