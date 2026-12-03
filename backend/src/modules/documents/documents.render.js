/**
 * Turns document data into a PDF with PDFKit (developer guide 15.2).
 *
 * Rules every document follows:
 * - Every page carries a "SIMULATED" banner, the account and run, and "page X of Y".
 * - Tables repeat their header row when they continue on a new page.
 * - Money and quantities are written from exact strings (no floating point), in the reader's
 *   language: 1.234,50 (Indonesian) or 1,234.50 (English).
 * - The PDF's creation date is the data cutoff, not "now", and nothing random goes into the file,
 *   so the same data always gives the same bytes (and the same SHA-256).
 * - Only the PDF built-in fonts are used (Helvetica), so no font file has to be installed.
 *   They cover Indonesian text, which uses plain Latin letters.
 *
 * The functions only render; they never read the database or the clock.
 */
import PDFDocument from 'pdfkit';
import { formatDecimal } from '../notification/notification.rules.js';
import { minorToMoney } from '../../shared/money.js';
import { confirmationTotals, jakartaDateTime, statementTotals } from './documents.rules.js';

const LABELS = {
  id: {
    banner: 'SIMULASI - BUKAN DOKUMEN EFEK RESMI. Semua uang dan transaksi di BIONS adalah simulasi.',
    page: (n, total) => `Halaman ${n} dari ${total}`,
    confirmationTitle: 'Konfirmasi Transaksi (Simulasi)',
    statementTitle: 'Laporan Bulanan (Simulasi)',
    account: 'Akun simulasi',
    run: 'Run simulasi',
    holder: 'Pemilik',
    period: 'Periode',
    cutoff: 'Data sampai',
    template: 'Template',
    version: 'Versi',
    order: 'Order',
    side: { BUY: 'BELI', SELL: 'JUAL' },
    stock: 'Saham',
    orderedQty: 'Jumlah order',
    limitPrice: 'Harga limit',
    status: 'Status akhir',
    submitted: 'Dikirim',
    fills: 'Eksekusi',
    time: 'Waktu (WIB)',
    qty: 'Jumlah (lembar)',
    price: 'Harga',
    value: 'Nilai',
    fee: 'Biaya',
    summary: 'Ringkasan',
    filledQty: 'Jumlah tereksekusi',
    avgPrice: 'Harga rata-rata',
    gross: 'Nilai transaksi',
    fees: 'Total biaya',
    chargeCodes: { BROKER: 'Biaya broker', EXCHANGE: 'Biaya bursa', TAX: 'Pajak', OTHER: 'Biaya lain' },
    netBuy: 'Total dibayar',
    netSell: 'Total diterima',
    settlementNote: 'Penyelesaian (settlement) T+2 pukul 08:00 WIB pada hari bursa kedua setelah eksekusi.',
    balances: 'Saldo',
    opening: 'Awal periode',
    closing: 'Akhir periode',
    settledCash: 'Kas tersedia (settled)',
    receivable: 'Hasil jual menunggu settlement',
    payable: 'Pembelian menunggu settlement',
    cashMovements: 'Mutasi kas (top-up dan penarikan)',
    direction: { SEED: 'Modal awal simulasi', TOP_UP: 'Top-up', WITHDRAW: 'Penarikan' },
    type: 'Jenis',
    amount: 'Jumlah',
    trades: 'Transaksi',
    holdings: 'Kepemilikan saham di akhir periode',
    name: 'Nama',
    none: 'Tidak ada.',
    startingCash: 'Modal awal simulasi',
    topUps: 'Total top-up',
    withdrawals: 'Total penarikan',
    buys: 'Total pembelian',
    sells: 'Total penjualan',
    tradeCount: 'Jumlah eksekusi',
    feeNote: 'Biaya dijumlahkan dari baris biaya yang tersimpan untuk setiap eksekusi, bukan dihitung ulang.',
  },
  en: {
    banner: 'SIMULATED - NOT A REAL SECURITIES DOCUMENT. All money and trades in BIONS are simulated.',
    page: (n, total) => `Page ${n} of ${total}`,
    confirmationTitle: 'Trade Confirmation (Simulated)',
    statementTitle: 'Monthly Statement (Simulated)',
    account: 'Paper account',
    run: 'Paper run',
    holder: 'Holder',
    period: 'Period',
    cutoff: 'Data up to',
    template: 'Template',
    version: 'Version',
    order: 'Order',
    side: { BUY: 'BUY', SELL: 'SELL' },
    stock: 'Stock',
    orderedQty: 'Ordered quantity',
    limitPrice: 'Limit price',
    status: 'Final status',
    submitted: 'Submitted',
    fills: 'Fills',
    time: 'Time (WIB)',
    qty: 'Quantity (shares)',
    price: 'Price',
    value: 'Value',
    fee: 'Fees',
    summary: 'Summary',
    filledQty: 'Filled quantity',
    avgPrice: 'Average price',
    gross: 'Trade value',
    fees: 'Total fees',
    chargeCodes: { BROKER: 'Broker fee', EXCHANGE: 'Exchange fee', TAX: 'Tax', OTHER: 'Other fees' },
    netBuy: 'Total paid',
    netSell: 'Total received',
    settlementNote: 'Settlement is T+2 at 08:00 WIB on the second trading day after the fill.',
    balances: 'Balances',
    opening: 'Start of period',
    closing: 'End of period',
    settledCash: 'Settled cash',
    receivable: 'Sale money awaiting settlement',
    payable: 'Purchases awaiting settlement',
    cashMovements: 'Cash movements (top-ups and withdrawals)',
    direction: { SEED: 'Starting cash', TOP_UP: 'Top-up', WITHDRAW: 'Withdrawal' },
    type: 'Type',
    amount: 'Amount',
    trades: 'Trades',
    holdings: 'Shares held at the end of the period',
    name: 'Name',
    none: 'None.',
    startingCash: 'Starting cash',
    topUps: 'Total top-ups',
    withdrawals: 'Total withdrawals',
    buys: 'Total purchases',
    sells: 'Total sales',
    tradeCount: 'Number of fills',
    feeNote: 'Fees are the sum of the fee lines saved for each fill, not recalculated.',
  },
};

