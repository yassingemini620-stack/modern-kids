/* ===== pages: items, inventory, orders ===== */

/* ---------------- items ---------------- */
PAGES.items = async function (view) {
  const q = S.app._q_items || '';
  const cat = S.app._q_items_cat || '';
  const lim = S.app._items_limit || 0;
  const [rows, counts] = await Promise.all([itemsList(q, cat, lim), rpc('api_item_counts').catch(() => null)]);
  rows.sort((a, b) => natCmp(a.code, b.code));
  const showCost = can('items.cost');
  view.innerHTML = `
  <div class="page-title">الأصناف
    <div class="sp">
      <button class="btn ghost" id="items-exp">تصدير إكسل</button>
      ${can('items.create') ? '<button class="btn" id="add">+ صنف</button>' : ''}
      ${can('inventory.move') ? '<button class="btn ghost" id="voucher">إذن صرف</button>' : ''}
    </div>
  </div>
  <div class="row no-print" style="margin-bottom:10px">
    ${[['', 'الكل'], ['بيبى', 'بيبى'], ['وسط', 'وسط'], ['محير', 'محير']].map(([k, l]) =>
      `<button class="btn sm ${cat === k ? '' : 'ghost'}" data-cat="${k}">${l}${counts ? ' (' + intf(k ? counts[l] || 0 : counts.all) + ')' : ''}</button>`).join('')}
  </div>
  ${taHTML('ta-item', 'ta-item-res', 'ابحث بكود الصنف أو اسمه أو اللون', q)}
  ${counts ? `<div class="tiny muted" style="margin-bottom:6px">معروض ${intf(rows.length)} من ${intf(cat ? counts[cat] || 0 : counts.all)} صنف</div>` : ''}
  ${rows.length ? `<div id="item-list"><div class="card only-desktop" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>الكود</th><th>الصنف</th><th class="hide-sm">اللون</th><th class="n">المخزون</th>${showCost ? '<th class="n hide-sm">التكلفة</th>' : ''}<th class="n">سعر الجملة</th><th></th></tr>
    ${rows.map(i => `<tr>
      <td class="tiny mono"><b>${esc(i.code)}</b>${i.base_code ? `<div class="tiny muted">${esc(i.base_code)}</div>` : ''}</td>
      <td>${esc(i.name)}<div class="tiny muted">${esc(i.category || '')}${i.colour ? ' — ' + esc(i.colour) : ''}</div></td>
      <td class="tiny hide-sm">${esc(i.colour || '—')}</td>
      <td class="n"><b>${nf(i.stock_qty, 0)}</b>
        <div class="tiny muted">${i.min_qty && i.stock_qty <= i.min_qty ? '<span class="pill r">تحت الحد</span>' : ''}</div></td>
      ${showCost ? `<td class="n hide-sm">${money(i.cost_price)}</td>` : ''}
      <td class="n">${money(i.wholesale_price)}${i.pack_label ? `<div class="tiny muted">ثري ${esc(i.pack_label)}</div>` : ''}</td>
      <td class="row" style="gap:4px">${can('items.edit') ? `<button class="btn sm ghost" data-edit="${i.id}" style="white-space:nowrap">✎<span class="hide-sm"> تعديل</span></button>` : ''}
        ${can('inventory.move') ? `<button class="btn sm line" data-move="${i.id}" style="white-space:nowrap">⇄<span class="hide-sm"> حركة</span></button>` : ''}</td>
    </tr>`).join('')}
  </table></div></div>
  <div class="only-phone">${rows.map(i => `<div class="icard">
    <div class="icard-top">
      <div><b class="mono" style="font-size:15px">${esc(i.code)}</b>${i.base_code ? `<span class="tiny muted"> ${esc(i.base_code)}</span>` : ''}</div>
      <div>${i.colour ? `<span class="pill b">${esc(i.colour)}</span>` : '<span class="tiny muted">بدون لون</span>'}</div>
    </div>
    <div class="icard-name">${esc(i.name)}</div>
    <div class="icard-foot">
      <div class="tiny muted">${esc(i.category || '')}</div>
      <div class="icard-nums">
        <span><span class="tiny muted">مخزون</span> <b>${nf(i.stock_qty, 0)}</b></span>
        <span><span class="tiny muted">جملة</span> <b>${money(i.wholesale_price)}</b></span>
        ${i.pack_label ? `<span class="tiny muted">ثري ${esc(i.pack_label)}</span>` : ''}
      </div>
    </div>
    ${i.min_qty && i.stock_qty <= i.min_qty ? '<div style="margin-top:4px"><span class="pill r">تحت الحد</span></div>' : ''}
    <div class="row" style="gap:6px;margin-top:8px">
      ${can('items.edit') ? `<button class="btn sm ghost" data-edit="${i.id}">تعديل</button>` : ''}
      ${can('inventory.move') ? `<button class="btn sm line" data-move="${i.id}">حركة</button>` : ''}
    </div>
  </div>`).join('')}</div>
  ${(counts ? (cat ? counts[cat] || 0 : counts.all) : 0) > rows.length ? `<button class="btn ghost wide" id="items-more" style="margin-top:8px">عرض المزيد (${intf((cat ? counts[cat] || 0 : counts.all) - rows.length)} كمان)</button>` : ''}</div>` : `
  <div class="card" style="text-align:center;padding:34px 18px">
    <div style="font-size:38px">📦</div>
    <h3 style="justify-content:center;margin-top:8px">مكان الأصناف جاهز</h3>
    <p class="muted small" style="max-width:420px;margin:8px auto">
      كل صنف له كود، تصميم، لون، ومقاس — والكود يقبل صيغة <b>1000</b> و <b>1000/1</b>،
      فاللون يبقى نسخة من نفس التصميم. الأصناف فاضية لحد ما تبعتلي قايمتها.</p>
    ${can('items.create') ? '<button class="btn" id="add2">إضافة صنف</button>' : ''}
  </div>`}`;
  bindTA(Object.assign({}, TA.items));
  view.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => {
    S.app._q_items_cat = b.dataset.cat; S.app._items_limit = 0; route();
  });
  const moreBtn = document.getElementById('items-more');
  if (moreBtn) moreBtn.onclick = () => { S.app._items_limit = (S.app._items_limit || 300) + 300; route(); };
  const addBtn = document.getElementById('add') || document.getElementById('add2');
  if (addBtn) addBtn.onclick = () => itemForm(null);
  const vb = document.getElementById('voucher');
  if (vb) vb.onclick = () => location.hash = '#/inventory/new';
  const ie = document.getElementById('items-exp');
  if (ie) ie.onclick = itemsStockExport;
  view.querySelectorAll('[data-edit]').forEach(b => b.onclick = async () => {
    const r = await sel('v_item_stock', 'select=*&id=eq.' + enc(b.dataset.edit));
    itemForm(r[0]);
  });
  view.querySelectorAll('[data-move]').forEach(b => b.onclick = async () => {
    const r = await sel('items', 'select=*&id=eq.' + enc(b.dataset.move));
    moveForm(r[0]);
  });
};

/* items that carry a balance, with the stock split by division, as a real .xlsx */
async function itemsStockExport() {
  try {
    const rows = await selAll('v_item_stock?select=*&order=code.asc');
    const withBal = (rows || []);   /* every item, zero balances included */
    const aoa = withBal.map(r => {
      const nm = String(r.name || '');
      const sl = nm.lastIndexOf('/');
      const colour = r.colour || (sl >= 0 ? nm.slice(sl + 1).trim() : '');
      const defect = Number(r.qty_defect || 0);
      const broken = Number(r.qty_broken || 0);
      const total = Number(r.stock_qty || 0);
      return [String(r.code || ''), nm, colour, total - defect - broken, defect, broken, total];
    });
    xlSave('الأصناف', 'الأصناف', ['الكود', 'الصنف', 'اللون', 'سري', 'ديفو', 'كسر', 'الإجمالي'], aoa, [16, 52, 20, 10, 10, 10, 12]);
    ok('تم تصدير ' + intf(aoa.length) + ' صنف');
  } catch (e) { err('التصدير فشل: ' + (e && e.message ? e.message : e)); }
}

/* the balance the page shows for سري: total minus the defect and broken parts */
function qGood(it) {
  return Number(it.stock_qty || 0) - Number(it.qty_defect || 0) - Number(it.qty_broken || 0);
}

