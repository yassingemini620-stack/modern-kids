/* ===== Modern Kids — core ===== */
const SUPABASE_URL = 'https://ekvwefdmkzbarjugtabq.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVrdndlZmRta3piYXJqdWd0YWJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MDQzNjIsImV4cCI6MjExMzM4MDM2Mn0.nDX3diA6T5zK3ozNjwf0mSqomOR-zkrKg89GdxUoA98';

const S = {
  token: localStorage.getItem('mk_token') || '',
  staff: null,
  route: { page: 'dashboard', id: null },
  cache: {},
  app: {}
};

/* ---------- api ---------- */
async function api(path, opts = {}) {
  const headers = Object.assign({
    apikey: ANON_KEY,
    Authorization: 'Bearer ' + ANON_KEY,
    'x-session-token': S.token,
    'Content-Type': 'application/json'
  }, opts.headers || {});
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, Object.assign({}, opts, { headers }));
  const txt = await res.text();
  if (!res.ok) {
    let msg = txt;
    try { const j = JSON.parse(txt); msg = j.message || j.hint || txt; } catch (e) {}
    throw new Error(msg || ('HTTP ' + res.status));
  }
  if (!txt) return null;
  try { return JSON.parse(txt); } catch (e) { return txt; }
}
const rpc = (fn, args = {}) => api('rpc/' + fn, { method: 'POST', body: JSON.stringify(args) });
const sel = (table, q) => api(table + (q ? '?' + q : ''));
const enc = encodeURIComponent;

/* ---------- permissions ---------- */
function can(p) {
  if (!S.staff) return false;
  if (S.staff.is_admin) return true;
  return (S.staff.perms || []).indexOf(p) >= 0;
}
const canAny = (...ps) => ps.some(can);

/* ---------- formatting ---------- */
const AR_D = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const arNum = s => String(s).replace(/[0-9]/g, d => AR_D[+d]);
const nf = (v, d = 2) => (Number(v) || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const money = v => nf(v, 2);
const intf = v => nf(v, 0);
const pct = v => (v == null ? '—' : nf(v, 1) + '%');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function fmtDate(iso) {
  if (!iso) return '—';
  const p = String(iso).slice(0, 10).split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
}

/* ---------- dates: day-first (dd/mm/yyyy) ---------- */
function dISO(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (!m) return '';
  let d = +m[1], mo = +m[2], y = +m[3];
  if (y < 100) y += 2000;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
  return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
function balDir(b) {
  b = Number(b || 0);
  return b > 0.004 ? { c: 'r', l: 'عليه', t: 'مديونية على العميل' }
    : b < -0.004 ? { c: 'g', l: 'له', t: 'رصيد للعميل عندنا' }
      : { c: 'm', l: 'لا شيء', t: 'الحساب مسدد بالكامل' };
}
function fmtDateAr(iso) { return arNum(fmtDate(iso)); }
function periodPresets() {
  const t = todayISO();
  const d = new Date(t + 'T00:00:00');
  const mStart = t.slice(0, 8) + '01';
  const prevMEnd = addDays(mStart, -1);
  const prevMStart = prevMEnd.slice(0, 8) + '01';
  return {
    thisMonth: { from: mStart, to: t, label: 'هذا الشهر' },
    lastMonth: { from: prevMStart, to: prevMEnd, label: 'الشهر الماضي' },
    last30: { from: addDays(t, -29), to: t, label: 'آخر ٣٠ يوم' },
    last7: { from: addDays(t, -6), to: t, label: 'آخر ٧ أيام' },
    year: { from: d.getFullYear() + '-01-01', to: t, label: 'هذه السنة' }
  };
}

/* ---------- ui ---------- */
function toast(msg, kind) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast on ' + (kind || '');
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = 'toast ' + (kind || ''); }, 2600);
}
function ok(m) { toast(m, 'ok'); }
function bad(m) { toast(m, 'err'); }
function err(e) { console.error(e); bad(e && e.message ? e.message : String(e)); }

function openModal(html, opts) {
  const back = document.getElementById('modal');
  document.getElementById('modal-box').innerHTML = html;
  back.hidden = false;
  if (opts && opts.onMount) opts.onMount(document.getElementById('modal-box'));
  return document.getElementById('modal-box');
}
function closeModal() { document.getElementById('modal').hidden = true; }
document.addEventListener('click', e => {
  if (e.target.id === 'modal') closeModal();
});

