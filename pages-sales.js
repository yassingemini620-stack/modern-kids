/* ===== pages: dashboard, invoices, returns, payments ===== */
window.PAGES = window.PAGES || {};

/* ---------------- dashboard ---------------- */
PAGES.dashboard = async function (view) {
  const p = S.app._dashPeriod || periodPresets().thisMonth;
  S.app._dashPeriod = p;
  const d = await rpc('api_dashboard', { p_from: p.from, p_to: p.to });
  const chg = d.prev_total > 0 ? ((d.cur_total - d.prev_total) / d.prev_total) * 100 : null;
  const arrow = chg == null ? '' : (chg >= 0 ? '▲' : '▼');
  const chgCls = chg == null ? 'm' : (chg >= 0 ? 'g' : 'r');

  const shareRows = (d.share || []).map(c => `
    <tr><td><a href="#/customers/${c.id}">${esc(c.name)}</a><div class="tiny muted">${esc(c.shop_name || '')}</div></td>
      <td class="n">${money(c.total)}</td>
      <td style="width:34%"><div class="row" style="gap:6px;flex-wrap:nowrap"><div class="bar" style="flex:1"><i style="width:${Math.min(100, c.pct)}%"></i></div>
        <span class="tiny mono" style="min-width:42px;text-align:left">${pct(c.pct)}</span></div></td></tr>`).join('');

  const leastRows = (d.least || []).map(c => `
    <tr><td>${esc(c.name)}<div class="tiny muted">${esc(c.shop_name || '')}</div></td>
      <td class="n">${money(c.total)}</td><td class="n tiny muted">${pct(c.pct)}</td></tr>`).join('');

  const itemRows = (d.top_items || []).map(i => `
    <tr><td>${esc(i.item_desc || '—')}</td><td class="n">${nf(i.qty, 0)}</td><td class="n">${money(i.total)}</td></tr>`).join('');

  const stagRows = (d.stagnant || []).map(i => `
    <tr><td>${esc(i.name)}${i.colour ? '<div class="tiny muted">' + esc(i.colour) + '</div>' : ''}</td>
      <td class="n">${nf(i.stock_qty, 0)}</td><td class="tiny muted">${i.last_sold ? 'آخر بيع ' + fmtDate(i.last_sold) : 'لم يُبع'}</td></tr>`).join('');

  const dueRows = (d.due_cheques || []).map(c => `
    <tr><td>${esc(c.customer_name || '')}</td><td class="n">${money(c.amount)}</td>
      <td class="tiny">${fmtDate(c.due_date)}</td>
      <td><span class="pill ${c.days_to_due < 0 ? 'r' : 'o'}">${c.days_to_due < 0 ? 'متأخر ' + Math.abs(c.days_to_due) + ' يوم' : 'باقي ' + c.days_to_due + ' يوم'}</span></td></tr>`).join('');

  const recentRows = (d.recent || []).map(r => `
    <tr><td><a href="#/invoices/${r.id}">${esc(r.number)}</a></td><td>${esc(r.customer_name || '')}</td>
      <td class="n">${money(r.total)}</td><td class="tiny muted">${fmtDate(r.invoice_date)}</td></tr>`).join('');

  view.innerHTML = `
  <div class="page-title">لوحة التحكم
    <div class="sp">
      <select class="inp" id="dp" style="width:auto">
        ${Object.entries(periodPresets()).map(([k, v]) => `<option value="${k}" ${v.from === p.from && v.to === p.to ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
    </div>
  </div>

  ${(d.due_cheques || []).length ? `<div class="card" style="border-right:4px solid var(--bad)">
    <h3>🔔 شيكات مستحقة خلال ${d.alert_days} أيام</h3>
    <div class="tbl-wrap"><table class="tbl">${dueRows}</table></div>
    <a class="btn sm ghost" href="#/payments" style="margin-top:8px">فتح التحصيلات</a></div>` : ''}

  <div class="grid g4" style="margin-bottom:12px">
    <div class="stat"><div class="lbl">المبيعات</div><div class="val">${money(d.cur_total)}</div>
      <div class="tiny"><span class="pill ${chgCls}">${arrow} ${chg == null ? 'لا مقارنة' : pct(Math.abs(chg))}</span> عن الفترة السابقة</div></div>
    <div class="stat g"><div class="lbl">المحصّل</div><div class="val">${money(d.collected)}</div>
      <div class="tiny muted">نقدي وشيكات محصّلة</div></div>
    <div class="stat o"><div class="lbl">المرتجعات</div><div class="val">${money(d.returns)}</div>
      <div class="tiny muted">قيمة مرتجعات الفترة</div></div>
    <div class="stat r"><div class="lbl">إجمالي المديونية</div><div class="val">${money(d.receivables)}</div>
      <div class="tiny muted">على كل العملاء</div></div>
  </div>

  <div class="grid g2">
    <div class="card"><h3>أكبر العملاء شراءً</h3>
      ${shareRows ? `<div class="tbl-wrap"><table class="tbl">${shareRows}</table></div>` : '<div class="empty">لا مبيعات في الفترة</div>'}
    </div>
    <div class="card"><h3>أقل العملاء شراءً</h3>
      ${leastRows ? `<div class="tbl-wrap"><table class="tbl">${leastRows}</table></div>` : '<div class="empty">لا مبيعات في الفترة</div>'}
      <div class="tiny muted" style="margin-top:8px">${intf(d.inactive_customers)} عميل لم يشترِ في هذه الفترة</div>
    </div>
  </div>

  <div class="grid g2">
    <div class="card"><h3>الأصناف الأكثر مبيعًا</h3>
      ${itemRows ? `<div class="tbl-wrap"><table class="tbl"><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">القيمة</th></tr>${itemRows}</table></div>` : '<div class="empty">لا مبيعات في الفترة</div>'}
    </div>
    <div class="card"><h3>أصناف راكدة (مخزون بدون حركة ٤٥ يوم)</h3>
      ${stagRows ? `<div class="tbl-wrap"><table class="tbl"><tr><th>الصنف</th><th class="n">المخزون</th><th>آخر حركة</th></tr>${stagRows}</table></div>` : '<div class="empty">لا أصناف راكدة</div>'}
    </div>
  </div>

  <div class="grid g2">
    <div class="card"><h3>آخر الفواتير</h3>
      ${recentRows ? `<div class="tbl-wrap"><table class="tbl">${recentRows}</table></div>` : '<div class="empty">لا فواتير بعد</div>'}
    </div>
    <div class="card"><h3>مقارنة بالفترة السابقة</h3>
      <div class="small muted" style="margin-bottom:8px">${fmtDate(d.prev_from)} — ${fmtDate(d.prev_to)} مقابل ${fmtDate(d.from)} — ${fmtDate(d.to)}</div>
      <div class="totbox" style="grid-template-columns:1fr">
        <div class="r"><span>مبيعات الفترة السابقة</span><b>${money(d.prev_total)}</b></div>
        <div class="r"><span>مبيعات الفترة الحالية</span><b>${money(d.cur_total)}</b></div>
        <div class="r big"><span>الفرق</span><b>${money(d.cur_total - d.prev_total)}</b></div>
      </div>
      <a class="btn sm ghost wide" href="#/reports" style="margin-top:10px">تقرير المقارنة الكامل</a>
    </div>
  </div>`;

  document.getElementById('dp').onchange = e => {
    const k = e.target.value; const pr = periodPresets()[k];
    S.app._dashPeriod = { from: pr.from, to: pr.to };
    route();
  };
};

/* ---------------- invoices list ---------------- */
async function invoiceListPage(view, kind) {
  const q = S.app['_q_' + kind] || '';
  const mix = S.app._invMix || 'all';
  const merge = kind === 'invoice';               /* الفواتير also lists warehouse vouchers */
  let path = `v_invoice_list?select=*&kind=eq.${kind}&order=created_at.desc`;
  if (q) path += `&or=(number.ilike.*${enc(q)}*,customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,customer_phone.ilike.*${enc(q)}*)`;
  const invs = (merge && mix === 'vouchers') ? [] : (q ? await sel(path + '&limit=50') : await selAll(path));
  let vchs = [];
  if (merge && mix !== 'invoices') {
    let vp = 'v_stock_voucher_list?select=*&order=created_at.desc';
    if (q) vp += `&or=(number.ilike.*${enc(q)}*,customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,customer_phone.ilike.*${enc(q)}*)`;
    vchs = q ? await sel(vp + '&limit=50') : await selAll(vp);
  }
  const dayOf = r => (r.__t === 'vch' ? r.voucher_date : r.invoice_date) || '';
  const rows = [].concat(
    (invs || []).map(r => Object.assign({}, r, { __t: 'inv' })),
    (vchs || []).map(r => Object.assign({}, r, { __t: 'vch' }))
  ).sort((a, b) => String(dayOf(b)).localeCompare(String(dayOf(a))) ||
      String(b.created_at || '').localeCompare(String(a.created_at || '')));

  const vchCard = r => `<div class="icard">
      <div class="icard-top">
        <div><b style="font-size:15px">إذن صرف ${esc(r.number)}</b></div>
        <div><span class="pill m">إذن صرف</span></div>
      </div>
      <div class="icard-name">${esc(r.customer_name || '—')}</div>
      <div class="icard-foot">
        <div class="tiny muted">${fmtDate(r.voucher_date)} • ${nf(r.qty_total, 0)} قطعة</div>
      </div>
      <div class="row" style="gap:6px;margin-top:8px">
        <button class="btn sm ghost" data-vprint="${r.id}">طباعة</button>
        <a class="btn sm" href="#/vouchers/${r.id}">فتح</a></div>
    </div>`;
  const invCard = r => `<div class="icard">
      <div class="icard-top">
        <div><b style="font-size:15px">${r.kind === 'return' ? 'مرتجع' : 'فاتورة'} ${esc(r.number)}</b></div>
        <div>${r.status === 'void' ? '<span class="pill r">ملغاة</span>' : '<span class="pill g">سارية</span>'}</div>
      </div>
      <div class="icard-name">${esc(r.customer_name || '—')}${r.shop_name ? ' <span class="tiny muted">' + esc(r.shop_name) + '</span>' : ''}</div>
      <div class="icard-foot">
        <div class="tiny muted">${fmtDate(r.invoice_date)} • ${nf(r.qty_total, 0)} قطعة</div>
        <div class="icard-nums"><b>${money(r.total)}</b></div>
      </div>
      <div class="row" style="gap:6px;margin-top:8px"><a class="btn sm" href="#/invoices/${r.id}">فتح</a></div>
    </div>`;
  const title = kind === 'return' ? 'المرتجعات' : 'الفواتير';
  const canNew = kind === 'return' ? can('returns.create') : can('invoices.create');
  const vchRow = r => `<tr>
      <td><a href="#/vouchers/${r.id}"><b>${esc(r.number)}</b></a></td>
      <td>${esc(r.customer_name || '—')}<div class="tiny muted">${esc(r.shop_name || '')}</div></td>
      <td class="tiny">${fmtDate(r.voucher_date)}</td>
      <td class="n">${nf(r.qty_total, 0)}</td>
      <td class="n muted">—</td>
      <td><span class="pill m">إذن صرف</span></td>
      <td class="row" style="gap:4px;white-space:nowrap">
        <button class="btn sm ghost" data-vprint="${r.id}">طباعة</button>
        <a class="btn sm ghost" href="#/vouchers/${r.id}">فتح</a></td></tr>`;
  const invRow = r => `<tr>
      <td><a href="#/invoices/${r.id}"><b>${esc(r.number)}</b></a></td>
      <td>${esc(r.customer_name || '—')}<div class="tiny muted">${esc(r.shop_name || '')}</div></td>
      <td class="tiny">${fmtDate(r.invoice_date)}</td>
      <td class="n">${nf(r.qty_total, 0)}</td>
      <td class="n">${money(r.total)}</td>
      <td>${r.status === 'void' ? '<span class="pill r">ملغاة</span>' : '<span class="pill g">سارية</span>'}</td>
      <td><a class="btn sm ghost" href="#/invoices/${r.id}">فتح</a></td></tr>`;

  view.innerHTML = `
  <div class="page-title">${title}
    <div class="sp">${canNew ? `<a class="btn" href="#/${kind === 'return' ? 'returns' : 'invoices'}/new">+ ${kind === 'return' ? 'مرتجع' : 'فاتورة'}</a>` : ''}</div>
  </div>
  ${merge ? `<div class="row no-print" style="margin-bottom:8px;gap:6px">
    <span class="tiny muted" style="align-self:center;min-width:44px">اعرض</span>
    ${[['all', 'الكل'], ['invoices', 'فواتير'], ['vouchers', 'إذونات صرف']].map(([k, l]) =>
      `<button class="btn sm ${mix === k ? '' : 'ghost'}" data-mix="${k}">${l}</button>`).join('')}
  </div>` : ''}
  ${merge ? '' : docSwitch('returns')}
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-inv">طباعة القائمة</button></div>
  ${taHTML('ta-inv', 'ta-inv-res', 'ابحث برقم الفاتورة أو الإذن أو اسم العميل أو التليفون', q)}
  <div id="inv-list"><div class="card only-desktop" style="padding:0;overflow:hidden">
    <div class="tbl-wrap"><table class="tbl">
      <tr><th>رقم</th><th>العميل</th><th>التاريخ</th><th class="n">القطع</th><th class="n">الإجمالي</th><th>الحالة</th><th></th></tr>
      ${rows.map(r => (r.__t === 'vch' ? vchRow(r) : invRow(r))).join('') ||
        '<tr><td colspan="7"><div class="empty">لا يوجد سجل</div></td></tr>'}
    </table></div>
  </div>
  <div class="only-phone">${rows.map(r => (r.__t === 'vch' ? vchCard(r) : invCard(r))).join('') ||
    '<div class="card"><div class="empty">لا يوجد سجل</div></div>'}</div></div>`;
  bindTA(taInvoices(kind));
  view.querySelectorAll('[data-mix]').forEach(b => b.onclick = () => { S.app._invMix = b.dataset.mix; route(); });
  view.querySelectorAll('[data-vprint]').forEach(b => b.onclick = () => printVoucherId(b.dataset.vprint));
  const pi = document.getElementById('pr-inv');
  const listDoc = () => docHTML({
    title: title + (merge && mix !== 'all' ? (mix === 'vouchers' ? ' — إذونات صرف' : ' — فواتير') : ''),
    subtitle: 'تاريخ الطباعة ' + fmtDate(todayISO()),
    head: ['رقم', 'العميل', 'التاريخ', 'النوع', 'القطع', 'الإجمالي'],
    align: ['', 'd', '', '', 'n', 'n'],
    rows: rows.map(r => r.__t === 'vch'
      ? [esc(r.number), esc(r.customer_name || ''), fmtDate(r.voucher_date), 'إذن صرف', nf(r.qty_total, 0), '']
      : [esc(r.number), esc(r.customer_name || ''), fmtDate(r.invoice_date),
         r.kind === 'return' ? 'مرتجع' : 'فاتورة', nf(r.qty_total, 0), money(r.total)]),
    foot: ['', 'الإجمالي', '', '', '', money(rows.reduce((a, r) => a + (r.__t === 'vch' ? 0 : Number(r.total || 0)), 0))]
  });
  if (pi) pi.onclick = () => printDocs([listDoc()]);
  printDocs([listDoc()], { auto: false });
}
PAGES.invoices = (v, id) => (id === 'new' ? invoiceEditor(v, 'invoice') : (id ? invoiceView(v, id) : invoiceListPage(v, 'invoice')));
PAGES.returns = (v, id) => (id === 'new' ? invoiceEditor(v, 'return') : (id ? invoiceView(v, id) : invoiceListPage(v, 'return')));

/* ---------------- invoice editor ---------------- */
async function invoiceEditor(view, kind) {
  if (kind === 'return' && !can('returns.create')) { view.innerHTML = '<div class="empty">لا تملك صلاحية</div>'; return; }
  if (kind === 'invoice' && !can('invoices.create')) { view.innerHTML = '<div class="empty">لا تملك صلاحية</div>'; return; }
  const items = await itemsList('');
  const itemMap = {};
  items.forEach(i => { itemMap[i.code] = i; if (i.barcode) itemMap[i.barcode] = i; });
  const st = {
    kind, customer_id: '', lines: [{ item_code: '', item_desc: '', colour: '', qty: 1, price: 0 }],
    discount: 0, tax: 0, paid: 0, pay_type: 'cash', invoice_date: todayISO(), salesman: S.staff.name, notes: ''
  };
  const canPrice = can('invoices.price') || can('invoices.create');
  const canDisc = can('invoices.discount');

  view.innerHTML = `
  <div class="page-title">${kind === 'return' ? 'مرتجع جديد' : 'فاتورة جديدة'}
    <div class="sp"><a class="btn ghost" href="#/${kind === 'return' ? 'returns' : 'invoices'}">رجوع</a></div>
  </div>
  <div class="card">
    <div class="grid g2">
      <div class="field"><label>العميل</label>
        <input class="inp" id="cust-search" placeholder="ابحث بالاسم أو التليفون أو المحل" autocomplete="off">
        <div id="cust-results" style="display:none;margin-top:6px"></div>
        <div id="cust-selected" style="margin-top:6px"></div>
      </div>
      <div class="field"><label>التاريخ</label><input type="text" class="inp" id="inv-date" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${fmtDate(st.invoice_date)}"></div>
    </div>
    <div class="grid g2">
      <div class="field"><label>المندوب</label><input class="inp" id="inv-sales" value="${esc(S.staff.name)}"></div>
      <div class="field"><label>ملاحظات</label><input class="inp" id="inv-notes" placeholder="اختياري"></div>
    </div>
  </div>

  <div class="card">
    <h3>الأصناف</h3>
    <div class="tbl-wrap"><table class="lines" id="lines">
      <thead><tr><th style="width:22%">الكود</th><th>الصنف</th><th style="width:12%" class="n">الكمية</th>
        <th style="width:14%" class="n">السعر</th><th style="width:16%" class="n">القيمة</th><th style="width:34px"></th></tr></thead>
      <tbody></tbody>
    </table></div>
    <button class="btn ghost sm" id="add-line" style="margin-top:8px">+ سطر جديد</button>
    <div class="totbox">
      <div class="r"><span>إجمالي القطع</span><b id="t-pieces">0</b></div>
      <div class="r"><span>الإجمالي قبل الخصم</span><b id="t-sub">0.00</b></div>
      ${canDisc ? `<div class="r"><span>خصم %</span><input class="inp" id="t-discpct" inputmode="decimal" value="0" style="width:80px;padding:2px 6px;text-align:left"></div>
      <div class="r"><span>خصم مبلغ</span><input class="inp" id="t-disc" inputmode="decimal" value="0" style="width:80px;padding:2px 6px;text-align:left"></div>` : ''}
      <div class="r"><span>المدفوع الآن</span><input class="inp" id="t-paid" inputmode="decimal" value="0" style="width:80px;padding:2px 6px;text-align:left"></div>
      <div class="r"><span>طريقة الدفع</span>
        <select class="inp" id="t-paytype" style="width:110px;padding:2px 6px"><option value="credit" selected>آجل</option><option value="cash">نقدي</option><option value="cheque">شيك</option></select></div>
      <div class="r big"><span>الصافي</span><b id="t-total">0.00</b></div>
    </div>
    <div class="row" style="margin-top:12px;gap:8px">
      <button class="btn" id="save">حفظ ${kind === 'return' ? 'المرتجع' : 'الفاتورة'}</button>
      <button class="btn o" id="save-print">حفظ وطباعة</button>
    </div>
  </div>`;

  const tb = view.querySelector('#lines tbody');
  function drawLines() {
    tb.innerHTML = st.lines.map((l, i) => {
      const it = itemMap[l.item_code];
      const stock = it ? Number(it.qty_available != null ? it.qty_available : it.stock_qty || 0) : null;
      return `<tr data-i="${i}">
      <td class="n"><input data-f="item_code" value="${esc(l.item_code)}" placeholder="الكود" list="item-codes">
        <datalist id="item-codes">${items.map(x => `<option value="${esc(x.code)}">${esc(x.name)}</option>`).join('')}</datalist></td>
      <td class="desccell"><div class="desc-view" data-descview="${i}">${l.item_desc ? esc(l.item_desc) : '<span class="muted">اسم الصنف</span>'}</div><input data-f="item_desc" value="${esc(l.item_desc)}" placeholder="اسم الصنف">
        ${stock !== null ? `<div class="stockhint">المتاح: ${nf(stock, 0)}</div>` : ''}</td>
      <td class="n"><input data-f="qty" inputmode="decimal" value="${l.qty}"></td>
      <td class="n"><input data-f="price" inputmode="decimal" value="${l.price}" ${canPrice ? '' : 'disabled'}></td>
      <td class="n"><b class="line-tot">0.00</b></td>
      <td><button class="del" data-del="${i}">×</button></td></tr>`;
    }).join('');
    recalc();
  }
  function recalc() {
    let sub = 0, pieces = 0;
    tb.querySelectorAll('tr').forEach(tr => {
      const i = +tr.dataset.i, l = st.lines[i];
      const q = Number(l.qty) || 0, p = Number(l.price) || 0;
      const tot = Math.round((q * p) * 100) / 100;
      l.line_total = tot; sub += tot; pieces += q;
      tr.querySelector('.line-tot').textContent = money(tot);
    });
    st.discount = Number((document.getElementById('t-disc') || {}).value || 0);
    if (st.discount > sub) st.discount = sub;
    const pctEl = document.getElementById('t-discpct');
    if (pctEl) st.discount_pct = Number(pctEl.value || 0);
    const total = Math.round((sub - st.discount + Number(st.tax || 0)) * 100) / 100;
    document.getElementById('t-sub').textContent = money(sub);
    document.getElementById('t-pieces').textContent = nf(pieces, 0);
    document.getElementById('t-total').textContent = money(total);
    st.subtotal = sub; st.total = total;
  }
  function syncDisc(from) {
    const sub = st.subtotal || 0;
    const pctEl = document.getElementById('t-discpct'), amtEl = document.getElementById('t-disc');
    if (!pctEl || !amtEl) return;
    if (from === 'pct') {
      const p = Math.max(0, Math.min(100, Number(pctEl.value || 0)));
      amtEl.value = (Math.round(sub * p) / 100).toFixed(2);
    } else {
      const a = Math.max(0, Number(amtEl.value || 0));
      pctEl.value = sub > 0 ? (Math.round(a / sub * 10000) / 100).toString() : '0';
    }
    recalc();
  }
  const codeList = items.map(x => x.code);
  function resolveItem(raw) {
    const q = (raw || '').trim();
    if (!q) return null;
    if (itemMap[q]) return itemMap[q];
    const pref = codeList.filter(c => c.startsWith(q));
    if (pref.length === 1) return itemMap[pref[0]];
    return null;
  }
  function fillRow(i, it) {
    const l = st.lines[i];
    l.item_code = it.code; l.item_id = it.id;
    l.item_desc = it.name + (it.colour ? ' — ' + it.colour : '');
    l.colour = it.colour || '';
    if (!Number(l.price)) l.price = Number(it.wholesale_price) || 0;
    const tr = tb.querySelector('tr[data-i="' + i + '"]');
    if (tr) {
      tr.querySelector('[data-f=item_code]').value = it.code;
      tr.querySelector('[data-f=item_desc]').value = l.item_desc;
      const dv = tr.querySelector('.desc-view');
      if (dv) dv.textContent = l.item_desc;
      tr.querySelector('[data-f=price]').value = l.price;
      const stock = Number(it.qty_available != null ? it.qty_available : it.stock_qty || 0);
      let hint = tr.querySelector('.stockhint');
      if (!hint) { hint = document.createElement('div'); hint.className = 'stockhint'; tr.children[1].appendChild(hint); }
      hint.textContent = 'المتاح: ' + nf(stock, 0);
    }
    recalc();
  }
  function focusCode(i) {
    const el = tb.querySelector('tr[data-i="' + i + '"] [data-f=item_code]');
    if (el) { el.focus(); el.select(); }
  }
  function addLine() {
    st.lines.push({ item_code: '', item_desc: '', colour: '', qty: 1, price: 0 });
    drawLines();
    focusCode(st.lines.length - 1);
  }
  tb.addEventListener('input', e => {
    const tr = e.target.closest('tr'); if (!tr) return;
    const i = +tr.dataset.i, f = e.target.dataset.f;
    if (!f) return;
    st.lines[i][f] = e.target.value;
    if (f === 'item_desc') {
      const dv = tr.querySelector('.desc-view');
      if (dv) dv.textContent = e.target.value;
    }
    if (f === 'item_code') {
      const it = resolveItem(e.target.value);
      if (it && it.code !== e.target.value.trim()) fillRow(i, it);
      else if (it) fillRow(i, it);
      else { recalc(); return; }
    }
    recalc();
  });
  tb.addEventListener('click', e => {
    const dv = e.target.closest('.desc-view');
    if (dv) {
      const td = dv.parentElement;
      td.classList.add('editing');
      const inp = td.querySelector('[data-f=item_desc]');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      return;
    }
    const d = e.target.dataset.del;
    if (d != null) { st.lines.splice(+d, 1); if (!st.lines.length) st.lines.push({ item_code: '', item_desc: '', colour: '', qty: 1, price: 0 }); drawLines(); }
  });
  tb.addEventListener('focusout', e => {
    if (e.target.dataset && e.target.dataset.f === 'item_desc') {
      const td = e.target.closest('td.desccell');
      if (td) td.classList.remove('editing');
    }
  });
  document.getElementById('add-line').onclick = () => { st.lines.push({ item_code: '', item_desc: '', colour: '', qty: 1, price: 0 }); drawLines(); };
  ['t-paid', 't-paytype'].forEach(id => { const el = document.getElementById(id); if (el) el.oninput = recalc; });
  const pctEl = document.getElementById('t-discpct'), amtEl = document.getElementById('t-disc');
  if (pctEl) pctEl.oninput = () => syncDisc('pct');
  if (amtEl) amtEl.oninput = () => syncDisc('amt');
  document.getElementById('inv-date').oninput = e => { const d = dISO(e.target.value); if (d) st.invoice_date = d; };

  function mergeDup(i, it) {
    const other = st.lines.findIndex((l, k) => k !== i && l.item_code && l.item_code === it.code);
    if (other < 0) return -1;
    const add = Number(st.lines[i].qty) || 1;
    st.lines[other].qty = (Number(st.lines[other].qty) || 0) + add;
    st.lines.splice(i, 1);
    drawLines();
    const tr = tb.querySelector('tr[data-i="' + (i < other ? other - 1 : other) + '"]');
    if (tr) { const q = tr.querySelector('[data-f=qty]'); q.focus(); q.select(); }
    ok('نفس الكود موجود بالفعل — اتضافت الكمية على السطر الموجود');
    return other;
  }
  function commitCode(i) {
    const l = st.lines[i];
    const it = resolveItem(l.item_code);
    if (!it) { bad('الكود غير موجود: ' + (l.item_code || 'فاضي')); return; }
    fillRow(i, it);
    if (mergeDup(i, it) >= 0) return;
    const q = tb.querySelector('tr[data-i="' + i + '"] [data-f=qty]');
    if (q) { q.focus(); q.select(); }
  }
  function nextLine(i) {
    if (st.lines[i + 1]) { focusCode(i + 1); return; }
    const last = st.lines[st.lines.length - 1];
    if (last && !last.item_code && !last.item_desc) { focusCode(st.lines.length - 1); return; }
    addLine();
  }
  view.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const t = e.target;
    if (t.id === 'cust-search') {
      e.preventDefault();
      if (st.customer_id) { focusCode(0); return; }
      const first = resBox.querySelector('[data-pick]');
      if (first) first.click();
      return;
    }
    const tr = t.closest('#lines tr');
    if (!tr) return;
    const f = t.dataset.f;
    if (f === 'item_code') { e.preventDefault(); commitCode(+tr.dataset.i); }
    else if (f === 'qty') { e.preventDefault(); recalc(); nextLine(+tr.dataset.i); }
    else if (f === 'price') { e.preventDefault(); recalc(); nextLine(+tr.dataset.i); }
  });

  const cs = document.getElementById('cust-search');
  const resBox = document.getElementById('cust-results');
  const selBox = document.getElementById('cust-selected');
  let stimer; let seq = 0;
  const dirOf = b => b > 0.004 ? { c: 'r', l: 'عليه', t: 'مديونية على العميل' }
    : b < -0.004 ? { c: 'g', l: 'له', t: 'رصيد للعميل عندنا' }
      : { c: 'm', l: 'لا شيء', t: 'الحساب مسدد بالكامل' };

  function showSelected(c) {
    const bal = Number(c.balance || 0);
    const d = dirOf(bal);
    selBox.innerHTML = `<div class="card" style="margin:0;padding:12px;border:1.5px solid var(--blue)">
      <b>${esc(c.name)}</b>${c.shop_name ? ' — ' + esc(c.shop_name) : ''}
      <div class="tiny muted">${esc(c.address || '')}${c.phone ? ' — ' + esc(c.phone) : ''}</div>
      <div class="tiny muted">كود: ${esc(c.code || c.legacy_code || '—')}</div></div>`;
  }
  function pick(c) {
    seq++;
    st.customer_id = c.id;
    cs.value = c.name;
    resBox.style.display = 'none';
    showSelected(c);
    try {
      const r = selBox.getBoundingClientRect();
      if (r.bottom > window.innerHeight || r.top < 0) selBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) { }
  }
  function showResults(list, q) {
    if (!list.length) {
      resBox.innerHTML = `<div class="card" style="margin:0;padding:12px">
        <div class="small">لا يوجد عميل مطابق لـ «${esc(q)}»</div>
        <button class="btn sm" id="cust-new" style="margin-top:8px">+ إضافة عميل جديد بهذا الاسم</button></div>`;
      resBox.style.display = '';
      document.getElementById('cust-new').onclick = () => newCustomerInline(q);
      return;
    }
    resBox.innerHTML = `<div class="card" style="margin:0;padding:0;max-height:270px;overflow:auto">
      ${list.slice(0, 8).map(c => {
        const bal = Number(c.balance || 0); const d = dirOf(bal);
        return `<div class="row" data-pick="${c.id}" style="padding:10px 12px;border-bottom:1px solid #f0f4f7;cursor:pointer;justify-content:space-between;gap:10px">
          <div style="min-width:0"><b>${esc(c.name)}</b>${c.shop_name ? ' — ' + esc(c.shop_name) : ''}
            <div class="tiny muted">${esc(c.phone || '')} ${esc(c.address || '')}</div></div></div>`;
      }).join('')}</div>`;
    resBox.style.display = '';
    resBox.querySelectorAll('[data-pick]').forEach(el => el.onclick = () => {
      const c = list.find(x => x.id === el.dataset.pick);
      if (c) pick(c);
    });
  }
  cs.oninput = () => {
    clearTimeout(stimer);
    const q = cs.value.trim();
    st.customer_id = '';
    selBox.innerHTML = '';
    if (q.length < 1) { resBox.style.display = 'none'; return; }
    const my = ++seq;
    stimer = setTimeout(async () => {
      try {
        const list = await customersList(q);
        if (my !== seq) return;
        if (list.length === 1 && q.length >= 3) { pick(list[0]); return; }
        showResults(list, q);
      } catch (e) { err(e); }
    }, 300);
  };

  function newCustomerInline(name) {
    openModal(`<h3>عميل جديد</h3>
      <div class="grid g2">
        <div class="field"><label>الاسم *</label><input class="inp" id="nc-name" value="${esc(name || '')}"></div>
        <div class="field"><label>اسم المحل</label><input class="inp" id="nc-shop"></div>
      </div>
      <div class="grid g2">
        <div class="field"><label>التليفون</label><input class="inp" id="nc-phone" inputmode="tel"></div>
        <div class="field"><label>العنوان</label><input class="inp" id="nc-addr"></div>
      </div>
      <div class="foot"><button class="btn ghost" id="nc-cancel">إلغاء</button><button class="btn" id="nc-save">حفظ واختيار</button></div>`, {
      onMount(box) {
        box.querySelector('#nc-cancel').onclick = closeModal;
        box.querySelector('#nc-save').onclick = async () => {
          const nm = box.querySelector('#nc-name').value.trim();
          if (!nm) { bad('الاسم مطلوب'); return; }
          try {
            const r = await rpc('api_save_customer', {
              p: {
                name: nm, shop_name: box.querySelector('#nc-shop').value.trim(),
                phone: box.querySelector('#nc-phone').value.trim(),
                address: box.querySelector('#nc-addr').value.trim(), opening_balance: 0
              }
            });
            closeModal();
            const row = (await sel('v_customer_balances', 'select=*&id=eq.' + r.id))[0];
            pick(row || { id: r.id, name: nm, balance: 0 });
            ok('تم إنشاء العميل واختياره');
          } catch (e) { err(e); }
        };
      }
    });
  }

  async function doSave(thenPrint) {
    if (!st.customer_id) { bad('اختر العميل أولًا'); return; }
    const lines = st.lines.filter(l => (l.item_desc || l.item_code) && Number(l.qty) > 0);
    if (!lines.length) { bad('أضف صنفًا واحدًا على الأقل'); return; }
    const btn = document.getElementById(thenPrint ? 'save-print' : 'save'); btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    try {
      const res = await rpc('api_save_invoice', {
        p: {
          kind, customer_id: st.customer_id, invoice_date: st.invoice_date,
          discount: st.discount, discount_pct: st.discount_pct || 0, tax: st.tax, paid: Number(document.getElementById('t-paid').value || 0),
          pay_type: document.getElementById('t-paytype').value,
          salesman: document.getElementById('inv-sales').value, notes: document.getElementById('inv-notes').value,
          lines: lines.map(l => ({ item_id: l.item_id || '', item_code: l.item_code, item_desc: l.item_desc, colour: l.colour, qty: l.qty, price: l.price, discount_pct: l.discount_pct || 0 }))
        }
      });
      ok((kind === 'return' ? 'تم حفظ المرتجع رقم ' : 'تم حفظ الفاتورة رقم ') + res.number);
      if (thenPrint) { location.hash = '#/invoices/' + res.id + '?print=1'; return; }
      location.hash = '#/invoices/' + res.id;
    } catch (e) { err(e); btn.disabled = false; btn.textContent = thenPrint ? 'حفظ وطباعة' : 'حفظ'; }
  }
  document.getElementById('save').onclick = () => doSave(false);
  document.getElementById('save-print').onclick = () => doSave(true);
  drawLines();

  const _q = (S.route && S.route.query) || {};
  if (_q.from) {
    try {
      const src = (await sel('v_invoice_list', 'select=*&id=eq.' + enc(_q.from)))[0];
      if (src) {
        if (src.customer_id) {
          const cu = (await sel('v_customer_balances', 'select=*&id=eq.' + enc(src.customer_id)))[0];
          if (cu) pick(cu);
        }
        const ls = await sel('invoice_lines', 'select=*&invoice_id=eq.' + enc(_q.from) + '&order=position.asc');
        if (ls && ls.length) {
          st.lines = ls.map(l => ({
            item_id: l.item_id || '', item_code: l.item_code || '', item_desc: l.item_desc || '',
            colour: l.colour || '', qty: l.qty, price: l.price, discount_pct: 0, discount_value: 0
          }));
          drawLines();
        }
      }
    } catch (e) { }
  }
  if (_q.cust) {
    try {
      const cu = (await sel('v_customer_balances', 'select=*&id=eq.' + enc(_q.cust)))[0];
      if (cu) pick(cu);
    } catch (e) { }
  }
}

/* ---------------- invoice view ---------------- */
async function invoiceView(view, id) {
  const rows = await sel('v_invoice_list', 'select=*&id=eq.' + enc(id));
  const inv = rows && rows[0];
  if (!inv) { view.innerHTML = '<div class="empty">الفاتورة غير موجودة</div>'; return; }
  const lines = await sel('invoice_lines', 'select=*&invoice_id=eq.' + enc(id) + '&order=position.asc');
  const cust = (await sel('customers', 'select=*&id=eq.' + enc(inv.customer_id)))[0] || {};
  S.app._lastInv = { inv, lines, cust };
  view.innerHTML = `
  <div class="page-title">${inv.kind === 'return' ? 'مرتجع' : 'فاتورة'} رقم ${esc(inv.number)}
    <div class="sp"><a class="btn ghost" href="#/${inv.kind === 'return' ? 'returns' : 'invoices'}">رجوع</a></div>
  </div>
  <div class="card">
    <div class="grid g2">
      <div><div class="tiny muted">العميل</div><a href="#/customers/${inv.customer_id}"><b>${esc(inv.customer_name || '')}</b></a>
        <div class="tiny muted">${esc(inv.shop_name || '')} ${inv.customer_phone ? '— ' + esc(inv.customer_phone) : ''}</div></div>
      <div><div class="tiny muted">التاريخ</div><b>${fmtDate(inv.invoice_date)}</b>
        <div class="tiny muted">${esc(inv.salesman || '')}</div></div>
    </div>
    ${inv.status === 'void' ? '<div class="pill r" style="margin-top:10px">ملغاة — ' + esc(inv.void_reason || '') + '</div>' : ''}
  </div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl line-tbl">
    <tr><th style="width:78px">الكود</th><th>الصنف</th><th class="n" style="width:64px">الكمية</th><th class="n" style="width:88px">السعر</th><th class="n" style="width:96px">القيمة</th></tr>
    ${(lines || []).map(l => `<tr><td class="tiny mono">${esc(l.item_code || '')}</td>
      <td>${esc(l.item_desc || '')}${l.colour ? '<div class="tiny muted">' + esc(l.colour) + '</div>' : ''}</td>
      <td class="n">${nf(l.qty, 0)}</td><td class="n">${money(l.price)}</td><td class="n">${money(l.line_total)}</td></tr>`).join('')}
    <tr class="tot"><td colspan="2">الإجمالي</td><td class="n">${nf(lines.reduce((a, l) => a + Number(l.qty), 0), 0)}</td><td></td><td class="n">${money(inv.total)}</td></tr>
  </table></div></div>
  ${Number(inv.discount || 0) > 0 ? `<div class="card" style="padding:10px 14px"><div class="totbox">
    <div class="r"><span>الإجمالي قبل الخصم</span><b>${money(lines.reduce((a, l) => a + Number(l.line_total || 0), 0))}</b></div>
    <div class="r"><span>خصم${Number(inv.discount_pct || 0) > 0 ? ' (' + nf(Number(inv.discount_pct), 0) + '%)' : ''}</span><b>${money(inv.discount)}</b></div>
    <div class="r big"><span>الصافي</span><b>${money(inv.total)}</b></div>
  </div></div>` : ''}
  <div class="card">
    <h3>الطباعة</h3>
    <div class="row">
      <button class="btn" id="p-print-cust">فاتورة العميل (بدون رصيد)</button>
      <button class="btn o" id="p-own">نسختي (بالرصيد)</button>
      <button class="btn ghost" id="p-both">الطباعة معًا</button>
    </div>
    <div class="tiny muted" style="margin-top:8px">نسخة العميل بدون رصيد. نسختك تعرض الرصيد السابق والرصيد الحالي وتاريخ آخر حركة.</div>
  </div>
  <div class="card"><h3>إجراءات</h3><div class="row">
    ${can('invoices.edit') && inv.status !== 'void' ? '<button class="btn sm" id="do-edit">تعديل</button>' : ''}
    ${can('invoices.void') && inv.status !== 'void' ? '<button class="btn r sm" id="do-void">إلغاء الفاتورة</button>' : ''}
    ${can('invoices.delete') ? '<button class="btn r sm" id="do-del">حذف</button>' : ''}
    ${inv.kind === 'invoice' && can('returns.create') ? '<a class="btn ghost sm" href="#/returns/new?from=' + inv.id + '">عمل مرتجع من هذه الفاتورة</a>' : ''}
    ${inv.kind === 'invoice' && can('payments.create') ? '<a class="btn ghost sm" href="#/payments/new?cust=' + inv.customer_id + '">تسجيل دفعة</a>' : ''}
  </div></div>`;

  const doPrint = async copy => {
    let prev = 0, lastMove = null;
    if (copy !== 'customer') {
      try {
        const s = await rpc('api_customer_statement', { p_customer: inv.customer_id, p_from: '2000-01-01', p_to: inv.invoice_date });
        prev = Number(s.closing) - (inv.kind === 'invoice' ? Number(inv.total) : -Number(inv.total));
        lastMove = inv.invoice_date;
        const st = await sel('v_customer_balances', 'select=last_invoice_date&id=eq.' + enc(inv.customer_id));
        if (st && st[0] && st[0].last_invoice_date) lastMove = st[0].last_invoice_date;
      } catch (e) { }
    }
    return invoiceHTML(inv, lines, cust, { copy, withBalance: copy !== 'customer', prevBalance: prev, lastMove });
  };
  document.getElementById('p-print-cust').onclick = async () => printDocs([await doPrint('customer')]);
  document.getElementById('p-own').onclick = async () => printDocs([await doPrint('owner')]);
  const bothHTML = async () => {
    let prev = 0, lastMove = null;
    try {
      const st = await rpc('api_customer_statement', { p_customer: inv.customer_id, p_from: '2000-01-01', p_to: inv.invoice_date });
      prev = Number(st.closing) - (inv.kind === 'invoice' ? Number(inv.total) : -Number(inv.total));
      lastMove = inv.invoice_date;
      const v = await sel('v_customer_balances', 'select=last_invoice_date&id=eq.' + enc(inv.customer_id));
      if (v && v[0] && v[0].last_invoice_date) lastMove = v[0].last_invoice_date;
    } catch (e) { }
    return invoicePairHTML(inv, lines, cust, { prevBalance: prev, lastMove, });
  };
  document.getElementById('p-both').onclick = async () => printDocs([await bothHTML()]);
  /* pre-render both copies so Ctrl+P / the browser menu prints the invoice, not a blank sheet */
  (async () => { try { printDocs([await bothHTML()], { auto: false }); } catch (e) { } })();
  if (((S.route && S.route.query) || {}).print === '1') {
    setTimeout(() => { try { document.getElementById('p-both').click(); } catch (e) { } }, 600);
  }
  const ed = document.getElementById('do-edit');
  if (ed) ed.onclick = () => invoiceEditModal(inv, lines);
  const vd = document.getElementById('do-void');
  if (vd) vd.onclick = () => confirmBox('إلغاء الفاتورة', 'سيتم إلغاء الفاتورة وإرجاع الكميات للمخزن. متأكد؟', async () => {
    try { await rpc('api_void_invoice', { p_id: id, p_reason: 'إلغاء يدوي' }); ok('تم الإلغاء'); route(); } catch (e) { err(e); }
  }, 'إلغاء الفاتورة');
  const dd = document.getElementById('do-del');
  if (dd) dd.onclick = () => confirmBox('حذف الفاتورة', 'الحذف نهائي ولا يمكن الرجوع فيه.', async () => {
    try { await rpc('api_delete_invoice', { p_id: id }); ok('تم الحذف'); location.hash = '#/invoices'; } catch (e) { err(e); }
  }, 'حذف');
}

/* discount on an existing invoice, from the تعديل button inside the invoice */
function invoiceEditModal(inv, lines) {
  const sub = Math.round((lines || []).reduce((a, l) => a + Number(l.line_total || 0), 0) * 100) / 100;
  const cur = Math.round(Number(inv.discount || 0) * 100) / 100;
  const curPct = Number(inv.discount_pct || 0) || (sub > 0 ? Math.round(cur / sub * 10000) / 100 : 0);
  const canDisc = can('invoices.discount');
  openModal(`
    <h3>تعديل الفاتورة رقم ${esc(inv.number)}</h3>
    <div class="tiny muted">الخصم بيتحسب على الفاتورة كلها، وبيظهر في نسختك وفي نسخة العميل بعد الحفظ.</div>
    <div class="totbox" style="margin-top:10px">
      <div class="r"><span>الإجمالي قبل الخصم</span><b>${money(sub)}</b></div>
      ${canDisc ? `<div class="r"><span>خصم %</span><input class="inp" id="ed-pct" inputmode="decimal" value="${curPct}" style="width:90px;padding:2px 6px;text-align:left"></div>
      <div class="r"><span>خصم مبلغ</span><input class="inp" id="ed-amt" inputmode="decimal" value="${cur.toFixed(2)}" style="width:90px;padding:2px 6px;text-align:left"></div>` : ''}
      <div class="r big"><span>الصافي</span><b id="ed-total">${money(sub - cur)}</b></div>
    </div>
    <div class="foot"><button class="btn ghost" id="ed-cancel">إلغاء</button><button class="btn" id="ed-save">حفظ</button></div>`, {
    onMount(box) {
      const pctEl = box.querySelector('#ed-pct'), amtEl = box.querySelector('#ed-amt'), totEl = box.querySelector('#ed-total');
      const amt = () => Math.round(Number((amtEl && amtEl.value) || 0) * 100) / 100;
      const draw = () => { const d = Math.min(Math.max(0, amt()), sub); totEl.textContent = money(Math.round((sub - d) * 100) / 100); };
      if (pctEl && amtEl) {
        pctEl.addEventListener('input', () => {
          const p = Math.max(0, Math.min(100, Number(pctEl.value || 0)));
          amtEl.value = (Math.round(sub * p) / 100).toFixed(2); draw();
        });
        amtEl.addEventListener('input', () => {
          const a = Math.max(0, Number(amtEl.value || 0));
          pctEl.value = sub > 0 ? String(Math.round(a / sub * 10000) / 100) : '0'; draw();
        });
      }
      box.querySelector('#ed-cancel').onclick = closeModal;
      box.querySelector('#ed-save').onclick = async () => {
        const d = Math.min(Math.max(0, amt()), sub);
        const p = pctEl ? Number(pctEl.value || 0) : 0;
        try {
          await rpc('api_invoice_set_discount', { p_id: inv.id, p_discount: d, p_pct: p });
          closeModal();
          ok('تم حفظ الخصم — الصافي ' + money(Math.round((sub - d) * 100) / 100));
          route();
        } catch (e) { err(e); }
      };
    }
  });
}

/* ---------------- payments ---------------- */
PAGES.payments = (view, id) => (id === 'new' ? paymentForm(view) : paymentsList(view));

async function paymentsList(view) {
  const f = S.app._payFilter || 'all';
  const q = S.app._q_pay || '';
  let path = 'v_payments_list?select=*&order=created_at.desc';
  if (q) path += `&or=(customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,phone.ilike.*${enc(q)}*,cheque_no.ilike.*${enc(q)}*)`;
  if (f === 'pending') path += '&status=eq.pending';
  if (f === 'due') path += '&status=eq.pending&due_date=lte.' + addDays(todayISO(), Number(setting('app', {}).due_alert_days || 3));
  if (f === 'collected') path += '&status=eq.collected';
  const rows = q ? await sel(path + '&limit=50') : await selAll(path);
  const sum = (rows || []).filter(r => r.status === 'collected').reduce((a, r) => a + Number(r.amount), 0);
  view.innerHTML = `
  <div class="page-title">التحصيلات
    <div class="sp">${can('payments.create') ? '<a class="btn" href="#/payments/new">+ تحصيل</a>' : ''}</div>
  </div>
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-pay">طباعة التحصيلات</button></div>
  <div class="row" style="margin-bottom:10px">
    ${[['all', 'الكل'], ['due', 'مستحق قريبًا'], ['pending', 'شيكات معلّقة'], ['collected', 'محصّل']].map(([k, l]) =>
      `<button class="btn sm ${f === k ? '' : 'ghost'}" data-f="${k}">${l}</button>`).join('')}
  </div>
  ${taHTML('ta-pay', 'ta-pay-res', 'ابحث بالعميل أو التليفون أو رقم الشيك', q)}
  <div id="pay-list"><div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>العميل</th><th class="n">المبلغ</th><th>النوع</th><th>الاستحقاق</th><th>الحالة</th><th></th></tr>
    ${(rows || []).map(r => `<tr>
      <td>${esc(r.customer_name || '')}<div class="tiny muted">${esc(r.shop_name || '')}</div></td>
      <td class="n">${money(r.amount)}</td>
      <td class="tiny">${r.method === 'cheque' ? 'شيك ' + esc(r.cheque_no || '') : (r.method === 'cash' ? 'نقدي' : esc(r.method))}</td>
      <td class="tiny">${r.due_date ? fmtDate(r.due_date) : fmtDate(r.pay_date)}</td>
      <td>${r.status === 'collected' ? '<span class="pill g">محصّل</span>' :
        r.status === 'pending' ? `<span class="pill ${r.days_to_due != null && r.days_to_due <= 3 ? 'r' : 'o'}">معلّق</span>` :
          r.status === 'bounced' ? '<span class="pill r">مرتجع</span>' : '<span class="pill m">ملغي</span>'}</td>
      <td>${r.status === 'pending' && can('payments.collect') ? `<button class="btn sm g" data-collect="${r.id}">تحصيل</button>` : ''}</td>
    </tr>`).join('') || '<tr><td colspan="6"><div class="empty">لا يوجد سجل</div></td></tr>'}
  </table></div></div></div>
  <div class="small muted" style="margin-top:8px">إجمالي المحصّل المعروض: <b>${money(sum)}</b></div>`;
  bindTA(Object.assign({}, TA.payments));
  const pp = document.getElementById('pr-pay');
  if (pp) pp.onclick = () => printDocs([docHTML({
    title: 'التحصيلات' + (f === 'due' ? ' — المستحق قريبًا' : f === 'pending' ? ' — شيكات معلّقة' : f === 'collected' ? ' — المحصّل' : ''),
    subtitle: 'تاريخ الطباعة ' + fmtDate(todayISO()),
    head: ['العميل', 'المبلغ', 'النوع', 'الاستحقاق', 'الحالة'],
    align: ['d', 'n', '', '', ''],
    rows: (rows || []).map(r => [esc(r.customer_name || ''), money(r.amount),
      r.method === 'cheque' ? 'شيك ' + esc(r.cheque_no || '') : (r.method === 'cash' ? 'نقدي' : esc(r.method)),
      r.due_date ? fmtDate(r.due_date) : fmtDate(r.pay_date),
      r.status === 'collected' ? 'محصل' : r.status === 'pending' ? 'معلق' : r.status === 'bounced' ? 'مرتجع' : 'ملغي']),
    foot: ['الإجمالي', money((rows || []).reduce((a, r) => a + Number(r.amount || 0), 0)), '', '', '']
  })]);
  view.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.app._payFilter = b.dataset.f; route(); });
  view.querySelectorAll('[data-collect]').forEach(b => b.onclick = () => confirmBox('تحصيل الشيك', 'تم تحصيل الشيك فعليًا؟', async () => {
    try { await rpc('api_collect_payment', { p_id: b.dataset.collect, p_date: todayISO() }); ok('تم التحصيل'); route(); } catch (e) { err(e); }
  }, 'تم التحصيل'));
};
async function paymentForm(view) {
  if (!can('payments.create')) { view.innerHTML = '<div class="empty">لا تملك صلاحية</div>'; return; }
  const custs = await customersList('');
  const q = S.route.query || {};
  const pre = q.cust ? custs.find(c => c.id === q.cust) : null;
  view.innerHTML = `
  <div class="page-title">تحصيل جديد
    <div class="sp"><a class="btn ghost" href="#/payments">رجوع</a></div>
  </div>
  <div class="card">
    ${customerPickerHTML('pck', 'العميل')}
    <div class="grid g2">
      <div class="field"><label>المبلغ</label><input class="inp" id="p-amt" inputmode="decimal" placeholder="0.00"></div>
      <div class="field"><label>طريقة التحصيل</label>
        <select class="inp" id="p-method"><option value="cash">نقدي</option><option value="cheque">شيك</option><option value="transfer">تحويل</option></select></div>
    </div>
    <div class="grid g2">
      <div class="field"><label>تاريخ التحصيل</label><input type="text" class="inp" id="p-date" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${fmtDate(todayISO())}"></div>
      <div class="field" id="p-due-wrap"><label>تاريخ استحقاق الشيك</label><input type="text" class="inp" id="p-due" inputmode="numeric" placeholder="يوم/شهر/سنة"></div>
    </div>
    <div class="grid g2" id="p-cheque-wrap">
      <div class="field"><label>رقم الشيك</label><input class="inp" id="p-cno"></div>
      <div class="field"><label>البنك</label><input class="inp" id="p-bank"></div>
    </div>
    <div class="field"><label>ملاحظات</label><input class="inp" id="p-note"></div>
    <button class="btn wide" id="p-save">حفظ التحصيل</button>
    <div class="tiny muted" style="margin-top:8px">الشيك يُسجَّل معلّقًا حتى تحصيله، ويظهر تنبيه قبل الاستحقاق بـ ٣ أيام.</div>
  </div>`;
  const picker = bindCustomerPicker({ prefix: 'pck' });
  if (pre) picker.pick(pre);
  const method = document.getElementById('p-method');
  const toggle = () => {
    const isChq = method.value === 'cheque';
    document.getElementById('p-cheque-wrap').style.display = isChq ? '' : 'none';
    document.getElementById('p-due-wrap').style.display = isChq ? '' : 'none';
  };
  method.onchange = toggle; toggle();
  document.getElementById('p-save').onclick = async () => {
    const c = picker.current();
    if (!c) { bad('اختر العميل من نتائج البحث'); return; }
    const amt = Number(document.getElementById('p-amt').value);
    if (!amt) { bad('اكتب المبلغ'); return; }
    try {
      await rpc('api_save_payment', {
        p: {
          customer_id: c.id, amount: amt, method: method.value,
          pay_date: dISO(document.getElementById('p-date').value) || todayISO(),
          due_date: dISO(document.getElementById('p-due').value) || null,
          cheque_no: document.getElementById('p-cno').value,
          cheque_bank: document.getElementById('p-bank').value,
          note: document.getElementById('p-note').value
        }
      });
      ok('تم تسجيل التحصيل');
      location.hash = '#/payments';
    } catch (e) { err(e); }
  };
}