function itemForm(item) {
  const it = item || {};
  const showCost = can('items.cost');
  openModal(`
    <h3>${item ? 'تعديل صنف' : 'صنف جديد'}</h3>
    <div class="grid g2">
      <div class="field"><label>الكود *</label><input class="inp" id="i-code" value="${esc(it.code || '')}" placeholder="1000/1"></div>
      <div class="field"><label>كود التصميم الأساسي</label><input class="inp" id="i-base" value="${esc(it.base_code || '')}" placeholder="1000"></div>
    </div>
    <div class="field"><label>الاسم / الوصف *</label><input class="inp" id="i-name" value="${esc(it.name || '')}" placeholder="جاكت وتربروف وسط أولادي"></div>
    <div class="grid g4">
      <div class="field"><label>اللون</label><input class="inp" id="i-colour" value="${esc(it.colour || '')}"></div>
      <div class="field"><label>المقاس</label><input class="inp" id="i-size" value="${esc(it.size || '')}"></div>
      <div class="field"><label>التصنيف</label><select class="inp" id="i-cat">
        ${['بيبى', 'وسط', 'محير'].map(c => `<option value="${c}" ${it.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        <option value="" ${!['بيبى', 'وسط', 'محير'].includes(it.category || '') ? 'selected' : ''}>بدون تصنيف</option></select></div>

      <div class="field"><label>التقسيم</label><select class="inp" id="i-grade">
        ${['سري', 'ديفو', 'كسر'].map(g => `<option ${it.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
    </div>
    <div class="grid g3">
      ${showCost ? `<div class="field"><label>سعر التكلفة</label><input class="inp" id="i-cost" inputmode="decimal" value="${it.cost_price || 0}"></div>` : ''}
      <div class="field"><label>سعر الجملة</label><input class="inp" id="i-whole" inputmode="decimal" value="${it.wholesale_price || 0}"></div>
      <div class="field"><label>سعر القطاعي</label><input class="inp" id="i-retail" inputmode="decimal" value="${it.retail_price || ''}"></div>
    </div>
    <div class="grid g3">
      <div class="field"><label>الثري (السعر/العدد)</label><input class="inp" id="i-packlabel" value="${esc(it.pack_label || '')}" placeholder="385/5"></div>
      <div class="field"><label>قطع الثري</label><input class="inp" id="i-packqty" inputmode="decimal" value="${it.pack_qty || ''}"></div>
      <div class="field"><label>سعر الثري</label><input class="inp" id="i-packprice" inputmode="decimal" value="${it.pack_price || ''}"></div>
    </div>
    <div class="grid g3">
      <div class="field"><label>حد التنبيه</label><input class="inp" id="i-min" inputmode="decimal" value="${it.min_qty || 0}"></div>
      <div class="field"><label>الباركود</label><input class="inp" id="i-bar" value="${esc(it.barcode || '')}"></div>
    </div>
    ${item ? '' : `<div class="field"><label>رصيد افتتاحي (اختياري)</label><input class="inp" id="i-qty" inputmode="decimal" value="0"></div>`}
    ${item && can('inventory.move') ? `<div style="border:1px solid var(--line);border-radius:10px;padding:10px;margin:8px 0">
      <div class="tiny muted" style="margin-bottom:6px">رصيد المخزون — عدّله هنا لو الجرد اتغير، من غير ما تعمل حركة</div>
      <div class="grid g3">
        <div class="field"><label>سري</label><input class="inp" id="i-qgood" inputmode="decimal" value="${qGood(it)}"></div>
        <div class="field"><label>ديفو</label><input class="inp" id="i-qdef" inputmode="decimal" value="${Number(it.qty_defect || 0)}"></div>
        <div class="field"><label>كسر</label><input class="inp" id="i-qbrk" inputmode="decimal" value="${Number(it.qty_broken || 0)}"></div>
      </div>
      <div class="tiny" style="margin-top:6px">الإجمالي: <b id="i-qtotal">${nf(Number(it.stock_qty || 0), 0)}</b> — أي فرق بيتسجل «تسوية» في حركة الصنف بتاريخ النهارده.</div>
    </div>` : ''}
    <div class="foot"><button class="btn ghost" id="f-cancel">إلغاء</button><button class="btn" id="f-save">حفظ</button></div>`, {
    onMount(box) {
      box.querySelector('#f-cancel').onclick = closeModal;
      const qg = box.querySelector('#i-qgood'), qd = box.querySelector('#i-qdef'), qb = box.querySelector('#i-qbrk');
      if (qg) {
        const tot = () => Number(qg.value || 0) + Number(qd.value || 0) + Number(qb.value || 0);
        const paint = () => { const el = box.querySelector('#i-qtotal'); if (el) el.textContent = nf(tot(), 0); };
        [qg, qd, qb].forEach(el => el.addEventListener('input', paint));
      }
      box.querySelector('#f-save').onclick = async () => {
        const code = box.querySelector('#i-code').value.trim();
        const name = box.querySelector('#i-name').value.trim();
        if (!code || !name) { bad('الكود والاسم مطلوبان'); return; }
        const p = {
          id: it.id || '', code, base_code: box.querySelector('#i-base').value.trim() || (code.split('/')[0]),
          name, colour: box.querySelector('#i-colour').value.trim(), size: box.querySelector('#i-size').value.trim(),
          grade: box.querySelector('#i-grade').value,
          cost_price: Number((box.querySelector('#i-cost') || {}).value || 0),
          wholesale_price: Number(box.querySelector('#i-whole').value || 0),
          retail_price: box.querySelector('#i-retail').value || '',
          min_qty: Number(box.querySelector('#i-min').value || 0),
          category: box.querySelector('#i-cat').value.trim(), barcode: box.querySelector('#i-bar').value.trim(),
          stock_qty: Number((box.querySelector('#i-qty') || {}).value || 0),
          pack_label: box.querySelector('#i-packlabel').value.trim(),
          pack_qty: box.querySelector('#i-packqty').value || '',
          pack_price: box.querySelector('#i-packprice').value || ''
        };
        try {
          await rpc('api_save_item', { p });
          let changed = false;
          if (qg && item) {
            const g0 = qGood(it), d0 = Number(it.qty_defect || 0), b0 = Number(it.qty_broken || 0);
            const g1 = Number(qg.value || 0), d1 = Number(qd.value || 0), b1 = Number(qb.value || 0);
            if (g1 < 0 || d1 < 0 || b1 < 0) { bad('الرصيد ما ينفعش يكون بالسالب'); return; }
            if (g1 !== g0 || d1 !== d0 || b1 !== b0) {
              const rr = await rpc('api_item_stock_set', { p_item: it.id, p_good: g1, p_defect: d1, p_broken: b1 });
              if (!rr || !rr.ok) { err('اتحفظ الصنف لكن تعديل الرصيد فشل'); return; }
              changed = true;
            }
          }
          closeModal(); ok(changed ? 'تم الحفظ وتعديل الرصيد (متسجل تسوية)' : 'تم الحفظ'); route();
        } catch (e) { err(e); }
      };
    }
  });
}

function moveForm(item) {
  openModal(`
    <h3>حركة مخزن — ${esc(item.code)} ${esc(item.name)}</h3>
    <div class="tiny muted" style="margin-bottom:10px">المخزون الحالي: <b>${nf(item.stock_qty, 0)}</b></div>
    <div class="grid g2">
      <div class="field"><label>نوع الحركة</label><select class="inp" id="m-kind">
        <option value="in">وارد (شراء)</option><option value="out">منصرف (بيع)</option>
        <option value="return">مرتجع للعميل</option><option value="defect">ديفو</option>
        <option value="breakage">كسر</option><option value="adjust">تسوية</option>
        <option value="transfer">نقل بين الأقسام</option></select></div>
      <div class="field"><label>الكمية</label><input class="inp" id="m-qty" inputmode="decimal" value="1"></div>
    </div>
    <div class="grid g2">
      <div class="field"><label>التقسيم</label><select class="inp" id="m-grade">
        ${['سري', 'ديفو', 'كسر'].map(g => `<option ${item.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
      <div class="field" id="m-to-wrap" style="display:none"><label>إلى تقسيم</label><select class="inp" id="m-to">
        ${['سري', 'ديفو', 'كسر'].map(g => `<option>${g}</option>`).join('')}</select></div>
      <div class="field"><label>التاريخ</label><input type="text" class="inp" id="m-date" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${fmtDate(todayISO())}"></div>
    </div>
    <div class="field"><label>ملاحظات</label><input class="inp" id="m-note"></div>
    <div class="foot"><button class="btn ghost" id="f-cancel">إلغاء</button><button class="btn" id="f-save">حفظ الحركة</button></div>`, {
    onMount(box) {
      box.querySelector('#f-cancel').onclick = closeModal;
      const kindSel = box.querySelector('#m-kind');
      const syncTo = () => { box.querySelector('#m-to-wrap').style.display = kindSel.value === 'transfer' ? '' : 'none'; };
      kindSel.onchange = syncTo; syncTo();
      box.querySelector('#f-save').onclick = async () => {
        const kind = box.querySelector('#m-kind').value;
        const toSel = box.querySelector('#m-to');
        if (kind === 'transfer') {
          const from = box.querySelector('#m-grade').value, to = toSel.value;
          const q = Math.abs(Number(box.querySelector('#m-qty').value || 0));
          if (from === to) { bad('اختار تقسيمين مختلفين'); return; }
          if (!q) { bad('اكتب الكمية'); return; }
          try {
            await rpc('api_stock_transfer', { p_item: item.id, p_from: from, p_to: to, p_qty: q, p_note: box.querySelector('#m-note').value || null });
            closeModal(); ok('تم نقل ' + q + ' من ' + from + ' إلى ' + to); route();
          } catch (e) { err(e); }
          return;
        }
        let qty = Number(box.querySelector('#m-qty').value || 0);
        if (kind === 'adjust') { /* signed */ } else qty = Math.abs(qty);
        if (!qty) { bad('اكتب الكمية'); return; }
        try {
          await rpc('api_stock_move', {
            p: {
              item_id: item.id, kind, qty, grade: box.querySelector('#m-grade').value,
              note: box.querySelector('#m-note').value,
              moved_at: (dISO(box.querySelector('#m-date').value) || todayISO()) + 'T' + new Date().toTimeString().slice(0, 8)
            }
          });
          closeModal(); ok('تم تسجيل الحركة'); route();
        } catch (e) { err(e); }
      };
    }
  });
}

/* ---------------- inventory ---------------- */
PAGES.inventory = (view, id) => (id === 'new' ? stockVoucher(view) : inventoryList(view));

/* camera QR scan — reads the same payload the printed labels carry (the item code) */
function qrScanModal(onCode) {
  openModal(`<h3>مسح كود الصنف</h3>
    <div class="tiny muted" style="margin-bottom:8px">وجّه كاميرا الموبايل على ملصق الـQR — نفس الملصق اللي بنطبعه، والكود مكتوب تحته.</div>
    <video id="sc-v" playsinline muted style="width:100%;border-radius:10px;background:#000;max-height:58vh"></video>
    <div id="sc-msg" class="tiny muted" style="margin-top:8px">بفتح الكاميرا…</div>
    <div class="foot"><button class="btn ghost" id="sc-x">إلغاء</button></div>`, {
    onMount(box) {
      const v = box.querySelector('#sc-v');
      const msg = box.querySelector('#sc-msg');
      let stream = null, stopped = false;
      const stop = () => {
        stopped = true;
        try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch (e) { }
      };
      box.querySelector('#sc-x').onclick = () => { stop(); closeModal(); };
      const finish = code => { stop(); closeModal(); onCode(code); };
      (async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        } catch (e) {
          msg.textContent = 'مش قادر أفتح الكاميرا — اسمح بالوصول للكاميرا من إعدادات المتصفح، أو اكتب الكود.';
          return;
        }
        v.srcObject = stream;
        try { await v.play(); } catch (e) { }
        msg.textContent = 'وجّه الكاميرا على الملصق…';
        let detector = null;
        if ('BarcodeDetector' in window) { try { detector = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; } }
        const cv = document.createElement('canvas');
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        const tick = async () => {
          if (stopped) return;
          let val = null;
          if (v.readyState >= 2) {
            if (detector) { try { const c = await detector.detect(v); if (c && c.length) val = c[0].rawValue; } catch (e) { } }
            if (!val && typeof jsQR === 'function' && v.videoWidth) {
              cv.width = v.videoWidth; cv.height = v.videoHeight;
              ctx.drawImage(v, 0, 0, cv.width, cv.height);
              try {
                const img = ctx.getImageData(0, 0, cv.width, cv.height);
                const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
                if (r && r.data) val = r.data;
              } catch (e) { }
            }
          }
          if (val) { finish(String(val).trim()); return; }
          setTimeout(tick, 300);
        };
        tick();
      })();
    }
  });
}

/* one row per movement; edit/delete only for staff who may move stock */
function moveRowsHtml(rows, labels, cls) {
  const may = can('inventory.move');
  const list = rows || [];
  if (!list.length) return '<tr><td colspan="' + (may ? 7 : 6) + '"><div class="empty">لا حركات بعد</div></td></tr>';
  return list.map(function (r) {
    const kindTxt = r.ref_type === 'transfer' ? 'نقل تقسيم' : (labels[r.kind] || r.kind);
    const pillCls = r.ref_type === 'transfer' ? 'b' : (cls[r.kind] || 'm');
    const act = may
      ? '<td class="row" style="gap:4px;white-space:nowrap">' +
        '<button class="btn sm ghost" data-mvedit="' + r.id + '">تعديل</button>' +
        '<button class="btn sm ghost" data-mvdel="' + r.id + '" style="color:#c0392b">حذف</button></td>'
      : '';
    return '<tr>' +
      '<td class="tiny">' + fmtDate(r.moved_at) + '</td>' +
      '<td>' + esc(r.item_name || '—') + '<div class="tiny muted">' + esc(r.item_code || '') + ' ' + esc(r.colour || '') + '</div></td>' +
      '<td><span class="pill ' + pillCls + '">' + kindTxt + '</span></td>' +
      '<td class="tiny">' + (r.ref_type === 'transfer' ? esc((r.from_grade || '') + ' ← ' + (r.to_grade || '')) : esc(r.grade || '—')) + '</td>' +
      '<td class="n">' + nf(r.qty, 0) + '</td>' +
      '<td class="tiny muted">' + esc(r.note || '') +
        (r.voucher_id ? ' <a href="#/vouchers/' + r.voucher_id + '">إذن ' + esc(r.voucher_no || '') + '</a>' : '') + '</td>' +
      act + '</tr>';
  }).join('');
}

async function inventoryList(view) {
  const f = S.app._invFilter || '';
  const g = S.app._invGrade || '';
  const q = S.app._q_inv || '';
  let path = 'v_stock_moves_list?select=*&order=moved_at.desc';
  if (f) path += '&kind=eq.' + f;
  if (g) path += '&grade=eq.' + enc(g);
  if (q) path += `&or=(item_code.ilike.*${enc(q)}*,item_name.ilike.*${enc(q)}*,colour.ilike.*${enc(q)}*,note.ilike.*${enc(q)}*,customer_name.ilike.*${enc(q)}*)`;
  const rows = q ? await sel(path + '&limit=50') : await selAll(path);
  const labels = { in: 'وارد', out: 'منصرف', return: 'مرتجع', defect: 'ديفو', breakage: 'كسر', adjust: 'تسوية' };
  const cls = { in: 'g', out: 'b', return: 'o', defect: 'r', breakage: 'r', adjust: 'm' };
  const KL0 = { in: 'وارد', out: 'منصرف', return: 'مرتجع' };
  const openKind = KL0[f] ? f : '';
  view.innerHTML = `
  <div class="page-title">المخزن
    <div class="sp">${can('inventory.move') ? `<a class="btn" href="#/inventory/new" id="v-open" data-k="${openKind}">+ ${openKind ? 'إذن ' + KL0[openKind] : 'حركة مخزن'}</a>` : ''}</div>
  </div>
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-mv">طباعة الحركة</button></div>
  ${taHTML('ta-mv', 'ta-mv-res', 'ابحث بكود الصنف أو اسمه أو الملاحظة', q)}
  <div class="row" style="margin-bottom:6px">
    <span class="tiny muted" style="align-self:center;min-width:46px">الحركة</span>
    <button class="btn sm ${!f ? '' : 'ghost'}" data-f="">الكل</button>
    ${['in', 'out', 'return', 'adjust'].map(k => `<button class="btn sm ${f === k ? '' : 'ghost'}" data-f="${k}">${labels[k]}</button>`).join('')}
  </div>
  <div class="row" style="margin-bottom:10px">
    <span class="tiny muted" style="align-self:center;min-width:46px">النوع</span>
    <button class="btn sm ${!g ? '' : 'ghost'}" data-g="">الكل</button>
    ${['سري', 'ديفو', 'كسر'].map(x => `<button class="btn sm ${g === x ? '' : 'ghost'}" data-g="${x}">${x}</button>`).join('')}
  </div>
  <div id="mv-list"><div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>التاريخ</th><th>الصنف</th><th class="n">الحركة</th><th>النوع</th><th class="n">الكمية</th><th>ملاحظات</th>${can('inventory.move') ? '<th></th>' : ''}</tr>
    ${moveRowsHtml(rows, labels, cls)}
  </table></div></div></div>`;
  bindTA(Object.assign({}, TA.stock));
  const vOpen = document.getElementById('v-open');
  if (vOpen) vOpen.onclick = () => { S.app._v_kind = vOpen.dataset.k || ''; };
  const pm = document.getElementById('pr-mv');
  if (pm) pm.onclick = () => printDocs([docHTML({
    title: 'حركة المخزن' + (f ? ' — ' + (labels[f] || '') : ''),
    subtitle: 'تاريخ الطباعة ' + fmtDate(todayISO()),
    head: ['التاريخ', 'الكود', 'الصنف', 'الحركة', 'الكمية'],
    align: ['', '', 'd', '', 'n'],
    rows: (rows || []).map(r => [fmtDate(r.moved_at), esc(r.item_code || ''), esc(r.item_name || ''),
      r.ref_type === 'transfer' ? 'نقل تقسيم' : (labels[r.kind] || r.kind), nf(r.qty, 0)])
  })]);
  view.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.app._invFilter = b.dataset.f; route(); });
  view.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { S.app._invGrade = b.dataset.g; route(); });
  const byId = {};
  (rows || []).forEach(r => byId[r.id] = r);
  view.querySelectorAll('[data-mvedit]').forEach(b => b.onclick = () => stockMoveEdit(byId[b.dataset.mvedit]));
  view.querySelectorAll('[data-mvdel]').forEach(b => b.onclick = () => stockMoveDelete(byId[b.dataset.mvdel], labels));
}

/* edit or delete one movement, with the item's balance recomputed from its movements afterwards */
async function stockMoveDelete(r, labels) {
  if (!r) return;
  const typeName = r.ref_type === 'transfer' ? 'نقل تقسيم' : ((labels && labels[r.kind]) || r.kind);
  const n = Math.abs(Number(r.qty || 0));
  const qty = nf(n, 0);
  const pieces = (n >= 3 && n <= 10) ? 'قطع' : 'قطعة';
  const item = (r.item_code || '') + ' ' + (r.item_name || '');
  const up = Number(r.qty) >= 0 ? 'يزيد' : 'يقل';
  let tail = '';
  /* name the document it belongs to, and say what deleting it costs */
  try {
    if (r.ref_type === 'invoice') {
      const inv = r.ref_id ? (await sel('invoices', 'select=number,kind&id=eq.' + enc(r.ref_id)))[0] : null;
      const isReturn = !!(inv && inv.kind === 'return');
      const num = inv && inv.number ? ' رقم ' + inv.number : '';
      tail = isReturn
        ? ' — الحركة دي متسجلة على مرتجع' + num + '. لو حذفتها، المرتجع هيفضل زي ما هو وبيقول إن البضاعة رجعت، لكن المخزون هيتعدل بـ ' + qty + ' ' + pieces + '.'
        : ' — الحركة دي متسجلة على فاتورة' + num + '. لو حذفتها، الفاتورة هتفضل زي ما هي وبتقول إن البضاعة اتباعت، لكن المخزون هيرجع ' + up + ' ' + qty + ' ' + pieces + '.';
    } else if (r.ref_type === 'order') {
      const ord = r.ref_id ? (await sel('orders', 'select=order_no&id=eq.' + enc(r.ref_id)))[0] : null;
      const num = ord && ord.order_no ? ' رقم ' + ord.order_no : '';
      tail = ' — الحركة دي متسجلة على طلب' + num + '. الطلب هيفضل زي ما هو، والمخزون بس هو اللي هيتعدل بـ ' + qty + ' ' + pieces + '.';
    } else if (r.ref_type === 'voucher') {
      tail = ' — الحركة دي متسجلة على إذن مطبوع. الإذن الورق مش هيتغير، والمخزون هيتعدل بـ ' + qty + ' ' + pieces + '.';
    } else if (r.ref_type === 'opening') {
      tail = ' — دي حركة رصيد افتتاحي للصنف. لو حذفتها المخزون هينقص ' + qty + ' ' + pieces + ' من غير أي مستند يفسر الفرق.';
    }
  } catch (e) { tail = ''; }
  confirmBox('حذف حركة مخزن',
    'هتحذف حركة «' + typeName + '» بمقدار ' + qty + ' للصنف ' + item + '.' + tail +
    ' رصيد الصنف هيتحسب من جديد بعد الحذف.',
    async () => {
      try {
        const res = await rpc('api_stock_move_delete', { p_id: r.id });
        if (!res || !res.ok) { err('الحذف فشل'); return; }
        ok('تم الحذف — الرصيد بقى ' + nf(res.stock, 0)); route();
      } catch (e) { err(e); }
    }, 'احذف');
}

function stockMoveEdit(r) {
  if (!r) return;
  const isTransfer = r.ref_type === 'transfer';
  const kinds = [['in', 'وارد'], ['out', 'منصرف'], ['return', 'مرتجع'], ['defect', 'ديفو'], ['breakage', 'كسر'], ['adjust', 'تسوية']];
  openModal(`
    <h3>تعديل حركة ${r.ref_type === 'transfer' ? 'نقل تقسيم' : ({ in: 'وارد', out: 'منصرف', return: 'مرتجع', defect: 'ديفو', breakage: 'كسر', adjust: 'تسوية' }[r.kind] || '')} — ${esc(r.item_code || '')} ${esc(r.item_name || '')}</h3>
    <div class="tiny muted" style="margin-bottom:8px">${isTransfer ? 'حركة نقل بين تقسيمين' : 'تعديل الحركة نفسها، مش عكسها وحركة جديدة'}</div>
    ${isTransfer ? '' : `<div class="grid g2">
      <div class="field"><label>نوع الحركة</label><select class="inp" id="m-kind">
        ${kinds.map(([k, l]) => `<option value="${k}" ${r.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>النوع</label><select class="inp" id="m-grade">
        ${['سري', 'ديفو', 'كسر'].map(g => `<option ${r.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
    </div>`}
    <div class="grid g2">
      <div class="field"><label>الكمية</label><input class="inp" id="m-qty" inputmode="decimal" value="${Number(r.qty || 0)}"></div>
      <div class="field"><label>التاريخ</label><input class="inp" id="m-date" inputmode="numeric" value="${fmtDate(r.moved_at)}"></div>
    </div>
    <div class="field"><label>ملاحظات</label><input class="inp" id="m-note" value="${esc(r.note || '')}"></div>
    <div class="foot"><button class="btn ghost" id="f-cancel">إلغاء</button><button class="btn" id="f-save">حفظ التعديل</button></div>`, {
    onMount(box) {
      box.querySelector('#f-cancel').onclick = closeModal;
      box.querySelector('#f-save').onclick = async () => {
        const qty = Number(box.querySelector('#m-qty').value || 0);
        if (!qty) { bad('اكتب الكمية'); return; }
        const d = dISO(box.querySelector('#m-date').value);
        if (!d) { bad('التاريخ بصيغة يوم/شهر/سنة'); return; }
        const p = { id: r.id, qty, note: box.querySelector('#m-note').value.trim(), moved_at: d + 'T12:00:00' };
        const k = box.querySelector('#m-kind'), g = box.querySelector('#m-grade');
        if (k) p.kind = k.value;
        if (g) p.grade = g.value;
        try {
          const res = await rpc('api_stock_move_save', { p });
          if (!res || !res.ok) { err('التعديل فشل'); return; }
          closeModal(); ok('تم التعديل — الرصيد بقى ' + nf(res.stock, 0)); route();
        } catch (e) { err(e); }
      };
    }
  });
}

async function stockVoucher(view) {
  if (!can('inventory.move')) { view.innerHTML = '<div class="empty">لا تملك صلاحية</div>'; return; }
  const items = await itemsList('');
  view.innerHTML = `
  <div class="page-title" id="v-title">إذن منصرف
    <div class="sp"><a class="btn ghost" href="#/inventory">رجوع</a></div>
  </div>
  <div class="card">
    <div class="grid g3">
      <div class="field"><label>نوع الحركة</label><select class="inp" id="v-kind">
        ${[['out', 'منصرف'], ['in', 'وارد'], ['return', 'مرتجع']].map(([k, l]) =>
          `<option value="${k}" ${(S.app._v_kind || 'out') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>النوع</label><select class="inp" id="v-grade">
        ${['سري', 'ديفو', 'كسر'].map(x => `<option ${(S.app._v_grade || 'سري') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="field"><label>التاريخ</label><input type="text" class="inp" id="v-date" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${fmtDate(todayISO())}"></div>
    </div>
    ${customerPickerHTML('vck', 'الجهة / العميل')}
    <div id="v-disc-wrap" class="grid g2" style="display:none">
      <div class="field"><label>خصم %</label><input class="inp" id="v-discpct" inputmode="decimal" value="0"></div>
      <div class="field"><label>خصم مبلغ</label><input class="inp" id="v-disc" inputmode="decimal" value="0"></div>
    </div>
    <div class="field"><label>ملاحظات (تظهر على الإذن)</label><input class="inp" id="v-note" value="${esc(S.app._v_note || '')}"></div>
    <div class="tbl-wrap"><table class="lines" id="vl"><thead>
      <tr><th style="width:22%">الكود</th><th>الصنف</th><th style="width:11%" class="n">الكمية</th><th style="width:15%" class="n">السعر</th><th style="width:13%">النوع</th><th style="width:34px"></th></tr>
    </thead><tbody></tbody></table></div>
    <div class="row" style="gap:8px;margin-top:8px">
      <button class="btn ghost sm" id="v-add">+ سطر</button>
      <button class="btn sm" id="v-scan">📷 مسح الكود بالكاميرا</button>
      <span class="tiny muted" id="v-total" style="align-self:center"></span>
    </div>
    <button class="btn wide" id="v-save" style="margin-top:12px">حفظ وطباعة إذن منصرف</button>
  </div>`;
  const KL = { in: 'وارد', out: 'منصرف', return: 'مرتجع' };
  const kindSel = document.getElementById('v-kind');
  const syncKind = () => {
    const lab = KL[kindSel.value] || 'حركة';
    const t = document.getElementById('v-title');
    if (t) t.textContent = kindSel.value === 'out' ? 'إذن صرف — فاتورة' : 'إذن ' + lab;
    const b = document.getElementById('v-save');
    if (b) b.textContent = kindSel.value === 'out' ? 'حفظ وطباعة فاتورة' : 'حفظ وطباعة إذن ' + lab;
    const dw = document.getElementById('v-disc-wrap');
    if (dw) dw.style.display = kindSel.value === 'out' ? '' : 'none';
    if (typeof paintTotal === 'function') paintTotal();
  };
  kindSel.onchange = syncKind;
  const gradeSel = document.getElementById('v-grade');
  const lines = [{ code: '', name: '', qty: 1, price: '', grade: gradeSel ? gradeSel.value : 'سري' }];
  const tb = view.querySelector('#vl tbody');
  if (gradeSel) gradeSel.onchange = () => {
    S.app._v_grade = gradeSel.value;
    lines.forEach(l => { l.grade = gradeSel.value; });
    draw();
  };
  const map = {}; items.forEach(i => map[i.code] = i);
  const draw = () => {
    tb.innerHTML = lines.map((l, i) => `<tr data-i="${i}">
      <td class="n"><input data-f="code" value="${esc(l.code)}" list="vitems"></td>
      <td><input data-f="name" value="${esc(l.name)}"></td>
      <td class="n"><input data-f="qty" inputmode="decimal" value="${l.qty}"></td>
      <td class="n"><input data-f="price" inputmode="decimal" value="${l.price == null ? '' : l.price}" placeholder="السعر"></td>
      <td><select data-f="grade">${['سري', 'ديفو', 'كسر'].map(g => `<option ${l.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></td>
      <td><button class="del" data-del="${i}">×</button></td></tr>`).join('') +
      `<tr><td colspan="6"><datalist id="vitems">${items.map(x => `<option value="${esc(x.code)}">${esc(x.name)}</option>`).join('')}</datalist></td></tr>`;
    paintTotal();
  };
  function vSub() {
    return Math.round(lines.reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.price) || 0), 0) * 100) / 100;
  }
  function vDisc() {
    const sub = vSub();
    let d = Number((document.getElementById('v-disc') || {}).value || 0);
    if (!(d > 0)) d = 0;
    if (d > sub) d = sub;
    return Math.round(d * 100) / 100;
  }
  function vTotal() { return Math.round((vSub() - vDisc()) * 100) / 100; }
  function paintTotal() {
    const el = document.getElementById('v-total'); if (!el) return;
    const kind = (document.getElementById('v-kind') || {}).value;
    if (kind !== 'out') { el.textContent = ''; return; }
    const sub = vSub(), d = vDisc(), t = vTotal();
    el.textContent = d > 0
      ? 'قبل الخصم ' + money(sub) + ' — الخصم ' + money(d) + ' — الإجمالي ' + money(t)
      : 'إجمالي الفاتورة: ' + money(t);
  }
  function syncDisc(from) {
    const sub = vSub();
    const pctEl = document.getElementById('v-discpct'), amtEl = document.getElementById('v-disc');
    if (!pctEl || !amtEl) return;
    if (from === 'pct') {
      const p = Math.max(0, Math.min(100, Number(pctEl.value || 0)));
      amtEl.value = (Math.round(sub * p) / 100).toFixed(2);
    } else {
      const a = Math.max(0, Number(amtEl.value || 0));
      pctEl.value = sub > 0 ? (Math.round(a / sub * 10000) / 100).toString() : '0';
    }
    paintTotal();
  }
  ['v-discpct', 'v-disc'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => syncDisc(id === 'v-discpct' ? 'pct' : 'amt'));
  });
  tb.addEventListener('input', e => {
    const tr = e.target.closest('tr'); if (!tr || !e.target.dataset.f) return;
    const i = +tr.dataset.i, f = e.target.dataset.f;
    lines[i][f] = e.target.value;
    if (f === 'code' && map[e.target.value.trim()]) {
      const it = map[e.target.value.trim()];
      lines[i].name = it.name + (it.colour ? ' — ' + it.colour : '');
      if (lines[i].price === '' || lines[i].price == null) lines[i].price = it.wholesale_price || '';
      draw();
    }
    if (f === 'price' || f === 'qty') paintTotal();
  });
  tb.addEventListener('change', e => {
    const tr = e.target.closest('tr'); if (!tr || e.target.dataset.f !== 'grade') return;
    lines[+tr.dataset.i].grade = e.target.value;
  });
  tb.addEventListener('click', e => { const d = e.target.dataset.del; if (d != null) { lines.splice(+d, 1); if (!lines.length) lines.push({ code: '', name: '', qty: 1, grade: (gradeSel ? gradeSel.value : 'سري') }); draw(); } });
  const vpick = bindCustomerPicker({ prefix: 'vck' });
  const party = () => (vpick.current() ? vpick.current().name : '');
  document.getElementById('v-add').onclick = () => { lines.push({ code: '', name: '', qty: 1, price: '', grade: 'سري' }); draw(); };
  document.getElementById('v-scan').onclick = () => qrScanModal(code => {
    const c = String(code || '').trim();
    const it = map[c] || (items || []).find(x => String(x.code).trim() === c);
    if (!it) { bad('الكود ' + c + ' مش موجود في الأصناف — امسح ملصق تاني أو أضف الصنف الأول'); return; }
    let idx = lines.findIndex(l => !l.code);
    if (idx < 0) { lines.push({ code: '', name: '', qty: 1, price: '', grade: (gradeSel ? gradeSel.value : 'سري') }); idx = lines.length - 1; }
    lines[idx] = { code: it.code, name: it.name + (it.colour ? ' — ' + it.colour : ''), qty: lines[idx].qty || 1, price: it.wholesale_price || '', grade: lines[idx].grade || 'سري' };
    draw();
    const inp = tb.querySelector('tr[data-i="' + idx + '"] input[data-f="qty"]');
    if (inp) { inp.focus(); if (inp.select) inp.select(); }
    ok('تم مسح ' + it.code + ' — اكتب الكمية بس');
  });
  document.getElementById('v-save').onclick = async () => {
    const use = lines.filter(l => (l.code || l.name) && Number(l.qty) > 0);
    if (!use.length) { bad('أضف صنفًا'); return; }
    const btn = document.getElementById('v-save'); btn.disabled = true;
    try {
      const date = dISO(document.getElementById('v-date').value) || todayISO();
      const kind = document.getElementById('v-kind').value;
      const body = [];
      for (const l of use) {
        const it = map[l.code];
        if (!it) { bad('الكود ' + l.code + ' غير موجود في الأصناف'); btn.disabled = false; return; }
        body.push({ item_id: it.id, qty: Number(l.qty), grade: l.grade });
      }
      const pc = vpick.current();
      if (kind === 'out') {
        /* a stock-out is a real invoice: prices, customer, prints like his sample */
        if (!pc) { bad('اختر العميل الأول — الفاتورة لازم تطلع باسم عميل'); btn.disabled = false; return; }
        const invLines = use.map(l => {
          const it = map[l.code];
          return { item_id: it.id, item_code: it.code, item_desc: it.name, colour: it.colour || '',
                   qty: Number(l.qty), price: Number(l.price === '' || l.price == null ? (it.wholesale_price || 0) : l.price),
                   discount_pct: 0, discount_value: 0 };
        });
        const noteTxt = (document.getElementById('v-note') || {}).value || '';
        const sub0 = vSub(), disc0 = vDisc(), pct0 = Number((document.getElementById('v-discpct') || {}).value || 0);
        const res = await rpc('api_save_invoice', { p: { kind: 'invoice', customer_id: pc.id, invoice_date: date,
          salesman: S.staff.name, notes: noteTxt, from_stock: 'true',
          discount: disc0, discount_pct: disc0 > 0 ? pct0 : 0, lines: invLines } });
        if (!res || !res.ok) { err('الحفظ فشل'); btn.disabled = false; return; }
        /* print both copies right here: the warehouse account needs no invoices permission for this */
        const pLines = invLines.map(l => ({
          item_code: l.item_code, item_desc: l.item_desc, colour: l.colour, qty: l.qty, price: l.price,
          discount_pct: 0, discount_value: 0, line_total: Math.round(l.qty * l.price * 100) / 100
        }));
        const pInv = { id: res.id, number: res.number, kind: 'invoice', invoice_date: date, total: res.total,
          subtotal: sub0, discount: disc0, discount_pct: disc0 > 0 ? pct0 : 0, tax: 0, paid: 0, salesman: S.staff.name, notes: noteTxt, status: 'active',
          customer_name: pc.name, shop_name: pc.shop_name || '', customer_phone: pc.phone || '' };
        const pCust = { name: pc.name, shop_name: pc.shop_name || '', phone: pc.phone || '', address: pc.address || '',
          code: pc.code || pc.legacy_code || '' };
        printDocs([invoicePairHTML(pInv, pLines, pCust, { prevBalance: Number(pc.balance || 0), lastMove: date })]);
        ok('تم إنشاء فاتورة رقم ' + res.number);
        btn.disabled = false;
        setTimeout(() => { location.hash = '#/inventory'; }, 600);
        return;
      }
      const res = await rpc('api_stock_voucher_save', { p: {
        kind, voucher_date: date, customer_id: pc ? pc.id : '', party: party(),
        notes: document.getElementById('v-note') ? document.getElementById('v-note').value.trim() : '',
        lines: body
      } });
      if (!res || !res.ok) { err('الحفظ فشل' + (res && res.error === 'no_lines' ? ' — مفيش أصناف' : '')); btn.disabled = false; return; }
      printDocs([voucherHTML({
        title: kind === 'in' ? 'إذن وارد' : kind === 'return' ? 'إذن مرتجع' : 'إذن صرف',
        number: res.number, party: res.party || party(), date,
        kindLabel: kind === 'in' ? 'وارد' : kind === 'return' ? 'مرتجع' : 'منصرف',
        note: (document.getElementById('v-note') || {}).value || '',
        staff: S.staff.name,
        lines: use.map(l => ({ item_code: l.code, item_desc: l.name, grade: l.grade, qty: l.qty }))
      })]);
      ok('تم حفظ إذن ' + (KL[kind] || 'حركة') + ' رقم ' + res.number);
      btn.disabled = false;
      setTimeout(() => location.hash = '#/vouchers/' + res.id, 500);
    } catch (e) { err(e); btn.disabled = false; }
  };
  draw();
  syncKind();
}


/* ---------------- warehouse vouchers list + view (they show up in الفواتير) ---------------- */
const VKIND = { in: 'وارد', out: 'منصرف', return: 'مرتجع' };
const VTITLE = { in: 'إذن وارد', out: 'إذن صرف', return: 'إذن مرتجع' };

function voucherPrint(v) {
  return voucherHTML({
    title: VTITLE[v.kind] || 'إذن صرف', number: v.number, party: v.customer_name || v.party || '',
    date: v.voucher_date, kindLabel: VKIND[v.kind] || '', staff: v.staff_name || '',
    note: v.notes || '',
    lines: (v.lines || []).map(l => ({ item_code: l.item_code, item_desc: l.item_name, colour: l.colour, grade: l.grade, qty: l.qty }))
  });
}

async function voucherFetch(id) {
  const h = (await sel('v_stock_voucher_list?select=*&id=eq.' + enc(id) + '&limit=1'))[0];
  if (!h) return null;
  h.lines = await selAll('v_stock_voucher_lines?select=*&voucher_id=eq.' + enc(id) + '&order=item_code.asc').catch(() => []);
  return h;
}

async function printVoucherId(id) {
  const v = await voucherFetch(id);
  if (!v) { bad('الإذن مش موجود'); return; }
  printDocs([voucherPrint(v)]);
}

function docSwitch(active) {
  const b = (id, label, href) => `<a class="btn sm ${active === id ? '' : 'ghost'}" href="${href}">${label}</a>`;
  return `<div class="row no-print" style="margin-bottom:8px;gap:6px">
    ${b('invoices', 'الفواتير', '#/invoices')}${b('returns', 'المرتجعات', '#/returns')}${b('vouchers', 'إذونات الصرف', '#/vouchers')}</div>`;
}

async function voucherListPage(view) {
  const q = S.app._q_vch || '';
  let path = 'v_stock_voucher_list?select=*&order=created_at.desc';
  if (q) path += `&or=(number.ilike.*${enc(q)}*,customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,customer_phone.ilike.*${enc(q)}*)`;
  const rows = q ? await sel(path + '&limit=50') : await selAll(path);
  view.innerHTML = `
  <div class="page-title">إذونات الصرف
    <div class="sp">${can('inventory.move') ? '<a class="btn" href="#/inventory/new" id="vch-open">+ إذن صرف</a>' : ''}</div>
  </div>
  ${docSwitch('vouchers')}
  <div class="row no-print" style="margin-bottom:8px"><button class="btn sm" id="pr-vch">طباعة القائمة</button></div>
  ${taHTML('ta-vch', 'ta-vch-res', 'ابحث برقم الإذن أو اسم العميل أو التليفون', q)}
  <div id="vch-list"><div class="card" style="padding:0;overflow:hidden">
    <div class="tbl-wrap"><table class="tbl">
      <tr><th>رقم</th><th>العميل</th><th>التاريخ</th><th>الحركة</th><th class="n">القطع</th><th></th></tr>
      ${(rows || []).map(r => `<tr>
        <td><a href="#/vouchers/${r.id}"><b>${esc(r.number)}</b></a></td>
        <td>${esc(r.customer_name || '—')}<div class="tiny muted">${esc(r.shop_name || '')}</div></td>
        <td class="tiny">${fmtDate(r.voucher_date)}</td>
        <td class="tiny">${VKIND[r.kind] || r.kind}</td>
        <td class="n">${nf(r.qty_total, 0)}</td>
        <td class="row" style="gap:4px;white-space:nowrap">
          <button class="btn sm ghost" data-vprint="${r.id}">طباعة</button>
          <a class="btn sm ghost" href="#/vouchers/${r.id}">فتح</a></td></tr>`).join('') ||
        '<tr><td colspan="6"><div class="empty">لا يوجد سجل</div></td></tr>'}
    </table></div>
  </div></div>`;
  bindTA(taVouchers());
  const ob = document.getElementById('vch-open');
  if (ob) ob.onclick = () => { S.app._v_kind = 'out'; };
  view.querySelectorAll('[data-vprint]').forEach(b => b.onclick = () => printVoucherId(b.dataset.vprint));
  const pl = document.getElementById('pr-vch');
  const listDoc = () => docHTML({
    title: 'إذونات الصرف', subtitle: 'تاريخ الطباعة ' + fmtDate(todayISO()),
    head: ['رقم', 'العميل', 'التاريخ', 'الحركة', 'القطع'],
    align: ['', 'd', '', '', 'n'],
    rows: (rows || []).map(r => [esc(r.number), esc(r.customer_name || ''), fmtDate(r.voucher_date), VKIND[r.kind] || '', nf(r.qty_total, 0)]),
    foot: ['', 'الإجمالي', '', '', nf((rows || []).reduce((a, r) => a + Number(r.qty_total || 0), 0), 0)]
  });
  if (pl) pl.onclick = () => printDocs([listDoc()]);
  printDocs([listDoc()], { auto: false });
}

async function voucherView(view, id) {
  const v = await voucherFetch(id);
  if (!v) { view.innerHTML = '<div class="empty">الإذن غير موجود</div>'; return; }
  view.innerHTML = `
  <div class="page-title">${VTITLE[v.kind] || 'إذن'} رقم ${esc(v.number)}
    <div class="sp"><a class="btn ghost" href="#/vouchers">رجوع</a></div>
  </div>
  ${docSwitch('vouchers')}
  <div class="card">
    <div class="grid g3">
      <div class="field"><label>الجهة / العميل</label><div><b>${esc(v.customer_name || v.party || '—')}</b></div></div>
      <div class="field"><label>التاريخ</label><div>${fmtDate(v.voucher_date)}</div></div>
      <div class="field"><label>نوع الحركة</label><div>${VKIND[v.kind] || esc(v.kind)}</div></div>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <tr><th>الكود</th><th>الصنف</th><th>النوع</th><th class="n">الكمية</th></tr>
      ${(v.lines || []).map(l => `<tr><td style="white-space:nowrap">${esc(l.item_code || '')}</td>
        <td>${esc(l.item_name || '')}${l.colour ? ' <span class="tiny muted">' + esc(l.colour) + '</span>' : ''}</td>
        <td class="tiny">${esc(l.grade || '')}</td><td class="n">${nf(l.qty, 0)}</td></tr>`).join('')}
      <tr><td colspan="3"><b>إجمالي القطع</b></td><td class="n"><b>${nf(v.qty_total, 0)}</b></td></tr>
    </table></div>
    <div class="row no-print" style="margin-top:10px;gap:8px">
      <button class="btn" id="vv-print">طباعة الإذن</button>
      ${can('inventory.move') ? '<button class="btn ghost" id="vv-del" style="color:#c0392b">حذف الإذن</button>' : ''}
    </div>
    <div class="tiny muted" style="margin-top:8px">المسؤول: ${esc(v.staff_name || '')}${v.notes ? ' — ' + esc(v.notes) : ''}</div>
  </div>`;
  document.getElementById('vv-print').onclick = () => printDocs([voucherPrint(v)]);
  printDocs([voucherPrint(v)], { auto: false });
  const del = document.getElementById('vv-del');
  if (del) del.onclick = () => confirmBox('حذف إذن ' + (VKIND[v.kind] || '') + ' رقم ' + v.number,
    'هتحذف الإذن بكل سطوره (' + nf(v.qty_total, 0) + ' قطعة) وترجع الكميات للمخزون.',
    async () => {
      try {
        const res = await rpc('api_stock_voucher_delete', { p_id: v.id });
        if (!res || !res.ok) { err('الحذف فشل'); return; }
        ok('تم حذف الإذن ' + res.number); location.hash = '#/vouchers';
      } catch (e) { err(e); }
    }, 'احذف');
}

PAGES.vouchers = (view, id) => (id ? voucherView(view, id) : voucherListPage(view));

/* ---------------- orders ---------------- */
PAGES.orders = (view, id) => (id === 'new' ? orderForm(view, null) : (id ? orderView(view, id) : ordersList(view)));

function readyText(r) {
  if (!r || !r.has_lines) return 'بدون أصناف';
  if (r.complete) return 'مكتمل';
  const p = Number(r.ready_pct || 0);
  return p > 0 ? 'جزئي ' + p + '%' : 'ناقص 0%';
}
function readyPill(r) {
  if (!r || !r.has_lines) return '<span class="pill m">بدون أصناف</span>';
  if (r.complete) return '<span class="pill g">مكتمل</span>';
  const p = Number(r.ready_pct || 0);
  return p > 0 ? '<span class="pill o">جزئي ' + p + '%</span>' : '<span class="pill r">ناقص 0%</span>';
}
async function ordersList(view) {
  const q = S.app._q_orders || '';
  const tab = S.app._ordTab || 'open';
  const skey = S.app._ordKey || 'no';
  const sdir = S.app._ordDir || 'desc';
  const orderBy = skey === 'ready'
    ? (sdir === 'asc' ? 'complete.asc,ready_pct.asc,order_no.asc' : 'complete.desc,ready_pct.desc,order_no.desc')
    : skey === 'date'
      ? (sdir === 'asc' ? 'order_date.asc,order_no.asc' : 'order_date.desc,order_no.desc')
      : (sdir === 'asc' ? 'order_no.asc' : 'order_no.desc');
  let path = 'v_orders_list?select=*&order=' + orderBy;
  if (q) {
    let ors = `customer_name.ilike.*${enc(q)}*,shop_name.ilike.*${enc(q)}*,phone.ilike.*${enc(q)}*,status.ilike.*${enc(q)}*`;
    if (/^[0-9]+$/.test(q)) ors += `,order_no.eq.${enc(q)}`;
    path += '&or=(' + ors + ')';
  }
  const allRows = q ? await sel(path + '&limit=100') : await selAll(path);
  const isDone = r => String(r.status || '') === 'تم التسليم';
  const isPartial = r => !isDone(r) && r.has_lines && !r.complete && Number(r.ready_pct || 0) > 0;
  const isComplete = r => !isDone(r) && !!r.complete;
  const counts = {
    open: (allRows || []).filter(r => !isDone(r)).length,
    partial: (allRows || []).filter(isPartial).length,
    complete: (allRows || []).filter(isComplete).length,
    done: (allRows || []).filter(isDone).length,
    all: (allRows || []).length
  };
  const rows = (allRows || []).filter(r => tab === 'all' ? true
    : tab === 'done' ? isDone(r)
      : tab === 'partial' ? isPartial(r)
        : tab === 'complete' ? isComplete(r)
          : !isDone(r));
  const totalRem = (rows || []).reduce((a, r) => a + Number(r.remaining || 0), 0);
  view.innerHTML = `
  <div class="page-title">الطلبات
    <div class="sp">${can('orders.create') ? '<a class="btn" href="#/orders/new">+ طلب</a>' : ''}</div>
  </div>
  <div class="row no-print" style="margin-bottom:8px;gap:6px">
    ${[['open', 'قيد الانتظار', counts.open], ['partial', 'جزئي', counts.partial], ['complete', 'مكتمل', counts.complete], ['done', 'تم التسليم', counts.done], ['all', 'الكل', counts.all]]
      .map(([k, lbl, n]) => `<button class="btn sm ${tab === k ? '' : 'ghost'}" data-tab="${k}">${lbl} (${intf(n)})</button>`).join('')}
  </div>
  <div class="row no-print" style="margin-bottom:8px">
    <span class="tiny muted" style="align-self:center">ترتيب:</span>
    ${[['no', 'رقم الطلب'], ['ready', 'الجاهزية'], ['date', 'التاريخ']]
      .map(([k, lbl]) => `<button class="btn sm ${skey === k ? '' : 'ghost'}" data-skey="${k}">${lbl}${skey === k ? (sdir === 'asc' ? ' ↑' : ' ↓') : ''}</button>`).join('')}
    <button class="btn sm ghost" id="ord-dir" title="اعكس الاتجاه">${sdir === 'asc' ? 'تصاعدي ↑' : 'تنازلي ↓'}</button>
    <button class="btn sm" id="pr-ord">طباعة الطلبات</button>
    ${can('orders.create') ? '<button class="btn sm ghost" id="ord-imp">استيراد من ملف</button>' : ''}
    <button class="btn sm ghost" id="ord-exp">تصدير ملف</button>
  </div>
  ${taHTML('ta-ord', 'ta-ord-res', 'ابحث برقم الطلب أو اسم العميل أو التليفون', q)}
  <div id="ord-list"><div class="card ord-table" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl">
    <tr><th>رقم</th><th>العميل</th><th class="n">الإجمالي</th><th class="n">العربون</th><th class="n">المتبقي</th><th>الجاهزية</th><th>الحالة</th><th>التاريخ</th></tr>
    ${(rows || []).map(r => `<tr>
      <td><a href="#/orders/${r.id}"><b>${esc(r.order_no || '—')}</b></a></td>
      <td>${esc(r.customer_name || '')}<div class="tiny muted">${esc(r.shop_name || '')} ${esc(r.phone || '')}</div></td>
      <td class="n">${money(r.total)}</td><td class="n">${money(r.deposit)}</td><td class="n"><b>${money(r.remaining)}</b></td>
      <td>${readyPill(r)}</td>
      <td><span class="pill ${r.status === 'تم التسليم' ? 'g' : 'o'}">${esc(r.status || '')}</span></td>
      <td class="tiny">${fmtDate(r.order_date)}</td></tr>`).join('') || '<tr><td colspan="8"><div class="empty">لا طلبات</div></td></tr>'}
  </table></div></div></div>
  <div class="ord-cards">
    ${(rows || []).map(r => `<a class="ord-card" href="#/orders/${r.id}">
      <div class="oc-top"><span class="oc-no">${esc(r.order_no || '—')}</span>
        <span class="pill ${r.status === 'تم التسليم' ? 'g' : 'o'}">${esc(r.status || '')}</span></div>
      <div class="oc-name">${esc(r.customer_name || '')}</div>
      <div class="oc-sub">${esc(r.shop_name || '')}${r.phone ? ' — ' + esc(r.phone) : ''}</div>
      <div class="oc-grid">
        <div><span>الإجمالي</span><b>${money(r.total)}</b></div>
        <div><span>المتبقي</span><b>${money(r.remaining)}</b></div>
        <div><span>الجاهزية</span>${readyPill(r)}</div>
        <div><span>التاريخ</span><b>${fmtDate(r.order_date)}</b></div>
      </div></a>`).join('') || '<div class="empty">لا طلبات</div>'}
  </div>
  <div class="tiny muted">إجمالي المتبقي على الطلبات: <b>${money(totalRem)}</b></div>`;
  bindTA(Object.assign({}, TA.orders));
  view.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.app._ordTab = b.dataset.tab; route(); });
  view.querySelectorAll('[data-skey]').forEach(b => b.onclick = () => {
    S.app._ordKey = b.dataset.skey; S.app._ordDir = 'desc'; route();
  });
  const dirb = document.getElementById('ord-dir');
  if (dirb) dirb.onclick = () => { S.app._ordDir = (S.app._ordDir || 'desc') === 'desc' ? 'asc' : 'desc'; route(); };
  const oi = document.getElementById('ord-imp');
  if (oi) oi.onclick = () => ordersImportStart();
  const oe = document.getElementById('ord-exp');
  if (oe) oe.onclick = () => ordersExport();
  const po = document.getElementById('pr-ord');
  if (po) po.onclick = () => printDocs([docHTML({
    title: 'الطلبات', subtitle: 'تاريخ الطباعة ' + fmtDate(todayISO()),
    head: ['رقم', 'العميل', 'المحل', 'الإجمالي', 'العربون', 'المتبقي', 'الجاهزية', 'الحالة', 'التاريخ'],
    align: ['', 'd', 'd', 'n', 'n', 'n', '', '', ''],
    rows: (rows || []).map(r => [esc(r.order_no || ''), esc(r.customer_name || ''), esc(r.shop_name || ''),
      money(r.total), money(r.deposit), money(r.remaining), readyText(r), esc(r.status || ''), fmtDate(r.order_date)]),
    foot: ['', 'الإجمالي', '', money((rows || []).reduce((a, r) => a + Number(r.total || 0), 0)),
      money((rows || []).reduce((a, r) => a + Number(r.deposit || 0), 0)),
      money((rows || []).reduce((a, r) => a + Number(r.remaining || 0), 0)), '', '', '']
  })]);
}


/* ---------------- orders import / export (booking sheet shape) ---------------- */
const ORD_HEADERS = {
  'رقم الطلب': 'order_no',
  'اسم العميل': 'customer_name',
  'اسم المحل': 'shop_name',
  'رقم الهاتف': 'phone',
  'العنوان المكان': 'address',
  'الاجمالي قبل العربون': 'total',
  'مبلغ العربون': 'deposit',
  'نوع العربون': 'deposit_type',
  'المتبقي بعد العربون': 'remaining',
  'الحالة': 'status',
  'التاريخ': 'date'
};
const ORD_EXPORT_HEAD = ['رقم الطلب','اسم العميل','اسم المحل','رقم الهاتف','العنوان / المكان','الإجمالي قبل العربون','مبلغ العربون','نوع العربون','المتبقي بعد العربون','الحالة','التاريخ'];

function arClean(v) {
  return String(v == null ? '' : v).replace(/[\u200e\u200f\u202a-\u202e\u061c]/g, '').trim();
}
function arDigits(v) {
  return arClean(v).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}
function ordNum(v) {
  const t = arDigits(v).replace(/[,٬\s]/g, '').replace(/[^\d.\-]/g, '');
  if (!t || t === '-' || t === '.') return null;
  const n = Number(t);
  return isFinite(n) ? n : null;
}
function ordDate(v) {
  if (v instanceof Date && !isNaN(v)) {
    const p = n => String(n).padStart(2, '0');
    return v.getFullYear() + '-' + p(v.getMonth() + 1) + '-' + p(v.getDate());
  }
  const t = arDigits(v);
  let m = t.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (m) return m[1] + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[3]).padStart(2, '0');
  m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (m) {
    let y = +m[3]; if (y < 100) y += 2000;
    return y + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[1]).padStart(2, '0');
  }
  return null;
}
function ordPhone(v) {
  const t = arDigits(v).replace(/[.\u2026\s]+/g, ' ').trim();
  return t.replace(/\s+/g, ' / ');
}
function arNorm(s) {
  return arClean(s)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\/\\|\u060C,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const ORD_HEADERS_N = {};
Object.keys(ORD_HEADERS).forEach(k => { ORD_HEADERS_N[arNorm(k)] = ORD_HEADERS[k]; });
function ordHeaderKey(h) {
  return ORD_HEADERS_N[arNorm(h)] || null;
}

function parseOrdersSheet(wb) {
  const name = wb.SheetNames.indexOf('الطلبات') >= 0 ? 'الطلبات' : wb.SheetNames[0];
  const ws = wb.Sheets[name];
  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, blankrows: false });
  if (!aoa.length) return { rows: [], flags: [], sheet: name, headerOk: false };
  let hi = 0;
  for (let i = 0; i < Math.min(aoa.length, 10); i++) {
    const hits = (aoa[i] || []).filter(c => ordHeaderKey(c)).length;
    if (hits >= 3) { hi = i; break; }
  }
  const head = aoa[hi] || [];
  const colmap = {};
  head.forEach((h, i) => { const k = ordHeaderKey(h); if (k && colmap[k] == null) colmap[k] = i; });
  const headerOk = ['order_no', 'customer_name', 'total', 'date'].every(k => colmap[k] != null);
  const rows = [], flags = [];
  const seen = {};
  for (let i = hi + 1; i < aoa.length; i++) {
    const r = aoa[i] || [];
    if (!r.some(c => arClean(c) !== '')) continue;
    const get = k => colmap[k] == null ? '' : r[colmap[k]];
    const no = ordNum(get('order_no'));
    const total = ordNum(get('total'));
    const dep = ordNum(get('deposit'));
    const rem = ordNum(get('remaining'));
    const date = ordDate(get('date'));
    const phoneRaw = arClean(get('phone'));
    const problems = [];
    if (no == null) problems.push('رقم الطلب غير مقروء');
    if (total == null) problems.push('الإجمالي غير مقروء');
    if (date == null) problems.push('التاريخ غير مقروء');
    if (phoneRaw.indexOf('.') >= 0) problems.push('رقم الهاتف فيه أكثر من رقم');
    if (!arClean(get('customer_name'))) problems.push('اسم العميل فاضي');
    if (no != null) { if (seen[no]) problems.push('رقم طلب مكرر في الملف'); seen[no] = 1; }
    rows.push({
      order_no: no == null ? '' : String(no),
      customer_name: arClean(get('customer_name')),
      shop_name: arClean(get('shop_name')),
      phone: ordPhone(phoneRaw),
      address: arClean(get('address')),
      total: total == null ? 0 : total,
      deposit: dep == null ? 0 : dep,
      deposit_type: arClean(get('deposit_type')),
      remaining: rem == null ? (total == null ? 0 : total - (dep || 0)) : rem,
      status: arClean(get('status')) || 'قيد الانتظار',
      date: date || todayISO(),
      _line: i + 1,
      _problems: problems
    });
  }
  return { rows, flags: rows.filter(r => r._problems.length), sheet: name, headerOk };
}

function ordersImportStart() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.xlsx,.xls';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    try {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });
      const res = parseOrdersSheet(wb);
      ordersImportPreview(res, f.name);
    } catch (e) { err('مش قادر أقرا الملف: ' + (e && e.message ? e.message : e)); }
  };
  inp.click();
}