const PAGE_TOP = 78; // room for the banner
const PAGE_BOTTOM = 60; // room for the footer
const ACCENT = '#9a3412';

/**
 * Makes text that users typed (names, labels) safe for the built-in fonts, which only cover
 * Latin-1. Common punctuation is mapped; any other character becomes "?" instead of silently
 * disappearing from the document.
 */
export function pdfText(text) {
  return String(text ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/gu, '?');
}

/** Formatting helpers for one language. */
function formatter(language) {
  return {
    money: (minor) => formatDecimal(minorToMoney(minor), language),
    decimal: (text) => formatDecimal(text, language),
    count: (n) => formatDecimal(String(n), language),
  };
}

/** Starts a PDF and returns { doc, done } where `done` resolves with the whole file. */
function startPdf({ title, cutoffAt }) {
  const date = new Date(cutoffAt);
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: PAGE_TOP, bottom: PAGE_BOTTOM, left: 50, right: 50 },
    bufferPages: true,
    info: { Title: title, Author: 'BIONS paper trading (simulated)', Creator: 'BIONS', Producer: 'BIONS', CreationDate: date, ModDate: date },
  });
  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  const done = new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  doc.font('Helvetica').fontSize(9);
  return { doc, done };
}

/** Draws the banner and footer on every page, then closes the PDF. */
function finishPdf(doc, label, contextLine) {
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i += 1) {
    doc.switchToPage(range.start + i);
    const { width, height, margins } = doc.page;
    const bottom = margins.bottom;
    doc.page.margins.bottom = 0; // writing in the footer area must not start a new page
    doc.save().rect(0, 0, width, 30).fill(ACCENT).restore();
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#ffffff').text(label.banner, 50, 11, { width: width - 100, align: 'center', lineBreak: false });
    doc.font('Helvetica').fontSize(8).fillColor('#444444').text(contextLine, 50, 40, { width: width - 100, lineBreak: false });
    doc.text(label.page(i + 1, range.count), 50, height - 40, { width: width - 100, align: 'right', lineBreak: false });
    doc.text('SIMULATED / SIMULASI', 50, height - 40, { width: width - 100, align: 'left', lineBreak: false });
    doc.page.margins.bottom = bottom;
  }
  doc.end();
}

function heading(doc, text) {
  if (doc.y > doc.page.height - PAGE_BOTTOM - 60) doc.addPage();
  doc.moveDown(0.8).font('Helvetica-Bold').fontSize(11).fillColor('#000000').text(text, 50).moveDown(0.3);
  doc.font('Helvetica').fontSize(9);
}

