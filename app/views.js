// DompetKu — tampilan tiap bagian.
//
// Fungsi di sini hanya menyusun HTML dari keadaan (state); tidak menyimpan apa pun. Semua nilai
// pengguna di-escape. Grafik dibuat sebagai SVG sebaris, tanpa pustaka.

import {
  CATEGORIES, EXPENSE_CATEGORIES, categoryOf, formatRp, formatCompact, formatNumber, formatPercent,
  formatDate, formatDateLong, monthLabel, monthLabelShort, shiftMonth, spendByCategory, monthTotals,
  budgetFor, transactionsInMonth, monthsAvailable, goalProgress, dueInfo, parseISO, todayISO,
} from './data.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 6.5 3 3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 6.8"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  income: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  expense: '<path d="M12 5v15M6 13l6 6 6-6"/>',
  wallet: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5v-8Z"/><path d="M4 9h16"/><circle cx="16.5" cy="13.5" r="1"/>',
  percent: '<path d="m6 18 12-12"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  receipt: '<path d="M6 3h12v18l-3-1.8-3 1.8-3-1.8L6 21V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  alert: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  plane: '<path d="M3 13.5 21 4l-6.5 17-3-6.5L3 13.5Z"/><path d="m11.5 14.5 4-4"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2.5 19.5h19"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5Z"/><path d="M8 7h8M8 11h5"/>',
  spark: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/>',
  coins: '<ellipse cx="9" cy="6.5" rx="5.5" ry="2.5"/><path d="M3.5 6.5v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4"/><path d="M3.5 10.5v4c0 1.4 2.5 2.5 5.5 2.5 1 0 2-.1 2.8-.4"/><path d="M12.5 16.5c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4c0-1.4-2.5-2.5-5.5-2.5-1.5 0-2.8.3-3.8.7"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  home: '<path d="m4 11 8-7 8 7v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8Z"/><path d="M9.5 21v-6h5v6"/>',
};