async function ordersImportPreview(res, fileName) {
  if (!res.rows.length) { bad('الملف مفيهوش صفوف'); return; }
  const existing = await selAll('v_orders_list?select=order_no').catch(() => []);
  const have = {};
  (existing || []).forEach(o => { have[Number(o.order_no)] = 1; });
  const dup = res.rows.filter(r => r.order_no && have[Number(r.order_no)]);
  const fresh = res.rows.filter(r => !(r.order_no && have[Number(r.order_no)]));
  const flagged = res.rows.filter(r => r._problems.length);
  const shown = flagged.slice(0, 12).map(r => `<tr><td class="tiny">${r._line}</td>
      <td class="tiny">${esc(r.order_no || '—')}</td><td class="tiny">${esc(r.customer_name || '—')}</td>
      <td class="tiny">${esc(r.date)}</td><td class="tiny">${money(r.total)}</td>
      <td class="tiny" style="color:var(--bad)">${esc(r._problems.join(' — '))}</td></tr>`).join('');
  openModal(`
    <h3>استيراد طلبات — ${esc(fileName || '')}</h3>
    <div class="small">الشيت: <b>${esc(res.sheet)}</b>${res.headerOk ? '' : ' — <span style="color:var(--bad)">عناوين الأعمدة مش مفهومة بالكامل</span>'}</div>
    <div class="totbox" style="margin-top:10px">
      <div class="r"><span>صفوف في الملف</span><b>${intf(res.rows.length)}</b></div>
      <div class="r"><span>هيتم استيرادها</span><b>${intf(fresh.length)}</b></div>
      <div class="r"><span>مرقّمة بالفعل ومش هتتكرر</span><b>${intf(dup.length)}</b></div>
      <div class="r"><span>صفوف فيها بيانات غير مقروءة</span><b>${intf(flagged.length)}</b></div>
    </div>
    ${flagged.length ? `<div class="small" style="margin-top:8px">الصفوف دي هتتستورد برضه، بس متعالَم عليها:</div>
    <div class="tbl-wrap" style="max-height:220px;overflow:auto"><table class="tbl">
      <tr><th>سطر</th><th>رقم</th><th>العميل</th><th>التاريخ</th><th class="n">الإجمالي</th><th>المشكلة</th></tr>${shown}</table></div>
    ${flagged.length > 12 ? `<div class="tiny muted">و${intf(flagged.length - 12)} صف كمان بنفس الحالة</div>` : ''}` : ''}
    <div class="foot"><button class="btn ghost" id="i-cancel">إلغاء</button>
      <button class="btn" id="i-go">استيراد ${intf(fresh.length)} طلب</button></div>`, {
    onMount(box) {
      box.querySelector('#i-cancel').onclick = closeModal;
      box.querySelector('#i-go').onclick = async () => {
        const btn = box.querySelector('#i-go'); btn.disabled = true; btn.textContent = 'جارٍ الاستيراد…';
        try {
          const payload = fresh.map(r => ({
            order_no: r.order_no, customer_name: r.customer_name, shop_name: r.shop_name,
            phone: r.phone, address: r.address, total: r.total, deposit: r.deposit,
            deposit_type: r.deposit_type, remaining: r.remaining, status: r.status, date: r.date
          }));
          const out = await rpc('api_import_orders', { p_rows: payload });
          closeModal(); ok('تم استيراد ' + intf(out.inserted || 0) + ' طلب' + (out.skipped ? ' — اتجاهل ' + intf(out.skipped) : ''));
          route();
        } catch (e) { err(e); btn.disabled = false; btn.textContent = 'استيراد'; }
      };
    }
  });
}

