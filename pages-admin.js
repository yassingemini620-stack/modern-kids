/* ===== pages: customers, reports, staff, settings ===== */

/* ---------------- customers ---------------- */
PAGES.customers = (view, id) => (id ? customerView(view, id) : customersPage(view));

function fmtMonth(iso) {
  const p = String(iso || '').slice(0, 10).split('-');
  return p.length === 3 ? p[1] + '/' + p[0] : '';
}
function monthISO(v, end) {
  const t = arDigits(v).replace(/[^0-9\/]/g, '');
  let m = t.match(/^(\d{1,2})[\/](\d{4})$/);
  if (!m) { const m2 = t.match(/^(\d{4})[\/](\d{1,2})$/); if (m2) m = [m2[0], m2[2], m2[1]]; }
  if (!m) return '';
  const mo = +m[1], y = +m[2];
  if (mo < 1 || mo > 12) return '';
  if (end) { const d = new Date(y, mo, 0); return y + '-' + String(mo).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  return y + '-' + String(mo).padStart(2, '0') + '-01';
}

async function customersPage(view) {
  const q = S.app._q_cust || '';
  const per = S.app._custPeriod || null;

  /* the page paints at once - the list fills in as soon as the rows arrive */
  view.innerHTML = `
  <div class="page-title">العملاء
    <div class="sp">${can('customers.create') ? '<button class="btn" id="add">+ عميل</button>' : ''}</div>
  </div>
  <div class="card no-print" style="margin-bottom:10px">
    <div class="grid g2">
      <div class="field"><label>من شهر</label>
        <input class="inp" id="cp-from" inputmode="numeric" placeholder="شهر/سنة — مثال 08/2026" value="${per ? fmtMonth(per.from) : ''}"></div>
      <div class="field"><label>إلى شهر</label>
        <input class="inp" id="cp-to" inputmode="numeric" placeholder="شهر/سنة — مثال 12/2026" value="${per ? fmtMonth(per.to) : ''}"></div>
    </div>
    <div class="row" style="margin-top:8px;gap:6px">
      <button class="btn sm" id="cp-go">عرض الفترة</button>
      <button class="btn sm ghost" id="cp-season">الموسم الحالي (من 8 لليوم)</button>
      ${per ? '<button class="btn sm ghost" id="cp-clear">إلغاء الفترة</button>' : ''}
      ${per ? `<button class="btn sm ghost" id="cp-all">${S.app._custAll ? 'الذين عليهم حركة فقط' : 'كل العملاء'}</button>` : ''}
    </div>
    <div class="tiny muted" style="margin-top:6px">${per ? 'الفترة: <b>' + fmtDate(per.from) + ' — ' + fmtDate(per.to) + '</b> — الأرقام دي خاصة بالفترة، والرصيد محسوب حتى آخر يوم فيها.' : 'من غير فترة: الأرقام كلها من أول يوم.'}</div>
  </div>
  ${taHTML('ta-cust', 'ta-cust-res', 'ابحث بالاسم أو المحل أو التليفون - النتائج تظهر وأنت بتكتب', q)}
  <div id="cust-list"><div class="card" style="padding:16px 14px"><div class="loadbar"><span class="spin"></span> بنجهّز قايمة العملاء…</div></div></div>
  <div id="cust-foot"></div>`;

  bindTA(Object.assign({}, TA.customers));
  const add = document.getElementById('add');
  if (add) add.onclick = () => customerForm(null);
  const cg = document.getElementById('cp-go');
  if (cg) cg.onclick = () => {
    const f = monthISO(document.getElementById('cp-from').value, false);
    const t = monthISO(document.getElementById('cp-to').value, true);
    if (!f || !t) { bad('اكتب الشهر بصيغة شهر/سنة — مثال 08/2026'); return; }
    S.app._custPeriod = f <= t ? { from: f, to: t } : { from: t, to: f };
    S.app._custAll = false;
    route();
  };
  const cs2 = document.getElementById('cp-season');
  if (cs2) cs2.onclick = () => {
    const now = new Date();
    const y = now.getFullYear();
    const start = (now.getMonth() + 1) >= 8 ? y : y - 1;
    S.app._custPeriod = { from: start + '-08-01', to: todayISO() };
    S.app._custAll = false;
    route();
  };
  const cc = document.getElementById('cp-clear');
  if (cc) cc.onclick = () => { S.app._custPeriod = null; route(); };
  const ca = document.getElementById('cp-all');
  if (ca) ca.onclick = () => { S.app._custAll = !S.app._custAll; route(); };

  let rows = [];
  try {
    rows = per ? await rpc('api_customers_period', { p_from: per.from, p_to: per.to }) : await customersList(q);
  } catch (e) { err(e); }
  const shown = per ? (rows || []).filter(r => Number(r.sales) || Number(r.returns) || Number(r.collected) || (S.app._custAll && Number(r.balance))) : (rows || []);

  const list = document.getElementById('cust-list');
  if (!list) return;                       /* the page changed while we were loading */
  list.innerHTML = `<div class="card cust-table" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    ${per ? `<tr><th>العميل</th><th class="n hide-sm">مبيعات الفترة</th><th class="n hide-sm">مرتجع</th><th class="n hide-sm">محصّل</th><th class="n">الرصيد</th><th></th></tr>`
      : `<tr><th>العميل</th><th>التليفون</th><th class="n hide-sm">المبيعات</th><th class="n hide-sm">المحصّل</th><th></th></tr>`}
    ${(shown || []).map(r => `<tr>
      <td><a href="#/customers/${r.id}"><b>${esc(r.name)}</b></a>
        <div class="tiny muted">${esc(r.shop_name || '')} ${esc(r.address || '')}</div>
        ${r.period_purchases ? `<div class="tiny muted" style="white-space:nowrap">مشتريات الفترة ${money(r.period_purchases)}</div>` : ''}</td>
      ${per ? `<td class="n hide-sm">${money(r.sales)}</td><td class="n hide-sm">${money(r.returns)}</td>
        <td class="n hide-sm">${money(r.collected)}</td><td class="n"><b>${money(r.balance)}</b></td>`
      : `<td class="tiny num-ltr">${esc(r.phone || '—')}</td><td class="n hide-sm">${money(r.sales_total)}</td>
        <td class="n hide-sm">${money(r.collected_total)}</td>`}
      <td>${can('customers.edit') && r.id ? `<button class="btn sm ghost" data-edit="${r.id}" title="تعديل">✏️</button>` : ''}</td>
    </tr>`).join('') || '<tr><td colspan="6"><div class="empty">لا عملاء في الفترة دي</div></td></tr>'}
  </table></div></div>
  <div class="cust-cards">
    ${(shown || []).map(r => `<div class="cust-card">
      <div class="cc-top">
        <a class="cc-name" href="#/customers/${r.id}">${esc(r.name)}</a>
        ${can('customers.edit') && r.id ? `<button class="btn sm ghost" data-edit="${r.id}" title="تعديل">✏️</button>` : ''}
      </div>
      ${r.shop_name || r.address ? `<div class="cc-sub">${esc(r.shop_name || '')}${r.address ? ' — ' + esc(r.address) : ''}</div>` : ''}
      ${r.phone ? `<div class="cc-sub num-ltr">${esc(r.phone)}</div>` : ''}
      <div class="cc-grid">
        ${per ? `<div><span>مبيعات الفترة</span><b>${money(r.sales)}</b></div>
        <div><span>مرتجع</span><b>${money(r.returns)}</b></div>
        <div><span>محصّل</span><b>${money(r.collected)}</b></div>
        <div><span>الرصيد</span><b>${money(r.balance)}</b></div>`
      : `<div><span>المبيعات</span><b>${money(r.sales_total)}</b></div>
        <div><span>المحصّل</span><b>${money(r.collected_total)}</b></div>`}
      </div>
    </div>`).join('') || '<div class="empty">لا عملاء في الفترة دي</div>'}
  </div>`;

  const foot = document.getElementById('cust-foot');
  if (foot) foot.innerHTML = `
    <div class="tiny muted">${intf((shown || []).length)} عميل${per ? ' عليهم حركة في الفترة' : ''}</div>
    <div class="tiny muted" style="margin-top:4px">«مشتريات الفترة» رقم من ملفه القديم (إجمالي مشتريات خلال فترة)، مش مديونية ومش داخل في الرصيد.</div>`;

  view.querySelectorAll('[data-edit]').forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const row = (rows || []).find(x => x.id === b.dataset.edit);
    if (row) customerForm(row);
  });
}

