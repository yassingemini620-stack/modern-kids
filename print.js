/* ===== Modern Kids — printing (invoice copies + issue vouchers) ===== */
const PRINT_CSS = `
.pk{background:#fff;color:#111;font-family:"Segoe UI",Tahoma,Arial,sans-serif;direction:rtl;padding:6mm 4mm;position:relative;width:100%}
.pk *{box-sizing:border-box}
.pk-head{display:flex;flex-direction:row-reverse;align-items:center;justify-content:space-between;margin-bottom:2mm}
.pk-head img{height:22mm}
.pk-brand{font-size:19pt;font-weight:700;letter-spacing:.5px;color:#1b1b1b}
.pk-title{text-align:center;font-size:14pt;font-weight:700;margin:1mm 0 2mm}
.pk-title b{font-size:15pt}
.pk-meta{width:100%;border:1px solid #333;border-collapse:collapse;margin-bottom:2.5mm;font-size:9.5pt}
.pk-meta td{padding:1.4mm 2mm;vertical-align:top;border:0}
.pk-meta td.r{text-align:right;width:42%}
.pk-meta td.c{text-align:center;width:33%}
.pk-meta td.l{text-align:left;width:25%}
.pk-meta b{font-weight:700}
.pk-tbl{width:100%;border-collapse:collapse;font-size:9pt}
.pk-tbl thead,.pk-vt thead{display:table-header-group}
.pk-tbl tr,.pk-vt tr{page-break-inside:avoid}
.pk-tbl th,.pk-tbl td{border:1px solid #333;padding:1.5mm 1.5mm;text-align:center;vertical-align:middle}
.pk-tbl th{background:#f2f2f2;font-size:8.6pt;font-weight:700}
.pk-tbl td.desc{text-align:right;font-size:9pt}
.pk-tbl td.cod{font-family:monospace;font-size:8.4pt;direction:ltr}
.pk-tbl td.n{font-variant-numeric:tabular-nums}
.pk-tbl tr.sum td{font-weight:700;background:#fafafa}
.pk-qty{text-align:right;font-size:9.5pt;font-weight:700;margin:1.5mm 0 1mm}
.pk-words{text-align:center;font-size:10pt;font-weight:700;margin:2mm 0 3mm}
.pk-bal{border-top:1px dashed #666;margin-top:2mm;padding-top:2mm;font-size:10pt}
.pk-bal .r{display:flex;justify-content:space-between;padding:1mm 0;border-bottom:1px dotted #bbb}
.pk-bal .r span:first-child{font-weight:700}
.pk-bal .r span:last-child{font-variant-numeric:tabular-nums;direction:ltr}
.pk-bal .r.big{font-size:11pt;font-weight:800;border-bottom:1px solid #333}
.pk-sum{width:100%;border-collapse:collapse;margin-top:2mm;font-size:9.5pt}
.pk-sum td{border:1px solid #333;padding:1.5mm 2mm;text-align:center}
.pk-sum td b{font-variant-numeric:tabular-nums}
.pk-sign{display:flex;justify-content:space-between;margin-top:16mm;font-size:10pt}
.pk-sign div{width:45%;border-top:1px dotted #333;padding-top:1.5mm;text-align:center}
.pk-foot{display:flex;justify-content:space-between;font-size:8pt;color:#333;border-top:1px solid #ddd;
  padding-top:1.5mm;margin-top:14mm}
.pk-vt{width:100%;border-collapse:collapse;font-size:9.5pt;margin-top:2mm}
.pk-vt th,.pk-vt td{border:1px solid #333;padding:1.5mm;text-align:center}
.pk-vt th{background:#f2f2f2}
.pk-vt td.desc{text-align:right}
.pk-page{page-break-after:always}
.pk-page:last-child{page-break-after:auto}
`;

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
const TENS = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const TEENS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const HUNDS = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

