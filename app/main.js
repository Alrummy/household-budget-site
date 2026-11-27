// DompetKu — perutean, interaksi, dan penyimpanan.
//
// Rute hash:
//   #/            ringkasan
//   #/transaksi   catatan transaksi
//   #/anggaran    batas belanja per kategori
//   #/tabungan    tujuan tabungan
//   #/tagihan     tagihan berulang
//
// window.__shotReady bernilai false selama tampilan digambar dan true setelah siap, supaya skrip
// tangkapan layar tahu kapan harus memotret.

import {
  CATEGORY_MAP, categoryOf, formatRp, formatDateLong, loadState, saveState, resetState, latestMonth,
  monthLabel, monthsAvailable, monthKey, shiftMonth, todayISO, uid,
} from './data.js';
import {
  dashboard, transactionsView, budgetsView, savingsView, billsView, transactionResults,
  transactionModal, contributionModal, goalModal, billModal, confirmModal,
} from './views.js';

const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');
const monthNav = document.getElementById('month-nav');
const monthLabelEl = document.getElementById('month-label');
const todayLabel = document.getElementById('today-label');
const mqCompact = window.matchMedia('(max-width: 720px)');

const ROUTES = ['/', '/transaksi', '/anggaran', '/tabungan', '/tagihan'];
const TITLES = {
  '/': 'Ringkasan',
  '/transaksi': 'Transaksi',
  '/anggaran': 'Anggaran',
  '/tabungan': 'Tabungan',
  '/tagihan': 'Tagihan',
};

let state = loadState();
let month = latestMonth(state);
let filters = { q: '', category: 'all', type: 'all' };
let billFilter = 'unpaid';
let confirmHandler = null;
let lastFocused = null;
let toastTimer = null;
let chartCompact = mqCompact.matches;

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