function customerForm(c, focusId) {
  const cu = c || {};
  openModal(`
    <h3>${c ? 'تعديل عميل' : 'عميل جديد'}</h3>
    <div class="grid g2">
      <div class="field"><label>الاسم *</label><input class="inp" id="c-name" value="${esc(cu.name || '')}"></div>
      <div class="field"><label>اسم المحل</label><input class="inp" id="c-shop" value="${esc(cu.shop_name || '')}"></div>
    </div>
    <div class="grid g2">
      <div class="field"><label>التليفون</label><input class="inp" id="c-phone" inputmode="tel" value="${esc(cu.phone || '')}"></div>
      <div class="field"><label>تليفون آخر</label><input class="inp" id="c-phone2" inputmode="tel" value="${esc(cu.phone2 || '')}"></div>
    </div>
    <div class="field"><label>العنوان</label><input class="inp" id="c-addr" value="${esc(cu.address || '')}"></div>
    <div class="grid g2">
      <div class="field"><label>كود العميل</label><input class="inp" id="c-code" value="${esc(cu.code || '')}" placeholder="1-1471"></div>
      <div class="field"><label>الرصيد الافتتاحي ${can('customers.opening') ? '' : '(بدون صلاحية)'}</label>
        <input class="inp" id="c-open" inputmode="decimal" value="${cu.opening_balance || 0}" ${can('customers.opening') ? '' : 'disabled'}></div>
    </div>
    <div class="field"><label>ملاحظات</label><input class="inp" id="c-notes" value="${esc(cu.notes || '')}"></div>
    <div class="foot"><button class="btn ghost" id="f-cancel">إلغاء</button><button class="btn" id="f-save">حفظ</button></div>`, {
    onMount(box) {
      if (focusId) { const f = box.querySelector('#' + focusId); if (f) { f.focus(); f.select && f.select(); } }
      box.querySelector('#f-cancel').onclick = closeModal;
      box.querySelector('#f-save').onclick = async () => {
        const name = box.querySelector('#c-name').value.trim();
        if (!name) { bad('الاسم مطلوب'); return; }
        try {
          const r = await rpc('api_save_customer', {
            p: {
              id: cu.id || '', name, shop_name: box.querySelector('#c-shop').value.trim(),
              phone: box.querySelector('#c-phone').value.trim(), phone2: box.querySelector('#c-phone2').value.trim(),
              address: box.querySelector('#c-addr').value.trim(), code: box.querySelector('#c-code').value.trim(),
              opening_balance: Number(box.querySelector('#c-open').value || 0),
              notes: box.querySelector('#c-notes').value.trim()
            }
          });
          closeModal(); ok('تم الحفظ');
          if (cu.id) route(); else location.hash = '#/customers/' + r.id;
        } catch (e) { err(e); }
      };
    }
  });
}

/* ---------------- reports ---------------- */
PAGES.reports = async function (view) {
  const tab = S.route.id || 'sales';
  const p = S.app._repPeriod || periodPresets().thisMonth;
  S.app._repPeriod = p;
  const tabs = [['sales', 'المبيعات والمقارنة', 'reports.sales'], ['balances', 'أرصدة العملاء', 'reports.customers'],
    ['stock', 'المخزون', 'reports.inventory'], ['topitems', 'الأكثر مبيعًا', 'reports.sales'],
    ['slow', 'الراكدة', 'reports.inventory'], ['buyers', 'أكثر العملاء شراءً', 'reports.customers'],
    ['profit', 'الأرباح', 'reports.profit']].filter(t => can(t[2]));
  if (!tabs.length) { view.innerHTML = '<div class="empty">لا تملك صلاحية</div>'; return; }
  const cur = tabs.find(t => t[0] === tab) ? tab : tabs[0][0];
  view.innerHTML = `
  <div class="page-title">التقارير</div>
  <div class="row" style="margin-bottom:10px">${tabs.map(t => `<a class="btn sm ${t[0] === cur ? '' : 'ghost'}" href="#/reports/${t[0]}">${t[1]}</a>`).join('')}</div>
  <div class="row" style="margin-bottom:10px">
    ${Object.entries(periodPresets()).map(([k, v]) => `<button class="btn sm ${!p.custom && v.from === p.from && v.to === p.to ? 'line' : 'ghost'}" data-p="${k}">${v.label}</button>`).join('')}
  </div>
  <div class="card" style="margin-bottom:10px">
    <div class="grid g2">
      <div class="field"><label>من تاريخ</label>
        <input class="inp" id="rng-from" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${fmtDate(p.from)}"></div>
      <div class="field"><label>إلى تاريخ</label>
        <input class="inp" id="rng-to" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${fmtDate(p.to)}"></div>
    </div>
    <div class="row" style="margin-top:8px">
      <button class="btn sm" id="rng-go">عرض الفترة</button>
      ${p.custom ? '<button class="btn sm ghost" id="rng-reset">رجوع للفترات الجاهزة</button>' : ''}
    </div>
    <div class="tiny muted" style="margin-top:6px">الفترة المعروضة: <b>${fmtDate(p.from)} — ${fmtDate(p.to)}</b>${p.custom ? ' (فترة مخصصة)' : ''}</div>
  </div>
  <div id="rep"></div>`;
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const pr = periodPresets()[b.dataset.p];
    S.app._repPeriod = { from: pr.from, to: pr.to }; route();
  });
  const rg = document.getElementById('rng-go');
  if (rg) rg.onclick = () => {
    const f = dISO(document.getElementById('rng-from').value);
    const t = dISO(document.getElementById('rng-to').value);
    if (!f || !t) { bad('اكتب التاريخ بصيغة يوم/شهر/سنة'); return; }
    const from = f <= t ? f : t, to = f <= t ? t : f;
    S.app._repPeriod = { from, to, custom: true }; route();
  };
  const rr = document.getElementById('rng-reset');
  if (rr) rr.onclick = () => { S.app._repPeriod = null; route(); };
  const box = document.getElementById('rep');
  if (cur === 'sales') await reportSales(box, p);
  if (cur === 'balances') await reportBalances(box);
  if (cur === 'stock') await reportStock(box);
  if (cur === 'topitems') await reportTopItems(box, p);
  if (cur === 'slow') await reportSlowItems(box, p);
  if (cur === 'buyers') await reportTopBuyers(box, p);
  if (cur === 'profit') await reportProfit(box, p);
};

