/* ===== pages: customer profile — one page per customer, whole history ===== */
PAGES.customers = (view, id) => (id ? customerView(view, id) : customersPage(view));

const PAY_METHOD = { cash: 'نقدي', cheque: 'شيك', transfer: 'تحويل', other: 'أخرى' };

async function customerView(view, id) {
  const c = (await sel('v_customer_balances', 'select=*&id=eq.' + enc(id)))[0];
  if (!c) { view.innerHTML = '<div class="empty">العميل غير موجود</div>'; return; }
  const [invs, pays, ords, preps, vchs] = await Promise.all([
    selAll('v_invoice_list?select=*&customer_id=eq.' + enc(id) + '&order=invoice_date.asc').catch(() => []),
    selAll('v_payments_list?select=*&customer_id=eq.' + enc(id) + '&order=pay_date.asc').catch(() => []),
    selAll('v_orders_list?select=*&customer_id=eq.' + enc(id) + '&order=order_date.asc').catch(() => []),
    selAll('v_prep_list?select=*&customer_id=eq.' + enc(id) + '&order=at.desc').catch(() => []),
    selAll('v_stock_voucher_list?select=*&customer_id=eq.' + enc(id) + '&order=voucher_date.asc').catch(() => [])
  ]);

  /* ---------- one chronological history ---------- */
  const H = [];
  const op = Number(c.opening_balance || 0);
  if (Math.abs(op) > 0.004) H.push({
    d: c.opening_date || '', k: 'opening', lbl: 'رصيد افتتاحي', dr: op > 0 ? op : 0, cr: op < 0 ? -op : 0,
    st: '', sub: 'رصيد قديم مرحّل من قبل النظام', link: ''
  });
  (invs || []).forEach(v => {
    const isRet = v.kind === 'return';
    const active = v.status === 'active';
    H.push({
      d: v.invoice_date, k: isRet ? 'return' : 'invoice',
      lbl: (isRet ? 'مرتجع ' : 'فاتورة ') + (v.number || ''),
      dr: active && !isRet ? Number(v.total) : 0,
      cr: active && isRet ? Number(v.total) : 0,
      st: active ? '' : (v.status === 'void' ? 'ملغاة' : v.status),
      sub: [v.qty_total ? nf(v.qty_total, 0) + ' قطعة' : '', v.salesman ? 'المندوب ' + v.salesman : '',
        v.paid ? 'مدفوع معها ' + money(v.paid) : ''].filter(Boolean).join(' — '),
      link: '#/invoices/' + v.id
    });
  });
  (pays || []).forEach(p => {
    const coll = p.status === 'collected';
    const st = coll ? 'محصّل' : p.status === 'pending'
      ? ('معلّق' + (p.due_date ? ' — يستحق ' + fmtDate(p.due_date) : ''))
      : p.status === 'bounced' ? 'شيك مرتجع' : 'ملغي';
    H.push({
      d: p.pay_date || p.due_date, k: 'payment',
      lbl: 'تحصيل ' + (PAY_METHOD[p.method] || p.method || '') + (p.cheque_no ? ' — شيك ' + p.cheque_no : ''),
      dr: 0, cr: coll ? Number(p.amount) : 0,
      st, sub: [p.cheque_bank, p.note].filter(Boolean).join(' — '), link: ''
    });
  });
  (ords || []).forEach(o => {
    H.push({
      d: o.order_date, k: 'order', lbl: 'طلب ' + (o.order_no || ''), dr: 0, cr: 0,
      st: o.status || '',
      sub: 'الإجمالي ' + money(o.total) + (Number(o.remaining) > 0 ? ' — المتبقي ' + money(o.remaining) : ''),
      link: '#/orders/' + o.id
    });
  });
  (preps || []).forEach(p => {
    H.push({
      d: String(p.at || '').slice(0, 10), k: 'prep', lbl: 'تحضير بضاعة', dr: 0, cr: 0, st: 'محجوز',
      sub: [p.codes, nf(p.qty, 0) + ' قطعة', p.note].filter(Boolean).join(' — '), link: ''
    });
  });
  (vchs || []).forEach(v => {
    H.push({
      d: v.voucher_date, k: 'voucher',
      lbl: (v.kind === 'in' ? 'إذن وارد ' : v.kind === 'return' ? 'إذن مرتجع ' : 'إذن صرف ') + (v.number || ''),
      dr: 0, cr: 0, st: '',
      sub: nf(v.qty_total, 0) + ' قطعة — بضاعة خرجت من المخزن',
      link: '#/vouchers/' + v.id
    });
  });
  const kOrder = { opening: 0, invoice: 1, return: 2, payment: 3, order: 4, prep: 5, voucher: 6 };
  H.sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')) || (kOrder[a.k] - kOrder[b.k]));
  let run = 0;
  H.forEach(r => { run += Number(r.dr || 0) - Number(r.cr || 0); r.bal = run; });

  const fKey = '_cf_' + id, tKey = '_cf_to_' + id;
  const from = S.app[fKey] || '', to = S.app[tKey] || '';
  const rows = H.filter(r => (!from || String(r.d || '') >= from) && (!to || String(r.d || '') <= to));
  const bal = Number(c.balance || 0);
  const dir = balDir(bal);
  const first = H.length ? (H[0].d || '') : '';
  const last = H.length ? (H[H.length - 1].d || '') : '';

  const typeLabel = k => ({ opening: 'رصيد افتتاحي', invoice: 'فاتورة', return: 'مرتجع', payment: 'تحصيل', order: 'طلب', prep: 'تحضير', voucher: 'إذن مخزن' }[k] || '');
  const stPill = (r) => {
    if (!r.st) return '';
    const bad = /ملغاة|مرتجع|ملغي/.test(r.st);
    return `<span class="pill ${bad ? 'r' : 'm'}" style="font-size:11px">${esc(r.st)}</span>`;
  };

  view.innerHTML = `
  <div class="page-title">${esc(c.name)}
    <div class="sp"><a class="btn ghost" href="#/customers">رجوع</a>
      ${can('customers.edit') ? '<button class="btn" id="edit">تعديل العميل</button>' : ''}
      <button class="btn" id="pr">طباعة الملف</button></div>
  </div>
  <div class="card">
    <div class="grid g2">
      <div><div class="tiny muted">المحل / العنوان</div><b>${esc(c.shop_name || '—')}</b>
        <div class="small">${esc(c.address || '')}</div>
        <div class="small num-ltr">${esc(c.phone || '')}${c.phone2 ? ' / ' + esc(c.phone2) : ''}</div></div>
      <div><div class="tiny muted">كود العميل</div><b>${esc(c.code || c.legacy_code || '—')}</b>
        <div class="tiny muted" style="margin-top:6px">أول تعامل: ${first ? fmtDate(first) : '—'} — آخر حركة: ${last ? fmtDate(last) : '—'}</div></div>
    </div>
  </div>
  <div class="card">
    <div class="grid g3">
      <div><div class="tiny muted">الرصيد الافتتاحي (يدوي)</div><b>${money(c.opening_balance || 0)}</b>
        ${can('customers.edit') ? '<button class="btn sm ghost" id="edit-bal" style="margin-top:6px">تعديل الرصيد</button>' : ''}</div>
      <div><div class="tiny muted">مشتريات الفترة (ملف قديم)</div><b>${money(c.period_purchases || 0)}</b>
        <div class="tiny muted">مش مديونية</div></div>
      <div><div class="tiny muted">الطلبات / التحضير</div><b>${intf((ords || []).length)} / ${intf((preps || []).length)}</b></div>
    </div>
  </div>
  <div class="card" style="display:none">
    <h3>حركة الحساب الكاملة</h3>
    <div class="row no-print" style="margin-bottom:10px">
      <input class="inp" id="cf-from" inputmode="numeric" placeholder="من يوم/شهر/سنة" value="${from ? fmtDate(from) : ''}" style="width:auto">
      <input class="inp" id="cf-to" inputmode="numeric" placeholder="إلى يوم/شهر/سنة" value="${to ? fmtDate(to) : ''}" style="width:auto">
      <button class="btn sm ghost" id="cf-go">عرض</button>
      <button class="btn sm ghost" id="cf-all">الكل</button>
      <button class="btn sm" id="pr2">طباعة</button>
    </div>
    <div class="tbl-wrap"><table class="tbl hist">
      <thead><tr><th style="width:82px">التاريخ</th><th>البيان</th><th class="n" style="width:88px">مدين</th>
        <th class="n" style="width:88px">دائن</th><th class="n" style="width:92px">الرصيد</th><th style="width:110px">الحالة</th></tr></thead>
      <tbody>
      ${rows.map(r => `<tr>
        <td class="tiny">${r.d ? fmtDate(r.d) : '—'}</td>
        <td>${r.link ? `<a href="${r.link}"><b>${esc(r.lbl)}</b></a>` : `<b>${esc(r.lbl)}</b>`}
          <div class="tiny muted">${esc(typeLabel(r.k))}${r.sub ? ' — ' + esc(r.sub) : ''}</div></td>
        <td class="n">${r.dr ? money(r.dr) : ''}</td>
        <td class="n">${r.cr ? money(r.cr) : ''}</td>
        <td class="n"><b>${money(r.bal)}</b></td>
        <td class="tiny">${stPill(r)}</td></tr>`).join('') ||
        '<tr><td colspan="6"><div class="empty">لا حركة على هذا العميل بعد</div></td></tr>'}
      </tbody>
    </table></div>
    <div class="hist-cards">
      ${rows.map(r => `<div class="hist-card">
        <div class="hc-top">
          <span class="hc-date">${r.d ? fmtDate(r.d) : '—'}</span>
          ${r.link ? `<a class="hc-lbl" href="${r.link}">${esc(r.lbl)}</a>` : `<b class="hc-lbl">${esc(r.lbl)}</b>`}
        </div>
        <div class="hc-sub">${esc(typeLabel(r.k))}${r.sub ? ' — ' + esc(r.sub) : ''}</div>
        <div class="hc-money">
          ${r.dr ? `<div><span>مدين</span><b>${money(r.dr)}</b></div>` : ''}
          ${r.cr ? `<div><span>دائن</span><b>${money(r.cr)}</b></div>` : ''}
          <div><span>الرصيد</span><b>${money(r.bal)}</b></div>
        </div>
        ${r.st ? `<div class="hc-st">${stPill(r)}</div>` : ''}
      </div>`).join('') || '<div class="empty">لا حركة على هذا العميل بعد</div>'}
    </div>
    <div class="tiny muted" style="margin-top:8px">${intf(rows.length)} حركة معروضة — الرصيد الحالي
      <b>${money(Math.abs(bal))}</b> ${dir.l}</div>
  </div>
  <div class="card"><div class="row">
    ${can('invoices.create') ? `<a class="btn sm" href="#/invoices/new?cust=${c.id}">فاتورة</a>` : ''}
    ${can('returns.create') ? `<a class="btn sm ghost" href="#/returns/new?cust=${c.id}">مرتجع</a>` : ''}
    ${can('payments.create') ? `<a class="btn sm ghost" href="#/payments/new?cust=${c.id}">تحصيل</a>` : ''}
    ${can('inventory.move') ? `<a class="btn sm ghost" href="#/prepare?cust=${c.id}">تحضير بضاعة</a>` : ''}
    ${can('customers.delete') ? '<button class="btn r sm" id="del">حذف / أرشفة</button>' : ''}
  </div></div>`;

  const ed = document.getElementById('edit');
  if (ed) ed.onclick = () => customerForm(c);
  const eb = document.getElementById('edit-bal');
  if (eb) eb.onclick = () => customerForm(c, 'c-open');
  const go = () => {
    S.app[fKey] = dISO(document.getElementById('cf-from').value);
    S.app[tKey] = dISO(document.getElementById('cf-to').value);
    route();
  };
  document.getElementById('cf-go').onclick = go;
  document.getElementById('cf-all').onclick = () => { S.app[fKey] = ''; S.app[tKey] = ''; route(); };

  const doPrint = () => {
    printDocs([docHTML({
      title: 'ملف عميل — ' + c.name,
      subtitle: (from || to) ? ('من ' + (from ? fmtDate(from) : 'البداية') + ' إلى ' + (to ? fmtDate(to) : 'اليوم'))
        : 'كل الحركة المسجلة',
      meta: ['المحل : ' + esc(c.shop_name || '—') + ' — ت : ' + esc(c.phone || '—'),
        'المبيعات ' + money(c.sales_total) + ' — المرتجع ' + money(c.returns_total),
        'المحصّل ' + money(c.collected_total) + ' — المتبقي ' + money(Math.abs(bal)) + ' ' + dir.l],
      head: ['التاريخ', 'البيان', 'مدين', 'دائن', 'الرصيد', 'الحالة'],
      align: ['d', 'd', 'n', 'n', 'n', ''],
      rows: rows.map(r => [
        r.d ? fmtDate(r.d) : '—',
        '<b>' + esc(r.lbl) + '</b>' + (r.sub ? '<div style="font-size:7.5pt;color:#555">' + esc(r.sub) + '</div>' : ''),
        r.dr ? money(r.dr) : '', r.cr ? money(r.cr) : '', money(r.bal), esc(r.st || '')]),
      foot: ['', 'الرصيد', '', '', money(bal), dir.l],
      note: 'الرصيد الموجب يعني مديونية على العميل، والسالب يعني رصيدًا له عندنا.'
    })]);
  };
  document.getElementById('pr').onclick = doPrint;
  document.getElementById('pr2').onclick = doPrint;

  const dl = document.getElementById('del');
  if (dl) dl.onclick = () => confirmBox('حذف العميل', 'لو عنده فواتير أو دفعات سيتم أرشفته بدل حذفه.', async () => {
    try { const r = await rpc('api_delete_customer', { p_id: id }); ok(r.archived ? 'تم الأرشفة' : 'تم الحذف'); location.hash = '#/customers'; } catch (e) { err(e); }
  }, 'تأكيد');
}