function threeWords(n) {
  const w = [];
  const h = Math.floor(n / 100), r = n % 100;
  if (h) w.push(HUNDS[h]);
  if (r >= 10 && r < 20) w.push(TEENS[r - 10]);
  else {
    const t = Math.floor(r / 10), o = r % 10;
    if (o) w.push(ONES[o]);
    if (t) w.push(TENS[t]);
  }
  return w;
}
function scaleWords(n, one, two, few, many) {
  if (n === 0) return '';
  if (n === 1) return one;
  if (n === 2) return two;
  return threeWords(n).join(' و') + ' ' + (n >= 3 && n <= 10 ? few : many);
}
function wordsAr(num) {
  let n = Math.floor(Math.abs(Number(num) || 0));
  const parts = [];
  const millions = Math.floor(n / 1000000);
  const thousands = Math.floor((n % 1000000) / 1000);
  const rest = n % 1000;
  if (millions) parts.push(scaleWords(millions, 'مليون', 'مليونان', 'ملايين', 'مليون'));
  if (thousands) parts.push(scaleWords(thousands, 'ألف', 'ألفان', 'آلاف', 'ألف'));
  if (rest) parts.push(threeWords(rest).join(' و'));
  const frac = Math.round((Math.abs(Number(num) || 0) - n) * 100);
  let s = 'فقط ' + (parts.length ? parts.join(' و') : '');
  if (!parts.length) s = frac ? 'فقط' : 'فقط صفر';
  s += ' جنيهاً';
  if (frac) s += ' و' + threeWords(frac).join(' و') + ' قرشاً';
  return s + ' لاغير';
}

function balCell(v) {
  const n = Number(v || 0);
  const abs = nf(Math.abs(n), 3);
  const lbl = n > 0.004 ? 'عليه' : (n < -0.004 ? 'له' : '');
  return abs + (lbl ? ' <span class="bal-lbl">' + lbl + '</span>' : '');
}
function pkHead() {
  return `<div class="pk-head"><img src="assets/logo.png" alt=""><div class="pk-brand">Modern Kids</div></div>`;
}
function pkFoot(page, total) {
  const now = new Date();
  const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const d = todayISO().split('-');
  return `<div class="pk-foot"><span>صفحة ${page} / ${total}</span><span>Modern Kids System</span>
    <span>الساعة : ${time} &nbsp; تاريخ الطباعة ${d[2]}/${d[1]}/${d[0]}</span></div>`;
}