export function icon(name, className = '') {
  const path = ICONS[name] || ICONS.target;
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

const catIcon = (category) => {
  const map = {
    gaji: 'wallet', freelance: 'spark', bonus: 'coins', rumah: 'home', dapur: 'coins',
    transport: 'arrowUpRight', utilitas: 'spark', kesehatan: 'shield', pendidikan: 'book',
    hiburan: 'spark', cicilan: 'receipt', lainnya: 'target',
  };
  return map[category.id] || 'target';
};

function pageHead({ eyebrow, title, lede, actions = '' }) {
  return `<header class="view-head">
  <div class="view-head-text">
    <p class="eyebrow">${eyebrow}</p>
    <h1>${title}</h1>
    <p class="lede">${lede}</p>
  </div>
  ${actions ? `<div class="view-actions">${actions}</div>` : ''}
</header>`;
}

function progressBar(percent, color, extraClass = '') {
  const width = Math.max(0, Math.min(100, percent));
  return `<div class="progress ${extraClass}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(width)}">
    <span style="width:${width}%;background:${color}"></span>
  </div>`;
}

function progressRing(percent, color = '#1f7a5c', size = 112) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#ece4d4" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
      stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
      transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="50%" dy="0.36em" text-anchor="middle" class="ring-text" fill="${color}">${formatPercent(clamped)}</text>
  </svg>`;
}

function deltaLine(current, previous, label) {
  if (!previous) return `<span class="stat-note">Belum ada pembanding ${label}</span>`;
  const change = ((current - previous) / previous) * 100;
  const up = change >= 0;
  return `<span class="delta ${up ? 'up' : 'down'}">
    ${icon(up ? 'arrowUpRight' : 'expense', 'delta-icon')}
    ${up ? 'naik' : 'turun'} ${formatPercent(Math.abs(change), 1)}
  </span>
  <span class="stat-note">dari ${label}</span>`;
}

// ---------------------------------------------------------------------------
// Grafik pengeluaran per kategori — SVG sebaris.

export function spendingChart(state, month, compact = false) {
  const rows = spendByCategory(state, month);
  if (!rows.length) {
    return `<p class="empty-inline">Belum ada pengeluaran pada ${monthLabel(month)}.</p>`;
  }
  const max = Math.max(...rows.map((r) => r.amount));
  const width = compact ? 340 : 640;
  const rowHeight = compact ? 46 : 40;
  const top = compact ? 4 : 28;
  const height = top + rows.length * rowHeight + 4;
  const labelX = 0;
  const barX = compact ? 0 : 152;
  const barWidth = compact ? width : width - 152 - 92;
  const barHeight = compact ? 9 : 12;

  const grid = compact ? '' : [0.25, 0.5, 0.75].map((f) => {
    const x = barX + barWidth * f;
    return `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${height - 10}" stroke="#ece4d4" stroke-width="1" stroke-dasharray="2 5"/>`;
  }).join('');

  const axis = compact ? '' : `
    <text x="${barX}" y="${top - 14}" class="c-axis">Rp 0</text>
    <text x="${barX + barWidth}" y="${top - 14}" text-anchor="end" class="c-axis">${formatCompact(max)}</text>`;

  const bars = rows.map((row, i) => {
    const y = top + i * rowHeight;
    const textY = compact ? y + 11 : y + rowHeight / 2 + 4;
    const trackY = compact ? y + 20 : y + rowHeight / 2 - barHeight / 2;
    const pct = Math.max(1.2, (row.amount / max) * 100);
    const amountText = formatRp(row.amount);
    return `<g class="chart-row" style="--i:${i}">
      <text x="${labelX}" y="${textY}" class="c-label">${escapeHtml(row.category.name)}</text>
      <text x="${width}" y="${textY}" text-anchor="end" class="c-value">${amountText}</text>
      <rect x="${barX}" y="${trackY}" width="${barWidth}" height="${barHeight}" rx="${barHeight / 2}" fill="#efe7d7"/>
      <rect class="c-bar" style="fill:${row.category.color}" x="${barX}" y="${trackY}" width="${(barWidth * pct / 100).toFixed(1)}"
        height="${barHeight}" rx="${barHeight / 2}" fill="${row.category.color}"/>
    </g>`;
  }).join('');

  return `<svg class="spend-chart ${compact ? 'is-compact' : ''}" viewBox="0 0 ${width} ${height}" role="img"
    aria-label="Grafik batang pengeluaran per kategori, ${monthLabel(month)}">
    ${grid}${axis}${bars}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Ringkasan

function statCards(state, month) {
  const totals = monthTotals(state, month);
  const previous = monthTotals(state, shiftMonth(month, -1));
  const incomeCount = state.transactions.filter((t) => monthKeyOf(t.date) === month && categoryOf(t.category).type === 'income').length;
  const expenseShare = totals.income > 0 ? (totals.expense / totals.income) * 100 : 0;
  const savingsTarget = 20;

  return `<section class="stat-grid" aria-label="Angka utama bulan ini">
    <article class="stat-card stat-income">
      <div class="stat-top"><span class="stat-label">Pemasukan</span><span class="stat-icon">${icon('income')}</span></div>
      <p class="stat-value">${formatRp(totals.income)}</p>
      <p class="stat-meta">${incomeCount} catatan masuk · ${deltaLine(totals.income, previous.income, monthLabelShort(shiftMonth(month, -1)))}</p>
    </article>
    <article class="stat-card stat-expense">
      <div class="stat-top"><span class="stat-label">Pengeluaran</span><span class="stat-icon">${icon('expense')}</span></div>
      <p class="stat-value">${formatRp(totals.expense)}</p>
      <p class="stat-meta"><span class="delta ${expenseShare > 100 ? 'down' : 'up'}">${formatPercent(expenseShare)}</span>
        <span class="stat-note">dari pemasukan bulan ini</span></p>
    </article>
    <article class="stat-card stat-balance">
      <div class="stat-top"><span class="stat-label">Saldo bulan ini</span><span class="stat-icon">${icon('wallet')}</span></div>
      <p class="stat-value ${totals.balance < 0 ? 'is-negative' : ''}">${formatRp(totals.balance)}</p>
      <p class="stat-meta"><span class="badge ${totals.balance >= 0 ? 'badge-green' : 'badge-red'}">${totals.balance >= 0 ? 'Surplus' : 'Defisit'}</span>
        <span class="stat-note">setelah semua pengeluaran</span></p>
    </article>
    <article class="stat-card stat-savings">
      <div class="stat-top"><span class="stat-label">Rasio tabungan</span><span class="stat-icon">${icon('percent')}</span></div>
      <p class="stat-value">${formatPercent(totals.savingsRate, 1)}</p>
      <p class="stat-meta"><span class="badge ${totals.savingsRate >= savingsTarget ? 'badge-green' : 'badge-amber'}">
        ${totals.savingsRate >= savingsTarget ? 'Di atas target' : 'Di bawah target'}</span>
        <span class="stat-note">target sehat ${savingsTarget}%</span></p>
    </article>
  </section>`;
}

function monthKeyOf(dateString) {
  return String(dateString).slice(0, 7);
}

function recentTransactions(state, month) {
  const rows = transactionsInMonth(state, month).slice(0, 6);
  if (!rows.length) {
    return `<p class="empty-inline">Belum ada transaksi bulan ini. Tambahkan yang pertama lewat tombol di atas.</p>`;
  }
  return `<ul class="tx-mini">${rows.map((t) => {
    const category = categoryOf(t.category);
    const income = category.type === 'income';
    const d = parseISO(t.date);
    return `<li>
      <span class="date-chip"><strong>${d.getDate()}</strong><span>${monthLabelShort(t.date.slice(0, 7)).split(' ')[0]}</span></span>
      <span class="mini-main">
        <strong>${escapeHtml(t.note)}</strong>
        <span class="mini-sub"><i class="dot" style="background:${category.color}"></i>${category.name}</span>
      </span>
      <span class="mini-amount ${income ? 'is-income' : ''}">${income ? '+' : '−'}${formatRp(t.amount).replace('Rp ', 'Rp ')}</span>
    </li>`;
  }).join('')}</ul>`;
}

function budgetWatch(state, month) {
  const rows = EXPENSE_CATEGORIES.map((category) => {
    const limit = budgetFor(state, month, category.id);
    const spent = state.transactions
      .filter((t) => monthKeyOf(t.date) === month && t.category === category.id)
      .reduce((sum, t) => sum + t.amount, 0);
    const percent = limit > 0 ? (spent / limit) * 100 : 0;
    return { category, limit, spent, percent };
  }).filter((row) => row.limit > 0)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 3);

  return `<ul class="watch-list">${rows.map((row) => {
    const over = row.percent > 100;
    return `<li>
      <div class="watch-top">
        <span class="watch-name"><i class="dot" style="background:${row.category.color}"></i>${row.category.name}</span>
        <span class="watch-pct ${over ? 'is-over' : ''}">${formatPercent(row.percent)}</span>
      </div>
      ${progressBar(row.percent, over ? '#bf4438' : row.category.color)}
      <p class="watch-sub">${formatRp(row.spent)} dari ${formatRp(row.limit)}${over ? ` · lebih ${formatRp(row.spent - row.limit)}` : ''}</p>
    </li>`;
  }).join('')}</ul>`;
}

function goalWatch(state) {
  const goals = [...state.goals].sort((a, b) => goalProgress(b).percent - goalProgress(a).percent).slice(0, 2);
  return `<ul class="goal-mini">${goals.map((goal) => {
    const progress = goalProgress(goal);
    return `<li>
      <div class="watch-top">
        <span class="watch-name"><i class="dot" style="background:${goal.color}"></i>${escapeHtml(goal.name)}</span>
        <span class="watch-pct">${formatPercent(progress.percent)}</span>
      </div>
      ${progressBar(progress.percent, goal.color)}
      <p class="watch-sub">${formatRp(goal.saved)} dari ${formatRp(goal.target)}</p>
    </li>`;
  }).join('')}</ul>`;
}

export function dashboard(state, month, compact = false) {
  const totals = monthTotals(state, month);
  const isCurrent = month === todayISO().slice(0, 7);
  const greeting = isCurrent ? 'Ini posisi keuangan keluarga bulan ini.' : `Ini catatan keuangan keluarga pada ${monthLabel(month)}.`;
  return `<div class="view view-dashboard">
    ${pageHead({
      eyebrow: 'Ringkasan',
      title: 'Keuangan bulan ini',
      lede: `Selamat datang kembali, ${escapeHtml(state.household.owner)}. ${greeting}`,
      actions: `<span class="head-badge ${totals.balance >= 0 ? 'is-good' : 'is-bad'}">
        ${icon(totals.balance >= 0 ? 'spark' : 'alert')}
        ${totals.balance >= 0 ? 'Surplus' : 'Defisit'} ${formatRp(Math.abs(totals.balance))}
      </span>`,
    })}
    ${statCards(state, month)}
    <div class="dash-grid">
      <section class="card chart-card">
        <div class="card-head">
          <div>
            <p class="card-kicker">Pengeluaran</p>
            <h2>Per kategori</h2>
          </div>
          <p class="card-total">${formatRp(totals.expense)}<span>total bulan ini</span></p>
        </div>
        <div class="chart-wrap" data-chart>${spendingChart(state, month, compact)}</div>
      </section>
      <section class="card recent-card">
        <div class="card-head">
          <div>
            <p class="card-kicker">Terbaru</p>
            <h2>Transaksi</h2>
          </div>
          <a class="text-link" href="#/transaksi">Lihat semua ${icon('arrowRight')}</a>
        </div>
        ${recentTransactions(state, month)}
      </section>
    </div>
    <div class="dash-grid dash-grid-lower">
      <section class="card">
        <div class="card-head">
          <div>
            <p class="card-kicker">Anggaran</p>
            <h2>Perlu perhatian</h2>
          </div>
          <a class="text-link" href="#/anggaran">Kelola ${icon('arrowRight')}</a>
        </div>
        ${budgetWatch(state, month)}
      </section>
      <section class="card">
        <div class="card-head">
          <div>
            <p class="card-kicker">Tabungan</p>
            <h2>Tujuan terdekat</h2>
          </div>
          <a class="text-link" href="#/tabungan">Lihat ${icon('arrowRight')}</a>
        </div>
        ${goalWatch(state)}
      </section>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Transaksi

