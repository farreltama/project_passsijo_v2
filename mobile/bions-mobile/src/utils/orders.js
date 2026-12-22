/**
 * Aturan tampilan order (guide §13.1–13.2). Fungsi murni, tanpa React.
 */
import { jakartaDayKey } from './datetime';
import { fromCents, toCents } from './money';

/** 1 lot = 100 saham (guide §13.1). */
export const LOT_SIZE = 100;

/** Status yang masih terbuka. UNKNOWN ikut ditampilkan karena hasilnya belum pasti. */
export const OPEN_STATUSES = ['QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED', 'UNKNOWN'];

/**
 * Label, nada warna, dan ikon badge per status (komponen "Nada=*" di file v2).
 * @type {Record<string, { label: string, tone: 'success'|'process'|'partial'|'failed'|'neutral'|'confirming', icon: string }>}
 */
export const ORDER_STATUS = {
  QUEUED: { label: 'Antre', tone: 'process', icon: 'clock' },
  PENDING_ACK: { label: 'Menunggu', tone: 'process', icon: 'clock' },
  WORKING: { label: 'Menunggu', tone: 'process', icon: 'clock' },
  PARTIALLY_FILLED: { label: 'Terisi sebagian', tone: 'partial', icon: 'circle-half' },
  FILLED: { label: 'Terisi', tone: 'success', icon: 'check-circle' },
  CANCELED: { label: 'Dibatalkan', tone: 'neutral', icon: 'minus-circle' },
  REJECTED: { label: 'Ditolak', tone: 'failed', icon: 'x-circle' },
  EXPIRED: { label: 'Kedaluwarsa', tone: 'neutral', icon: 'minus-circle' },
  UNKNOWN: { label: 'Memastikan', tone: 'confirming', icon: 'hourglass-medium' },
};

/**
 * @param {string} status
 * @returns {{ label: string, tone: string, icon: string }}
 */
export function orderStatusInfo(status) {
  return ORDER_STATUS[status] ?? { label: status, tone: 'neutral', icon: 'minus-circle' };
}

/**
 * Jumlah lot dari jumlah saham. Kuantitas adalah bilangan bulat saham, bukan uang.
 *
 * @param {number} quantity
 * @returns {string} Mis. "8 lot", atau "150 lembar" bila bukan kelipatan lot.
 */
export function formatLots(quantity) {
  if (!Number.isInteger(quantity) || quantity < 0) return '';
  return quantity % LOT_SIZE === 0 ? `${quantity / LOT_SIZE} lot` : `${quantity} lembar`;
}

/**
 * Ambil order terbuka dari satu halaman daftar order (terbaru dulu).
 *
 * @param {Array<{ status: string }>} orders
 * @returns {Array<any>}
 */
export function pickOpenOrders(orders) {
  return (orders ?? []).filter((order) => OPEN_STATUSES.includes(order.status));
}

/** Status yang boleh dibatalkan (guide §13.2). UNKNOWN tidak: hasilnya belum pasti. */
export const CANCELABLE_STATUSES = ['QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED'];

/**
 * @param {{ status: string }|null|undefined} order
 * @returns {boolean}
 */
export function canCancel(order) {
  return CANCELABLE_STATUSES.includes(order?.status);
}

/** Saringan daftar order (frame I14): Semua · Terbuka · Selesai. */
export const ORDER_FILTERS = ['all', 'open', 'done'];

/**
 * @param {Array<{ status: string }>} orders
 * @param {'all'|'open'|'done'} filter
 * @returns {Array<any>}
 */
export function filterOrders(orders, filter) {
  const list = orders ?? [];
  if (filter === 'open') return list.filter((order) => OPEN_STATUSES.includes(order.status));
  if (filter === 'done') return list.filter((order) => !OPEN_STATUSES.includes(order.status));
  return list;
}

/**
 * Progres isian dalam lot (frame I13: "2 dari 8 lot terisi", 25%). Jumlah saham bukan uang.
 *
 * @param {number} quantity Jumlah saham order.
 * @param {number} filledQuantity Jumlah saham terisi.
 * @param {number} [lotSize=LOT_SIZE]
 * @returns {{ filledLots: number, totalLots: number, remainingLots: number, percent: number }}
 */
