const state = {
  role: 'viewer',
  searchQuery: '',
  typeFilter: 'all',
  sortKey: 'date_desc',
  theme: 'dark',
  transactions: [],
  currentEditingId: null,
};

const defaultTransactions = [
  { id: 1, date: '2026-03-25', description: 'Salary deposit', category: 'Salary', amount: 4200.0, type: 'income' },
  { id: 2, date: '2026-03-22', description: 'Grocery run', category: 'Food', amount: 120.75, type: 'expense' },
  { id: 3, date: '2026-03-18', description: 'Internet bill', category: 'Utilities', amount: 62.5, type: 'expense' },
  { id: 4, date: '2026-02-28', description: 'Freelance project', category: 'Salary', amount: 980.0, type: 'income' },
  { id: 5, date: '2026-02-17', description: 'Dinner out', category: 'Food', amount: 54.2, type: 'expense' },
  { id: 6, date: '2026-02-09', description: 'Online shopping', category: 'Shopping', amount: 210.0, type: 'expense' },
  { id: 7, date: '2026-01-15', description: 'Flight booking', category: 'Travel', amount: 560.0, type: 'expense' },
  { id: 8, date: '2026-01-10', description: 'Tax refund', category: 'Salary', amount: 430.0, type: 'income' },
];

const selectors = {
  roleSelect: document.getElementById('roleSelect'),
  themeToggle: document.getElementById('themeToggle'),
  balanceValue: document.getElementById('balanceValue'),
  incomeValue: document.getElementById('incomeValue'),
  expenseValue: document.getElementById('expenseValue'),
  balanceChange: document.getElementById('balanceChange'),
  incomeChange: document.getElementById('incomeChange'),
  expenseChange: document.getElementById('expenseChange'),
  trendCanvas: document.getElementById('trendCanvas'),
  categoryCanvas: document.getElementById('categoryCanvas'),
  categoryBreakdown: document.getElementById('categoryBreakdown'),
  insightsList: document.getElementById('insightsList'),
  searchInput: document.getElementById('searchInput'),
  typeFilter: document.getElementById('typeFilter'),
  sortSelect: document.getElementById('sortSelect'),
  transactionsTable: document.getElementById('transactionsTable'),
  emptyState: document.getElementById('emptyState'),
  adminPanel: document.getElementById('adminPanel'),
  transactionForm: document.getElementById('transactionForm'),
  inputDescription: document.getElementById('inputDescription'),
  inputAmount: document.getElementById('inputAmount'),
  inputDate: document.getElementById('inputDate'),
  inputCategory: document.getElementById('inputCategory'),
  inputType: document.getElementById('inputType'),
  modalDescription: document.getElementById('modalDescription'),
  modalAmount: document.getElementById('modalAmount'),
  modalDate: document.getElementById('modalDate'),
  modalCategory: document.getElementById('modalCategory'),
  modalType: document.getElementById('modalType'),
  modalForm: document.getElementById('modalForm'),
};

function persistState() {
  localStorage.setItem('financeDashboardTransactions', JSON.stringify(state.transactions));
  localStorage.setItem('financeDashboardRole', state.role);
  localStorage.setItem('financeDashboardTheme', state.theme);
}

function loadState() {
  const savedTransactions = localStorage.getItem('financeDashboardTransactions');
  const savedRole = localStorage.getItem('financeDashboardRole');
  const savedTheme = localStorage.getItem('financeDashboardTheme');
  state.transactions = savedTransactions ? JSON.parse(savedTransactions) : [...defaultTransactions];
  state.role = savedRole || 'viewer';
  state.theme = savedTheme || 'dark';
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(value));
}

function getFilteredTransactions() {
  return state.transactions
    .filter((tx) => {
      const matchesType = state.typeFilter === 'all' || tx.type === state.typeFilter;
      const query = state.searchQuery.toLowerCase();
      const matchesSearch = [tx.description, tx.category, tx.type].some((field) => field.toLowerCase().includes(query));
      return matchesType && matchesSearch;
    })
    .sort((a, b) => {
      if (state.sortKey.startsWith('date')) {
        const multiplier = state.sortKey === 'date_asc' ? 1 : -1;
        return (new Date(a.date) - new Date(b.date)) * multiplier;
      }
      const multiplier = state.sortKey === 'amount_asc' ? 1 : -1;
      return (a.amount - b.amount) * multiplier;
    });
}