async function reportSales(box, p) {
  const d = await rpc('api_sales_compare', { p_from: p.from, p_to: p.to });
  const chg = d.prev_total > 0 ? ((d.cur_total - d.prev_total) / d.prev_total) * 100 : null;
  box.innerHTML = `
  <div class="row no-print" style="margin-bottom:8px">
    <button class="btn sm" id="pr-sales">طباعة المقارنة</button>
    <button class="btn sm ghost" id="ex-sales">تصدير Excel</button>
  </div>
  <div class="card">
    <div class="grid g3">
      <div class="stat"><div class="lbl">مبيعات ${fmtDate(d.from)} — ${fmtDate(d.to)}</div><div class="val">${money(d.cur_total)}</div></div>
      <div class="stat m"><div class="lbl">الفترة السابقة</div><div class="val">${money(d.prev_total)}</div></div>
      <div class="stat ${chg >= 0 ? 'g' : 'r'}"><div class="lbl">التغير</div><div class="val">${chg == null ? '—' : pct(chg)}</div></div>
    </div>
  </div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>العميل</th><th class="n">الفترة الحالية</th><th class="n">السابقة</th><th class="n">الفرق</th><th class="n">%</th></tr>
    ${(d.rows || []).map(r => `<tr>
      <td>${esc(r.name)}<div class="tiny muted">${esc(r.shop_name || '')}</div></td>
      <td class="n">${money(r.cur)}</td><td class="n">${money(r.prev)}</td>
      <td class="n" style="color:${r.diff >= 0 ? 'var(--ok)' : 'var(--bad)'}">${money(r.diff)}</td>
      <td class="n tiny">${r.pct == null ? '—' : pct(r.pct)}</td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">لا بيانات</div></td></tr>'}
  </table></div></div>
  <div class="tiny muted">الأرقام تشمل الفواتير المسجلة في النظام وحركة المبيعات التاريخية المستوردة من ملفك القديم.</div>`;
  const exs = document.getElementById('ex-sales');
  if (exs) exs.onclick = () => {
    try {
      const aoa = [['مقارنة المبيعات — من ' + fmtDate(d.from) + ' إلى ' + fmtDate(d.to)], [],
        ['العميل', 'المحل', 'الفترة الحالية', 'الفترة السابقة', 'الفرق', '%']];
      (d.rows || []).forEach(r => aoa.push([r.name, r.shop_name || '', Number(r.cur || 0), Number(r.prev || 0), Number(r.diff || 0), r.pct == null ? '' : Number(r.pct)]));
      aoa.push(['الإجمالي', '', Number(d.cur_total || 0), Number(d.prev_total || 0), Number(d.cur_total || 0) - Number(d.prev_total || 0), chg == null ? '' : Math.round(chg * 100) / 100]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'مقارنة المبيعات');
      XLSX.writeFile(wb, 'مقارنة-المبيعات-' + d.from + '-' + d.to + '.xlsx');
      ok('تم تصدير التقرير');
    } catch (e) { err('التصدير فشل: ' + (e && e.message ? e.message : e)); }
  };
  const pbs = document.getElementById('pr-sales');
  if (pbs) pbs.onclick = () => printDocs([docHTML({
    title: 'مقارنة المبيعات',
    subtitle: 'الفترة ' + fmtDate(d.from) + ' — ' + fmtDate(d.to) + ' مقابل ' + fmtDate(d.prev_from) + ' — ' + fmtDate(d.prev_to),
    head: ['العميل', 'المحل', 'الفترة الحالية', 'الفترة السابقة', 'الفرق', '%'],
    align: ['d', 'd', 'n', 'n', 'n', 'n'],
    rows: (d.rows || []).map(r => [esc(r.name), esc(r.shop_name || ''), money(r.cur), money(r.prev), money(r.diff), r.pct == null ? '—' : pct(r.pct)]),
    foot: ['الإجمالي', '', money(d.cur_total), money(d.prev_total), money(d.cur_total - d.prev_total), chg == null ? '—' : pct(chg)]
  })]);
}

async function reportBalances(box) {
  const rows = await selAll('v_customer_balances?select=*&order=balance.desc');
  const tot = (rows || []).reduce((a, r) => a + Number(r.balance || 0), 0);
  box.innerHTML = `
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-bal">طباعة الأرصدة</button></div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>العميل</th><th class="n">المبيعات</th><th>المرتجع</th><th class="n">المحصّل</th><th class="n">معلّق</th><th class="n">المتبقي</th></tr>
    ${(rows || []).filter(r => Number(r.balance) !== 0 || Number(r.sales_total) !== 0).map(r => `<tr>
      <td><a href="#/customers/${r.id}">${esc(r.name)}</a><div class="tiny muted">${esc(r.shop_name || '')}</div></td>
      <td class="n">${money(r.sales_total)}</td><td class="n">${money(r.returns_total)}</td>
      <td class="n">${money(r.collected_total)}</td><td class="n">${money(r.pending_total)}</td>
      <td class="n"><b>${money(r.balance)}</b></td></tr>`).join('')}
    <tr class="tot"><td>الإجمالي</td><td></td><td></td><td></td><td></td><td class="n">${money(tot)}</td></tr>
  </table></div></div>`;
  const pb = document.getElementById('pr-bal');
  if (pb) pb.onclick = () => printDocs([docHTML({
    title: 'أرصدة العملاء', subtitle: 'تاريخ الطباعة ' + fmtDate(todayISO()),
    head: ['العميل', 'المحل', 'المبيعات', 'المرتجع', 'المحصّل', 'معلق', 'المتبقي'],
    align: ['d', 'd', 'n', 'n', 'n', 'n', 'n'],
    rows: (rows || []).filter(r => Number(r.balance) !== 0 || Number(r.sales_total) !== 0).map(r => [
      esc(r.name), esc(r.shop_name || ''), money(r.sales_total), money(r.returns_total),
      money(r.collected_total), money(r.pending_total), money(r.balance)]),
    foot: ['الإجمالي', '', '', '', '', '', money(tot)]
  })]);
}

/* ---------- shared sales data for the item / customer reports ---------- */
async function loadSalesRows(from, to) {
  const key = from + '..' + to;
  if (S._salesCache && S._salesCache.key === key && S._salesCache.rows.length) return S._salesCache.rows;
  try {
    const raw = sessionStorage.getItem('mk_sales_' + key);
    if (raw) { const r2 = JSON.parse(raw); if (r2 && r2.length) { S._salesCache = { key, rows: r2 }; return r2; } }
  } catch (e) { }
  const q = off => 'sales_history?select=item_code,item_desc,qty,total,day,customer_id,legacy_customer_code'
    + '&order=id.asc&limit=1000&offset=' + off;
  let rows = [], off = 0, guard = 0;
  while (guard++ < 40) {
    let a = null;
    for (let t = 0; t < 3 && a === null; t++) {
      try { a = await sel(q(off)); } catch (e) { a = null; await new Promise(r => setTimeout(r, 500)); }
    }
    if (a === null) break;                     /* three tries failed - stop, do not pretend */
    rows = rows.concat(a);
    if (a.length < 1000) break;
    off += 1000;
  }
  if (rows.length) {
    S._salesCache = { key, rows };
    try { sessionStorage.setItem('mk_sales_' + key, JSON.stringify(rows)); } catch (e) { }
  }
  return rows;
}
let _legacyNames = null;
async function legacyNames() {
  if (_legacyNames) return _legacyNames;
  try {
    _legacyNames = (await rpc('api_legacy_customers')) || {};
  } catch (e) { _legacyNames = {}; }
  return _legacyNames;
}
function normName(s) {
  return String(s || '').replace(/[\u064B-\u0652]/g, '').replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\w\s\u0600-\u06FF]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
async function reportItemsList() {
  if (!S._itemsCache) S._itemsCache = await itemsList('');
  return S._itemsCache;
}
async function reportCustomersList() {
  if (!S._custCache) S._custCache = await customersList('');
  return S._custCache;
}
async function loadInvoiceLines(from, to) {
  const invs = await selAll('v_invoice_list?select=id,number,invoice_date,kind,status,customer_id,customer_name');
  const use = (invs || []).filter(v => v.status === 'active' && v.invoice_date >= from && v.invoice_date <= to);
  if (!use.length) return [];
  const ids = use.map(v => v.id).join(',');
  const lines = await selAll('invoice_lines?select=*&invoice_id=in.(' + ids + ')');
  const meta = {}; use.forEach(v => meta[v.id] = v);
  return (lines || []).map(l => Object.assign({}, l, {
    date: meta[l.invoice_id].invoice_date, cust_id: meta[l.invoice_id].customer_id,
    cust_name: meta[l.invoice_id].customer_name, kind: meta[l.invoice_id].kind
  }));
}
function inRange(day, from, to) { const d = String(day || '').slice(0, 10); return d >= from && d <= to; }

/* one server call feeds all three reports; the browser path stays as a fallback */
async function reportData(p) {
  const key = p.from + '..' + p.to;
  if (S._repData && S._repData.key === key) return S._repData.d;
  const d = await rpc('api_sales_reports', { p_from: p.from, p_to: p.to });
  if (d && d.items) { S._repData = { key, d }; return d; }
  return null;
}

/* report: best-selling items, one line per code (a code is one colour), invoices add the colour */
async function reportTopItems(box, p) {
  box.innerHTML = '<div class="card" style="padding:16px 14px"><div class="loadbar"><span class="spin"></span> بنجهّز التقرير…</div></div>';
  const items = await reportItemsList();
  const byCode = {}; (items || []).forEach(i => byCode[i.code] = i);
  const srv = await reportData(p).catch(() => null);
  const m = new Map();
  const add = (code, desc, colour, qty, val, sign) => {
    const k = code || '—';
    if (!m.has(k)) m.set(k, { code: k, desc: '', colour: '', qty: 0, value: 0 });
    const r = m.get(k);
    if (!r.desc && desc) r.desc = desc;
    if (!r.colour && colour) r.colour = colour;
    r.qty += sign * Number(qty || 0); r.value += sign * Number(val || 0);
  };
  if (srv) {
    srv.items.forEach(r => add(r.code, r.descr, '', r.qty, r.val, 1));
  } else {
    const hist = (await loadSalesRows(p.from, p.to)).filter(h => inRange(h.day, p.from, p.to));
    const invL = await loadInvoiceLines(p.from, p.to);
    hist.forEach(h => add(h.item_code, h.item_desc, '', h.qty, h.total, 1));
    invL.forEach(l => add(l.item_code, l.item_desc, l.colour, l.qty, l.line_total, l.kind === 'return' ? -1 : 1));
  }
  const rows = [...m.values()].filter(r => r.qty !== 0 || r.value !== 0).sort((a, b) => b.qty - a.qty);
  const totQ = rows.reduce((a, r) => a + r.qty, 0), totV = rows.reduce((a, r) => a + r.value, 0);
  const tr = rows.map(r => {
    const it = byCode[r.code] || {};
    const nm = r.desc || it.name || '';
    const colour = r.colour || it.colour || '';
    return `<tr><td class="tiny mono"><b>${esc(r.code)}</b></td>
      <td>${esc(nm)}${colour ? '<div class="tiny muted">' + esc(colour) + '</div>' : ''}</td>
      <td class="n">${nf(r.qty, 0)}</td><td class="n">${money(r.value)}</td>
      <td class="n tiny muted">${totQ ? pct(r.qty / totQ * 100) : '—'}</td></tr>`;
  }).join('');
  box.innerHTML = `
  <div class="row no-print" style="margin-bottom:8px;gap:6px">
    <button class="btn sm" id="pr-ti">طباعة التقرير</button></div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>الكود</th><th>الصنف / اللون</th><th class="n">القطع</th><th class="n">القيمة</th><th class="n">%</th></tr>
    ${tr || '<tr><td colspan="5"><div class="empty">لا مبيعات في الفترة</div></td></tr>'}
    <tr class="tot"><td colspan="2">الإجمالي</td><td class="n">${nf(totQ, 0)}</td><td class="n">${money(totV)}</td><td></td></tr>
  </table></div></div>
  <div class="tiny muted" style="margin-top:6px">الفترة ${fmtDate(p.from)} — ${fmtDate(p.to)}. الكود الواحد = لون واحد. الألوان بتظهر كاملة في السطور اللي جاية من فواتير النظام؛ ملف المبيعات القديم اللي اترحّل مسجّل بالكود الأساسي بدون لون.</div>`;
  const pb = document.getElementById('pr-ti');
  if (pb) pb.onclick = () => printDocs([docHTML({
    title: 'الأصناف الأكثر مبيعًا', subtitle: 'الفترة ' + fmtDate(p.from) + ' — ' + fmtDate(p.to),
    head: ['الكود', 'الصنف / اللون', 'القطع', 'القيمة', '%'], align: ['', 'd', 'n', 'n', 'n'],
    rows: rows.map(r => { const it = byCode[r.code] || {}; const nm = r.desc || it.name || ''; const col = r.colour || it.colour || '';
      return [esc(r.code), esc(nm) + (col ? ' — ' + esc(col) : ''), nf(r.qty, 0), money(r.value), totQ ? pct(r.qty / totQ * 100) : '—']; }),
    foot: ['', 'الإجمالي', nf(totQ, 0), money(totV), '']
  })]);
}

/* report: stagnant items - stock on hand with no sale for 45 days */
async function reportSlowItems(box, p) {
  box.innerHTML = '<div class="card" style="padding:16px 14px"><div class="loadbar"><span class="spin"></span> بنجهّز التقرير…</div></div>';
  const srv = await reportData(p).catch(() => null);
  const last = {};
  let items;
  if (srv && srv.stock) {
    items = srv.stock.map(i => ({ code: i.code, name: i.name, colour: i.colour, base_code: i.base_code, stock_qty: i.stock }));
    srv.stock.forEach(i => { if (i.last_day) last[i.code] = String(i.last_day).slice(0, 10); });
  } else {
    const hist = await loadSalesRows(p.from, p.to);
    hist.forEach(h => { const c = String(h.item_code || ''); const d = String(h.day || '').slice(0, 10);
      if (c && d && (!last[c] || d > last[c])) last[c] = d; });
    items = await reportItemsList();
  }
  const cut = new Date(); cut.setDate(cut.getDate() - 45);
  const cutISO = cut.toISOString().slice(0, 10);
  const lastOf = i => {
    const a = last[i.code], b = last[i.base_code];
    return a && b ? (a > b ? a : b) : (a || b || '');
  };
  const rows = (items || []).filter(i => Number(i.stock_qty || 0) > 0 && (!lastOf(i) || lastOf(i) < cutISO))
    .sort((a, b) => Number(b.stock_qty) - Number(a.stock_qty));
  const totPieces = rows.reduce((a, i) => a + Number(i.stock_qty || 0), 0);
  const tr = rows.map(i => `<tr><td class="tiny mono"><b>${esc(i.code)}</b></td>
      <td>${esc(i.name)}${i.colour ? '<div class="tiny muted">' + esc(i.colour) + '</div>' : ''}</td>
      <td class="n"><b>${nf(i.stock_qty, 0)}</b></td>
      <td class="tiny muted">${lastOf(i) ? 'آخر بيع ' + fmtDate(lastOf(i)) : 'لم يُبع'}</td></tr>`).join('');
  box.innerHTML = `
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-sl">طباعة التقرير</button></div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>الكود</th><th>الصنف / اللون</th><th class="n">المخزون</th><th>آخر بيع</th></tr>
    ${tr || '<tr><td colspan="4"><div class="empty">لا أصناف راكدة</div></td></tr>'}
    <tr class="tot"><td colspan="2">الإجمالي (${intf(rows.length)} صنف)</td><td class="n">${nf(totPieces, 0)}</td><td></td></tr>
  </table></div></div>
  <div class="tiny muted" style="margin-top:6px">الصنف اللي عليه رصيد ومابقاش له بيع من ${fmtDate(cutISO)} (٤٥ يوم).</div>`;
  const pb = document.getElementById('pr-sl');
  if (pb) pb.onclick = () => printDocs([docHTML({
    title: 'الأصناف الراكدة', subtitle: 'رصيد بدون حركة بيع من ' + fmtDate(cutISO),
    head: ['الكود', 'الصنف / اللون', 'المخزون', 'آخر بيع'], align: ['', 'd', 'n', ''],
    rows: rows.map(i => [esc(i.code), esc(i.name) + (i.colour ? ' — ' + esc(i.colour) : ''), nf(i.stock_qty, 0), lastOf(i) ? fmtDate(lastOf(i)) : 'لم يُبع']),
    foot: ['', 'الإجمالي (' + intf(rows.length) + ' صنف)', nf(totPieces, 0), '']
  })]);
}

/* report: biggest buyers - pieces, how many different items, and money */
async function reportTopBuyers(box, p) {
  box.innerHTML = '<div class="card" style="padding:16px 14px"><div class="loadbar"><span class="spin"></span> بنجهّز التقرير…</div></div>';
  const srv = await reportData(p).catch(() => null);
  const custs = await reportCustomersList();
  const byId = {}, byLegacy = {};
  (custs || []).forEach(c => { byId[c.id] = c; if (c.legacy_code) byLegacy[String(c.legacy_code)] = c; if (c.code) byLegacy[String(c.code)] = c; });
  const m = new Map();
  const add = (key, name, code, qty, val, sign) => {
    if (!m.has(key)) m.set(key, { name: name || '—', pieces: 0, codes: new Set(), value: 0 });
    const r = m.get(key);
    if (name && r.name === '—') r.name = name;
    if (code) r.codes.add(String(code));
    r.pieces += sign * Number(qty || 0); r.value += sign * Number(val || 0);
  };
  const legacy = await legacyNames();
  const appByName = {};
  (custs || []).forEach(c => { const k = normName(c.name); if (k.length >= 4) (appByName[k] = appByName[k] || []).push(c); });
  if (srv) {
    srv.custs.forEach(r => {
      let name = (r.nm || '').trim(), key = r.cid || '';
      if (!name && r.lcode && legacy[String(r.lcode)]) {
        const lg = legacy[String(r.lcode)];
        const hit = appByName[normName(lg.n)];
        if (hit && hit.length === 1) { name = hit[0].name; key = hit[0].id; }
        else name = lg.n;
      }
      if (!key) key = 'legacy:' + (r.lcode || '?');
      if (!name) name = 'كود قديم ' + (r.lcode || '—') + (r.inv ? ' · آخر فاتورة ' + r.inv : '');
      const row = m.get(key) || { name: name, pieces: 0, codes: 0, value: 0, _codes: new Set() };
      row.name = row.name === '—' ? name : row.name;
      row.pieces += Number(r.pieces || 0); row.value += Number(r.val || 0); row.codes += Number(r.codes || 0);
      m.set(key, row);
    });
  } else {
  const hist = (await loadSalesRows(p.from, p.to)).filter(h => inRange(h.day, p.from, p.to));
  const invL = await loadInvoiceLines(p.from, p.to);
  hist.forEach(h => {
    let c = h.customer_id ? byId[h.customer_id] : byLegacy[String(h.legacy_customer_code || '')];
    let key = c ? c.id : '', name = c ? c.name : '';
    if (!c && h.legacy_customer_code) {
      const lg = legacy[String(h.legacy_customer_code)];
      if (lg && lg.n) {
        const hit = appByName[normName(lg.n)];
        if (hit && hit.length === 1) { c = hit[0]; key = c.id; name = c.name; }
        else { name = lg.n; key = 'legacy:' + h.legacy_customer_code; }
      }
    }
    if (!key) key = 'legacy:' + (h.legacy_customer_code || '?');
    if (!name) name = 'كود قديم ' + (h.legacy_customer_code || '—');
    add(key, name, h.item_code, h.qty, h.total, 1);
  });
  invL.forEach(l => {
    const c = byId[l.cust_id];
    const key = c ? c.id : ('inv:' + (l.cust_name || '?'));
    add(key, c ? c.name : l.cust_name, l.item_code, l.qty, l.line_total, l.kind === 'return' ? -1 : 1);
  });
  }
  const rows = [...m.values()].map(r => ({ name: r.name, pieces: r.pieces, codes: (r.codes && r.codes.size) || Number(r.codes || 0), value: r.value }))
    .filter(r => r.pieces !== 0 || r.value !== 0).sort((a, b) => b.value - a.value);
  const totV = rows.reduce((a, r) => a + r.value, 0), totP = rows.reduce((a, r) => a + r.pieces, 0);
  const tr = rows.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${nf(r.codes, 0)}</td>
      <td class="n">${nf(r.pieces, 0)}</td><td class="n"><b>${money(r.value)}</b></td>
      <td class="n tiny muted">${totV ? pct(r.value / totV * 100) : '—'}</td></tr>`).join('');
  box.innerHTML = `
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-by">طباعة التقرير</button></div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>العميل</th><th class="n">عدد الأصناف</th><th class="n">القطع</th><th class="n">القيمة</th><th class="n">%</th></tr>
    ${tr || '<tr><td colspan="5"><div class="empty">لا مبيعات في الفترة</div></td></tr>'}
    <tr class="tot"><td>الإجمالي (${intf(rows.length)} عميل)</td><td></td><td class="n">${nf(totP, 0)}</td><td class="n">${money(totV)}</td><td></td></tr>
  </table></div></div>
  <div class="tiny muted" style="margin-top:6px">الفترة ${fmtDate(p.from)} — ${fmtDate(p.to)}. عدد الأصناف = عدد الأكواد المختلفة اللي اشتراها العميل.</div>`;
  const pb = document.getElementById('pr-by');
  if (pb) pb.onclick = () => printDocs([docHTML({
    title: 'العملاء الأكثر شراءً', subtitle: 'الفترة ' + fmtDate(p.from) + ' — ' + fmtDate(p.to),
    head: ['العميل', 'عدد الأصناف', 'القطع', 'القيمة', '%'], align: ['d', 'n', 'n', 'n', 'n'],
    rows: rows.map(r => [esc(r.name), nf(r.codes, 0), nf(r.pieces, 0), money(r.value), totV ? pct(r.value / totV * 100) : '—']),
    foot: ['الإجمالي (' + intf(rows.length) + ' عميل)', '', nf(totP, 0), money(totV), '']
  })]);
}