async function ordersExport() {
  try {
    const rows = await selAll('v_orders_list?select=*&order=order_no.asc');
    const aoa = [ORD_EXPORT_HEAD.slice()];
    (rows || []).forEach(r => aoa.push([
      Number(r.order_no) || '', r.customer_name || '', r.shop_name || '', r.phone || '', r.address || '',
      Number(r.total || 0), Number(r.deposit || 0), r.deposit_type || '',
      Number(r.remaining || 0), r.status || '', arNum(fmtDate(r.order_date))
    ]));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 10 }, { wch: 22 }, { wch: 20 }, { wch: 20 }, { wch: 22 }, { wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'الطلبات');
    XLSX.writeFile(wb, 'الطلبات-' + todayISO() + '.xlsx');
    ok('تم تصدير ' + intf((rows || []).length) + ' طلب');
  } catch (e) { err('التصدير فشل: ' + (e && e.message ? e.message : e)); }
}

async function orderView(view, id) {
  const r = (await sel('v_orders_list', 'select=*&id=eq.' + enc(id)))[0];
  if (!r) { view.innerHTML = '<div class="empty">الطلب غير موجود</div>'; return; }
  const rd = await rpc('api_order_readiness', { p_order: id });
  const lines = rd.lines || [];
  const inv = (await sel('invoices', 'select=id,number&order_id=eq.' + enc(id) + '&status=eq.active'))[0];
  view.innerHTML = `
  <div class="page-title">طلب ${esc(r.order_no || '')}
    <div class="sp"><a class="btn ghost" href="#/orders">رجوع</a>${can('orders.edit') ? '<button class="btn" id="edit">تعديل</button>' : ''}</div>
  </div>
  <div class="card">
    <div class="grid g2">
      <div><div class="tiny muted">العميل</div><b>${esc(r.customer_name || '')}</b>
        <div class="tiny muted">${esc(r.shop_name || '')} — ${esc(r.phone || '')}</div>
        <div class="tiny muted">${esc(r.address || '')}</div></div>
      <div><div class="tiny muted">التاريخ / الحالة</div><b>${fmtDate(r.order_date)}</b>
        <div><span class="pill ${rd.ready ? 'g' : (Number(rd.pct || 0) > 0 ? 'o' : 'r')}">${rd.ready ? 'مكتمل — كل الأصناف متاحة' : (Number(rd.pct || 0) > 0 ? 'جزئي — ' + Number(rd.pct) + '% من الأصناف متاح' : (rd.has_lines ? 'ناقص — لا يوجد متاح' : 'بدون أصناف'))}</span></div></div>
    </div>
    <div class="totbox g3t">
      <div class="r"><span>الإجمالي</span><b>${money(r.total)}</b></div>
      <div class="r"><span>العربون</span><b>${money(r.deposit)}</b></div>
      <div class="r"><span>المتبقي</span><b>${money(r.remaining)}</b></div>
    </div>
  </div>
  <div class="card" style="padding:0;overflow:hidden"><div class="tbl-wrap"><table class="tbl line-tbl">
    <thead><tr><th style="width:78px">الكود</th><th>الصنف</th><th class="n" style="width:64px">المطلوب</th><th class="n" style="width:64px">المخزون</th><th class="n" style="width:58px">الناقص</th><th style="width:74px">الجاهزية</th></tr></thead>
    <tbody>
    ${lines.length ? lines.map(l => `<tr>
      <td class="tiny mono"><b>${esc(l.item_code || '')}</b></td>
      <td>${esc(l.item_desc || '')}${Number(l.delivered) > 0 ? '<div class="tiny muted">اتسلّم ' + nf(l.delivered, 0) + ' من ' + nf(l.qty, 0) + '</div>' : ''}</td>
      <td class="n">${nf(l.remaining != null ? l.remaining : l.qty, 0)}</td><td class="n">${nf(l.in_stock, 0)}</td>
      <td class="n">${l.missing > 0 ? '<b style="color:var(--bad)">' + nf(l.missing, 0) + '</b>' : '—'}</td>
      <td>${l.ready ? '<span class="pill g">جاهز</span>' : '<span class="pill r">ناقص</span>'}</td></tr>`).join('')
        : '<tr><td colspan="6"><div class="empty">الطلب مسجّل بإجمالي فقط بدون أصناف</div></td></tr>'}
    </tbody>
  </table></div></div>
  <div class="card"><div class="row">
    ${inv ? `<a class="btn g sm" href="#/invoices/${inv.id}">فاتورة ${esc(inv.number)} — تم التسليم</a>`
      : (can('invoices.create') && lines.length ? '<button class="btn g sm" id="to-inv">تسجيل فاتورة من الاستمارة</button>' : '')}
    ${can('orders.edit') ? `<button class="btn ghost sm" id="set-wait">قيد الانتظار</button>
      <button class="btn g sm" id="set-done">تم التسليم</button>` : ''}
    ${can('orders.delete') ? '<button class="btn r sm" id="del">حذف</button>' : ''}
  </div>
  <div class="tiny muted" style="margin-top:6px">تسجيل الفاتورة بينزّل أصناف الاستمارة من المخزن مرة واحدة، والطلب يتحول «تم التسليم». ولو الاستمارة اتسجلت قبل كده، النظام يرفض ويقول رقم الفاتورة.</div></div>`;
  const ed = document.getElementById('edit');
  if (ed) ed.onclick = () => orderForm(view, r);
  const w = document.getElementById('set-wait'), d = document.getElementById('set-done');
  const setStatus = async s => { try { await rpc('api_save_order', { p: { id, customer_id: r.customer_id, customer_name: r.customer_name, shop_name: r.shop_name, phone: r.phone, address: r.address, total: r.total, deposit: r.deposit, remaining: r.remaining, order_date: r.order_date, status: s, lines: lines.map(l => ({ item_id: l.item_id, item_code: l.item_code, item_desc: l.item_desc, qty: l.qty, price: l.price })) } }); ok('تم التحديث'); route(); } catch (e) { err(e); } };
  if (w) w.onclick = () => setStatus('قيد الانتظار');
  if (d) d.onclick = () => deliverDialog(id, r, lines);
  const ti = document.getElementById('to-inv');
  if (ti) ti.onclick = () => confirmBox('تسجيل فاتورة من الاستمارة', 'هيتعمل فاتورة بأصناف الاستمارة، والمخزن هينقص مرة واحدة بس، والطلب يتحول «تم التسليم». تكمل؟', async () => {
    try { const r2 = await rpc('api_order_to_invoice', { p_order: id }); ok('تم تسجيل فاتورة ' + (r2.number || '') + ' — المخزن نقص مرة واحدة'); location.hash = '#/invoices/' + r2.invoice_id; }
    catch (e) { err(e); }
  }, 'تسجيل');
  const dl = document.getElementById('del');
  if (dl) dl.onclick = () => confirmBox('حذف الطلب', 'متأكد؟', async () => { try { await rpc('api_delete_order', { p_id: id }); ok('تم الحذف'); location.hash = '#/orders'; } catch (e) { err(e); } }, 'حذف');
}

