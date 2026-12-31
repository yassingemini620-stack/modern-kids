/* ===== preparation (QR scan → reserve stock) ===== */
PAGES.prepare = async function (view) {
  if (!can('inventory.move')) { view.innerHTML = '<div class="empty">لا تملك صلاحية</div>'; return; }
  const items = await itemsList('');
  const custs = await customersList('');
  const map = {};
  items.forEach(i => { map[String(i.code).trim()] = i; if (i.barcode) map[String(i.barcode).trim()] = i; });
  const lines = [];
  view.innerHTML = `
  <div class="page-title">تحضير طلب
    <div class="sp"><a class="btn ghost" href="#/inventory">المخزن</a></div>
  </div>
  <div class="card">
    <div class="search" style="margin-bottom:6px">
      <input class="inp" id="scan" inputmode="text" placeholder="امسح كود الموديل بالكاميرا أو اكتبه" autocomplete="off">
      <button class="btn" id="cam">📷</button>
    </div>
    <div class="tiny muted" id="hint">الكود اللي بتقراه الكاميرا أو القارئ هو كود الموديل نفسه. الحجز بيتسجل هنا وبس — مش بينقص من رصيد المبيعات.</div>
    <video id="camview" class="hidden" style="width:100%;border-radius:12px;margin-top:8px" playsinline muted></video>
    <button class="btn ghost sm hidden" id="cam-stop" style="margin-top:6px">إيقاف الكاميرا</button>
  </div>
  <div class="card">
    <h3>الكميات المحجوزة</h3>
    <div class="tbl-wrap"><table class="lines" id="pl"><thead>
      <tr><th>الكود</th><th>الصنف</th><th style="width:14%" class="n">الكمية</th><th style="width:22%" class="n">المتاح</th><th style="width:34px"></th></tr>
    </thead><tbody></tbody></table></div>
    <div class="grid g2" style="margin-top:10px">
      ${customerPickerHTML('prck', 'العميل')}
      <div class="field"><label>ملاحظة</label><input class="inp" id="prep-note" placeholder="اختياري"></div>
    </div>
    <div class="row"><button class="btn" id="prep-save">حجز</button>
      <button class="btn ghost" id="prep-clear">مسح</button></div>
  </div>
  <div class="card"><h3>حجوزات قائمة</h3>
    ${taHTML('ta-prep', 'ta-prep-res', 'ابحث باسم العميل أو كود الموديل', S.app._q_prep || '')}
    <div id="preps"><div class="empty">…</div></div></div>`;

  const tb = view.querySelector('#pl tbody');
  const draw = () => {
    tb.innerHTML = lines.map((l, i) => `<tr data-i="${i}">
      <td class="tiny mono">${esc(l.code)}</td>
      <td>${esc(l.name)}${l.colour ? '<div class="tiny muted">' + esc(l.colour) + '</div>' : ''}</td>
      <td class="n"><input data-f="qty" inputmode="numeric" value="${l.qty}"></td>
      <td class="n tiny">${nf(l.available, 0)}</td>
      <td><button class="del" data-del="${i}">×</button></td></tr>`).join('') ||
      '<tr><td colspan="5"><div class="empty">امسح كود صنف لتبدأ</div></td></tr>';
  };
  const addCode = code => {
    const c = String(code || '').trim();
    if (!c) return;
    const it = map[c];
    if (!it) { bad('الكود ' + c + ' غير موجود في الأصناف'); return; }
    const ex = lines.find(l => l.item_id === it.id);
    if (ex) ex.qty += 1;
    else lines.push({ item_id: it.id, code: it.code, name: it.name, colour: it.colour, qty: 1, available: it.qty_available });
    draw(); ok(it.code + ' — ' + it.name);
  };
  const scan = document.getElementById('scan');
  scan.onkeydown = e => { if (e.key === 'Enter') { addCode(scan.value); scan.value = ''; } };
  tb.addEventListener('input', e => {
    const tr = e.target.closest('tr'); if (!tr || e.target.dataset.f !== 'qty') return;
    lines[+tr.dataset.i].qty = Math.max(1, Number(e.target.value) || 1);
  });
  tb.addEventListener('click', e => { const d = e.target.dataset.del; if (d != null) { lines.splice(+d, 1); draw(); } });
  document.getElementById('prep-clear').onclick = () => { lines.length = 0; draw(); };

  document.getElementById('cam').onclick = async () => {
    const v = document.getElementById('camview');
    const stopBtn = document.getElementById('cam-stop');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } catch (e) {
      bad('مش قادر أفتح الكاميرا - اسمح بالوصول للكاميرا من اعدادات المتصفح');
      return;
    }
    v.srcObject = stream;
    v.classList.remove('hidden');
    stopBtn.classList.remove('hidden');
    try { await v.play(); } catch (e) { }
    let detector = null;
    if ('BarcodeDetector' in window) {
      try { detector = new BarcodeDetector({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13'] }); } catch (e) { detector = null; }
    }
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    let stopped = false;
    const stop = () => {
      stopped = true;
      try { stream.getTracks().forEach(t => t.stop()); } catch (e) { }
      v.classList.add('hidden');
      stopBtn.classList.add('hidden');
    };
    stopBtn.onclick = stop;
    const tick = async () => {
      if (stopped) return;
      let val = null;
      if (v.readyState >= 2) {
        if (detector) {
          try { const c = await detector.detect(v); if (c && c.length) val = c[0].rawValue; } catch (e) { }
        }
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
      if (val) { addCode(val); stop(); return; }
      setTimeout(tick, 320);
    };
    tick();
  };

  document.getElementById('prep-save').onclick = async () => {
    if (!lines.length) { bad('لا يوجد أصناف'); return; }
    try {
      await rpc('api_prepare_save', {
        p: { note: document.getElementById('prep-note').value || 'حجز تحضير طلب',
             customer_id: (prpick.current() || {}).id || '',
             lines: lines.map(l => ({ item_id: l.item_id, qty: l.qty })) }
      });
      ok('تم تسجيل الحجز — رصيد المبيعات زي ما هو');
      route();
    } catch (e) { err(e); }
  };

  const prpick = bindCustomerPicker({ prefix: 'prck' });
  const _q = (S.route && S.route.query) || {};
  if (_q.cust) {
    try { const r1 = await sel('v_customer_balances', 'select=*&id=eq.' + enc(_q.cust)); if (r1[0]) prpick.pick(r1[0]); } catch (e) { }
  }

  const drawPreps = async () => {
    const box = document.getElementById('preps');
    if (!box) return;
    const preps = await rpc('api_prepare_list', { p_q: S.app._q_prep || null });
    box.innerHTML = (preps || []).length ? `<div class="tbl-wrap"><table class="tbl">
      <tr><th>العميل</th><th class="n">الأصناف</th><th class="n">القطع</th><th>الوقت</th><th></th></tr>
      ${preps.map(p => `<tr><td>${esc(p.customer_name || p.note || '—')}</td><td class="tiny">${esc(p.codes || '')}</td>
        <td class="n">${nf(p.qty, 0)}</td><td class="tiny">${fmtDate(p.at)}</td>
        <td><button class="btn sm ghost" data-rel="${p.ref_id}">فك الحجز</button></td></tr>`).join('')}
    </table></div>` : '<div class="empty">لا حجوزات</div>';
    box.querySelectorAll('[data-rel]').forEach(b => b.onclick = () => confirmBox('فك الحجز', 'يتشال الحجز المسجل؟', async () => {
      try { await rpc('api_prepare_release', { p_ref: b.dataset.rel }); ok('تم فك الحجز'); route(); } catch (e) { err(e); }
    }, 'فك'));
  };
  window.__prepDraw = drawPreps;
  bindTA(Object.assign({}, TA.prep));
  await drawPreps();
  draw();
};

/* QR labels for model codes */
function qrSvg(text) {
  try {
    if (typeof qrcode !== 'function') return '';
    const q = qrcode(0, 'M');
    q.addData(String(text));
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
  } catch (e) { return ''; }
}
PAGES.qr = async function (view) {
  const q = S.app._q_qr || '';
  let size = S.app._qr_size || localStorage.getItem('mk_qr_size') || 'label40';
  if (!['label40', 'a4big', 'sheet'].includes(size)) size = 'label40';
  const cat = S.app._cat_qr || '';
  const col = S.app._col_qr || '';
  const all = await itemsList('', '', 2000);
  let rows = await itemsList(q, cat, 2000);
  const colours = [...new Set((rows || []).map(i => i.colour).filter(Boolean))].sort();
  if (col) rows = (rows || []).filter(i => (i.colour || '') === col);
  const cats = ['', 'بيبى', 'وسط', 'محير'];
  const counts = {};
  (all || []).forEach(i => { counts[i.category] = (counts[i.category] || 0) + 1; });
  view.innerHTML = `
  <div class="page-title">QR للموديلات
    <div class="sp">
      <button class="btn" id="go">${size === 'label40' ? 'طباعة ملصقات ٤٠×٢٠ مم' : size === 'sheet' ? 'طباعة شيت ملصقات' : 'طباعة — ملصق لكل صفحة'} (${intf((rows || []).length)})</button>
    </div>
  </div>
  <div class="card" style="margin-bottom:10px">
    <div class="small" style="margin-bottom:6px"><b>مقاس الملصق</b> <span class="muted tiny">— اختيارك بيتحفظ ويفضل زي ما هو</span></div>
    <div class="row" style="gap:6px;flex-wrap:wrap">
      ${[['label40', 'ملصق ٤٠×٢٠ مم (New Stock)'], ['a4big', 'A4 — ملصق كبير'], ['sheet', 'شيت A4']]
        .map(([k, l]) => `<button class="btn sm ${size === k ? '' : 'ghost'}" data-size="${k}">${l}</button>`).join('')}
    </div>
    ${size === 'label40' ? '<div class="tiny muted" style="margin-top:6px">كل ملصق صفحة لوحده، ٤٠×٢٠ مم بالظبط، من غير هوامش ولا تصغير — يطبع على XP-370B على ستوك New Stock.</div>' : ''}
  </div>
  <div class="card">
    <div class="row" style="gap:8px;margin-bottom:8px">
      <input class="inp" id="qr-q" placeholder="ابحث بالكود أو الاسم أو اللون" value="${esc(q)}" style="flex:1;min-width:160px">
    </div>
    <div class="row" style="gap:6px;margin-bottom:8px">
      ${cats.map(c => `<button class="btn sm ${cat === c ? '' : 'ghost'}" data-cat="${esc(c)}">${c ? esc(c) + ' (' + intf(counts[c] || 0) + ')' : 'الكل (' + intf((all || []).length) + ')'}</button>`).join('')}
    </div>
    ${colours.length ? `<div class="row" style="gap:6px;margin-bottom:10px">
      <button class="btn sm ${col === '' ? '' : 'ghost'}" data-col="">كل الألوان</button>
      ${colours.map(c => `<button class="btn sm ${col === c ? '' : 'ghost'}" data-col="${esc(c)}">${esc(c)}</button>`).join('')}
    </div>` : ''}
    <p class="small muted">كل ملصق فيه QR بكود الموديل نفسه — يتقرأ بأي قارئ، ويُستخدم في شاشة تحضير الطلب. ${intf((rows || []).length)} صنف معروض.</p>
    <div class="labels" id="qr-grid">${(rows || []).map((i, ix) => `<div class="label" data-code="${esc(i.code)}">
      <div class="t">${esc(i.name)}${i.colour ? ' — ' + esc(i.colour) : ''}</div>
      <div class="c">${esc(i.code)}</div>
      <div class="p">${money(i.wholesale_price)}</div>
      <button class="btn sm ghost no-print" data-print-one="${ix}" style="margin-top:4px;font-size:11px;padding:2px 6px">طباعة الملصق</button></div>`).join('')}</div>
  </div>`;
  const qi = document.getElementById('qr-q');
  qi.oninput = () => {
    clearTimeout(qi._t);
    qi._t = setTimeout(() => { S.app._q_qr = qi.value.trim(); route(); }, 400);
  };
  view.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { S.app._cat_qr = b.dataset.cat; route(); });
  view.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { S.app._col_qr = b.dataset.col; route(); });
  const label40 = i => `<div class="pk lbl40">
      <div class="q">${qrSvg(i.code) || ''}</div>
      <div class="d">
        <div class="code">${esc(i.code)}</div>
        <div class="nm">${esc(i.name)}${i.colour ? ' — ' + esc(i.colour) : ''}</div>
        <div class="pr">${money(i.wholesale_price)}</div>
      </div>
    </div>`;
  const bigA4 = i => `<div class="pk pk-page" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:255mm;text-align:center">
      <div style="width:95mm;height:95mm">${qrSvg(i.code) || ''}</div>
      <div style="font-size:34pt;font-weight:800;margin-top:8mm;letter-spacing:2px">${esc(i.code)}</div>
      <div style="font-size:13pt;margin-top:4mm">${esc(i.name)}${i.colour ? ' — ' + esc(i.colour) : ''}</div>
      <div style="font-size:11pt;margin-top:2mm">${money(i.wholesale_price)}</div>
    </div>`;
  const printOne = list => size === 'label40'
    ? printDocs(list.map(label40), { page: '40mm 20mm' })
    : printDocs(list.map(bigA4));
  view.querySelectorAll('[data-size]').forEach(b => b.onclick = () => {
    S.app._qr_size = b.dataset.size;
    try { localStorage.setItem('mk_qr_size', b.dataset.size); } catch (e) {}
    route();
  });
  document.getElementById('go').onclick = () => {
    if (!(rows || []).length) { bad('مفيش أصناف مطابقة'); return; }
    if (size === 'sheet') { document.getElementById('go-sheet').click(); return; }
    printOne(rows);
  };
  view.querySelectorAll('[data-print-one]').forEach(b => b.onclick = () => {
    const it = rows[+b.dataset.printOne];
    if (it) printOne([it]);
  });
  const sheetBtn = document.getElementById('go-sheet') || document.createElement('button');
  sheetBtn.onclick = () => {
    if (!(rows || []).length) { bad('مفيش أصناف مطابقة'); return; }
    const per = 24, pages = Math.ceil(rows.length / per);
    const out = [];
    for (let p = 0; p < pages; p++) {
      out.push(`<div class="pk pk-page">
        <div class="pk-title">ملصقات الموديلات</div>
        <div class="labels" style="grid-template-columns:repeat(4,1fr)">
        ${rows.slice(p * per, (p + 1) * per).map(i => `<div class="label">
          <div style="width:100%">${qrSvg(i.code) || ''}</div>
          <div class="c">${esc(i.code)}</div>
          <div class="t">${esc(i.name)}${i.colour ? ' — ' + esc(i.colour) : ''}</div>
        </div>`).join('')}</div></div>`);
    }
    printDocs(out);
  };
};