async function reportStock(box) {
  const rows = await selAll('v_item_stock?select=*&order=stock_qty.desc');
  const val = (rows || []).reduce((a, r) => a + Number(r.stock_qty || 0) * Number(r.cost_price || 0), 0);
  box.innerHTML = `
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-stock">طباعة المخزون</button></div>
  <div class="card"><div class="grid g3">
    <div class="stat"><div class="lbl">عدد الأصناف</div><div class="val">${intf((rows || []).length)}</div></div>
    <div class="stat o"><div class="lbl">إجمالي القطع</div><div class="val">${intf((rows || []).reduce((a, r) => a + Number(r.stock_qty || 0), 0))}</div></div>
    <div class="stat g"><div class="lbl">قيمة المخزون بالتكلفة</div><div class="val">${money(val)}</div></div>
  </div></div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>الكود</th><th>الصنف</th><th class="n">سري</th><th class="n">ديفو</th><th class="n">كسر</th><th class="n">الإجمالي</th><th class="n">الحد</th></tr>
    ${(rows || []).map(r => `<tr>
      <td class="tiny mono">${esc(r.code)}</td><td>${esc(r.name)}${r.colour ? '<div class="tiny muted">' + esc(r.colour) + '</div>' : ''}</td>
      <td class="n">${nf(r.qty_good, 0)}</td><td class="n">${nf(r.qty_defect, 0)}</td><td class="n">${nf(r.qty_broken, 0)}</td>
      <td class="n"><b>${nf(r.stock_qty, 0)}</b></td><td class="n tiny">${nf(r.min_qty, 0)}</td></tr>`).join('') || '<tr><td colspan="7"><div class="empty">لا أصناف بعد</div></td></tr>'}
  </table></div></div>`;
  const ps = document.getElementById('pr-stock');
  if (ps) ps.onclick = () => printDocs([docHTML({
    title: 'تقرير المخزون', subtitle: 'تاريخ الطباعة ' + fmtDate(todayISO()),
    head: ['الكود', 'الصنف', 'اللون', 'سري', 'ديفو', 'كسر', 'الإجمالي'],
    align: ['', 'd', '', 'n', 'n', 'n', 'n'],
    rows: (rows || []).map(r => [esc(r.code), esc(r.name), esc(r.colour || ''),
      nf(r.qty_good, 0), nf(r.qty_defect, 0), nf(r.qty_broken, 0), nf(r.stock_qty, 0)]),
    foot: ['', 'الإجمالي', '', '', '', '', intf((rows || []).reduce((a, r) => a + Number(r.stock_qty || 0), 0))]
  })]);
}