function confirmBox(title, text, onYes, yesLabel) {
  openModal(`<h3>${esc(title)}</h3><p class="muted">${esc(text || '')}</p>
    <div class="foot"><button class="btn ghost" id="cb-no">إلغاء</button>
    <button class="btn r" id="cb-yes">${esc(yesLabel || 'تأكيد')}</button></div>`, {
    onMount(box) {
      box.querySelector('#cb-no').onclick = closeModal;
      box.querySelector('#cb-yes').onclick = () => { closeModal(); onYes(); };
    }
  });
}

/* ---------- data helpers ---------- */
async function loadAppSettings() {
  const rows = await sel('settings', 'select=*');
  S.app = {};
  (rows || []).forEach(r => { S.app[r.key] = r.value; });
  return S.app;
}
function setting(k, d) { return (S.app && S.app[k] != null) ? S.app[k] : d; }


/* ---------- list search ---------- */
const LIST_LIMIT = 1000;
/* fetch every row, paging past the server's per-request row cap */
async function selAll(path, pageSize) {
  const ps = pageSize || 1000;
  const base = path.replace(/([?&])limit=\d+/g, '$1').replace(/[?&]$/, '');
  const sep = base.includes('?') ? '&' : '?';
  const at = off => base + sep + 'limit=' + ps + '&offset=' + off;
  let out = [], off = 0;
  for (let i = 0; i < 20; i++) {
    /* two chunks per round trip - halves the wait on big lists (customers = 1,422) */
    const pair = await Promise.all([sel(at(off)), sel(at(off + ps))]);
    const a = pair[0] || [], b = pair[1] || [];
    out = out.concat(a);
    if (a.length < ps) break;
    out = out.concat(b);
    if (b.length < ps) break;
    off += ps * 2;
  }
  return out;
}
/* ---------- excel export ---------- */
const PAGE_AR = { items: 'الأصناف', customers: 'العملاء', invoices: 'الفواتير', payments: 'التحصيلات',
  returns: 'المرتجعات', inventory: 'المخزن', reports: 'التقارير', orders: 'الطلبات',
  sales: 'المبيعات', prep: 'التحضير', dashboard: 'الرئيسية', staff: 'الموظفين' };