function deliverDialog(id, r, lines) {
  const rows = (lines || []).filter(l => Number(l.remaining || 0) > 0);
  if (!rows.length) { bad('كل أصناف الطلب اتسلّمت بالفعل'); return; }
  const def = l => Math.max(0, Math.min(Number(l.remaining || 0), Number(l.in_stock || 0)));
  openModal(`
    <h3>تسليم الطلب ${esc(r.order_no || '')}</h3>
    <div class="small muted" style="margin-bottom:8px">الكمية الافتراضية هي المتاح في المخزون لكل صنف. عدّل اللي اتسلّم فعلًا، والسطور اللي مش هتتسلّم خليها صفر — هتفضل في الاوردرات.</div>
    <div class="tbl-wrap"><table class="tbl line-tbl">
      <thead><tr><th style="width:74px">الكود</th><th>الصنف</th><th class="n" style="width:62px">المطلوب</th><th class="n" style="width:62px">المخزون</th><th class="n" style="width:82px">المسلّم</th></tr></thead>
      <tbody>${rows.map(l => `<tr data-line="${l.line_id}">
        <td class="tiny mono">${esc(l.item_code || '')}</td>
        <td>${esc(l.item_desc || '')}${l.colour ? '<div class="tiny muted">' + esc(l.colour) + '</div>' : ''}</td>
        <td class="n">${nf(l.remaining, 0)}</td>
        <td class="n">${nf(l.in_stock, 0)}</td>
        <td class="n"><input class="inp dl-q" inputmode="numeric" value="${def(l)}" style="width:72px;text-align:center"></td>
      </tr>`).join('')}</tbody>
    </table></div>
    <div class="foot"><button class="btn ghost" id="dl-cancel">إلغاء</button><button class="btn g" id="dl-ok">تأكيد التسليم</button></div>`, {
    onMount(box) {
      box.querySelector('#dl-cancel').onclick = closeModal;
      box.querySelector('#dl-ok').onclick = async () => {
        const out = [];
        box.querySelectorAll('tr[data-line]').forEach(tr => {
          const raw = arDigits(tr.querySelector('.dl-q').value).replace(/[^0-9.]/g, '');
          const q = Number(raw) || 0;
          if (q > 0) out.push({ line_id: tr.dataset.line, qty: q });
        });
        if (!out.length) { bad('مفيش كميات اتحددت للتسليم'); return; }
        try {
          const res = await rpc('api_order_deliver', { p_order: id, p_lines: out });
          closeModal();
          ok(res.delivered_all ? 'تم تسليم الطلب بالكامل' : 'تم التسليم — الباقي فضل في الاوردرات');
          route();
        } catch (e) { err(e); }
      };
    }
  });
}

