import { toast } from './dialog.js';
// ---------- Download orders as CSV, Excel, Word, PDF, JSON or text ----------
// Everything is built in the browser; no server needed.
import { STATUSES } from '../../data/orders.js';
import { getProduct } from '../../data/products.js';

const HEAD = ['Order', 'Date', 'Customer', 'Email', 'Phone', 'Address', 'Items', 'Total (GH₵)', 'Status', 'Payment'];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// One row of plain text per order
function buildRows(orders) {
  return orders.map((o) => [
    o.id.slice(0, 8), new Date(o.orderTime).toLocaleString(), o.customerName, o.email, o.phone, o.address,
    o.products.map((i) => `${getProduct(i.productId)?.name || 'Removed product'} x${i.quantity}${i.size ? ' (' + i.size + ')' : ''}`).join('; '),
    (o.totalCents / 100).toFixed(2), STATUSES[o.status], o.payment ? `${o.payment.method} (${o.payment.status})` : ''
  ]);
}
function save(name, text, mime) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name;
  a.click();
}
function htmlPage(rows, title) {
  return `<html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Arial,sans-serif}table{border-collapse:collapse;width:100%}
    th{background:#0b5d6b;color:#fff;text-align:left}th,td{border:1px solid #bbb;padding:6px;font-size:12px}tr:nth-child(even) td{background:#f3f8fa}</style></head>
    <body><h2>${title}</h2><table><tr>${HEAD.map((h) => `<th>${h}</th>`).join('')}</tr>
    ${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
}
// Builds a simple text-only PDF (no library needed): one block of lines per order
function buildPdf(rows, title) {
  // PDF text must be plain ASCII, with ( ) and \ escaped
  const ascii = (t) => String(t ?? '').replace(/GH₵/g, 'GHS ').replace(/[^\x20-\x7E]/g, '').replace(/([\\()])/g, '\\$1');
  const lines = [title, ''];
  rows.forEach((r) => { HEAD.forEach((h, i) => lines.push(`${h}: ${r[i]}`)); lines.push('-'.repeat(60)); });
  const wrapped = lines.flatMap((l) => ascii(l).match(/.{1,88}/g) || ['']);
  const pages = [];
  for (let i = 0; i < wrapped.length; i += 52) pages.push(wrapped.slice(i, i + 52));
  // Objects: 1 catalog, 2 page list, 3 font, then a page + its content for every page
  const objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>';
  pages.forEach((p, i) => {
    const stream = 'BT /F1 10 Tf 40 800 Td 14 TL\n' + p.map((l) => `(${l}) Tj T*`).join('\n') + '\nET';
    objs[4 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`;
    objs[5 + i * 2] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  for (let n = 1; n < objs.length; n++) { offsets[n] = pdf.length; pdf += `${n} 0 obj\n${objs[n]}\nendobj\n`; }
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offsets.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  return pdf + `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
}
// Word page: one small table per order so no column can run off the page and hide text
function wordPage(rows, title) {
  const cell = 'border:1px solid #bbbbbb;padding:4px 6px;font-size:10pt;font-family:Arial,sans-serif';
  const blocks = rows.map((r) => `<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;table-layout:fixed;margin-bottom:14pt">
    ${HEAD.map((h, i) => `<tr><td width="28%" bgcolor="#e3f2f6" style="${cell};font-weight:bold">${esc(h)}</td><td width="72%" style="${cell};word-wrap:break-word">${esc(r[i])}</td></tr>`).join('')}</table>`).join('<p>&nbsp;</p>');
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>${esc(title)}</title>
    <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
    <style>@page Section1{size:595.3pt 841.9pt;margin:54pt}div.Section1{page:Section1}</style></head>
    <body><div class="Section1"><h2 style="font-family:Arial,sans-serif;color:#0b5d6b">${esc(title)}</h2>${blocks}</div></body></html>`;
}
// Each format: label, icon, short help text and what to do
const FORMATS = [
  ['pdf', '📕', 'PDF', 'A PDF file you can print or share', (rows, t) => save('orders.pdf', buildPdf(rows, t), 'application/pdf')],
  ['doc', '📘', 'Word', 'Opens in Microsoft Word (.doc)', (rows, t) => save('orders.doc', '\ufeff' + wordPage(rows, t), 'application/msword')],
  ['xls', '📗', 'Excel', 'Opens in Microsoft Excel (.xls)', (rows, t) => save('orders.xls', '\ufeff' + htmlPage(rows, t), 'application/vnd.ms-excel')],
  ['csv', '📄', 'CSV', 'For Google Sheets and other tools', (rows) => {
    const cell = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    save('orders.csv', '\ufeff' + [HEAD, ...rows].map((r) => r.map(cell).join(',')).join('\n'), 'text/csv');
  }],
  ['json', '🧩', 'JSON', 'For developers and other systems', (rows) => save('orders.json', JSON.stringify(rows.map((r) => Object.fromEntries(HEAD.map((h, i) => [h, r[i]]))), null, 2), 'application/json')],
  ['txt', '📝', 'Text', 'Simple text file (.txt)', (rows) => save('orders.txt', rows.map((r) => HEAD.map((h, i) => `${h}: ${r[i]}`).join('\n')).join('\n\n'), 'text/plain')]
];
const STYLE = `.ex-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:400;display:flex;align-items:center;justify-content:center;padding:16px}
.ex-box{background:#fff;color:#111;border-radius:16px;padding:20px;max-width:460px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.35)}
.ex-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:14px 0}
.ex-tile{display:flex;flex-direction:column;gap:3px;padding:12px;border:1.5px solid #cfd8e3;border-radius:12px;background:linear-gradient(135deg,#f3f9fb,#fff7e9);cursor:pointer;font:inherit;text-align:left;color:#111;transition:.15s}
.ex-tile:hover{border-color:#007185;transform:translateY(-2px);box-shadow:0 4px 10px rgba(0,0,0,.12)}.ex-tile span{font-size:12px;color:#555}`;
// Shows the "choose a format" pop-up
export function openExportDialog(orders, title = 'Orders') {
  if (!orders.length) return toast('There are no orders to download yet.');
  if (!document.getElementById('ex-style')) {
    const s = document.createElement('style'); s.id = 'ex-style'; s.textContent = STYLE; document.head.append(s);
  }
  const rows = buildRows(orders);
  const ov = document.createElement('div');
  ov.className = 'ex-ov';
  ov.innerHTML = `<div class="ex-box"><h3 style="margin:0">⬇️ Download ${esc(title)}</h3><p style="margin:4px 0 0;color:#555">${orders.length} order(s). Choose a format:</p>
    <div class="ex-grid">${FORMATS.map(([k, i, l, d]) => `<button class="ex-tile" data-f="${k}"><b>${i} ${l}</b><span>${d}</span></button>`).join('')}</div>
    <button class="ex-close" style="width:100%;height:40px;border:1.5px solid #cfd8e3;border-radius:10px;background:#fff;cursor:pointer;font:inherit">Cancel</button></div>`;
  document.body.append(ov);
  ov.addEventListener('click', (e) => {
    const tile = e.target.closest('.ex-tile');
    if (tile) { FORMATS.find((f) => f[0] === tile.dataset.f)[4](rows, title); ov.remove(); }
    else if (e.target === ov || e.target.closest('.ex-close')) ov.remove();
  });
}