function xlCell(v) {
  const t = String(v == null ? '' : v).replace(/[\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (/^0\d+$/.test(t)) return t;                       /* 01028293000 keeps its zero */
  if (t.length >= 12 && /^\d+$/.test(t)) return t;      /* long digit strings stay text */
  if (/\//.test(t)) return t;                           /* codes like 1631/1 stay text */
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) || /^-?\d+(\.\d+)?$/.test(t)) return Number(t.replace(/,/g, ''));
  return t;
}
function xlSave(fileBase, sheetName, headers, rows, widths) {
  const aoa = [headers].concat(rows);
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  if (widths) ws['!cols'] = widths.map(w => ({ wch: w }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName || 'ورقة1');
  XLSX.writeFile(wb, fileBase + '-' + todayISO() + '.xlsx');
}
/* read a rendered table: buttons/inputs are not data, header-less action columns are dropped,
   empty-state rows are dropped */
function xlFromTable(tbl) {
  const trs = [...tbl.querySelectorAll('tr')].filter(tr => !tr.querySelector('.empty'));
  const rows = trs.map(tr => [...tr.children].map(td => (td.querySelector('button, input, select') ? '' : xlCell(td.innerText))));
  const width = Math.max(0, ...rows.map(r => r.length));
  const head = rows[0] || [];
  const keep = [];
  for (let c = 0; c < width; c++) {
    if (!String(head[c] == null ? '' : head[c]).trim()) continue;      /* no header = action column */
    if (rows.slice(1).every(r => r[c] === '' || r[c] === undefined)) continue;
    keep.push(c);
  }
  return rows.map(r => keep.map(c => (r[c] === undefined ? '' : r[c]))).filter(r => r.some(c => c !== ''));
}

/* a small «تصدير إكسل» on every card that shows a table: exports exactly what is on screen */
function attachTableExports() {
  const view = document.getElementById('view');
  if (!view) return;
  const page = (S.route && S.route.page) || '';
  if (page === 'items') return;              /* the items page has its own balances export */
  view.querySelectorAll('.card').forEach(card => {
    if (card.dataset.expBound) return;
    const tbl = card.querySelector('table.tbl, table.lines');
    if (!tbl || tbl.querySelectorAll('tr').length < 2) return;
    card.dataset.expBound = '1';
    const bar = document.createElement('div');
    bar.className = 'row no-print exp-bar';
    const b = document.createElement('button');
    b.className = 'btn sm ghost exp-tbl';
    b.textContent = 'تصدير إكسل';
    bar.appendChild(b);
    const anchorEl = tbl.closest('.tbl-wrap') || tbl;
    anchorEl.parentNode.insertBefore(bar, anchorEl);
    b.onclick = () => {
      try {
        const aoa = xlFromTable(tbl);
        if (aoa.length < 2) { bad('مفيش صفوف للتصدير'); return; }
        const head = aoa.shift();
        const t = ((card.querySelector('h3') || {}).innerText || '').trim();
        const rep = { sales: 'مقارنة المبيعات', balances: 'أرصدة العملاء', stock: 'المخزون', profit: 'الأرباح',
          topitems: 'الأصناف الأكثر مبيعًا', slow: 'الأصناف الراكدة', buyers: 'العملاء الأكثر شراءً' };
        const name = (t || (page === 'reports' && rep[(S.route || {}).id]) || PAGE_AR[page] || 'تقرير').slice(0, 30);
        xlSave(name, name.slice(0, 28), head, aoa, head.map(h => Math.min(46, Math.max(12, String(h).length + 8))));
        ok('تم تصدير ' + intf(aoa.length) + ' صف');
      } catch (e) { err('التصدير فشل: ' + (e && e.message ? e.message : e)); }
    };
  });
}
let __expTimer = null;
function watchExports() {
  const view = document.getElementById('view');
  if (!view || !window.MutationObserver) return;
  if (window.__expObs) window.__expObs.disconnect();
  window.__expObs = new MutationObserver(() => {
    clearTimeout(__expTimer);
    __expTimer = setTimeout(() => { try { attachTableExports(); } catch (e) {} }, 120);
  });
  window.__expObs.observe(view, { childList: true, subtree: true });
}

function searchInput(id, ph, val) {
  return `<div class="search"><input class="inp" id="${id}" placeholder="${ph}" value="${esc(val || '')}" autocomplete="off"></div>`;
}
function onSearch(id, run) {
  const el = document.getElementById(id);
  if (!el) return;
  let t;
  el.oninput = () => {
    clearTimeout(t);
    t = setTimeout(async () => {
      const pos = el.selectionStart, v = el.value;
      try { await run(v.trim()); } catch (e) { err(e); }
      const n = document.getElementById(id);
      if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }
    }, 260);
  };
}

/* ---------- live search (typeahead) ---------- */
function taHTML(inputId, resId, ph, val) {
  return `<div class="search"><input class="inp" id="${inputId}" placeholder="${ph}" value="${esc(val || '')}" autocomplete="off"></div>
  <div id="${resId}" class="ta-box" style="display:none"></div>`;
}
function bindTA(o) {
  const inp = document.getElementById(o.inputId);
  const box = document.getElementById(o.resId);
  if (!inp || !box) return null;
  let t, seq = 0;
  const list = () => (o.listId ? document.getElementById(o.listId) : null);
  const hide = () => {
    box.style.display = 'none'; box.innerHTML = '';
    const l = list(); if (l) l.style.display = '';
  };
  const show = html => {
    box.innerHTML = html; box.style.display = '';
    const l = list(); if (l) l.style.display = 'none';
  };
  inp.oninput = () => {
    const q = inp.value.trim();
    if (!q) { seq++; hide(); return; }
    clearTimeout(t);
    const my = ++seq;
    t = setTimeout(async () => {
      try {
        const rows = await o.fetch(q);
        if (my !== seq) return;
        if (!rows || !rows.length) {
          show('<div class="card" style="margin:0;padding:14px"><div class="small muted">لا يوجد مطابق لـ «' + esc(q) + '»</div></div>');
          return;
        }
        show(rows.map((r, i) => '<div class="ta-row" data-i="' + i + '">' + o.row(r) + '</div>').join(''));
        box.querySelectorAll('.ta-row').forEach(el => {
          el.onclick = () => { const r = rows[+el.dataset.i]; o.pick(r, { inp, hide }); };
        });
      } catch (e) { err(e); }
    }, 230);
  };
  inp.onkeydown = e => { if (e.key === 'Escape') { inp.value = ''; seq++; hide(); } };
  return { hide, box };
}

/* ---------- customer picker used by every create form ---------- */
function customerPickerHTML(prefix, label) {
  return `<div class="field"><label>${label || 'العميل'}</label>
    <input class="inp" id="${prefix}-q" placeholder="ابحث بالاسم أو التليفون أو المحل" autocomplete="off">
    <div id="${prefix}-res" style="display:none;margin-top:6px"></div>
    <div id="${prefix}-sel" style="margin-top:6px"></div>
  </div>`;
}
function bindCustomerPicker(o) {
  const cs = document.getElementById(o.prefix + '-q');
  const resBox = document.getElementById(o.prefix + '-res');
  const selBox = document.getElementById(o.prefix + '-sel');
  if (!cs || !resBox || !selBox) return null;
  let seq = 0, timer = null, current = null;
  function show(c) {
    const bal = Number(c.balance || 0), d = balDir(bal);
    const code = c.code || c.legacy_code || '';
    selBox.innerHTML = `<div style="margin:0;padding:10px 12px;border:1.5px solid var(--blue);border-radius:12px;background:#f7fbff">
        <b style="font-size:15px">${esc(c.name)}</b>${c.shop_name ? ' <span class="tiny muted">— ' + esc(c.shop_name) + '</span>' : ''}
        <div class="tiny muted" style="margin-top:2px">${esc(c.phone || '')}${c.address ? ' — ' + esc(c.address) : ''}</div>
        ${code ? '<div class="tiny muted">كود: ' + esc(code) + '</div>' : ''}</div>`;
  }
  function pick(c) {
    seq++;
    current = c;
    cs.value = c.name;
    resBox.style.display = 'none';
    show(c);
    if (o.onPick) o.onPick(c);
    try {
      const r = selBox.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 40 || r.top < 0) selBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) { }
  }
  function results(list, q) {
    if (!list.length) {
      resBox.innerHTML = `<div class="card" style="margin:0;padding:12px">
        <div class="small">لا يوجد عميل مطابق لـ «${esc(q)}»</div>
        ${can('customers.create') ? '<button class="btn sm" id="' + o.prefix + '-new" style="margin-top:8px">+ إضافة عميل جديد بهذا الاسم</button>' : ''}</div>`;
      resBox.style.display = '';
      const nb = document.getElementById(o.prefix + '-new');
      if (nb) nb.onclick = () => newCustomerInline(q, pick);
      return;
    }
    resBox.innerHTML = list.map((c, i) => {
      const d = balDir(c.balance);
      return `<div class="ta-row" data-i="${i}">
        <div class="ta-main"><b>${esc(c.name)}</b>${c.shop_name ? ' — ' + esc(c.shop_name) : ''}
          <div class="tiny muted">${esc(c.phone || '')} ${esc(c.address || '')}</div></div>
        <div class="ta-side"><b>${money(Math.abs(Number(c.balance || 0)))}</b>
          <div><span class="pill ${d.c}" style="font-size:11px">${d.l}</span></div></div></div>`;
    }).join('');
    resBox.style.display = '';
    resBox.querySelectorAll('.ta-row').forEach(el => el.onclick = () => pick(list[+el.dataset.i]));
  }
  cs.oninput = () => {
    const q = cs.value.trim();
    selBox.innerHTML = '';
    current = null;
    if (!q) { resBox.style.display = 'none'; return; }
    clearTimeout(timer);
    const my = ++seq;
    timer = setTimeout(async () => {
      try {
        const list = await customersList(q);
        if (my !== seq) return;
        if (list.length === 1 && q.length >= 3) { pick(list[0]); return; }
        results(list, q);
      } catch (e) { err(e); }
    }, 280);
  };
  return { pick, current: function () { return current; } };
}
function newCustomerInline(name, onCreated) {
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
          const r = await rpc('api_save_customer', { p: {
            name: nm, shop_name: box.querySelector('#nc-shop').value.trim(),
            phone: box.querySelector('#nc-phone').value.trim(),
            address: box.querySelector('#nc-addr').value.trim(), opening_balance: 0 } });
          closeModal();
          const row = (await sel('v_customer_balances', 'select=*&id=eq.' + r.id))[0];
          if (onCreated) onCreated(row || { id: r.id, name: nm, balance: 0 });
          ok('تم إنشاء العميل واختياره');
        } catch (e) { err(e); }
      };
    }
  });
}
async function customersList(q) {
  if (q) return sel('v_customer_balances?select=*&order=name.asc&limit=50&or=(name.ilike.*' + enc(q) + '*,shop_name.ilike.*' + enc(q) + '*,phone.ilike.*' + enc(q) + '*,code.ilike.*' + enc(q) + '*)');
  return selAll('v_customer_balances?select=*&order=name.asc');
}
async function itemsList(q, cat, limit) {
  let path = 'v_item_stock?select=*&order=code.asc';
  if (cat) path += '&category=eq.' + enc(cat);
  if (q) path += '&or=(name.ilike.*' + enc(q) + '*,code.ilike.*' + enc(q) + '*,barcode.eq.' + enc(q) + '*,colour.ilike.*' + enc(q) + '*)';
  if (q || limit) return sel(path + '&limit=' + (limit || 50));
  return selAll(path);
}