async function reportProfit(box, p) {
  const d = await rpc('api_profit', { p_from: p.from, p_to: p.to });
  box.innerHTML = `<div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-profit">طباعة الأرباح</button></div>
  <div class="card"><div class="grid g4">
    <div class="stat"><div class="lbl">المبيعات</div><div class="val">${money(d.revenue)}</div></div>
    <div class="stat o"><div class="lbl">التكلفة</div><div class="val">${money(d.cost)}</div></div>
    <div class="stat g"><div class="lbl">الربح</div><div class="val">${money(d.profit)}</div></div>
    <div class="stat m"><div class="lbl">هامش الربح</div><div class="val">${pct(d.margin)}</div></div>
  </div>
  <div class="tiny muted" style="margin-top:10px">التكلفة محسوبة من سعر تكلفة الصنف المسجَّل. الأصناف اللي بدون تكلفة تظهر بتكلفة صفر.</div></div>`;
  const pb = document.getElementById('pr-profit');
  if (pb) pb.onclick = () => printDocs([docHTML({
    title: 'تقرير الأرباح',
    subtitle: 'من ' + fmtDate(p.from) + ' إلى ' + fmtDate(p.to),
    head: ['البيان', 'القيمة'],
    align: ['d', 'n'],
    rows: [['المبيعات', money(d.revenue)], ['التكلفة', money(d.cost)],
      ['الربح', money(d.profit)], ['هامش الربح', pct(d.margin)]],
    foot: ['الربح', money(d.profit)]
  })]);
}

