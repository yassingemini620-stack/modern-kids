/* ===== live search per screen: results as you type, tap a row to open it ===== */
const TA = {};

function taBal(c) {
  const d = balDir(c.balance);
  return `<div class="ta-side"><div class="tiny muted">الرصيد</div><b>${money(Math.abs(Number(c.balance || 0)))}</b>
    <div><span class="pill ${d.c}" style="font-size:11px">${d.l}</span></div></div>`;
}

TA.customers = {
  inputId: 'ta-cust', resId: 'ta-cust-res', listId: 'cust-list',
  fetch: q => customersList(q),
  row: c => `<div class="ta-main"><b>${esc(c.name)}</b>${c.shop_name ? ' — ' + esc(c.shop_name) : ''}
    <div class="tiny muted">${esc(c.phone || '')} ${esc(c.address || '')}</div></div>${taBal(c)}`,
  pick: (c, x) => { x.hide(); location.hash = '#/customers/' + c.id; }
};

function taInvoices(kind) {
  return {
    inputId: 'ta-inv', resId: 'ta-inv-res', listId: 'inv-list',
    fetch: q => sel(`v_invoice_list?select=*&kind=eq.${kind}&order=created_at.desc&limit=15&or=(number.ilike.*${enc(q)}*,customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,customer_phone.ilike.*${enc(q)}*)`),
    row: r => `<div class="ta-main"><b>${esc(r.number)}</b> — ${esc(r.customer_name || '—')}
      <div class="tiny muted">${fmtDate(r.invoice_date)} • ${nf(r.qty_total, 0)} قطعة${r.status === 'void' ? ' • ملغاة' : ''}</div></div>
      <div class="ta-side"><b>${money(r.total)}</b></div>`,
    pick: (r, x) => { x.hide(); location.hash = '#/invoices/' + r.id; }
  };
}

function taVouchers() {
  return {
    inputId: 'ta-vch', resId: 'ta-vch-res', listId: 'vch-list',
    fetch: q => sel(`v_stock_voucher_list?select=*&order=created_at.desc&limit=15&or=(number.ilike.*${enc(q)}*,customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,customer_phone.ilike.*${enc(q)}*)`),
    row: r => `<div class="ta-main"><b>إذن ${esc(r.number)}</b> — ${esc(r.customer_name || '—')}
      <div class="tiny muted">${fmtDate(r.voucher_date)} • ${({ in: 'وارد', out: 'منصرف', return: 'مرتجع' }[r.kind] || '')} • ${nf(r.qty_total, 0)} قطعة</div></div>`,
    pick: (r, x) => { x.hide(); location.hash = '#/vouchers/' + r.id; }
  };
}

TA.payments = {
  inputId: 'ta-pay', resId: 'ta-pay-res', listId: 'pay-list',
  fetch: q => sel(`v_payments_list?select=*&order=created_at.desc&limit=15&or=(customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,phone.ilike.*${enc(q)}*,cheque_no.ilike.*${enc(q)}*)`),
  row: r => `<div class="ta-main"><b>${esc(r.customer_name || '—')}</b>${r.shop_name ? ' — ' + esc(r.shop_name) : ''}
    <div class="tiny muted">${r.method === 'cheque' ? 'شيك ' + esc(r.cheque_no || '') : (r.method === 'cash' ? 'نقدي' : esc(r.method || ''))}
    ${r.due_date ? ' • يستحق ' + fmtDate(r.due_date) : ''}</div></div>
    <div class="ta-side"><b>${money(r.amount)}</b>
    <div class="tiny">${r.status === 'collected' ? 'محصّل' : r.status === 'pending' ? 'معلّق' : r.status === 'bounced' ? 'مرتجع' : 'ملغي'}</div></div>`,
  pick: (r, x) => { x.hide(); if (r.customer_id) location.hash = '#/customers/' + r.customer_id; }
};