export function filterTransactions(state, month, filters) {
  const query = filters.q.trim().toLowerCase();
  return transactionsInMonth(state, month).filter((t) => {
    const category = categoryOf(t.category);
    if (filters.type !== 'all' && category.type !== filters.type) return false;
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    if (query) {
      const haystack = `${t.note} ${category.name} ${t.amount}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function categoryOptions(selected, includeAll) {
  const groups = [
    ['income', 'Pemasukan'],
    ['expense', 'Pengeluaran'],
  ];
  return `${includeAll ? '<option value="all">Semua kategori</option>' : ''}${groups.map(([type, label]) => {
    const items = CATEGORIES.filter((c) => c.type === type)
      .map((c) => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${c.name}</option>`)
      .join('');
    return `<optgroup label="${label}">${items}</optgroup>`;
  }).join('')}`;
}

export function transactionResults(state, month, filters) {
  const rows = filterTransactions(state, month, filters);
  const all = transactionsInMonth(state, month);
  let income = 0;
  let expense = 0;
  for (const t of rows) {
    if (categoryOf(t.category).type === 'income') income += t.amount;
    else expense += t.amount;
  }

  if (!rows.length) {
    return `<section class="card table-card">
      <div class="empty">
        <span class="empty-icon">${icon('search')}</span>
        <h3>Tidak ada transaksi yang cocok</h3>
        <p>Coba kata kunci lain, ganti kategori, atau tampilkan semua transaksi bulan ini.</p>
        <button class="btn btn-soft" type="button" data-action="clear-filters">Bersihkan filter</button>
      </div>
    </section>`;
  }

  const body = rows.map((t) => {
    const category = categoryOf(t.category);
    const incomeRow = category.type === 'income';
    return `<article class="ledger-row" role="row">
      <div class="cell-date" role="cell" data-label="Tanggal">${formatDate(t.date)}</div>
      <div class="cell-note" role="cell" data-label="Keterangan">
        <i class="dot" style="background:${category.color}"></i>
        <span>${escapeHtml(t.note)}</span>
      </div>
      <div class="cell-category" role="cell" data-label="Kategori">
        <span class="chip" style="color:${category.color};background:${category.soft}">${category.name}</span>
      </div>
      <div class="cell-amount ${incomeRow ? 'is-income' : ''}" role="cell" data-label="Jumlah">
        ${incomeRow ? '+' : '−'}${formatRp(t.amount)}
      </div>
      <div class="cell-actions" role="cell">
        <button class="icon-btn" type="button" data-action="edit-transaction" data-id="${t.id}"
          aria-label="Ubah transaksi ${escapeHtml(t.note)}" title="Ubah">${icon('edit')}</button>
        <button class="icon-btn danger" type="button" data-action="delete-transaction" data-id="${t.id}"
          aria-label="Hapus transaksi ${escapeHtml(t.note)}" title="Hapus">${icon('trash')}</button>
      </div>
    </article>`;
  }).join('');

  return `<section class="card table-card">
    <div class="ledger" role="table" aria-label="Daftar transaksi">
      <div class="ledger-head" role="row">
        <span role="columnheader">Tanggal</span>
        <span role="columnheader">Keterangan</span>
        <span role="columnheader">Kategori</span>
        <span class="num" role="columnheader">Jumlah</span>
        <span role="columnheader"><span class="sr-only">Aksi</span></span>
      </div>
      <div class="ledger-body" role="rowgroup">${body}</div>
    </div>
    <div class="table-foot">
      <span>Menampilkan <strong>${rows.length}</strong> dari ${all.length} transaksi</span>
      <span class="foot-sums"><span class="is-income">Masuk +${formatRp(income)}</span><span>Keluar −${formatRp(expense)}</span></span>
    </div>
  </section>`;
}

export function transactionsView(state, month, filters) {
  const all = transactionsInMonth(state, month);
  const totals = monthTotals(state, month);
  const monthOptions = monthsAvailable(state)
    .map((key) => `<option value="${key}" ${key === month ? 'selected' : ''}>${monthLabel(key)}</option>`)
    .join('');

  return `<div class="view view-transactions">
    ${pageHead({
      eyebrow: 'Catatan',
      title: 'Transaksi',
      lede: `Setiap pemasukan dan pengeluaran keluarga, ${all.length} catatan pada ${monthLabel(month)}.`,
      actions: `<button class="btn btn-primary" type="button" data-action="add-transaction">${icon('plus')}Tambah transaksi</button>`,
    })}

    <section class="mini-stats" aria-label="Ringkasan transaksi bulan ini">
      <div class="mini-stat"><span class="mini-stat-label">Pemasukan</span><strong class="is-income">${formatRp(totals.income)}</strong></div>
      <div class="mini-stat"><span class="mini-stat-label">Pengeluaran</span><strong>${formatRp(totals.expense)}</strong></div>
      <div class="mini-stat"><span class="mini-stat-label">Selisih</span><strong class="${totals.balance < 0 ? 'is-over' : ''}">${formatRp(totals.balance)}</strong></div>
    </section>

    <section class="card filter-card">
      <div class="filter-grid">
        <div class="field search-field">
          <label class="field-label" for="tx-search">Cari</label>
          <div class="search-input">${icon('search')}
            <input id="tx-search" type="search" placeholder="Cari keterangan atau kategori…" value="${escapeHtml(filters.q)}"
              autocomplete="off" data-filter="search">
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="tx-month">Bulan</label>
          <div class="select-wrap">
            <select id="tx-month" data-filter="month">${monthOptions}</select>
            ${icon('chevronDown')}
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="tx-category">Kategori</label>
          <div class="select-wrap">
            <select id="tx-category" data-filter="category">${categoryOptions(filters.category, true)}</select>
            ${icon('chevronDown')}
          </div>
        </div>
        <div class="field">
          <span class="field-label" id="type-label">Jenis</span>
          <div class="segmented" role="group" aria-labelledby="type-label">
            ${[['all', 'Semua'], ['income', 'Masuk'], ['expense', 'Keluar']].map(([value, label]) =>
              `<button type="button" data-filter="type" data-value="${value}" class="${filters.type === value ? 'is-active' : ''}"
                aria-pressed="${filters.type === value}">${label}</button>`).join('')}
          </div>
        </div>
      </div>
    </section>

    <div id="tx-results">${transactionResults(state, month, filters)}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Anggaran

export function budgetsView(state, month) {
  const rows = EXPENSE_CATEGORIES.map((category) => {
    const limit = budgetFor(state, month, category.id);
    const spent = state.transactions
      .filter((t) => monthKeyOf(t.date) === month && t.category === category.id)
      .reduce((sum, t) => sum + t.amount, 0);
    const percent = limit > 0 ? (spent / limit) * 100 : 0;
    return { category, limit, spent, percent };
  });
  const totalLimit = rows.reduce((sum, row) => sum + row.limit, 0);
  const totalSpent = rows.reduce((sum, row) => sum + row.spent, 0);
  const totalPercent = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;
  const overCount = rows.filter((row) => row.limit > 0 && row.percent > 100).length;

  const cards = rows.map((row) => {
    const over = row.limit > 0 && row.percent > 100;
    const remaining = row.limit - row.spent;
    return `<article class="budget-card ${over ? 'is-over' : ''}">
      <div class="budget-head">
        <span class="cat-icon" style="color:${row.category.color};background:${row.category.soft}">${icon(catIcon(row.category))}</span>
        <div class="budget-title">
          <h3>${row.category.name}</h3>
          <p>${row.limit > 0 ? `Batas ${formatRp(row.limit)}` : 'Belum diatur'}</p>
        </div>
        <span class="pct-badge ${over ? 'is-over' : ''}">${row.limit > 0 ? formatPercent(row.percent) : '—'}</span>
      </div>
      ${progressBar(row.percent, over ? '#bf4438' : row.category.color)}
      <div class="budget-figures">
        <span><strong>${formatRp(row.spent)}</strong> terpakai</span>
        <span class="${over ? 'is-over' : ''}">${row.limit > 0
          ? (over ? `Lebih ${formatRp(Math.abs(remaining))}` : `Sisa ${formatRp(Math.max(0, remaining))}`)
          : 'Atur batas di bawah'}</span>
      </div>
      <form class="budget-form" data-form="budget" data-category="${row.category.id}">
        <label class="sr-only" for="limit-${row.category.id}">Batas anggaran ${row.category.name}</label>
        <div class="money-input compact">
          <span class="money-prefix">Rp</span>
          <input id="limit-${row.category.id}" name="limit" type="number" min="0" step="50000" inputmode="numeric"
            value="${row.limit}" placeholder="0">
        </div>
        <button class="btn btn-soft btn-sm" type="submit">Simpan</button>
      </form>
    </article>`;
  }).join('');

  return `<div class="view view-budgets">
    ${pageHead({
      eyebrow: 'Rencana',
      title: 'Anggaran',
      lede: `Batas belanja per kategori untuk ${monthLabel(month)}. Bar berubah merah saat anggaran terlampaui.`,
      actions: `<a class="btn btn-soft" href="#/transaksi">${icon('receipt')}Lihat transaksi</a>`,
    })}

    <section class="card budget-summary">
      <div class="summary-copy">
        <p class="card-kicker">Total anggaran ${monthLabelShort(month)}</p>
        <p class="summary-big">${formatRp(totalLimit)}</p>
        <p class="summary-sub">Terpakai <strong>${formatRp(totalSpent)}</strong> · sisa <strong>${formatRp(Math.max(0, totalLimit - totalSpent))}</strong></p>
        <div class="summary-flags">
          <span class="badge ${overCount ? 'badge-red' : 'badge-green'}">${overCount ? `${overCount} kategori melebihi batas` : 'Semua kategori terkendali'}</span>
          <span class="stat-note">${rows.filter((row) => row.limit > 0).length} kategori dianggarkan</span>
        </div>
      </div>
      <div class="summary-ring">
        ${progressRing(totalPercent, overCount ? '#bf4438' : '#1f7a5c')}
        <span>terpakai</span>
      </div>
    </section>

    <div class="budget-grid">${cards}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Tabungan

export function savingsView(state) {
  const totalSaved = state.goals.reduce((sum, goal) => sum + goal.saved, 0);
  const totalTarget = state.goals.reduce((sum, goal) => sum + goal.target, 0);
  const overall = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  const cards = state.goals.map((goal) => {
    const progress = goalProgress(goal);
    const last = [...(goal.contributions || [])].sort((a, b) => b.date.localeCompare(a.date))[0];
    return `<article class="goal-card">
      <div class="goal-head">
        <span class="cat-icon lg" style="color:${goal.color};background:${goal.color}1a">${icon(goal.icon || 'target')}</span>
        <div class="goal-title">
          <h3>${escapeHtml(goal.name)}</h3>
          <p>Target ${formatDate(goal.deadline)}</p>
        </div>
        <span class="pct-badge ${progress.complete ? 'is-good' : ''}">${progress.complete ? 'Tercapai' : formatPercent(progress.percent)}</span>
      </div>
      <p class="goal-note">${escapeHtml(goal.note || '')}</p>
      ${progressBar(progress.percent, goal.color)}
      <div class="goal-figures">
        <strong>${formatRp(goal.saved)}</strong>
        <span>dari ${formatRp(goal.target)}</span>
      </div>
      <div class="goal-foot">
        <span>${progress.complete ? 'Melebihi target' : `Kurang ${formatRp(progress.remaining)}`}</span>
        ${last ? `<span class="goal-last">Setoran terakhir ${formatDate(last.date)}</span>` : ''}
      </div>
      <button class="btn btn-soft btn-block" type="button" data-action="add-contribution" data-id="${goal.id}">
        ${icon('plus')}Tambah dana
      </button>
    </article>`;
  }).join('');

  return `<div class="view view-savings">
    ${pageHead({
      eyebrow: 'Masa depan',
      title: 'Tabungan',
      lede: 'Tujuan yang sedang dikumpulkan, lengkap dengan setoran terakhir dan sisa yang dibutuhkan.',
      actions: `<button class="btn btn-primary" type="button" data-action="add-goal">${icon('plus')}Tujuan baru</button>`,
    })}

    <section class="card savings-summary">
      <div class="summary-copy">
        <p class="card-kicker">Total terkumpul</p>
        <p class="summary-big">${formatRp(totalSaved)}</p>
        <p class="summary-sub">dari target bersama ${formatRp(totalTarget)} · ${state.goals.length} tujuan aktif</p>
        <div class="summary-flags">
          <span class="badge badge-green">${formatPercent(overall)} tercapai</span>
          <span class="stat-note">Sisa ${formatRp(Math.max(0, totalTarget - totalSaved))}</span>
        </div>
      </div>
      <div class="summary-ring">
        ${progressRing(overall, '#1f7a5c')}
        <span>dari target</span>
      </div>
    </section>

    <div class="goal-grid">${cards}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Tagihan

export function billsView(state, filter = 'unpaid') {
  const bills = [...state.bills].sort((a, b) => {
    if (a.paid !== b.paid) return a.paid ? 1 : -1;
    return a.due.localeCompare(b.due);
  });
  const visible = bills.filter((bill) => (filter === 'paid' ? bill.paid : filter === 'unpaid' ? !bill.paid : true));
  const unpaid = bills.filter((bill) => !bill.paid);
  const paid = bills.filter((bill) => bill.paid);
  const sum = (list) => list.reduce((total, bill) => total + bill.amount, 0);
  const overdue = unpaid.filter((bill) => dueInfo(bill).key === 'overdue').length;

  const rows = visible.map((bill) => {
    const category = categoryOf(bill.category);
    const due = dueInfo(bill);
    return `<article class="bill-item ${bill.paid ? 'is-paid' : ''} ${due.key === 'overdue' ? 'is-overdue' : ''}">
      <span class="cat-icon" style="color:${category.color};background:${category.soft}">${icon(catIcon(category))}</span>
      <div class="bill-main">
        <h3>${escapeHtml(bill.name)}</h3>
        <p>${category.name} · jatuh tempo ${formatDate(bill.due)}</p>
      </div>
      <span class="pill pill-${due.key}">${due.label}<small>${due.detail}</small></span>
      <p class="bill-amount">${formatRp(bill.amount)}</p>
      <div class="bill-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-action="toggle-bill" data-id="${bill.id}">
          ${icon(bill.paid ? 'close' : 'check')}${bill.paid ? 'Batalkan' : 'Tandai lunas'}
        </button>
        <button class="icon-btn danger" type="button" data-action="delete-bill" data-id="${bill.id}"
          aria-label="Hapus tagihan ${escapeHtml(bill.name)}" title="Hapus">${icon('trash')}</button>
      </div>
    </article>`;
  }).join('');

  return `<div class="view view-bills">
    ${pageHead({
      eyebrow: 'Rutin',
      title: 'Tagihan',
      lede: 'Tagihan berulang keluarga, urut dari yang paling dekat jatuh temponya.',
      actions: `<button class="btn btn-primary" type="button" data-action="add-bill">${icon('plus')}Tambah tagihan</button>`,
    })}

    <section class="mini-stats three" aria-label="Ringkasan tagihan">
      <div class="mini-stat"><span class="mini-stat-label">Total tagihan</span><strong>${formatRp(sum(bills))}</strong><span class="mini-stat-note">${bills.length} tagihan</span></div>
      <div class="mini-stat"><span class="mini-stat-label">Sudah dibayar</span><strong class="is-income">${formatRp(sum(paid))}</strong><span class="mini-stat-note">${paid.length} lunas</span></div>
      <div class="mini-stat"><span class="mini-stat-label">Belum dibayar</span><strong class="${overdue ? 'is-over' : ''}">${formatRp(sum(unpaid))}</strong><span class="mini-stat-note">${unpaid.length} menunggu${overdue ? ` · ${overdue} terlambat` : ''}</span></div>
    </section>

    <div class="bill-toolbar">
      <div class="segmented" role="group" aria-label="Saring tagihan">
        ${[['all', 'Semua'], ['unpaid', 'Belum dibayar'], ['paid', 'Sudah dibayar']].map(([value, label]) =>
          `<button type="button" data-action="filter-bills" data-value="${value}" class="${filter === value ? 'is-active' : ''}"
            aria-pressed="${filter === value}">${label}</button>`).join('')}
      </div>
      <span class="toolbar-note">${visible.length} tagihan ditampilkan</span>
    </div>

    ${visible.length ? `<section class="card bill-list">${rows}</section>` : `<section class="card">
      <div class="empty"><span class="empty-icon">${icon('check')}</span>
        <h3>Tidak ada tagihan di sini</h3><p>Semua tagihan pada saringan ini sudah beres.</p>
        <button class="btn btn-soft" type="button" data-action="filter-bills" data-value="all">Lihat semua tagihan</button>
      </div></section>`}
  </div>`;
}

// ---------------------------------------------------------------------------
// Modal

function shellModal(title, subtitle, body) {
  return `<div class="modal-backdrop" data-action="close-modal">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="modal-head">
        <div>
          <p class="card-kicker">${subtitle}</p>
          <h2 id="modal-title">${title}</h2>
        </div>
        <button class="icon-btn" type="button" data-action="close-modal" aria-label="Tutup">${icon('close')}</button>
      </header>
      ${body}
    </div>
  </div>`;
}

export function transactionModal(state, month, transaction = null) {
  const editing = Boolean(transaction);
  const fallbackDate = month === todayISO().slice(0, 7)
    ? todayISO()
    : `${month}-${String(Math.min(Number(todayISO().slice(8, 10)), 28)).padStart(2, '0')}`;
  const date = transaction ? transaction.date : fallbackDate;

  return shellModal(editing ? 'Ubah transaksi' : 'Tambah transaksi', editing ? 'Perbarui catatan' : 'Catatan baru', `
    <form class="modal-form" data-form="transaction" data-id="${transaction ? transaction.id : ''}" novalidate>
      <div class="field">
        <label class="field-label" for="f-note">Keterangan</label>
        <input id="f-note" name="note" type="text" maxlength="80" required
          placeholder="Misalnya: Belanja bulanan" value="${transaction ? escapeHtml(transaction.note) : ''}">
      </div>
      <div class="form-row">
        <div class="field">
          <label class="field-label" for="f-date">Tanggal</label>
          <input id="f-date" name="date" type="date" required value="${date}">
        </div>
        <div class="field">
          <label class="field-label" for="f-category">Kategori</label>
          <div class="select-wrap">
            <select id="f-category" name="category" required>${categoryOptions(transaction ? transaction.category : 'dapur', false)}</select>
            ${icon('chevronDown')}
          </div>
        </div>
      </div>
      <div class="field">
        <label class="field-label" for="f-amount">Jumlah</label>
        <div class="money-input">
          <span class="money-prefix">Rp</span>
          <input id="f-amount" name="amount" type="number" min="1" step="1000" inputmode="numeric" required
            placeholder="150000" value="${transaction ? transaction.amount : ''}">
        </div>
        <p class="amount-preview" data-amount-preview>${transaction ? formatRp(transaction.amount) : 'Tulis tanpa titik, misalnya 150000'}</p>
      </div>
      <p class="form-error" data-form-error hidden></p>
      <div class="modal-actions">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit">${editing ? 'Simpan perubahan' : 'Simpan transaksi'}</button>
      </div>
    </form>`);
}

export function contributionModal(goal) {
  const progress = goalProgress(goal);
  return shellModal('Tambah dana', escapeHtml(goal.name), `
    <div class="modal-goal">
      <div class="modal-goal-top">
        <span>${formatRp(goal.saved)} dari ${formatRp(goal.target)}</span>
        <strong>${formatPercent(progress.percent)}</strong>
      </div>
      ${progressBar(progress.percent, goal.color)}
      <p class="stat-note">Kurang ${formatRp(progress.remaining)} untuk mencapai target.</p>
    </div>
    <form class="modal-form" data-form="contribution" data-id="${goal.id}" novalidate>
      <div class="field">
        <label class="field-label" for="c-amount">Jumlah setoran</label>
        <div class="money-input">
          <span class="money-prefix">Rp</span>
          <input id="c-amount" name="amount" type="number" min="1" step="1000" inputmode="numeric" required placeholder="500000" autofocus>
        </div>
        <p class="amount-preview" data-amount-preview>Tulis tanpa titik, misalnya 500000</p>
      </div>
      <div class="form-row">
        <div class="field">
          <label class="field-label" for="c-date">Tanggal</label>
          <input id="c-date" name="date" type="date" required value="${todayISO()}">
        </div>
        <div class="field">
          <label class="field-label" for="c-note">Catatan <span class="optional">(opsional)</span></label>
          <input id="c-note" name="note" type="text" maxlength="60" placeholder="Misalnya: sisa gaji">
        </div>
      </div>
      <p class="form-error" data-form-error hidden></p>
      <div class="modal-actions">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit">Simpan setoran</button>
      </div>
    </form>`);
}

export function goalModal() {
  return shellModal('Tujuan tabungan baru', 'Rencana', `
    <form class="modal-form" data-form="goal" novalidate>
      <div class="field">
        <label class="field-label" for="g-name">Nama tujuan</label>
        <input id="g-name" name="name" type="text" maxlength="60" required placeholder="Misalnya: Sepeda baru">
      </div>
      <div class="form-row">
        <div class="field">
          <label class="field-label" for="g-target">Target dana</label>
          <div class="money-input">
            <span class="money-prefix">Rp</span>
            <input id="g-target" name="target" type="number" min="1" step="100000" inputmode="numeric" required placeholder="5000000">
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="g-deadline">Target waktu</label>
          <input id="g-deadline" name="deadline" type="date" required value="${shiftMonth(todayISO().slice(0, 7), 12)}-01">
        </div>
      </div>
      <div class="field">
        <label class="field-label" for="g-saved">Sudah terkumpul <span class="optional">(opsional)</span></label>
        <div class="money-input">
          <span class="money-prefix">Rp</span>
          <input id="g-saved" name="saved" type="number" min="0" step="100000" inputmode="numeric" placeholder="0">
        </div>
      </div>
      <p class="form-error" data-form-error hidden></p>
      <div class="modal-actions">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit">Buat tujuan</button>
      </div>
    </form>`);
}

export function billModal() {
  const nextMonth = shiftMonth(todayISO().slice(0, 7), 1);
  return shellModal('Tambah tagihan', 'Tagihan berulang', `
    <form class="modal-form" data-form="bill" novalidate>
      <div class="field">
        <label class="field-label" for="b-name">Nama tagihan</label>
        <input id="b-name" name="name" type="text" maxlength="60" required placeholder="Misalnya: Iuran keamanan">
      </div>
      <div class="form-row">
        <div class="field">
          <label class="field-label" for="b-amount">Jumlah</label>
          <div class="money-input">
            <span class="money-prefix">Rp</span>
            <input id="b-amount" name="amount" type="number" min="1" step="1000" inputmode="numeric" required placeholder="250000">
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="b-due">Jatuh tempo</label>
          <input id="b-due" name="due" type="date" required value="${nextMonth}-05">
        </div>
      </div>
      <div class="field">
        <label class="field-label" for="b-category">Kategori</label>
        <div class="select-wrap">
          <select id="b-category" name="category" required>${categoryOptions('utilitas', false)}</select>
          ${icon('chevronDown')}
        </div>
      </div>
      <p class="form-error" data-form-error hidden></p>
      <div class="modal-actions">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit">Simpan tagihan</button>
      </div>
    </form>`);
}

export function confirmModal({ title, message, confirmLabel = 'Hapus', tone = 'danger' }) {
  return shellModal(title, 'Konfirmasi', `
    <p class="confirm-message">${message}</p>
    <div class="modal-actions">
      <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
      <button class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}" type="button" data-action="confirm-modal">${confirmLabel}</button>
    </div>`);
}

export { formatDateLong };