/* code order: 999 < 1000 < 1000/1 < 1000/2 < 1000/10 */
function natCmp(a, b) {
  const A = String(a == null ? '' : a), B = String(b == null ? '' : b);
  const re = /(\d+)|(\D+)/g;
  const pa = A.match(re) || [], pb = B.match(re) || [];
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i], y = pb[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const nx = /^\d/.test(x), ny = /^\d/.test(y);
    if (nx && ny) { const d = Number(x) - Number(y); if (d) return d; }
    else { if (x !== y) return x < y ? -1 : 1; }
  }
  return A < B ? -1 : A > B ? 1 : 0;
}

/* ---------- auth ---------- */
async function doLogin(name, pin) {
  const r = await rpc('api_login', { p_name: name, p_pin: pin });
  if (!r || !r.ok) {
    const map = { bad_login: 'الاسم أو كلمة السر غلط', locked: 'محاولات كتير - الحساب مقفول مؤقتًا، جرّب بعد شوية' };
    throw new Error(map[r && r.error] || 'تعذر الدخول');
  }
  S.token = r.token;
  localStorage.setItem('mk_token', r.token);
  S.staff = r.staff;
  return r.staff;
}
async function boot() {
  if (!S.token) return renderLogin();
  try {
    const r = await rpc('api_me');
    if (!r || !r.ok) throw new Error('no session');
    S.staff = r.staff;
    await loadAppSettings();
    renderShell();
    route();
  } catch (e) {
    localStorage.removeItem('mk_token');
    S.token = '';
    renderLogin();
  }
}
function renderLogin() {
  document.getElementById('root').innerHTML = `
  <div class="login-wrap"><div class="login-card">
    <img src="assets/logo.png" alt="Modern Kids">
    <h2>تسجيل الدخول</h2>
    <div class="field"><label>الاسم</label>
      <input class="inp" id="lg-name" autocomplete="username" placeholder="اكتب اسمك"></div>
    <div class="field"><label>كلمة السر (٤ أرقام)</label>
      <input class="inp pin-inp" id="lg-pin" inputmode="numeric" maxlength="4" autocomplete="current-password" placeholder="••••"></div>
    <div class="err" id="lg-err"></div>
    <button class="btn wide" id="lg-go" style="margin-top:8px">دخول</button>
  </div></div>`;
  const go = async () => {
    const name = document.getElementById('lg-name').value.trim();
    const pin = document.getElementById('lg-pin').value.trim();
    const errEl = document.getElementById('lg-err');
    if (!name || !/^\d{4}$/.test(pin)) { errEl.textContent = 'اكتب الاسم وكلمة سر من ٤ أرقام'; return; }
    const btn = document.getElementById('lg-go');
    btn.disabled = true; btn.textContent = '...';
    try {
      await doLogin(name, pin);
      await loadAppSettings();
      renderShell();
      const first = visibleRoutes()[0];
      location.hash = '#/' + (first ? first.id : 'dashboard');
      route();
    } catch (e) {
      errEl.textContent = e.message;
      btn.disabled = false; btn.textContent = 'دخول';
    }
  };
  document.getElementById('lg-go').onclick = go;
  document.getElementById('lg-pin').onkeydown = e => { if (e.key === 'Enter') go(); };
  document.getElementById('lg-name').onkeydown = e => { if (e.key === 'Enter') document.getElementById('lg-pin').focus(); };
  document.getElementById('lg-name').focus();
}