export function fillProgress(quantity, filledQuantity, lotSize = LOT_SIZE) {
  const total = Math.max(0, quantity ?? 0);
  const filled = Math.min(total, Math.max(0, filledQuantity ?? 0));
  const size = lotSize > 0 ? lotSize : LOT_SIZE;
  return {
    filledLots: Math.floor(filled / size),
    totalLots: Math.floor(total / size),
    remainingLots: Math.floor((total - filled) / size),
    percent: total > 0 ? Math.floor((filled * 100) / total) : 0,
  };
}

/**
 * Rata-rata harga terisi = filledValue ÷ filledQuantity, dibulatkan ke sen terdekat (BigInt).
 *
 * @param {string|null|undefined} filledValue Nilai uang dari server, mis. "1100000.00".
 * @param {number} filledQuantity
 * @returns {string|null} String uang, atau null bila belum ada isian.
 */
export function averageFillPrice(filledValue, filledQuantity) {
  const value = toCents(filledValue);
  if (value === null || !Number.isInteger(filledQuantity) || filledQuantity <= 0) return null;
  const quantity = BigInt(filledQuantity);
  return fromCents((value * 2n + quantity) / (quantity * 2n));
}

/**
 * Nilai isian dari daftar fill (jumlah lembar x harga per fill), dalam BigInt sen. Dipakai bila server tidak
 * mengirim `filledValue` (repo utama hanya memberi fill dengan `quantity` dan `price`). Null bila ada fill rusak.
 *
 * @param {Array<{ quantity: number, price: string }>} fills
 * @returns {string|null}
 */
export function fillsValue(fills) {
  if (!Array.isArray(fills) || fills.length === 0) return null;
  let total = 0n;
  for (const fill of fills) {
    const price = toCents(fill?.price);
    if (price === null || !Number.isInteger(fill?.quantity) || fill.quantity <= 0) return null;
    total += price * BigInt(fill.quantity);
  }
  return fromCents(total);
}

/** Ikon dan teks per jenis peristiwa order. Jenis lain tampil sebagai "Status diperbarui". */
const EVENT_INFO = {
  SUBMITTED: { icon: 'receipt', key: 'submitted' },
  QUEUED: { icon: 'clock', key: 'queued' },
  ACK: { icon: 'clock', key: 'ack' },
  DISPATCHED: { icon: 'paper-plane-right', key: 'dispatched' },
  STATUS_RECONCILED: { icon: 'arrows-clockwise', key: 'reconciled' },
  CANCEL_REQUESTED: { icon: 'hourglass-medium', key: 'cancelRequested' },
  CANCELED: { icon: 'minus-circle', key: 'canceled' },
  CANCEL_CONFIRMED: { icon: 'minus-circle', key: 'canceled' },
  CANCEL_REJECTED: { icon: 'x-circle', key: 'cancelRejected' },
  EXPIRED: { icon: 'minus-circle', key: 'expired' },
  REJECTED: { icon: 'x-circle', key: 'rejected' },
  UNKNOWN: { icon: 'hourglass-medium', key: 'unknown' },
};

/**
 * Riwayat order (frame I13 "Riwayat"), terbaru dulu. Peristiwa FILL diganti baris dari `fills`,
 * karena hanya fill yang membawa jumlah dan harga.
 *
 * @param {{ events?: Array<{ sequenceNo: number, eventType: string, occurredAt: string, reasonCode: string|null }>,
 *   fills?: Array<{ fillId: number, quantity: number, price: string, executedAt: string }> }} detail
 * @returns {Array<{ key: string, icon: string, kind: string, at: string, quantity?: number, price?: string, reasonCode?: string|null }>}
 */
export function orderTimeline(detail) {
  const items = [];
  for (const fill of detail?.fills ?? []) {
    items.push({
      key: `fill-${fill.fillId}`,
      icon: 'check-circle',
      kind: 'fill',
      at: fill.executedAt,
      quantity: fill.quantity,
      price: fill.price,
    });
  }
  for (const event of detail?.events ?? []) {
    if (event.eventType === 'FILL') continue;
    const info = EVENT_INFO[event.eventType] ?? { icon: 'clock', key: 'other' };
    items.push({
      key: `event-${event.sequenceNo}`,
      icon: info.icon,
      kind: info.key,
      at: event.occurredAt,
      reasonCode: event.reasonCode,
    });
  }
  return items.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
}