/* ---------------- staff ---------------- */
PAGES.staff = (view, id) => (id ? staffPerms(view, id) : staffList(view));

async function staffList(view) {
  const q = S.app._q_staff || '';
  let sp = 'staff?select=id,name,phone,job_title,is_admin,active,last_login_at&order=name.asc';
  if (q) sp += `&or=(name.ilike.*${enc(q)}*,job_title.ilike.*${enc(q)}*,phone.ilike.*${enc(q)}*)`;
  const rows = await sel(sp);
  const perms = await selAll('staff_permissions?select=staff_id,perm');
  const counts = {};
  (perms || []).forEach(p => counts[p.staff_id] = (counts[p.staff_id] || 0) + 1);
  const cat = await sel('perm_catalog', 'select=*');
  view.innerHTML = `
  <div class="page-title">الموظفون
    <div class="sp">${can('staff.manage') ? '<button class="btn" id="add">+ موظف</button>' : ''}</div>
  </div>
  ${taHTML('ta-staff', 'ta-staff-res', 'ابحث باسم الموظف أو الوظيفة', q)}
  <div id="staff-list"><div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>الاسم</th><th>الوظيفة</th><th>الصلاحيات</th><th>آخر دخول</th><th></th></tr>
    ${(rows || []).map(s => `<tr>
      <td><b>${esc(s.name)}</b>${s.active ? '' : ' <span class="pill m">موقوف</span>'}
        <div class="tiny muted num-ltr">${esc(s.phone || '')}</div></td>
      <td class="tiny">${esc(s.job_title || (s.is_admin ? 'مدير' : 'موظف'))}</td>
      <td class="tiny">${s.is_admin ? '<span class="pill b">كل الصلاحيات</span>' : intf(counts[s.id] || 0) + ' من ' + (cat || []).length}</td>
      <td class="tiny">${s.last_login_at ? fmtDate(s.last_login_at) : '—'}</td>
      <td class="row" style="gap:4px">
        ${can('staff.manage') ? `<a class="btn sm ghost" href="#/staff/${s.id}">الصلاحيات</a>` : ''}
      </td></tr>`).join('')}
  </table></div></div></div>
  <div class="tiny muted">كل موظف بيدخل باسمه وكلمة سر من ٤ أرقام، وأنت بتحدد له كل صلاحية لوحدها.</div>`;
  bindTA(Object.assign({}, TA.staff));
  const add = document.getElementById('add');
  if (add) add.onclick = () => staffForm(null);
}