/* invoice: kind 'owner' (with balance) or 'customer' (no balance) */
function fmtDateY(iso) {
  if (!iso) return '—';
  const p = String(iso).slice(0, 10).split('-');
  return p.length === 3 ? arNum(p[0] + '/' + p[1] + '/' + p[2]) : String(iso);
}
function mergeLines(lines) {
  const out = [], idx = {};
  (lines || []).forEach(l => {
    const k = String(l.item_code || '').trim();
    if (!k) { out.push(Object.assign({}, l)); return; }
    if (idx[k] != null) {
      const t = out[idx[k]];
      t.qty = Number(t.qty || 0) + Number(l.qty || 0);
      t.line_total = Number(t.line_total || 0) + Number(l.line_total || 0);
    } else { idx[k] = out.length; out.push(Object.assign({}, l)); }
  });
  return out;
}
const PAIR_CSS = `
/* each copy is its own A4 portrait page: his copy first, then the customer's */
.pk-pair{display:block;width:100%}
.pk-pair>.pk{width:100%;page-break-after:always;break-after:page}
.pk-pair>.pk:last-child{page-break-after:auto;break-after:auto}
.pk-cont{text-align:center;font-size:9pt;font-weight:700;margin-top:2mm;padding-top:1mm;border-top:1px dashed #666}
.pk-meta .sub{font-size:9pt;margin-top:.8mm}
.pk-tot2{width:100%;margin-top:2mm;font-size:10pt}
.pk-tot2 .r{display:flex;align-items:baseline;gap:2mm;padding:.9mm 0}
.pk-tot2 .lf{white-space:nowrap}
.pk-tot2 .lbl{font-weight:700}
.pk-tot2 .num{font-variant-numeric:tabular-nums;direction:ltr}
.pk-tot2 .md{flex:1;text-align:center;font-weight:700;font-size:9.5pt}
.pk-tot2 .rt{white-space:nowrap;font-size:9.5pt}
.pk-rule{border:0;border-top:1px dotted #555;margin:1mm 0 0}
.pk-sign2{width:58%;margin-left:auto;margin-top:14mm;font-size:10pt;text-align:right}
.pk-sign2 div{padding:1mm 0}
.pk-tot{width:100%;margin-top:2mm;font-size:10pt}
.pk-tot .r{display:flex;align-items:baseline;gap:2mm;padding:1.2mm 0;border-bottom:1px dotted #bbb}
.pk-tot .r .lbl{font-weight:700;white-space:nowrap}
.pk-tot .r .num{font-variant-numeric:tabular-nums;direction:ltr;white-space:nowrap;margin-inline-start:1mm}
.pk-tot .r .words{font-weight:700;font-size:9.5pt;margin-inline-start:auto;text-align:left}
.pk-tot .r.big{font-size:11pt;font-weight:800;border-bottom:1px solid #333}
.pk-tot .r.last{font-size:11pt;font-weight:800;border-bottom:1px solid #333}
.pk-tot .r.plain{border-bottom:0}
`;
const A4_LIMIT_PX = 275 * 96 / 25.4; /* A4 height minus 8mm margins, less 6mm safety so a sheet never spills */
function pairTooTall(inv, lines, cust, o, per) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:-9999px;top:0;width:194mm;background:#fff';
  d.innerHTML = '<style>' + PRINT_CSS + PAIR_CSS + '</style>' + invoicePairHTML(inv, lines, cust, Object.assign({}, o, { perPage: per }));
  document.body.appendChild(d);
  let tall = false;
  d.querySelectorAll('.pk').forEach(e => { if (e.getBoundingClientRect().height > A4_LIMIT_PX) tall = true; });
  d.remove();
  return tall;
}
function fitPerPage(inv, lines, cust, o) {
  const merged = mergeLines(lines);
  let lo = 1, hi = Math.min(merged.length || 1, 40), best = 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (!pairTooTall(inv, merged, cust, o, mid)) { best = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return best;
}
function invoicePairHTML(inv, lines, cust, o) {
  o = o || {};
  const merged = mergeLines(lines);
  o = Object.assign({}, o, { totalQty: merged.reduce((a, l) => a + Number(l.qty || 0), 0) });
  const per = o.perPage || fitPerPage(inv, merged, cust, o);
  const pages = Math.max(1, Math.ceil(merged.length / per));
  let out = '';
  for (let p = 0; p < pages; p++) {
    const chunk = merged.slice(p * per, (p + 1) * per);
    out += '<div class="pk-pair">' +
      invoiceHTML(inv, chunk, cust, Object.assign({}, o, { copy: 'owner', withBalance: true, page: p + 1, pages, totalLines: merged.length, isLast: p === pages - 1 })) +
      invoiceHTML(inv, chunk, cust, Object.assign({}, o, { copy: 'customer', withBalance: false, page: p + 1, pages, totalLines: merged.length, isLast: p === pages - 1 })) +
      '</div>';
  }
  return out;
}
function invoiceHTML(inv, lines, cust, o) {
  o = o || {};
  const isOwner = o.copy === 'owner';
  const title = isOwner ? 'إذن استلام رقم :' : 'فاتورة رقم :';
  const qty = (o && o.totalQty != null) ? Number(o.totalQty) : lines.reduce((a, l) => a + Number(l.qty || 0), 0);
  const sub = Number(inv.subtotal || 0);
  const disc = Number(inv.discount || 0);
  const tax = Number(inv.tax || 0);
  const total = Number(inv.total || 0);
  const rows = lines.map(l => {
    const price = Number(l.price || 0);
    const dp = Number(l.discount_pct || 0), dv = Number(l.discount_value || 0);
    const after = price * (1 - dp / 100) - (l.qty ? dv / l.qty : 0);
    const val = Math.round((Number(l.qty || 0) * after) * 100) / 100;
    const descTxt = (l.item_desc || '') + (l.colour && String(l.item_desc || '').indexOf(l.colour) < 0 ? ' — ' + l.colour : '');
    if (isOwner) {
      return `<tr>
        <td class="cod">${esc(l.item_code || '')}</td>
        <td class="desc">${esc(descTxt)}</td>
        <td class="n">${nf(l.qty, 0)}</td>
        <td class="n">${nf(price)}</td>
        <td class="n">${nf(dv)}</td>
        <td class="n">${nf(dp, 0)}</td>
        <td class="n">${nf(after)}</td>
        <td class="n">${nf(val)}</td></tr>`;
    }
    return `<tr>
      <td class="cod">${esc(l.item_code || '')}</td>
      <td class="desc">${esc(descTxt)}</td>
      <td class="n">${nf(l.qty, 0)}</td>
      <td class="n">${nf(price)}</td>
      <td class="n">${nf(val)}</td></tr>`;
  }).join('');

  /* his sample: «الخصم» spans two sub-columns, قيمة then % */
  const head = isOwner
    ? `<tr><th rowspan="2">الكود</th><th rowspan="2">الصنف</th><th rowspan="2">الكمية</th><th rowspan="2">السعر قبل الخصم</th><th colspan="2">الخصم</th><th rowspan="2">السعر بعد الخصم</th><th rowspan="2">القيمة</th></tr>
       <tr><th>قيمة</th><th>%</th></tr>`
    : `<tr><th>الكود</th><th>اسم الصنف</th><th>الكمية</th><th>السعر</th><th>القيمة</th></tr>`;

  const clock = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const meta = isOwner ? `
  <table class="pk-meta"><tr>
    <td class="r">اسم العميل : <b>${esc(cust.name || '')}</b>
      <div class="sub">العنوان : ${esc(cust.address || '')}${cust.phone ? ' — التليفون : <span class="num-ltr">' + esc(cust.phone) + '</span>' : ''}</div></td>
    <td class="c">كود العميل : <b>${esc(cust.code || cust.legacy_code || '—')}</b>
      <div class="sub">المندوب : ${esc(inv.salesman || '')}</div></td>
    <td class="l">التاريخ : <b>${fmtDateY(inv.invoice_date)}</b>${inv.kind === 'return' ? '<div class="sub"><b>مرتجع</b></div>' : ''}</td>
  </tr></table>` : `
  <table class="pk-meta"><tr>
    <td class="r">اسم العميل : <b>${esc(cust.name || '')}</b></td>
    <td class="c">كود العميل : <b>${esc(cust.code || cust.legacy_code || '—')}</b></td>
    <td class="l">التاريخ : <b>${fmtDateY(inv.invoice_date)}</b></td>
  </tr><tr>
    <td class="r"></td>
    <td class="c"></td>
    <td class="l">الساعة : <b>${clock}</b></td>
  </tr></table>`;

  const dpct = Number(inv.discount_pct || 0);
  const words = wordsAr(total);
  const trow = (lbl, val, mid, right) => `<div class="r"><span class="rt">${right || ''}</span><span class="md">${mid || ''}</span><span class="lf"><span class="lbl">${lbl} :</span> <span class="num">${val}</span></span></div>`;
  const totalBlock = isOwner ? `
    <div class="pk-tot2">
      ${trow('إجمالي عدد القطع', nf(qty, 3))}
      ${disc > 0 ? trow('الاجمالى قبل الخصم', nf(sub, 3)) : ''}
      ${disc > 0 ? trow('خصم' + (dpct ? ' <span dir="ltr" style="unicode-bidi:isolate">(' + nf(dpct, 0) + '%)</span>' : ''), nf(disc, 3)) : trow('', '')}
      ${trow('إجمالي الفاتورة', nf(total, 3))}
      <div class="r"><span class="rt">(${words})</span></div>
      ${o.lastMove ? `<div class="r"><span class="rt">تاريخ آخر حركة: ${fmtDate(o.lastMove)}</span></div>` : ''}
      ${o.withBalance ? trow('الرصيد السابق', balCell(o.prevBalance)) : ''}
      ${o.withBalance ? trow('الرصيد الحالي', balCell(Number(o.prevBalance || 0) + total)) : ''}
    </div>
    <hr class="pk-rule">` : `
    <table class="pk-tbl" style="margin-top:0"><tr class="sum">
      <td colspan="2" class="desc"><b>الإجمالي</b></td><td class="n"><b>${nf(qty, 0)}</b></td><td></td><td class="n"><b>${nf(total)}</b></td></tr></table>
    <table class="pk-sum"><tr>
      <td>ضريبة المبيعات : <b>${nf(tax)}</b></td>
      <td>ض الخصم والإضافة : <b>${nf(disc)}</b></td>
      <td>الصافي : <b>${nf(total)}</b></td>
    </tr></table>`;

  return `<div class="pk pk-page">
    ${pkHead()}
    <div class="pk-title">${title} <b>${arNum(inv.number)}</b></div>
    ${meta}
    <table class="pk-tbl"><thead>${head}</thead><tbody>${rows}</tbody></table>
    ${o.isLast === false ? '<div class="pk-cont">يتبع …</div>' : totalBlock}
    <div class="pk-sign2"><div>اسم المستلم : ................................</div><div>التوقيع : ................................</div></div>
    ${pkFoot(o.page || 1, o.pages || 1)}
  </div>`;
}

function voucherHTML(v) {
  const rows = (v.lines || []).map((l, i) => `<tr>
      <td>${i + 1}</td><td class="cod">${esc(l.item_code || '')}</td>
      <td class="desc">${esc(l.item_desc || '')}${l.colour ? ' — ' + esc(l.colour) : ''}</td>
      <td>${esc(l.grade || '')}</td><td class="n">${nf(l.qty, 0)}</td></tr>`).join('');
  const qty = (v.lines || []).reduce((a, l) => a + Number(l.qty || 0), 0);
  return `<div class="pk pk-page">
    ${pkHead()}
    <div class="pk-title">${esc(v.title || 'إذن صرف')} رقم : <b>${arNum(v.number || '')}</b></div>
    <table class="pk-meta"><tr>
      <td class="r">الجهة / العميل : <b>${esc(v.party || '')}</b></td>
      <td class="c">نوع الحركة : <b>${esc(v.kindLabel || '')}</b></td>
      <td class="l">التاريخ : <b>${fmtDateAr(v.date)}</b></td>
    </tr><tr><td class="r">ملاحظات : ${esc(v.note || '')}</td><td class="c">المسؤول : ${esc(v.staff || '')}</td><td class="l"></td></tr></table>
    <table class="pk-vt"><tr><th style="width:8mm">م</th><th style="width:26mm">الكود</th><th>الصنف</th><th style="width:20mm">النوع</th><th style="width:18mm">الكمية</th></tr>
    ${rows}
    <tr><td colspan="4" class="desc"><b>إجمالي القطع</b></td><td class="n"><b>${nf(qty, 0)}</b></td></tr></table>
    <div class="pk-sign2"><div>اسم المستلم : ................................</div><div>التوقيع : ................................</div></div>
    ${pkFoot(1, 1)}
  </div>`;
}

const LABEL_CSS = `
.lbl40{width:40mm;height:20mm;padding:0!important;display:flex;align-items:center;gap:1.2mm;overflow:hidden;page-break-after:always}
.lbl40:last-child{page-break-after:auto}
.lbl40 .q{width:18mm;height:18mm;flex:0 0 18mm}
.lbl40 .q svg{width:100%;height:100%;display:block}
.lbl40 .d{flex:1;min-width:0;text-align:right;direction:rtl}
.lbl40 .code{font-size:9pt;font-weight:800;line-height:1.05;letter-spacing:.2px}
.lbl40 .nm{font-size:5pt;line-height:1.15;max-height:5.6mm;overflow:hidden;color:#222}
.lbl40 .pr{font-size:5.6pt;font-weight:700;margin-top:.4mm}
`;

function printDocs(htmls, opts) {
  const area = document.getElementById('print-area');
  if (!area) return;
  const page = opts && opts.page
    ? `<style>@media print{html,body{margin:0!important;padding:0!important}@page{size:${opts.page};margin:0!important}}</style>`
    : '';
  const html = page + `<style>${PRINT_CSS}${PAIR_CSS}${LABEL_CSS}</style>` + htmls.join('');
  try { S.app._printHTML = html; } catch (e) { }
  area.innerHTML = html;
  if (!(opts && opts.auto === false)) {
    const fire = () => { try { window.print(); } catch (e) { } };
    setTimeout(() => {
      /* let the document paint (and fonts settle) before the browser snapshots it */
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(() => setTimeout(fire, 60)).catch(fire);
      } else setTimeout(fire, 150);
    }, 120);
  }
}
/* printing must never hand back a blank sheet: the browser's own print command
   (Ctrl+P, the browser menu, iOS share > print) has to find the document already here */