function summarizeMetrics() {
  const income = state.transactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + tx.amount, 0);
  const expense = state.transactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0);
  const balance = income - expense;
  return { income, expense, balance };
}

function calculateMonthlyTrend() {
  const months = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
  return months.map((label, index) => {
    const monthIndex = (new Date().getMonth() - (5 - index) + 12) % 12;
    const year = new Date().getFullYear() - (new Date().getMonth() - (5 - index) < 0 ? 1 : 0);
    const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const incomeMonth = state.transactions
      .filter((tx) => tx.date.startsWith(monthKey) && tx.type === 'income')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const expenseMonth = state.transactions
      .filter((tx) => tx.date.startsWith(monthKey) && tx.type === 'expense')
      .reduce((sum, tx) => sum + tx.amount, 0);
    return { label, total: incomeMonth - expenseMonth };
  });
}

function calculateCategoryBreakdown() {
  const breakdown = {};
  state.transactions
    .filter((tx) => tx.type === 'expense')
    .forEach((tx) => {
      breakdown[tx.category] = (breakdown[tx.category] || 0) + tx.amount;
    });
  return Object.entries(breakdown)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function setCanvasContext(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

function drawTrendChart() {
  const { ctx, width, height } = setCanvasContext(selectors.trendCanvas);
  const data = calculateMonthlyTrend();
  const padding = 36;
  const availableWidth = width - padding * 2;
  const availableHeight = height - padding * 2;
  const values = data.map((item) => item.total);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max === min ? 1 : max - min;
  const points = data.map((item, index) => {
    const x = padding + (availableWidth * index) / (data.length - 1);
    const normalized = (item.total - min) / range;
    const y = height - padding - normalized * availableHeight;
    return { x, y, label: item.label };
  });

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();

  ctx.lineTo(points[points.length - 1].x, height - padding);
  ctx.lineTo(points[0].x, height - padding);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, padding, 0, height - padding);
  gradient.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
  gradient.addColorStop(1, 'rgba(34, 211, 238, 0.04)');
  ctx.fillStyle = gradient;
  ctx.fill();

  points.forEach((point) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#eef5ff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.9)';
    ctx.stroke();
  });

  ctx.fillStyle = 'rgba(144, 163, 184, 0.9)';
  ctx.font = '12px DM Sans';
  ctx.textAlign = 'center';
  points.forEach((point) => {
    ctx.fillText(point.label, point.x, height - 12);
  });
}

function drawCategoryDonut() {
  const { ctx, width, height } = setCanvasContext(selectors.categoryCanvas);
  const breakdown = calculateCategoryBreakdown();
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.32;
  const innerRadius = radius * 0.55;
  const total = breakdown.reduce((sum, item) => sum + item.amount, 0);
  const colors = ['#22d3ee', '#fb7185', '#fbbf24', '#8b5cf6', '#38bdf8'];

  ctx.clearRect(0, 0, width, height);
  if (total === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.font = '16px DM Sans';
    ctx.fillText('No expense data', centerX, centerY);
    return;
  }

  let startAngle = -Math.PI / 2;
  breakdown.forEach((item, index) => {
    const slice = (item.amount / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[index % colors.length];
    ctx.fill();
    startAngle += slice;
  });

  ctx.beginPath();
  ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 15, 26, 0.96)';
  ctx.fill();

  ctx.fillStyle = 'var(--text)';
  ctx.textAlign = 'center';
  ctx.font = '700 18px DM Sans';
  ctx.fillText('Expenses', centerX, centerY - 10);
  ctx.font = '500 14px DM Sans';
  ctx.fillText(formatCurrency(total), centerX, centerY + 22);
}

function renderSummaryCards() {
  const { income, expense, balance } = summarizeMetrics();
  selectors.balanceValue.textContent = formatCurrency(balance);
  selectors.incomeValue.textContent = formatCurrency(income);
  selectors.expenseValue.textContent = formatCurrency(expense);
  selectors.balanceChange.textContent = `${balance >= 0 ? '+' : '-'}${formatCurrency(Math.abs(balance))} net`;
  selectors.incomeChange.textContent = `+${formatCurrency(income)}`;
  selectors.expenseChange.textContent = `-${formatCurrency(expense)}`;
}