function staffForm(s) {
  const st = s || {};
  openModal(`
    <h3>${s ? 'تعديل موظف' : 'موظف جديد'}</h3>
    <div class="field"><label>الاسم *</label><input class="inp" id="s-name" value="${esc(st.name || '')}"></div>
    <div class="grid g2">
      <div class="field"><label>الوظيفة</label><input class="inp" id="s-job" value="${esc(st.job_title || '')}" placeholder="كاشير / مخزن"></div>
      <div class="field"><label>التليفون</label><input class="inp" id="s-phone" value="${esc(st.phone || '')}"></div>
    </div>
    <div class="field"><label>كلمة السر ${s ? '(اتركها فاضية لو مش هتغيرها)' : '*'} — ٤ أرقام</label>
      <input class="inp pin-inp" id="s-pin" inputmode="numeric" maxlength="4" placeholder="••••"></div>
    <div class="row" style="gap:14px;margin:10px 0">
      <label class="chk"><input type="checkbox" id="s-admin" ${st.is_admin ? 'checked' : ''}> مدير (كل الصلاحيات)</label>
      <label class="chk"><input type="checkbox" id="s-active" ${st.active === false ? '' : 'checked'}> نشط</label>
    </div>
    <div class="foot"><button class="btn ghost" id="f-cancel">إلغاء</button><button class="btn" id="f-save">حفظ</button></div>`, {
    onMount(box) {
      box.querySelector('#f-cancel').onclick = closeModal;
      box.querySelector('#f-save').onclick = async () => {
        const name = box.querySelector('#s-name').value.trim();
        const pin = box.querySelector('#s-pin').value.trim();
        if (!name) { bad('الاسم مطلوب'); return; }
        if (!s && !/^\d{4}$/.test(pin)) { bad('كلمة السر ٤ أرقام'); return; }
        if (pin && !/^\d{4}$/.test(pin)) { bad('كلمة السر ٤ أرقام'); return; }
        const doSave = async () => {
          try {
            const r = await rpc('api_save_staff', {
              p: {
                id: st.id || '', name, pin, job_title: box.querySelector('#s-job').value.trim(),
                phone: box.querySelector('#s-phone').value.trim(),
                is_admin: box.querySelector('#s-admin').checked,
                active: box.querySelector('#s-active').checked
              }
            });
            closeModal(); ok('تم الحفظ');
            if (st.id) route(); else location.hash = '#/staff/' + r.id;
          } catch (e) { err(e); }
        };
        /* changing an existing passcode is not silent any more */
        if (st.id && pin) {
          confirmBox('تغيير كلمة السر', 'هتغيّر كلمة سر «' + name + '». متأكد؟', doSave, 'غيّرها');
        } else {
          doSave();
        }
      };
    }
  });
}

async function staffPerms(view, id) {
  const s = (await sel('staff', 'select=id,name,job_title,is_admin,active&id=eq.' + enc(id)))[0];
  if (!s) { view.innerHTML = '<div class="empty">غير موجود</div>'; return; }
  const cat = await sel('perm_catalog', 'select=*&order=sort.asc');
  const mine = await sel('staff_permissions', 'select=perm&staff_id=eq.' + enc(id));
  const have = new Set((mine || []).map(m => m.perm));
  const mods = {};
  cat.forEach(c => { (mods[c.module_ar] = mods[c.module_ar] || []).push(c); });
  view.innerHTML = `
  <div class="page-title">صلاحيات ${esc(s.name)}
    <div class="sp"><a class="btn ghost" href="#/staff">رجوع</a>
      <button class="btn ghost" id="edit">بيانات الموظف</button>
      ${can('staff.manage') ? '<button class="btn" id="save">حفظ الصلاحيات</button>' : ''}</div>
  </div>
  ${s.is_admin ? '<div class="card"><b>هذا الموظف مدير</b><div class="small muted">المدير عنده كل الصلاحيات تلقائيًا. لو عايز تحدد له صلاحيات معينة، شيل علامة المدير من بياناته.</div></div>' : ''}
  <div class="row" style="margin-bottom:10px">
    <button class="btn sm ghost" id="all">تحديد الكل</button>
    <button class="btn sm ghost" id="none">إلغاء الكل</button>
  </div>
  ${Object.entries(mods).map(([m, list]) => `
    <div class="perm-mod">
      <div>${m}<button class="btn sm ghost" data-mod="${esc(m)}" style="margin-inline-start:auto">الكل</button></div>
      <div class="perm-list">
        ${list.map(c => `<label><input type="checkbox" data-perm="${esc(c.key)}" ${have.has(c.key) ? 'checked' : ''} ${s.is_admin ? 'checked disabled' : ''}> ${esc(c.label_ar)}</label>`).join('')}
      </div>
    </div>`).join('')}`;
  const boxes = () => Array.from(view.querySelectorAll('input[data-perm]'));
  document.getElementById('all').onclick = () => boxes().forEach(b => b.checked = true);
  document.getElementById('none').onclick = () => boxes().forEach(b => b.checked = false);
  view.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => {
    const mod = b.dataset.mod;
    const list = mods[mod];
    const inputs = boxes().filter(i => list.some(c => c.key === i.dataset.perm));
    const on = inputs.every(i => i.checked);
    inputs.forEach(i => i.checked = !on);
  });
  document.getElementById('edit').onclick = () => staffForm(s);
  const save = document.getElementById('save');
  if (save) save.onclick = async () => {
    try {
      const keys = boxes().filter(b => b.checked).map(b => b.dataset.perm);
      await rpc('api_set_perms', { p_staff: id, p_perms: keys });
      ok('تم حفظ الصلاحيات');
    } catch (e) { err(e); }
  };
}