function currentPath() {
  const raw = location.hash.replace(/^#/, '');
  if (!raw || raw === '/') return '/';
  const path = raw.split('?')[0].replace(/\/$/, '');
  return path || '/';
}

function cleanMonth(value) {
  return /^\d{4}-\d{2}$/.test(String(value)) ? String(value) : latestMonth(state);
}

// ---------------------------------------------------------------------------
// Gambar tampilan

function render(options = {}) {
  const path = ROUTES.includes(currentPath()) ? currentPath() : '/';

  document.querySelectorAll('#nav a').forEach((link) => {
    const active = link.dataset.route === path;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  const months = monthsAvailable(state);
  const index = months.indexOf(month);
  const prevButton = monthNav.querySelector('[data-action="month-prev"]');
  const nextButton = monthNav.querySelector('[data-action="month-next"]');
  if (prevButton) prevButton.disabled = index < 0 || index >= months.length - 1;
  if (nextButton) nextButton.disabled = index <= 0;
  monthLabelEl.textContent = monthLabel(month);
  monthNav.classList.toggle('is-hidden', path === '/tabungan' || path === '/tagihan');
  todayLabel.textContent = formatDateLong();

  switch (path) {
    case '/transaksi':
      app.innerHTML = transactionsView(state, month, filters);
      break;
    case '/anggaran':
      app.innerHTML = budgetsView(state, month);
      break;
    case '/tabungan':
      app.innerHTML = savingsView(state);
      break;
    case '/tagihan':
      app.innerHTML = billsView(state, billFilter);
      break;
    default:
      app.innerHTML = dashboard(state, month, chartCompact);
  }

  document.title = `${TITLES[path] || 'Ringkasan'} · DompetKu`;
  document.body.dataset.view = path;
  window.scrollTo({ top: 0, behavior: 'auto' });

  if (options.focusSearch) {
    const search = document.getElementById('tx-search');
    if (search) {
      search.focus({ preventScroll: true });
      const end = search.value.length;
      try { search.setSelectionRange(end, end); } catch (error) { /* search input */ }
    }
  }

  signalReady();
}

function signalReady() {
  window.__shotReady = false;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  });
}

function refreshTransactionResults() {
  const host = document.getElementById('tx-results');
  if (!host) return;
  host.innerHTML = transactionResults(state, month, filters);
  signalReady();
}

function persist(message) {
  if (!saveState(state)) {
    showToast('Perubahan tersimpan di sesi ini, tetapi penyimpanan peramban penuh.', 'warn');
    return;
  }
  if (message) showToast(message);
}

function showToast(message, tone = 'ok') {
  if (!toastRoot) return;
  clearTimeout(toastTimer);
  toastRoot.innerHTML = `<div class="toast toast-${tone}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      ${tone === 'warn' ? '<path d="M12 5v9M12 18h.01"/>' : '<path d="m5 12.5 4.2 4.2L19 6.8"/>'}
    </svg>
    <span>${escapeHtml(message)}</span>
  </div>`;
  const toast = toastRoot.querySelector('.toast');
  requestAnimationFrame(() => toast.classList.add('is-visible'));
  toastTimer = setTimeout(() => {
    if (!toast) return;
    toast.classList.remove('is-visible');
    setTimeout(() => { toastRoot.innerHTML = ''; }, 260);
  }, 3200);
}

// ---------------------------------------------------------------------------
// Modal

function openModal(html) {
  lastFocused = document.activeElement;
  modalRoot.innerHTML = html;
  document.body.classList.add('is-modal-open');
  const focusable = modalRoot.querySelector('.modal input:not([type="hidden"]), .modal select, .modal button');
  setTimeout(() => {
    if (focusable && document.contains(focusable)) {
      focusable.focus({ preventScroll: true });
      if (focusable.select && focusable.type === 'number') focusable.select();
    }
  }, 40);
}

function closeModal() {
  modalRoot.innerHTML = '';
  document.body.classList.remove('is-modal-open');
  confirmHandler = null;
  if (lastFocused && lastFocused.isConnected) lastFocused.focus({ preventScroll: true });
  lastFocused = null;
}

function askConfirm(config, handler) {
  confirmHandler = handler;
  openModal(confirmModal(config));
}

function showFormError(form, message) {
  const box = form.querySelector('[data-form-error]');
  if (!box) return;
  box.textContent = message;
  box.hidden = false;
  const field = form.querySelector('.field input, .field select');
  if (field) field.focus({ preventScroll: false });
}

// ---------------------------------------------------------------------------
// Aksi

function stepMonth(direction) {
  const months = monthsAvailable(state);
  const index = months.indexOf(month);
  const next = months[index + direction];
  if (!next) return;
  month = next;
  render();
}

function openTransactionForm(transaction = null) {
  openModal(transactionModal(state, month, transaction));
}

function openContribution(goalId) {
  const goal = state.goals.find((item) => item.id === goalId);
  if (!goal) return;
  openModal(contributionModal(goal));
}

function toggleBill(billId) {
  const bill = state.bills.find((item) => item.id === billId);
  if (!bill) return;
  bill.paid = !bill.paid;
  bill.paidAt = bill.paid ? todayISO() : null;
  persist(bill.paid ? `${bill.name} ditandai lunas.` : `${bill.name} dikembalikan ke belum dibayar.`);
  render();
}

function deleteTransaction(transactionId) {
  const transaction = state.transactions.find((item) => item.id === transactionId);
  if (!transaction) return;
  askConfirm({
    title: 'Hapus transaksi?',
    message: `<strong>${escapeHtml(transaction.note)}</strong> sebesar ${formatRp(transaction.amount)} akan dihapus dari catatan ${monthLabel(transaction.date.slice(0, 7))}.`,
    confirmLabel: 'Hapus transaksi',
  }, () => {
    state.transactions = state.transactions.filter((item) => item.id !== transactionId);
    persist('Transaksi dihapus.');
    render();
  });
}

function deleteBill(billId) {
  const bill = state.bills.find((item) => item.id === billId);
  if (!bill) return;
  askConfirm({
    title: 'Hapus tagihan?',
    message: `<strong>${escapeHtml(bill.name)}</strong> akan dihapus dari daftar tagihan berulang. Tindakan ini tidak bisa dibatalkan.`,
    confirmLabel: 'Hapus tagihan',
  }, () => {
    state.bills = state.bills.filter((item) => item.id !== billId);
    persist('Tagihan dihapus.');
    render();
  });
}

function resetData() {
  askConfirm({
    title: 'Atur ulang data?',
    message: 'Semua perubahan yang kamu buat akan diganti dengan data contoh DompetKu. Data tabungan, anggaran, dan tagihan ikut diatur ulang.',
    confirmLabel: 'Atur ulang',
  }, () => {
    state = resetState();
    month = latestMonth(state);
    filters = { q: '', category: 'all', type: 'all' };
    billFilter = 'unpaid';
    render();
    showToast('Data contoh dipulihkan.');
  });
}

// ---------------------------------------------------------------------------
// Kejadian

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  const id = target.dataset.id;

  if (action === 'close-modal') {
    if (target.classList.contains('modal-backdrop') && event.target !== target) return;
    closeModal();
    return;
  }

  if (action === 'confirm-modal') {
    const handler = confirmHandler;
    closeModal();
    if (handler) handler();
    return;
  }

  switch (action) {
    case 'month-prev': stepMonth(1); break;
    case 'month-next': stepMonth(-1); break;
    case 'add-transaction': openTransactionForm(); break;
    case 'edit-transaction': openTransactionForm(state.transactions.find((item) => item.id === id) || null); break;
    case 'delete-transaction': deleteTransaction(id); break;
    case 'clear-filters':
      filters = { q: '', category: 'all', type: 'all' };
      render({ focusSearch: true });
      break;
    case 'add-contribution': openContribution(id); break;
    case 'add-goal': openModal(goalModal()); break;
    case 'add-bill': openModal(billModal()); break;
    case 'toggle-bill': toggleBill(id); break;
    case 'delete-bill': deleteBill(id); break;
    case 'filter-bills':
      billFilter = target.dataset.value;
      render();
      break;
    case 'reset-data': resetData(); break;
    default: break;
  }
});