/** Two-column list of "label: value" lines. */
function facts(doc, pairs) {
  for (const [name, value] of pairs) {
    const y = doc.y;
    doc.font('Helvetica').fillColor('#444444').text(name, 50, y, { width: 170 });
    doc.font('Helvetica-Bold').fillColor('#000000').text(String(value), 225, y, { width: 320 });
    doc.y = Math.max(doc.y, y) + 1;
  }
  doc.font('Helvetica');
}

/**
 * Draws a table that continues on new pages, repeating the header row.
 * @param {{ label: string, width: number, align?: 'left'|'right' }[]} columns
 * @param {string[][]} rows
 */
function table(doc, columns, rows, emptyText) {
  const drawRow = (cells, bold) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.5).fillColor('#000000');
    const height = Math.max(...cells.map((cell, i) => doc.heightOfString(cell, { width: columns[i].width - 6 }))) + 6;
    if (doc.y + height > doc.page.height - PAGE_BOTTOM) {
      doc.addPage();
      if (!bold) drawRow(columns.map((c) => c.label), true);
    }
    const y = doc.y;
    if (bold) doc.save().rect(50, y, columns.reduce((sum, c) => sum + c.width, 0), height).fill('#f1f1f1').restore();
    let x = 50;
    cells.forEach((cell, i) => {
      doc.fillColor('#000000').text(cell, x + 3, y + 3, { width: columns[i].width - 6, align: columns[i].align ?? 'left' });
      x += columns[i].width;
    });
    doc.y = y + height;
  };
  drawRow(columns.map((c) => c.label), true);
  if (rows.length === 0) {
    doc.font('Helvetica').fontSize(8.5).text(emptyText, 53, doc.y + 3);
    return;
  }
  for (const row of rows) drawRow(row, false);
  doc.font('Helvetica').fontSize(9);
}

/**
 * Renders a trade confirmation.
 * @param {object} data see documents.repository.js `confirmationData`
 * @returns {Promise<Buffer>}
 */
export function renderConfirmation(data) {
  const label = LABELS[data.language] ?? LABELS.id;
  const f = formatter(data.language);
  const { order } = data;
  const totals = confirmationTotals(order.side, data.fills);
  const { doc, done } = startPdf({ title: `${label.confirmationTitle} ${label.order} #${order.orderId}`, cutoffAt: data.cutoffAt });

  doc.font('Helvetica-Bold').fontSize(16).text(label.confirmationTitle, 50, PAGE_TOP);
  doc.moveDown(0.5).fontSize(9);
  facts(doc, [
    [label.holder, pdfText(data.holder)],
    [label.account, `#${data.accountId}${data.accountLabel ? ` (${pdfText(data.accountLabel)})` : ''}`],
    [label.run, `#${data.paperRunId}`],
    [label.order, `#${order.orderId} · ${label.side[order.side]} · ${order.orderType} ${order.timeInForce}`],
    [label.stock, `${pdfText(data.instrument.symbol)} - ${pdfText(data.instrument.name)}`],
    [label.orderedQty, f.count(order.quantity)],
    [label.limitPrice, f.decimal(order.limitPrice)],
    [label.status, order.status],
    [label.submitted, jakartaDateTime(order.submittedAt)],
    [label.cutoff, `${jakartaDateTime(data.cutoffAt)} WIB`],
    [label.version, `${data.versionNo} (${label.template} ${data.templateVersion})`],
  ]);

  heading(doc, label.fills);
  table(
    doc,
    [
      { label: '#', width: 40 },
      { label: label.time, width: 95 },
      { label: label.qty, width: 85, align: 'right' },
      { label: label.price, width: 80, align: 'right' },
      { label: label.value, width: 105, align: 'right' },
      { label: label.fee, width: 90, align: 'right' },
    ],
    data.fills.map((fill, i) => [
      String(i + 1),
      jakartaDateTime(fill.executedAt),
      f.count(fill.quantity),
      f.money(fill.priceMinor),
      f.money(BigInt(fill.quantity) * fill.priceMinor),
      f.money(fill.feeMinor),
    ]),
    label.none,
  );

  heading(doc, label.summary);
  facts(doc, [
    [label.filledQty, f.count(totals.quantity)],
    [label.avgPrice, f.money(totals.averagePriceMinor)],
    [label.gross, f.money(totals.grossMinor)],
    ...Object.entries(data.charges).map(([code, minor]) => [label.chargeCodes[code] ?? code, f.money(minor)]),
    [label.fees, f.money(totals.feeMinor)],
    [order.side === 'BUY' ? label.netBuy : label.netSell, f.money(totals.netMinor)],
  ]);
  doc.moveDown(0.8).fontSize(8).fillColor('#444444').text(label.settlementNote, 50);

  finishPdf(doc, label, `${label.account} #${data.accountId} · ${label.run} #${data.paperRunId} · ${label.order} #${order.orderId}`);
  return done;
}