async function orderForm(view, order) {
  const items = await itemsList('');
  const custs = await customersList('');
  const map = {}; items.forEach(i => map[i.code] = i);
  const lines = (order && order.lines) || [{ code: '', name: '', qty: 1, price: 0 }];
  view.innerHTML = `
  <div class="page-title">${order ? 'تعديل طلب' : 'طلب جديد'}
    <div class="sp"><a class="btn ghost" href="#/orders">رجوع</a></div>
  </div>
  <div class="card">
    ${customerPickerHTML('ock', 'العميل')}
    <div class="grid g3">
      <div class="field"><label>المحل</label><input class="inp" id="o-shop" value="${esc(order ? order.shop_name || '' : '')}"></div>
      <div class="field"><label>التليفون</label><input class="inp" id="o-phone" value="${esc(order ? order.phone || '' : '')}"></div>
      <div class="field"><label>التاريخ</label><input type="text" class="inp" id="o-date" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${fmtDate(order ? order.order_date : todayISO())}"></div>
    </div>
    <div class="field"><label>العنوان</label><input class="inp" id="o-addr" value="${esc(order ? order.address || '' : '')}"></div>
    <div class="tbl-wrap"><table class="lines" id="ol"><thead><tr><th style="width:22%">الكود</th><th>الصنف</th><th style="width:12%" class="n">الكمية</th><th style="width:16%" class="n">السعر</th><th style="width:34px"></th></tr></thead><tbody></tbody></table></div>
    <button class="btn ghost sm" id="o-add" style="margin-top:8px">+ سطر</button>
    <div class="totbox">
      <div class="r"><span>الإجمالي</span><b id="o-tot">0.00</b></div>
      <div class="r"><span>العربون</span><input class="inp" id="o-dep" inputmode="decimal" value="${order ? order.deposit || 0 : 0}" style="width:90px;padding:2px 6px;text-align:left"></div>
      <div class="r big"><span>المتبقي</span><b id="o-rem">0.00</b></div>
    </div>
    <button class="btn wide" id="o-save" style="margin-top:12px">حفظ الطلب</button>
  </div>`;
  const tb = view.querySelector('#ol tbody');
  const draw = () => {
    tb.innerHTML = lines.map((l, i) => `<tr data-i="${i}">
      <td class="n"><input data-f="code" value="${esc(l.item_code || l.code || '')}" list="oitems"></td>
      <td><input data-f="name" value="${esc(l.item_desc || l.name || '')}"></td>
      <td class="n"><input data-f="qty" inputmode="decimal" value="${l.qty}"></td>
      <td class="n"><input data-f="price" inputmode="decimal" value="${l.price || 0}"></td>
      <td><button class="del" data-del="${i}">×</button></td></tr>`).join('') +
      `<tr><td colspan="5"><datalist id="oitems">${items.map(x => `<option value="${esc(x.code)}">${esc(x.name)}</option>`).join('')}</datalist></td></tr>`;
    calc();
  };
  const calc = () => {
    let tot = 0;
    tb.querySelectorAll('tr[data-i]').forEach(tr => { const l = lines[+tr.dataset.i]; l.total = (Number(l.qty) || 0) * (Number(l.price) || 0); tot += l.total; });
    const dep = Number(document.getElementById('o-dep').value || 0);
    document.getElementById('o-tot').textContent = money(tot);
    document.getElementById('o-rem').textContent = money(tot - dep);
    return tot;
  };
  tb.addEventListener('input', e => {
    const tr = e.target.closest('tr'); if (!tr || !e.target.dataset.f) return;
    const i = +tr.dataset.i, f = e.target.dataset.f;
    if (f === 'code') {
      lines[i].item_code = e.target.value;
      const it = map[e.target.value.trim()];
      if (it) { lines[i].item_desc = it.name; lines[i].price = it.wholesale_price; lines[i].item_id = it.id; draw(); return; }
    } else if (f === 'name') lines[i].item_desc = e.target.value;
    else lines[i][f] = e.target.value;
    calc();
  });
  tb.addEventListener('click', e => { const d = e.target.dataset.del; if (d != null) { lines.splice(+d, 1); if (!lines.length) lines.push({ code: '', name: '', qty: 1, price: 0 }); draw(); } });
  document.getElementById('o-add').onclick = () => { lines.push({ code: '', name: '', qty: 1, price: 0 }); draw(); };
  const opick = bindCustomerPicker({ prefix: 'ock', onPick: c => {
    const shop = document.getElementById('o-shop'), ph = document.getElementById('o-phone'), ad = document.getElementById('o-addr');
    if (shop && !shop.value) shop.value = c.shop_name || '';
    if (ph && !ph.value) ph.value = c.phone || '';
    if (ad && !ad.value) ad.value = c.address || '';
  } });
  if (order && order.customer_name) {
    try { const r0 = await sel('v_customer_balances', 'select=*&id=eq.' + enc(order.customer_id)); if (r0[0]) opick.pick(r0[0]); } catch (e) { }
  }
  document.getElementById('o-dep').oninput = calc;
  document.getElementById('o-save').onclick = async () => {
    const c = opick.current();
    const name = c ? c.name : '';
    const tot = calc();
    try {
      const r = await rpc('api_save_order', {
        p: {
          id: order ? order.id : '', customer_id: c ? c.id : (order ? order.customer_id : ''),
          customer_name: name, shop_name: document.getElementById('o-shop').value,
          phone: document.getElementById('o-phone').value, address: document.getElementById('o-addr').value,
          order_date: dISO(document.getElementById('o-date').value) || todayISO(), total: tot,
          deposit: Number(document.getElementById('o-dep').value || 0),
          status: order ? order.status : 'قيد الانتظار',
          lines: lines.filter(l => l.qty > 0).map(l => ({ item_id: l.item_id || '', item_code: l.item_code || l.code, item_desc: l.item_desc || l.name, qty: l.qty, price: l.price }))
        }
      });
      ok('تم حفظ الطلب');
      location.hash = '#/orders/' + r.id;
    } catch (e) { err(e); }
  };
  draw();
}