document.addEventListener('input', (event) => {
  const target = event.target;

  if (target.matches('[data-filter="search"]')) {
    filters.q = target.value;
    refreshTransactionResults();
    return;
  }

  if (target.matches('form [name="amount"]')) {
    const preview = target.closest('form')?.querySelector('[data-amount-preview]');
    if (preview) {
      const amount = Number(target.value);
      preview.textContent = amount > 0 ? formatRp(amount) : 'Tulis tanpa titik, misalnya 150000';
    }
  }
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (!target.matches('[data-filter]')) return;

  const filter = target.dataset.filter;
  if (filter === 'month') {
    month = cleanMonth(target.value);
    render();
  } else if (filter === 'category') {
    filters.category = target.value;
    refreshTransactionResults();
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();

  const kind = form.dataset.form;

  if (kind === 'transaction') {
    const data = new FormData(form);
    const note = String(data.get('note') || '').trim();
    const date = String(data.get('date') || '');
    const category = String(data.get('category') || '');
    const amount = Math.round(Number(data.get('amount')));

    if (note.length < 2) return showFormError(form, 'Tulis keterangan minimal 2 karakter.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showFormError(form, 'Pilih tanggal yang valid.');
    if (!CATEGORY_MAP[category]) return showFormError(form, 'Pilih kategori transaksi.');
    if (!Number.isFinite(amount) || amount <= 0) return showFormError(form, 'Jumlah harus lebih besar dari nol.');

    const id = form.dataset.id;
    if (id) {
      const existing = state.transactions.find((item) => item.id === id);
      if (!existing) return showFormError(form, 'Transaksi tidak ditemukan.');
      Object.assign(existing, { note, date, category, amount });
    } else {
      state.transactions.push({ id: uid('trx'), note, date, category, amount });
    }

    month = monthKey(date);
    closeModal();
    persist(id ? 'Transaksi diperbarui.' : 'Transaksi ditambahkan.');
    render();
    return;
  }

  if (kind === 'budget') {
    const category = form.dataset.category;
    const limit = Math.max(0, Math.round(Number(new FormData(form).get('limit')) || 0));
    state.budgets = state.budgets || {};
    state.budgets[month] = state.budgets[month] || {};
    state.budgets[month][category] = limit;
    persist(`Anggaran ${categoryOf(category).name} disimpan.`);
    render();
    return;
  }

  if (kind === 'contribution') {
    const goal = state.goals.find((item) => item.id === form.dataset.id);
    if (!goal) return;
    const data = new FormData(form);
    const amount = Math.round(Number(data.get('amount')));
    if (!Number.isFinite(amount) || amount <= 0) return showFormError(form, 'Setoran harus lebih besar dari nol.');
    const date = String(data.get('date') || todayISO());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showFormError(form, 'Pilih tanggal yang valid.');

    goal.saved = (Number(goal.saved) || 0) + amount;
    goal.contributions = goal.contributions || [];
    goal.contributions.push({
      id: uid('setor'),
      date,
      amount,
      note: String(data.get('note') || '').trim() || 'Setoran',
    });
    closeModal();
    persist(`Setoran ${formatRp(amount)} ditambahkan ke ${goal.name}.`);
    render();
    return;
  }

  if (kind === 'goal') {
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const target = Math.round(Number(data.get('target')));
    const deadline = String(data.get('deadline') || '');
    const saved = Math.max(0, Math.round(Number(data.get('saved')) || 0));

    if (name.length < 2) return showFormError(form, 'Tulis nama tujuan minimal 2 karakter.');
    if (!Number.isFinite(target) || target <= 0) return showFormError(form, 'Target dana harus lebih besar dari nol.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return showFormError(form, 'Pilih tanggal target.');

    state.goals.push({
      id: uid('goal'),
      name,
      note: 'Tujuan tabungan baru.',
      icon: 'target',
      color: '#3d8b86',
      target,
      saved,
      deadline,
      contributions: saved > 0 ? [{ id: uid('setor'), date: todayISO(), amount: saved, note: 'Saldo awal' }] : [],
    });
    closeModal();
    persist('Tujuan tabungan dibuat.');
    render();
    return;
  }

  if (kind === 'bill') {
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const amount = Math.round(Number(data.get('amount')));
    const due = String(data.get('due') || '');
    const category = String(data.get('category') || '');

    if (name.length < 2) return showFormError(form, 'Tulis nama tagihan minimal 2 karakter.');
    if (!Number.isFinite(amount) || amount <= 0) return showFormError(form, 'Jumlah tagihan harus lebih besar dari nol.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return showFormError(form, 'Pilih tanggal jatuh tempo.');
    if (!CATEGORY_MAP[category]) return showFormError(form, 'Pilih kategori tagihan.');

    state.bills.push({ id: uid('bill'), name, amount, due, category, paid: false, paidAt: null });
    billFilter = 'unpaid';
    closeModal();
    persist('Tagihan ditambahkan.');
    render();
    return;
  }
});

document.addEventListener('keydown', (event) => {
  const modal = modalRoot.querySelector('.modal');
  if (event.key === 'Escape' && modal) {
    closeModal();
    return;
  }
  if (event.key !== 'Tab' || !modal) return;
  const focusable = [...modal.querySelectorAll('button, input, select, textarea, a[href]')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

window.addEventListener('hashchange', () => render());

if (mqCompact.addEventListener) {
  mqCompact.addEventListener('change', (event) => {
    chartCompact = event.matches;
    if (currentPath() === '/' && !modalRoot.querySelector('.modal')) render();
  });
}

render();