TA.orders = {
  inputId: 'ta-ord', resId: 'ta-ord-res', listId: 'ord-list',
  fetch: q => {
    let ors = `customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,phone.ilike.*${enc(q)}*,status.ilike.*${enc(q)}*`;
    if (/^[0-9]+$/.test(q)) ors += `,order_no.eq.${enc(q)}`;
    return sel(`v_orders_list?select=*&order=order_no.desc&limit=15&or=(${ors})`);
  },
  row: r => `<div class="ta-main"><b>طلب ${esc(r.order_no || '')}</b> — ${esc(r.customer_name || '')}
    <div class="tiny muted">${esc(r.status || '')} • ${fmtDate(r.order_date)} • متبقي ${money(r.remaining)}</div></div>
    <div class="ta-side"><b>${money(r.total)}</b></div>`,
  pick: (r, x) => { x.hide(); location.hash = '#/orders/' + r.id; }
};

TA.items = {
  inputId: 'ta-item', resId: 'ta-item-res', listId: 'item-list',
  fetch: q => itemsList(q),
  row: i => `<div class="ta-main"><b>${esc(i.code)}</b> — ${esc(i.name)}${i.colour ? ' — ' + esc(i.colour) : ''}
    <div class="tiny muted">متاح ${nf(i.qty_available, 0)} • جملة ${money(i.wholesale_price)}</div></div>
    <div class="ta-side"><span class="pill ${Number(i.qty_available) > 0 ? 'g' : 'r'}">${nf(i.qty_available, 0)}</span></div>`,
  pick: async (i, x) => {
    x.hide();
    try { const r = await sel('items', 'select=*&id=eq.' + enc(i.id)); if (r[0]) itemForm(r[0]); } catch (e) { err(e); }
  }
};

TA.stock = {
  inputId: 'ta-mv', resId: 'ta-mv-res', listId: 'mv-list',
  fetch: q => sel(`v_stock_moves_list?select=*&order=moved_at.desc&limit=15&or=(item_code.ilike.*${enc(q)}*,item_name.ilike.*${enc(q)}*,colour.ilike.*${enc(q)}*,note.ilike.*${enc(q)}*)`),
  row: m => `<div class="ta-main"><b>${esc(m.item_code || '')}</b> — ${esc(m.item_name || '')}
    <div class="tiny muted">${m.kind === 'in' ? 'وارد' : m.kind === 'out' ? 'منصرف' : m.kind === 'return' ? 'مرتجع' : m.kind === 'defect' ? 'ديفو' : m.kind === 'breakage' ? 'كسر' : m.kind === 'adjust' ? 'تسوية' : esc(m.kind)}
    • ${fmtDate(m.moved_at)}${m.note ? ' • ' + esc(m.note) : ''}</div></div>
    <div class="ta-side"><b>${nf(m.qty, 0)}</b></div>`,
  pick: (m, x) => { x.hide(); S.app._q_inv = m.item_code || ''; return inventoryList(document.getElementById('view')); }
};

TA.staff = {
  inputId: 'ta-staff', resId: 'ta-staff-res', listId: 'staff-list',
  fetch: q => sel(`staff?select=id,name,phone,job_title,is_admin,active&order=name.asc&limit=15&or=(name.ilike.*${enc(q)}*,job_title.ilike.*${enc(q)}*,phone.ilike.*${enc(q)}*)`),
  row: s => `<div class="ta-main"><b>${esc(s.name)}</b> <span class="tiny muted">${esc(s.job_title || '')}</span>
    <div class="tiny muted">${esc(s.phone || '')}${s.is_admin ? ' • مدير' : ''}${s.active ? '' : ' • موقوف'}</div></div>`,
  pick: (s, x) => { x.hide(); location.hash = '#/staff/' + s.id; }
};

TA.prep = {
  inputId: 'ta-prep', resId: 'ta-prep-res', listId: 'preps',
  fetch: q => rpc('api_prepare_list', { p_q: q }),
  row: p => `<div class="ta-main"><b>${esc(p.customer_name || p.note || '—')}</b>
    <div class="tiny muted">${esc(p.codes || '')} • ${nf(p.qty, 0)} قطعة • ${fmtDate(p.at)}</div></div>`,
  pick: (p, x) => { x.hide(); S.app._q_prep = p.customer_name || ''; if (window.__prepDraw) return window.__prepDraw(); }
};