/**
 * Renders a monthly statement.
 * @param {object} data see documents.repository.js `statementData`
 * @returns {Promise<Buffer>}
 */
export function renderStatement(data) {
  const label = LABELS[data.language] ?? LABELS.id;
  const f = formatter(data.language);
  const totals = statementTotals(data);
  const { doc, done } = startPdf({ title: `${label.statementTitle} ${data.period.month}`, cutoffAt: data.cutoffAt });

  doc.font('Helvetica-Bold').fontSize(16).text(label.statementTitle, 50, PAGE_TOP);
  doc.moveDown(0.5).fontSize(9);
  facts(doc, [
    [label.holder, pdfText(data.holder)],
    [label.account, `#${data.accountId}${data.accountLabel ? ` (${pdfText(data.accountLabel)})` : ''}`],
    [label.run, `#${data.paperRunId}`],
    [label.period, `${data.period.periodStart} - ${data.period.periodEnd}`],
    [label.cutoff, `${jakartaDateTime(data.cutoffAt)} WIB`],
    [label.version, `${data.versionNo} (${label.template} ${data.templateVersion})`],
  ]);

  heading(doc, label.balances);
  table(
    doc,
    [
      { label: '', width: 235 },
      { label: label.opening, width: 130, align: 'right' },
      { label: label.closing, width: 130, align: 'right' },
    ],
    [
      [label.settledCash, f.money(data.opening.SETTLED_CASH), f.money(data.closing.SETTLED_CASH)],
      [label.receivable, f.money(data.opening.RECEIVABLE), f.money(data.closing.RECEIVABLE)],
      [label.payable, f.money(data.opening.PAYABLE), f.money(data.closing.PAYABLE)],
    ],
    label.none,
  );

  heading(doc, label.cashMovements);
  table(
    doc,
    [
      { label: label.time, width: 140 },
      { label: label.type, width: 180 },
      { label: label.amount, width: 175, align: 'right' },
    ],
    data.transfers.map((t) => [jakartaDateTime(t.completedAt), label.direction[t.direction] ?? t.direction, f.money(t.amountMinor)]),
    label.none,
  );

  heading(doc, label.trades);
  table(
    doc,
    [
      { label: label.time, width: 80 },
      { label: label.stock, width: 55 },
      { label: '', width: 40 },
      { label: label.qty, width: 70, align: 'right' },
      { label: label.price, width: 70, align: 'right' },
      { label: label.value, width: 95, align: 'right' },
      { label: label.fee, width: 85, align: 'right' },
    ],
    data.fills.map((fill) => [
      jakartaDateTime(fill.executedAt),
      pdfText(fill.symbol),
      label.side[fill.side],
      f.count(fill.quantity),
      f.money(fill.priceMinor),
      f.money(BigInt(fill.quantity) * fill.priceMinor),
      f.money(fill.feeMinor),
    ]),
    label.none,
  );

  heading(doc, label.holdings);
  table(
    doc,
    [
      { label: label.stock, width: 70 },
      { label: label.name, width: 305 },
      { label: label.qty, width: 120, align: 'right' },
    ],
    data.holdings.map((h) => [pdfText(h.symbol), pdfText(h.name), f.count(h.quantity)]),
    label.none,
  );

  heading(doc, label.summary);
  facts(doc, [
    ...(totals.startingCashMinor > 0n ? [[label.startingCash, f.money(totals.startingCashMinor)]] : []),
    [label.topUps, f.money(totals.topUpsMinor)],
    [label.withdrawals, f.money(totals.withdrawalsMinor)],
    [label.buys, f.money(totals.buyValueMinor)],
    [label.sells, f.money(totals.sellValueMinor)],
    [label.fees, f.money(totals.feeMinor)],
    [label.tradeCount, f.count(totals.tradeCount)],
  ]);
  doc.moveDown(0.8).fontSize(8).fillColor('#444444').text(label.feeNote, 50);

  finishPdf(doc, label, `${label.account} #${data.accountId} · ${label.run} #${data.paperRunId} · ${label.period} ${data.period.month}`);
  return done;
}