/* ---------- shell ---------- */
const ROUTES = [
  { id: 'dashboard', label: 'الرئيسية', icon: '🏠', perm: 'dashboard.view' },
  { id: 'invoices', label: 'الفواتير', icon: '🧾', perm: 'invoices.view' },
  { id: 'returns', label: 'المرتجعات', icon: '↩️', perm: 'returns.view' },
  { id: 'vouchers', label: 'إذونات الصرف', icon: '📤', perm: 'invoices.view', hidden: true },
  { id: 'payments', label: 'التحصيلات', icon: '💰', perm: 'payments.view' },
  { id: 'customers', label: 'العملاء', icon: '👥', perm: 'customers.view' },
  { id: 'items', label: 'الأصناف', icon: '📦', perm: 'items.view' },
  { id: 'inventory', label: 'المخزن', icon: '🏬', perm: 'inventory.view' },
  { id: 'prepare', label: 'تحضير', icon: '📷', perm: 'inventory.move' },
  { id: 'qr', label: 'QR', icon: '🔳', perm: 'items.view' },
  { id: 'orders', label: 'الطلبات', icon: '📋', perm: 'orders.view' },
  { id: 'reports', label: 'التقارير', icon: '📊', perm: 'reports.sales' },
  { id: 'staff', label: 'الموظفون', icon: '🔑', perm: 'staff.view' },
  { id: 'settings', label: 'الإعدادات', icon: '⚙️', perm: 'settings.view' }
];
function visibleRoutes() {
  return ROUTES.filter(r => can(r.perm) || (r.id === 'reports' && canAny('reports.sales', 'reports.customers', 'reports.inventory', 'reports.profit')));
}
function renderShell() {
  const nav = visibleRoutes().filter(r => !r.hidden).map(r =>
    `<a href="#/${r.id}" data-nav="${r.id}"><span class="ico">${r.icon}</span><span>${r.label}</span></a>`).join('');
  document.getElementById('root').innerHTML = `
  <div class="topbar">
    <img src="assets/logo.png" alt="Modern Kids">
    <div class="who"><b>${esc(S.staff.name)}</b>${esc(S.staff.job_title || (S.staff.is_admin ? 'مدير' : 'موظف'))}</div>
    <button class="btn sm ghost" id="btn-out">خروج</button>
  </div>
  <nav class="nav">${nav}</nav>
  <div class="wrap" id="view"></div>`;
  document.getElementById('btn-out').onclick = () => confirmBox('خروج', 'تسجيل الخروج من الحساب؟', async () => {
    try { await rpc('api_logout'); } catch (e) {}
    localStorage.removeItem('mk_token'); S.token = ''; S.staff = null; renderLogin();
  }, 'خروج');
}
function route() {
  const m = document.getElementById('modal');
  if (m && !m.hidden) closeModal();
  const raw = (location.hash || '#/dashboard').replace(/^#\//, '');
  const [pathPart, queryPart] = raw.split('?');
  const [page, id] = pathPart.split('/');
  const query = {};
  if (queryPart) queryPart.split('&').forEach(kv => { const [k, v] = kv.split('='); if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
  S.route = { page: page || 'dashboard', id: id || null, query };
  document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === S.route.page));
  const view = document.getElementById('view');
  if (!view) return;
  const fn = window.PAGES && window.PAGES[S.route.page];
  if (!fn) { view.innerHTML = '<div class="empty">الصفحة غير موجودة</div>'; return; }
  const allowed = visibleRoutes().map(r => r.id);
  if (allowed.indexOf(S.route.page) < 0) {
    const f = visibleRoutes()[0];
    view.innerHTML = '<div class="card" style="text-align:center;padding:34px 18px"><div style="font-size:34px">🔒</div>' +
      '<h3 style="justify-content:center;margin-top:8px">لا تملك صلاحية على هذه الصفحة</h3>' +
      '<p class="small muted">اطلب من المدير يفتح لك الصلاحية.</p>' +
      (f ? '<a class="btn" href="#/' + f.id + '">' + f.label + '</a>' : '') + '</div>';
    return;
  }
  view.innerHTML = '<div class="card" style="padding:16px 14px"><div class="loadbar"><span class="spin"></span> لحظة…</div></div>';
  Promise.resolve(fn(view, S.route.id))
    .then(() => { try { attachTableExports(); watchExports(); } catch (e) {} })
    .catch(e => { err(e); view.innerHTML = '<div class="empty">حصل خطأ في التحميل</div>'; });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
