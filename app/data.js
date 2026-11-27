// DompetKu — data rumah tangga dan penyimpanan.
//
// Semua angka dalam rupiah. Keadaan (state) disimpan di localStorage supaya perubahan pengguna
// tetap ada setelah halaman dimuat ulang. Berkas ini tidak menghubungi jaringan sama sekali.

export const STORAGE_KEY = 'dompetku.state.v1';

export const CATEGORIES = [
  { id: 'gaji', name: 'Gaji', type: 'income', color: '#1f7a5c', soft: '#e2f1ea' },
  { id: 'freelance', name: 'Freelance', type: 'income', color: '#3f9c76', soft: '#e7f4ee' },
  { id: 'bonus', name: 'Bonus & THR', type: 'income', color: '#67b391', soft: '#edf7f1' },
  { id: 'rumah', name: 'Tempat Tinggal', type: 'expense', color: '#b95f45', soft: '#f8e9e3' },
  { id: 'dapur', name: 'Belanja Dapur', type: 'expense', color: '#d29a3f', soft: '#fbf0da' },
  { id: 'transport', name: 'Transportasi', type: 'expense', color: '#4a7fa8', soft: '#e7f0f7' },
  { id: 'utilitas', name: 'Utilitas', type: 'expense', color: '#7a68ad', soft: '#eeeaf7' },
  { id: 'kesehatan', name: 'Kesehatan', type: 'expense', color: '#b0526c', soft: '#f8e8ed' },
  { id: 'pendidikan', name: 'Pendidikan', type: 'expense', color: '#3d8b86', soft: '#e4f2f0' },
  { id: 'hiburan', name: 'Hiburan', type: 'expense', color: '#b8862f', soft: '#f9eed8' },
  { id: 'cicilan', name: 'Cicilan', type: 'expense', color: '#8a6b4a', soft: '#f2eae1' },
  { id: 'lainnya', name: 'Lainnya', type: 'expense', color: '#6c7b72', soft: '#edf0ee' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const EXPENSE_CATEGORIES = CATEGORIES.filter((c) => c.type === 'expense');
export const INCOME_CATEGORIES = CATEGORIES.filter((c) => c.type === 'income');

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// ---------------------------------------------------------------------------
// Format

export function formatNumber(value) {
  const n = Math.round(Math.abs(Number(value) || 0));
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatRp(value) {
  const n = Number(value) || 0;
  return `${n < 0 ? '−' : ''}Rp ${formatNumber(n)}`;
}

export function formatCompact(value) {
  const n = Math.abs(Number(value) || 0);
  const sign = Number(value) < 0 ? '−' : '';
  if (n >= 1_000_000_000) return `${sign}Rp ${(n / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  if (n >= 1_000_000) return `${sign}Rp ${(n / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (n >= 1_000) return `${sign}Rp ${Math.round(n / 1_000)} rb`;
  return `${sign}Rp ${formatNumber(n)}`;
}

export function parseAmount(value) {
  const digits = String(value ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

export function formatPercent(value, digits = 0) {
  const n = Number(value) || 0;
  return `${n.toFixed(digits).replace('.', ',')}%`;
}

export function parseISO(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toISO(new Date());
}

export function monthKey(iso) {
  return String(iso).slice(0, 7);
}

export function monthLabel(key) {
  const [y, m] = String(key).split('-').map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${y}`;
}

export function monthLabelShort(key) {
  const [y, m] = String(key).split('-').map(Number);
  return `${MONTH_SHORT[(m || 1) - 1]} ${y}`;
}

export function formatDate(iso) {
  const d = parseISO(iso);
  return `${d.getDate()} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateLong(date = new Date()) {
  return `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function shiftMonth(key, delta) {
  const [y, m] = String(key).split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function daysBetween(fromISO, toISOValue) {
  const a = parseISO(fromISO);
  const b = parseISO(toISOValue);
  return Math.round((b - a) / 86_400_000);
}

// ---------------------------------------------------------------------------
// Data contoh: satu rumah tangga di Bandung, November 2026.
// Gaji Rp 12,5 juta ditambah satu proyek freelance; pengeluaran tersebar di sembilan kategori.

function seedTransactions() {
  const rows = [
    ['2026-09-01', 'gaji', 'Gaji bulanan', 12_500_000],
    ['2026-09-01', 'rumah', 'Sewa rumah', 3_500_000],
    ['2026-09-04', 'dapur', 'Belanja bulanan', 1_780_000],
    ['2026-09-06', 'utilitas', 'Listrik & air', 640_000],
    ['2026-09-07', 'transport', 'Bensin & parkir', 610_000],
    ['2026-09-09', 'cicilan', 'Cicilan motor', 1_150_000],
    ['2026-09-12', 'pendidikan', 'SPP sekolah anak', 750_000],
    ['2026-09-18', 'hiburan', 'Makan keluarga', 325_000],
    ['2026-09-25', 'kesehatan', 'Obat & vitamin', 210_000],

    ['2026-10-01', 'gaji', 'Gaji bulanan', 12_500_000],
    ['2026-10-01', 'rumah', 'Sewa rumah', 3_500_000],
    ['2026-10-03', 'dapur', 'Belanja bulanan', 920_000],
    ['2026-10-05', 'utilitas', 'Listrik & air', 705_000],
    ['2026-10-06', 'utilitas', 'Internet fiber', 450_000],
    ['2026-10-08', 'transport', 'Bensin', 265_000],
    ['2026-10-10', 'hiburan', 'Langganan streaming', 159_000],
    ['2026-10-11', 'cicilan', 'Cicilan motor', 1_150_000],
    ['2026-10-14', 'dapur', 'Belanja pasar', 505_000],
    ['2026-10-16', 'pendidikan', 'SPP sekolah anak', 750_000],
    ['2026-10-19', 'transport', 'Servis motor', 320_000],
    ['2026-10-21', 'dapur', 'Belanja dapur', 465_000],
    ['2026-10-23', 'hiburan', 'Tiket konser', 380_000],
    ['2026-10-25', 'kesehatan', 'Periksa gigi', 350_000],
    ['2026-10-27', 'lainnya', 'Donasi lingkungan', 150_000],
    ['2026-10-29', 'utilitas', 'Pulsa & paket data', 100_000],

    ['2026-11-01', 'gaji', 'Gaji bulanan', 12_500_000],
    ['2026-11-01', 'rumah', 'Sewa rumah', 3_500_000],
    ['2026-11-02', 'dapur', 'Belanja bulanan Superindo', 845_000],
    ['2026-11-03', 'transport', 'Bensin', 250_000],
    ['2026-11-04', 'utilitas', 'Listrik & air', 685_000],
    ['2026-11-05', 'utilitas', 'Internet fiber', 450_000],
    ['2026-11-06', 'dapur', 'Belanja pasar', 465_000],
    ['2026-11-08', 'hiburan', 'Makan keluarga', 285_000],
    ['2026-11-09', 'transport', 'Transport online', 190_000],
    ['2026-11-10', 'cicilan', 'Cicilan motor', 1_150_000],
    ['2026-11-11', 'hiburan', 'Langganan streaming', 159_000],
    ['2026-11-12', 'freelance', 'Proyek desain undangan', 1_800_000],
    ['2026-11-14', 'pendidikan', 'SPP sekolah anak', 750_000],
    ['2026-11-15', 'kesehatan', 'Vitamin & obat', 380_000],
    ['2026-11-17', 'dapur', 'Belanja dapur', 410_000],
    ['2026-11-19', 'utilitas', 'Pulsa & paket data', 100_000],
    ['2026-11-20', 'hiburan', 'Tiket bioskop', 135_000],
    ['2026-11-22', 'transport', 'Bensin', 245_000],
    ['2026-11-23', 'transport', 'Servis motor', 175_000],
    ['2026-11-24', 'dapur', 'Belanja dapur', 380_000],
    ['2026-11-25', 'lainnya', 'Donasi lingkungan', 100_000],
    ['2026-11-26', 'hiburan', 'Kopi & camilan', 85_000],
  ];
  return rows.map(([date, category, note, amount], index) => ({
    id: `trx-${String(index + 1).padStart(3, '0')}`,
    date,
    category,
    note,
    amount,
  }));
}

function seedBudgets() {
  return {
    '2026-09': {
      rumah: 3_500_000, dapur: 2_000_000, transport: 800_000, utilitas: 1_300_000,
      kesehatan: 500_000, pendidikan: 800_000, hiburan: 500_000, cicilan: 1_200_000, lainnya: 200_000,
    },
    '2026-10': {
      rumah: 3_500_000, dapur: 2_200_000, transport: 850_000, utilitas: 1_350_000,
      kesehatan: 500_000, pendidikan: 800_000, hiburan: 600_000, cicilan: 1_200_000, lainnya: 250_000,
    },
    '2026-11': {
      rumah: 3_500_000, dapur: 2_200_000, transport: 950_000, utilitas: 1_400_000,
      kesehatan: 500_000, pendidikan: 900_000, hiburan: 600_000, cicilan: 1_250_000, lainnya: 300_000,
    },
  };
}

function seedGoals() {
  return [
    {
      id: 'goal-darurat',
      name: 'Dana Darurat',
      note: 'Enam bulan biaya hidup bila ada kejadian tak terduga.',
      icon: 'shield',
      color: '#1f7a5c',
      target: 30_000_000,
      saved: 12_400_000,
      deadline: '2027-06-30',
      contributions: [
        { id: 'c-d1', date: '2026-09-05', amount: 4_000_000, note: 'Setoran awal' },
        { id: 'c-d2', date: '2026-10-05', amount: 4_200_000, note: 'Sisihkan gaji' },
        { id: 'c-d3', date: '2026-11-05', amount: 4_200_000, note: 'Sisihkan gaji' },
      ],
    },
    {
      id: 'goal-bali',
      name: 'Liburan ke Bali',
      note: 'Lima hari untuk berempat, sudah termasuk penginapan.',
      icon: 'plane',
      color: '#4a7fa8',
      target: 8_000_000,
      saved: 3_150_000,
      deadline: '2027-03-01',
      contributions: [
        { id: 'c-b1', date: '2026-10-10', amount: 1_500_000, note: 'Tabungan pertama' },
        { id: 'c-b2', date: '2026-11-10', amount: 1_650_000, note: 'Bonus proyek' },
      ],
    },
    {
      id: 'goal-laptop',
      name: 'Laptop Kerja',
      note: 'Pengganti laptop lama yang mulai lambat.',
      icon: 'laptop',
      color: '#7a68ad',
      target: 15_000_000,
      saved: 6_750_000,
      deadline: '2027-01-15',
      contributions: [
        { id: 'c-l1', date: '2026-09-20', amount: 2_250_000, note: 'Cicilan tabungan' },
        { id: 'c-l2', date: '2026-10-20', amount: 2_250_000, note: 'Cicilan tabungan' },
        { id: 'c-l3', date: '2026-11-20', amount: 2_250_000, note: 'Cicilan tabungan' },
      ],
    },
    {
      id: 'goal-sekolah',
      name: 'Pendidikan Anak',
      note: 'Dana masuk SMA untuk Kaka, disiapkan sejak sekarang.',
      icon: 'book',
      color: '#b8862f',
      target: 50_000_000,
      saved: 21_000_000,
      deadline: '2030-07-01',
      contributions: [
        { id: 'c-s1', date: '2026-09-01', amount: 7_000_000, note: 'Setoran bulanan' },
        { id: 'c-s2', date: '2026-10-01', amount: 7_000_000, note: 'Setoran bulanan' },
        { id: 'c-s3', date: '2026-11-01', amount: 7_000_000, note: 'Setoran bulanan' },
      ],
    },
  ];
}

function seedBills() {
  return [
    { id: 'bill-sewa', name: 'Sewa rumah', amount: 3_500_000, due: '2026-12-01', category: 'rumah', paid: false, paidAt: null },
    { id: 'bill-internet', name: 'Internet fiber', amount: 450_000, due: '2026-11-28', category: 'utilitas', paid: false, paidAt: null },
    { id: 'bill-listrik', name: 'Listrik & air', amount: 685_000, due: '2026-11-20', category: 'utilitas', paid: true, paidAt: '2026-11-18' },
    { id: 'bill-motor', name: 'Cicilan motor', amount: 1_150_000, due: '2026-12-10', category: 'cicilan', paid: false, paidAt: null },
    { id: 'bill-asuransi', name: 'Asuransi kesehatan', amount: 380_000, due: '2026-11-25', category: 'kesehatan', paid: true, paidAt: '2026-11-24' },
    { id: 'bill-streaming', name: 'Langganan streaming', amount: 159_000, due: '2026-11-18', category: 'hiburan', paid: true, paidAt: '2026-11-17' },
    { id: 'bill-pulsa', name: 'Pulsa & paket data', amount: 100_000, due: '2026-12-15', category: 'utilitas', paid: false, paidAt: null },
    { id: 'bill-spp', name: 'SPP sekolah anak', amount: 750_000, due: '2026-12-05', category: 'pendidikan', paid: false, paidAt: null },
  ];
}

export function seedState() {
  return {
    version: 1,
    household: { name: 'Keluarga Rina', owner: 'Rina' },
    transactions: seedTransactions(),
    budgets: seedBudgets(),
    goals: seedGoals(),
    bills: seedBills(),
  };
}

// ---------------------------------------------------------------------------
// Penyimpanan

function isValidState(value) {
  return Boolean(
    value && typeof value === 'object'
      && Array.isArray(value.transactions)
      && value.budgets && typeof value.budgets === 'object'
      && Array.isArray(value.goals)
      && Array.isArray(value.bills),
  );
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidState(parsed)) {
        const seed = seedState();
        return {
          ...seed,
          ...parsed,
          household: { ...seed.household, ...(parsed.household || {}) },
        };
      }
    }
  } catch (error) {
    // Penyimpanan rusak atau diblokir: mulai dari data contoh, jangan hentikan halaman.
  }
  return seedState();
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    return false;
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    // abaikan
  }
  return seedState();
}

// ---------------------------------------------------------------------------
// Turunan

export function categoryOf(id) {
  return CATEGORY_MAP[id] || CATEGORY_MAP.lainnya;
}

export function transactionsInMonth(state, month) {
  return state.transactions
    .filter((t) => monthKey(t.date) === month)
    .sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
}

export function monthTotals(state, month) {
  let income = 0;
  let expense = 0;
  for (const t of state.transactions) {
    if (monthKey(t.date) !== month) continue;
    if (categoryOf(t.category).type === 'income') income += t.amount;
    else expense += t.amount;
  }
  const balance = income - expense;
  const savingsRate = income > 0 ? (balance / income) * 100 : 0;
  return { income, expense, balance, savingsRate };
}

export function spendByCategory(state, month) {
  const totals = new Map();
  for (const t of state.transactions) {
    if (monthKey(t.date) !== month) continue;
    if (categoryOf(t.category).type !== 'expense') continue;
    totals.set(t.category, (totals.get(t.category) || 0) + t.amount);
  }
  return [...totals.entries()]
    .map(([id, amount]) => ({ category: categoryOf(id), amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function budgetFor(state, month, categoryId) {
  return Number(state.budgets?.[month]?.[categoryId]) || 0;
}

export function monthsAvailable(state) {
  const keys = new Set();
  for (const t of state.transactions) keys.add(monthKey(t.date));
  for (const m of Object.keys(state.budgets || {})) keys.add(m);
  const current = monthKey(todayISO());
  keys.add(current);
  return [...keys].filter((k) => /^\d{4}-\d{2}$/.test(k)).sort((a, b) => b.localeCompare(a));
}

export function latestMonth(state) {
  return monthsAvailable(state)[0] || monthKey(todayISO());
}

export function goalProgress(goal) {
  const target = Math.max(1, Number(goal.target) || 0);
  const saved = Math.max(0, Number(goal.saved) || 0);
  return {
    percent: Math.min(100, (saved / target) * 100),
    remaining: Math.max(0, target - saved),
    complete: saved >= target,
  };
}

export function dueInfo(bill) {
  const today = todayISO();
  if (bill.paid) return { key: 'paid', label: 'Lunas', detail: bill.paidAt ? `Dibayar ${formatDate(bill.paidAt)}` : 'Sudah dibayar' };
  const diff = daysBetween(today, bill.due);
  if (diff < 0) return { key: 'overdue', label: 'Terlambat', detail: `Lewat ${Math.abs(diff)} hari` };
  if (diff === 0) return { key: 'today', label: 'Jatuh tempo hari ini', detail: formatDate(bill.due) };
  if (diff <= 7) return { key: 'soon', label: 'Segera jatuh tempo', detail: `${diff} hari lagi` };
  return { key: 'upcoming', label: 'Belum dibayar', detail: `${diff} hari lagi` };
}