/* ---------------- settings ---------------- */
PAGES.settings = async function (view) {
  const app = setting('app', {});
  const backups = can('backup.export') ? await rpc('api_backup_list') : [];
  view.innerHTML = `
  <div class="page-title">الإعدادات</div>
  <div class="card"><h3>بيانات الشركة</h3>
    <div class="grid g2">
      <div class="field"><label>اسم الشركة</label><input class="inp" id="st-name" value="${esc(app.company_name || 'Modern Kids')}" ${can('settings.manage') ? '' : 'disabled'}></div>
      <div class="field"><label>التليفون</label><input class="inp" id="st-phone" value="${esc(app.phone || '')}" ${can('settings.manage') ? '' : 'disabled'}></div>
    </div>
    <div class="field"><label>العنوان</label><input class="inp" id="st-addr" value="${esc(app.address || '')}" ${can('settings.manage') ? '' : 'disabled'}></div>
    <div class="grid g2">
      <div class="field"><label>تنبيه قبل الاستحقاق (أيام)</label><input class="inp" id="st-alert" inputmode="numeric" value="${app.due_alert_days || 3}" ${can('settings.manage') ? '' : 'disabled'}></div>
      <div class="field"><label>رقم الفاتورة التالي</label><input class="inp" id="st-next" value="${(setting('invoice', {}).next || '')}" ${can('settings.manage') ? '' : 'disabled'}></div>
    </div>
    ${can('settings.manage') ? '<button class="btn" id="st-save">حفظ</button>' : ''}
  </div>

  <div class="card"><h3>كلمة السر</h3>
    <div class="grid g2">
      <div class="field"><label>كلمة السر الحالية</label><input class="inp pin-inp" id="pin-old" inputmode="numeric" maxlength="4"></div>
      <div class="field"><label>كلمة السر الجديدة</label><input class="inp pin-inp" id="pin-new" inputmode="numeric" maxlength="4"></div>
    </div>
    <button class="btn ghost" id="pin-save">تغيير كلمة السر</button>
  </div>

  <div class="card"><h3>النسخ الاحتياطي</h3>
    <p class="small muted">النسخة تُحفظ لحظيًا عند كل تعديل في سجل التغييرات، والنسخة الكاملة تُعمل تلقائيًا أول ما تفتح البرنامج كل يوم.
      تقدر تنزّل نسخة كاملة على الموبايل أو الهارد الخارجي في أي وقت.</p>
    <div class="row">
      ${can('backup.export') ? '<button class="btn" id="bk-now">نسخة احتياطية الآن</button>' : ''}
      ${can('backup.export') ? '<button class="btn ghost" id="bk-dl">تنزيل آخر نسخة (ملف)</button>' : ''}
    </div>
    ${(backups || []).length ? `<div class="tbl-wrap" style="margin-top:12px"><table class="tbl">
      <tr><th>التاريخ</th><th>النوع</th><th>العملاء</th><th class="n">الفواتير</th><th></th></tr>
      ${backups.slice(0, 8).map(b => `<tr><td class="tiny">${fmtDate(b.created_at)}</td><td class="tiny">${b.kind === 'auto' ? 'تلقائية' : 'يدوية'}</td>
        <td class="n">${intf((b.row_counts || {}).customers || 0)}</td><td class="n">${intf((b.row_counts || {}).invoices || 0)}</td>
        <td><button class="btn sm ghost" data-dl="${b.id}">تنزيل</button></td></tr>`).join('')}
    </table></div>` : '<div class="tiny muted" style="margin-top:8px">لا نسخ محفوظة بعد</div>'}
  </div>

  <div class="card"><h3>استعادة من ملف</h3>
    <p class="small muted">اختار ملف نسخة احتياطية. البرنامج يعرض لك اللي جواه قبل ما يغيّر أي حاجة، وياخد نسخة من الوضع الحالي الأول، فالاستعادة الغلط ترجع.</p>
    ${can('backup.export') ? '<input type="file" id="rs-file" accept="application/json,.json" class="inp">' : '<div class="tiny muted">لا تملك صلاحية</div>'}
    <div id="rs-preview" style="margin-top:10px"></div>
  </div>

  <div class="card"><h3>عن البرنامج</h3>
    <div class="small muted">Modern Kids — نظام إدارة المبيعات والمخزن والتحصيلات.</div>
    <div class="tiny muted" style="margin-top:6px">النسخة 1.0</div>
  </div>`;

  const rsFile = document.getElementById('rs-file');
  if (rsFile) rsFile.onchange = async () => {
    const f = rsFile.files[0]; if (!f) return;
    const box = document.getElementById('rs-preview');
    try {
      const j = JSON.parse(await f.text());
      const n = k => (Array.isArray(j[k]) ? j[k].length : 0);
      box.innerHTML = `<div class="card" style="margin:0;padding:12px;border:1.5px solid var(--blue)">
        <b>${esc(f.name)}</b> <span class="tiny muted">${(f.size / 1024).toFixed(0)} كيلوبايت</span>
        <div class="small">تاريخ النسخة: <b>${j.taken_at ? fmtDate(j.taken_at) : 'غير معروف'}</b></div>
        <div class="tbl-wrap" style="margin-top:8px"><table class="tbl">
          <tr><th>العميل</th><th>الصنف</th><th>الفاتورة</th><th class="n">الدفعات</th><th class="n">الطلبات</th><th class="n">الحركة</th><th class="n">سجل المبيعات</th></tr>
          <tr><td class="n">${intf(n('customers'))}</td><td class="n">${intf(n('items'))}</td><td class="n">${intf(n('invoices'))}</td>
            <td class="n">${intf(n('payments'))}</td><td class="n">${intf(n('orders'))}</td><td class="n">${intf(n('stock_moves'))}</td>
            <td class="n">${intf(n('sales_history'))}</td></tr>
        </table></div>
        <button class="btn r" id="rs-go" style="margin-top:10px">استعادة هذه النسخة</button>
        <div class="tiny muted" style="margin-top:6px">الاستعادة تستبدل بيانات العملاء والأصناف والفواتير والدفعات والطلبات والحركة والإعدادات باللي في الملف. الموظفين وكلمات السر مش جزء من النسخة.</div>
      </div>`;
      document.getElementById('rs-go').onclick = () => confirmBox('استعادة نسخة احتياطية',
        'كل البيانات الحالية هتتبدل باللي في الملف. نسخة من الوضع الحالي بتتحفظ تلقائيًا قبل الاستعادة، فتقدر ترجع.', async () => {
          try {
            await rpc('api_restore', {p: j, p_confirm: 'RESTORE'});
            ok('تمت الاستعادة');
            await loadAppSettings();
            setTimeout(() => location.reload(), 900);
          } catch (e) { err(e); }
        }, 'استعادة');
    } catch (e) { box.innerHTML = '<div class="small" style="color:var(--bad)">الملف ده مش نسخة صالحة: ' + esc(String(e.message || e)) + '</div>'; }
  };
  const sv = document.getElementById('st-save');
  if (sv) sv.onclick = async () => {
    try {
      await rpc('api_save_settings', {
        p_key: 'app', p_value: Object.assign({}, app, {
          company_name: document.getElementById('st-name').value,
          phone: document.getElementById('st-phone').value,
          address: document.getElementById('st-addr').value,
          due_alert_days: Number(document.getElementById('st-alert').value || 3)
        })
      });
      const nx = Number(document.getElementById('st-next').value);
      if (nx > 0) await rpc('api_save_settings', { p_key: 'invoice', p_value: { next: nx } });
      await loadAppSettings(); ok('تم الحفظ'); route();
    } catch (e) { err(e); }
  };
  document.getElementById('pin-save').onclick = async () => {
    try {
      const r = await rpc('api_change_pin', {
        p_old: document.getElementById('pin-old').value.trim(),
        p_new: document.getElementById('pin-new').value.trim()
      });
      if (!r.ok) throw new Error(r.error === 'bad_pin' ? 'كلمة السر الحالية غلط' : 'كلمة السر الجديدة لازم ٤ أرقام');
      ok('تم تغيير كلمة السر');
    } catch (e) { err(e); }
  };
  const dl = json => {
    const blob = new Blob([JSON.stringify(json, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'modern-kids-backup-' + todayISO() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const bn = document.getElementById('bk-now');
  if (bn) bn.onclick = async () => {
    try { const b = await rpc('api_backup', { p_kind: 'manual' }); dl(b); ok('تم إنشاء النسخة'); route(); } catch (e) { err(e); }
  };
  const bd = document.getElementById('bk-dl');
  if (bd) bd.onclick = async () => {
    try {
      const rows = await sel('backups', 'select=payload&order=created_at.desc&limit=1');
      if (!rows.length) { bad('لا نسخة محفوظة'); return; }
      dl(rows[0].payload);
    } catch (e) { err(e); }
  };
  view.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => {
    const rows = await sel('backups', 'select=payload&id=eq.' + enc(b.dataset.dl));
    if (rows.length) dl(rows[0].payload);
  });
};