function renderCategoryBreakdown() {
  const items = calculateCategoryBreakdown();
  if (items.length === 0) {
    selectors.categoryBreakdown.innerHTML = '<p class="empty-state">No expense data available.</p>';
    return;
  }
  const totalExpense = items.reduce((sum, item) => sum + item.amount, 0);
  selectors.categoryBreakdown.innerHTML = items
    .map((item) => {
      const percent = Math.round((item.amount / totalExpense) * 100);
      return `
        <div class="breakdown-item">
          <div class="breakdown-row">
            <strong>${item.category}</strong>
            <span>${formatCurrency(item.amount)}</span>
          </div>
          <div class="breakdown-bar">
            <div class="breakdown-fill" style="width: ${percent}%;"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderInsights() {
  const expenseItems = calculateCategoryBreakdown();
  const highestCategory = expenseItems[0]?.category || 'None';
  const monthlyTrend = calculateMonthlyTrend();
  const latest = monthlyTrend[monthlyTrend.length - 1]?.total || 0;
  const previous = monthlyTrend[monthlyTrend.length - 2]?.total || 0;
  const comparison = latest - previous;
  const comparisonText = comparison >= 0 ? 'higher' : 'lower';

  const insights = [
    {
      title: 'Highest spending category',
      description: highestCategory,
    },
    {
      title: 'This month vs last month',
      description: `${formatCurrency(Math.abs(comparison))} ${comparisonText} than last month`,
    },
    {
      title: 'Transactions in view',
      description: `${getFilteredTransactions().length} items matching current filters`,
    },
  ];

  selectors.insightsList.innerHTML = insights
    .map(
      (item) => `
      <div class="insight-card">
        <strong>${item.title}</strong>
        <p>${item.description}</p>
      </div>
    `
    )
    .join('');
}

function renderTransactionRowActions(tx) {
  if (state.role !== 'admin') return '';
  return `
    <button type="button" class="action-btn edit-btn" data-id="${tx.id}">Edit</button>
    <button type="button" class="action-btn delete-btn" data-id="${tx.id}">Delete</button>
  `;
}

function renderTransactionsTable() {
  const transactions = getFilteredTransactions();
  if (transactions.length === 0) {
    selectors.transactionsTable.innerHTML = '';
    selectors.emptyState.classList.remove('hidden');
    return;
  }

  selectors.emptyState.classList.add('hidden');
  const rows = transactions
    .map(
      (tx) => `
      <tr>
        <td>${formatDate(tx.date)}</td>
        <td>${tx.description}</td>
        <td>${tx.category}</td>
        <td><span class="tag ${tx.type}">${tx.type}</span></td>
        <td>${tx.type === 'expense' ? '-' : ''}${formatCurrency(tx.amount)}</td>
        <td>${renderTransactionRowActions(tx)}</td>
      </tr>
    `
    )
    .join('');

  selectors.transactionsTable.innerHTML = `
    <table class="transactions-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Description</th>
          <th>Category</th>
          <th>Type</th>
          <th>Amount</th>
          <th>${state.role === 'admin' ? 'Actions' : ''}</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  selectors.transactionsTable.querySelectorAll('.edit-btn').forEach((button) => {
    button.addEventListener('click', (event) => {
      const id = Number(event.target.dataset.id);
      handleEditTransaction(id);
    });
  });

  selectors.transactionsTable.querySelectorAll('.delete-btn').forEach((button) => {
    button.addEventListener('click', (event) => {
      const id = Number(event.target.dataset.id);
      handleDeleteTransaction(id);
    });
  });
}

function renderSidebar() {
  const { income, expense, balance } = summarizeMetrics();
  const alertText = expense > income * 0.8 ? 'Expenses rising' : 'Budget healthy';
  const savingsTarget = Math.max(1200, balance + 1800);

  document.getElementById('sidebarBalance').textContent = formatCurrency(balance);
  document.getElementById('alertText').textContent = alertText;
  document.getElementById('savingGoal').textContent = formatCurrency(savingsTarget);
}

function renderRoleState() {
  selectors.roleSelect.value = state.role;
  selectors.adminPanel.classList.toggle('hidden', state.role !== 'admin');
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  if (current === 'light') {
    document.documentElement.removeAttribute('data-theme');
    selectors.themeToggle.textContent = 'Light mode';
    state.theme = 'dark';
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
    selectors.themeToggle.textContent = 'Dark mode';
    state.theme = 'light';
  }
  localStorage.setItem('financeDashboardTheme', state.theme);
}

function applyTheme() {
  if (state.theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    selectors.themeToggle.textContent = 'Dark mode';
  } else {
    document.documentElement.removeAttribute('data-theme');
    selectors.themeToggle.textContent = 'Light mode';
  }
}

function handleRoleChange(value) {
  state.role = value;
  renderRoleState();
  persistState();
  renderApp();
}

function handleSearch(value) {
  state.searchQuery = value;
  renderApp();
}

function handleTypeFilter(value) {
  state.typeFilter = value;
  renderApp();
}

function handleSort(value) {
  state.sortKey = value;
  renderApp();
}

function addTransaction(transaction) {
  const nextId = Math.max(0, ...state.transactions.map((tx) => tx.id)) + 1;
  state.transactions.unshift({ id: nextId, ...transaction });
  persistState();
  renderApp();
}

function editTransaction(updatedTransaction) {
  state.transactions = state.transactions.map((tx) => (tx.id === updatedTransaction.id ? { ...tx, ...updatedTransaction } : tx));
  persistState();
  renderApp();
}

function deleteTransaction(id) {
  state.transactions = state.transactions.filter((tx) => tx.id !== id);
  persistState();
  renderApp();
}

function handleEditTransaction(id) {
  const transaction = state.transactions.find((tx) => tx.id === id);
  if (!transaction) return;
  state.currentEditingId = id;
  selectors.modalDescription.value = transaction.description;
  selectors.modalAmount.value = transaction.amount;
  selectors.modalDate.value = transaction.date;
  selectors.modalCategory.value = transaction.category;
  selectors.modalType.value = transaction.type;
  openModal();
}

function handleDeleteTransaction(id) {
  if (confirm('Delete this transaction?')) {
    deleteTransaction(id);
  }
}

function openModal() {
  document.getElementById('transactionModal').classList.remove('hidden');
  document.body.classList.add('modal-open');
  selectors.modalDescription.focus();
}

function closeModal() {
  document.getElementById('transactionModal').classList.add('hidden');
  document.body.classList.remove('modal-open');
  state.currentEditingId = null;
}

function renderApp() {
  renderSidebar();
  renderSummaryCards();
  drawTrendChart();
  drawCategoryDonut();
  renderCategoryBreakdown();
  renderInsights();
  renderTransactionsTable();
}

function initializePage() {
  loadState();
  applyTheme();
  renderRoleState();
  renderApp();

  selectors.roleSelect.addEventListener('change', (event) => handleRoleChange(event.target.value));
  selectors.searchInput.addEventListener('input', (event) => handleSearch(event.target.value));
  selectors.typeFilter.addEventListener('change', (event) => handleTypeFilter(event.target.value));
  selectors.sortSelect.addEventListener('change', (event) => handleSort(event.target.value));

  selectors.transactionForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTransaction({
      description: selectors.inputDescription.value.trim(),
      amount: Number(selectors.inputAmount.value),
      date: selectors.inputDate.value,
      category: selectors.inputCategory.value.trim(),
      type: selectors.inputType.value,
    });
    selectors.transactionForm.reset();
    selectors.inputDate.value = new Date().toISOString().slice(0, 10);
  });

  selectors.themeToggle.addEventListener('click', toggleTheme);

  const menuToggle = document.getElementById('menuToggle');
  menuToggle.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!expanded));
    document.body.classList.toggle('sidebar-open');
  });

  const modalClose = document.getElementById('modalClose');
  const modalCancel = document.getElementById('modalCancel');
  modalClose.addEventListener('click', closeModal);
  modalCancel.addEventListener('click', closeModal);

  selectors.modalForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.currentEditingId) return;
    editTransaction({
      id: state.currentEditingId,
      description: selectors.modalDescription.value.trim(),
      amount: Number(selectors.modalAmount.value),
      date: selectors.modalDate.value,
      category: selectors.modalCategory.value.trim(),
      type: selectors.modalType.value,
    });
    closeModal();
  });

  selectors.inputDate.value = new Date().toISOString().slice(0, 10);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!document.getElementById('transactionModal').classList.contains('hidden')) {
        closeModal();
      }
      document.body.classList.remove('sidebar-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

initializePage();