/**
 * Keadaan settle satu isian (frame I13 "Settlement").
 *
 * @param {{ settlement?: { status: 'PENDING'|'SETTLED'|'FAILED', dueAt: string, settledAt: string|null }|null }} fill
 * @returns {'settled'|'pending'|'failed'|'unknown'}
 */
export function fillSettlementState(fill) {
  const status = fill?.settlement?.status;
  if (status === 'SETTLED') return 'settled';
  if (status === 'PENDING') return 'pending';
  if (status === 'FAILED') return 'failed';
  return 'unknown';
}

/**
 * Nilai order = harga limit × jumlah saham (BigInt). Null bila harga tidak terbaca.
 *
 * @param {string|null} limitPrice
 * @param {number} quantity
 * @returns {string|null} String uang, mis. "615000.00".
 */
export function orderValue(limitPrice, quantity) {
  const cents = toCents(limitPrice);
  if (cents === null || !Number.isInteger(quantity)) return null;
  return fromCents(cents * BigInt(quantity));
}

/**
 * Sisa dana setelah order diterima, untuk baris "Sisa daya beli" / "Sisa bisa dijual" di Tinjau.
 * Beli: daya beli − dana yang akan ditahan (BigInt sen). Jual: lot yang bisa dijual − lot order ini.
 * Null bila data belum ada atau hasilnya negatif (server akan menolak order itu; angka minus tidak berguna).
 *
 * @param {object} input
 * @param {'BUY'|'SELL'} input.side
 * @param {string|null} [input.buyingPower] Beli: daya beli sekarang.
 * @param {string|null} [input.reserved] Beli: `estimatedTotal` dari estimasi.
 * @param {number|null} [input.sellableQuantity] Jual: lembar yang bisa dijual sekarang.
 * @param {number} input.quantity Lembar order ini.
 * @param {number} [input.lotSize=LOT_SIZE]
 * @returns {{ money: string }|{ lots: number }|null}
 */
export function remainingAfterOrder({
  side,
  buyingPower = null,
  reserved = null,
  sellableQuantity = null,
  quantity,
  lotSize = LOT_SIZE,
}) {
  if (side === 'SELL') {
    if (sellableQuantity == null || !Number.isInteger(quantity)) return null;
    const rest = sellableQuantity - quantity;
    return rest >= 0 ? { lots: Math.floor(rest / lotSize) } : null;
  }
  const power = toCents(buyingPower);
  const held = toCents(reserved);
  if (power === null || held === null || power - held < 0n) return null;
  return { money: fromCents(power - held) };
}

/**
 * Jumlah order per saringan (Semua / Terbuka / Selesai) dari halaman yang dimuat.
 *
 * @param {Array<{ status: string }>|null|undefined} orders
 * @returns {{ all: number, open: number, done: number }}
 */
export function orderCounts(orders) {
  const list = orders ?? [];
  const open = list.filter((order) => OPEN_STATUSES.includes(order.status)).length;
  return { all: list.length, open, done: list.length - open };
}

/**
 * Baris daftar order dengan judul tanggal (WIB) di antara kelompok. Urutan order tidak diubah.
 *
 * @template T
 * @param {Array<T & { orderId: number, submittedAt?: string|null, queuedAt?: string|null }>} orders
 * @returns {Array<{ type: 'day', key: string, day: string } | { type: 'order', key: string, order: T }>}
 */
export function groupOrdersByDay(orders) {
  const rows = [];
  let lastDay = null;
  for (const order of orders ?? []) {
    const day = jakartaDayKey(order.submittedAt ?? order.queuedAt ?? '') || '';
    if (day !== lastDay) {
      rows.push({ type: 'day', key: `day:${day || 'unknown'}:${rows.length}`, day });
      lastDay = day;
    }
    rows.push({ type: 'order', key: `order:${order.orderId}`, order });
  }
  return rows;
}