window.addEventListener('beforeprint', () => {
  const area = document.getElementById('print-area');
  if (!area) return;
  if (area.innerHTML.trim()) return;
  let html = '';
  try { html = S.app._printHTML || ''; } catch (e) { }
  if (!html) {
    const v = document.getElementById('view');
    if (v && v.innerHTML.trim()) html = `<style>${PRINT_CSS}</style><div class="pk pk-page">${v.innerHTML}</div>`;
  }
  if (html) area.innerHTML = html;
});
window.addEventListener('afterprint', () => {
  const area = document.getElementById('print-area');
  if (area) area.innerHTML = '';
  /* keep S.app._printHTML so a second print from the same page is not blank */
});

/* generic A4 report document */
function docHTML(o) {
  const head = (o.head || []).map((h, i) => `<th${o.align && o.align[i] === 'n' ? ' class="n"' : ''}>${esc(h)}</th>`).join('');
  const rows = (o.rows || []).map(r => `<tr>${r.map((c, i) =>
    `<td class="${o.align && o.align[i] === 'n' ? 'n' : (o.align && o.align[i] === 'd' ? 'desc' : '')}">${c == null ? '' : c}</td>`).join('')}</tr>`).join('');
  const foot = o.foot ? `<tr class="sum">${o.foot.map((c, i) =>
    `<td class="${o.align && o.align[i] === 'n' ? 'n' : 'desc'}">${c == null ? '' : c}</td>`).join('')}</tr>` : '';
  return `<div class="pk pk-page">
    ${pkHead()}
    <div class="pk-title">${esc(o.title || '')}</div>
    ${o.subtitle ? `<div style="text-align:center;font-size:9.5pt;color:#444;margin-bottom:2mm">${o.subtitle}</div>` : ''}
    ${(o.meta || []).length ? `<table class="pk-meta"><tr>${o.meta.map((m, i) =>
      `<td class="${i === 0 ? 'r' : i === o.meta.length - 1 ? 'l' : 'c'}">${m}</td>`).join('')}</tr></table>` : ''}
    <table class="pk-vt"><thead><tr>${head}</tr></thead><tbody>${rows}${foot}</tbody></table>
    ${o.note ? `<div style="font-size:8.5pt;color:#555;margin-top:2mm">${esc(o.note)}</div>` : ''}
    ${pkFoot(1, 1)}
  </div>`;
}
function printBtn(label, fn, cls) {
  return `<button class="btn ${cls || 'ghost'} sm no-print" data-printbtn="1">${label}</button>`;
}
