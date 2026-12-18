/* ===== برج ماوا ↔ متجر زينة + فيسبوك =====
   طبقة الربط (slice 2). ملف مستقل بيضيف ٣ غرف للبرج:
   المخزون (حقيقي من Supabase)، الطلبات، ورسايل فيسبوك (الاتنين من سيرفر المتجر).
   البرج مبيبعتش أي رسالة لعميل: الإرسال من لوحة المتجر بس. */
(function () {
  'use strict';

  var STORE = 'https://zaina-store-production.up.railway.app';
  var SB = 'https://kbdsqypwcgzolhzwziuo.supabase.co';
  var SBK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtiZHNxeXB3Y2d6b2xoend6aXVvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1OTUzNTIsImV4cCI6MjExMjE3MTM1Mn0.rK-_1KlH6wuJXXrHqDHXEmOvs6n07Oaskroy1kLKElw';
  var TKEY = 'mawa_store_tok';
  var SKEY = 'mawa_stock_v2';
  var TTL = 10 * 60 * 1000;

  function el(tag, p) { return Object.assign(document.createElement(tag), p || {}); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function fmt(n) { return n == null || isNaN(n) ? '—' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function hhmm(iso) { try { var d = new Date(iso); return d.toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function toast(msg) {
    var t = document.getElementById('mwToast');
    if (!t) { t = el('div', { id: 'mwToast' }); document.getElementById('app').appendChild(t); }
    t.textContent = msg; t.style.opacity = 1;
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = 0; }, 2600);
  }

  var css = el('style');
  css.textContent = [
    '#mwToast{position:absolute;left:50%;bottom:170px;transform:translateX(-50%);background:rgba(20,33,58,.97);border:1px solid var(--acc);color:#fff;padding:7px 13px;border-radius:9px;font-size:12px;opacity:0;transition:opacity .3s;pointer-events:none;z-index:30}',
    '.mwP{position:absolute;inset:8px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px;display:none;flex-direction:column;gap:9px;overflow:auto;z-index:9}',
    '.mwP.open{display:flex}',
    '.mwH{display:flex;justify-content:space-between;align-items:center;gap:8px}',
    '.mwH b{color:var(--acc);font-size:14px}',
    '.mwNote{font-size:11px;color:var(--mut);line-height:1.6}',
    '.mwWarn{border:1px solid #f06a6a;background:rgba(240,106,106,.10);color:#ffc0c0;border-radius:8px;padding:7px 9px;font-size:11.5px;line-height:1.65}',
    '.mwOk{border:1px solid #5cc27a;background:rgba(92,194,122,.10);color:#bde8cb;border-radius:8px;padding:7px 9px;font-size:11.5px;line-height:1.65}',
    'button:disabled{opacity:.45;cursor:not-allowed}',
    '.mwGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px}',
    '.mwK{border:1px solid var(--line);border-radius:10px;padding:8px 6px;text-align:center}',
    '.mwK b{display:block;font-size:17px;color:var(--acc)}',
    '.mwK span{font-size:11px;color:var(--mut)}',
    '.mwK.warn b{color:#f06a6a}.mwK.ok b{color:#5cc27a}',
    '.mwRow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.mwIn{font:inherit;font-size:13px;background:#222a38;color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:8px;flex:1 1 120px;min-width:0}',
    '.mwTa{width:100%;min-height:70px;font:inherit;font-size:12px;background:#0f1115;color:inherit;border:1px solid var(--line);border-radius:8px;padding:7px}',
    '.mwItem{border:1px solid var(--line);border-radius:10px;padding:8px;font-size:12px;cursor:pointer}',
    '.mwItem:hover{border-color:var(--acc)}',
    '.mwItem b{color:var(--acc)}',
    '.mwItem small{display:block;color:var(--mut);font-size:11px;margin-top:3px}',
    '.mwMsg{border-bottom:1px dashed var(--line);padding:6px 0;font-size:12px;line-height:1.5}',
    '.mwMsg.me{background:rgba(245,185,66,.06)}',
    '.mwMsg i{display:block;color:var(--mut);font-size:10px;font-style:normal}',
    '.mwBadge{font-size:10px;border:1px solid var(--line);border-radius:20px;padding:2px 7px;color:var(--mut)}',
    '.mwBadge.on{border-color:#5cc27a;color:#5cc27a}.mwBadge.off{border-color:#f06a6a;color:#f06a6a}',
    'table.mwT{width:100%;border-collapse:collapse;font-size:12px}',
    'table.mwT th,table.mwT td{border-bottom:1px solid var(--line);padding:5px 4px;text-align:right}',
    'table.mwT th{color:var(--mut);font-weight:600;font-size:11px}'
  ].join('');
  document.head.appendChild(css);

  // ---------- سيرفر المتجر ----------
  function token() { try { return sessionStorage.getItem(TKEY) || ''; } catch (e) { return ''; } }
  function setToken(v) { try { v ? sessionStorage.setItem(TKEY, v) : sessionStorage.removeItem(TKEY); } catch (e) {} }
  // الصلاحيات بتيجي مع تسجيل الدخول ({token,name,perms}). بنستخدمها نخفي الغرف اللي الحساب مالوش صلاحية عليها.
  // الحماية الحقيقية على السيرفر: كل نداء بيتشيك على orders / fbmessages.
  var PKEY = 'mawa_store_perms';
  function perms() { try { var v = sessionStorage.getItem(PKEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function setPerms(a) { try { a ? sessionStorage.setItem(PKEY, JSON.stringify(a)) : sessionStorage.removeItem(PKEY); } catch (e) {} }
  // مش معروفة (قبل الدخول) => نعرض الغرف كلها عشان يقدر يسجل؛ بعد الدخول بنعرض المسموح بس.
  function can(room) { var p = perms(); return !p || p.indexOf(room) >= 0; }

  function storeGet(path) {
    var h = {};
    if (token()) h['Authorization'] = 'Bearer ' + token();
    return fetch(STORE + path, { headers: h }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, data: j }; });
    });
  }
  function storePost(path, body) {
    return fetch(STORE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, data: j }; }); });
  }
  function storePostAuth(path, body) {
    var h = { 'Content-Type': 'application/json' };
    if (token()) h['Authorization'] = 'Bearer ' + token();
    return fetch(STORE + path, { method: 'POST', headers: h, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, data: j }; }); });
  }
  function storeDelete(path) {
    // السيرفر بيقبل تعديلات JSON بس (حماية من CSRF)، فلازم Content-Type حتى في الحذف.
    var h = { 'Content-Type': 'application/json' };
    if (token()) h['Authorization'] = 'Bearer ' + token();
    return fetch(STORE + path, { method: 'DELETE', headers: h, body: '{}' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, data: j }; }); });
  }
  function reason(st, d) {
    if (st === 0) return 'مش قادر أوصل لسيرفر المتجر من المتصفح.';
    if (st === 404) return 'سيرفر المتجر لسه مفيهوش نقطة الربط (/api/tower). محتاجة تتنشر على السيرفر الأول.';
    if (st === 401) return 'محتاج تسجيل دخول بحساب موظف من المتجر.';
    if (st === 403) return 'الحساب ده مش مساله الصلاحية المطلوبة.';
    if (st === 429) return 'محاولات كتير. استنى شوية وجرب تاني.';
    return 'السيرفر رد بـ' + st + (d && d.error ? ' (' + d.error + ')' : '') + '.';
  }

  // ---------- غرفة عامة ----------
  function room(id, title, sub) {
    var p = el('div', { id: id, className: 'mwP' });
    var h = el('div', { className: 'mwH' });
    var b = el('b', { textContent: title });
    var right = el('div', { className: 'mwRow' });
    var badge = el('span', { className: 'mwBadge', textContent: sub || '' });
    var close = el('button', { textContent: 'إغلاق', onclick: function () { p.classList.remove('open'); } });
    right.append(badge, close);
    h.append(b, right);
    var body = el('div', {});
    p.append(h, body);
    document.getElementById('app').appendChild(p);
    return { root: p, body: body, badge: badge, title: title };
  }

  function authBox(host, hint, onDone) {
    host.textContent = '';
    var box = el('div', { className: 'mwItem' });
    box.style.cursor = 'default';
    var t = el('div', { className: 'mwNote' });
    t.innerHTML = hint;
    var u = el('input', { className: 'mwIn', placeholder: 'اسم المستخدم في المتجر' });
    var pw = el('input', { className: 'mwIn', type: 'password', placeholder: 'كلمة المرور' });
    var go = el('button', { className: 'go', textContent: 'دخول' });
    var msg = el('div', { className: 'mwNote' });
    var row1 = el('div', { className: 'mwRow' }); row1.append(u);
    var row2 = el('div', { className: 'mwRow' }); row2.append(pw, go);
    go.onclick = function () {
      var un = u.value.trim(), ps = pw.value;
      if (!un || !ps) { msg.textContent = 'اكتب اسم المستخدم وكلمة المرور.'; return; }
      go.disabled = true; msg.textContent = 'بيدخل…';
      storePost('/api/tower/login', { username: un, password: ps }).then(function (r) {
        go.disabled = false;
        if (r.status === 200 && r.data && r.data.token) {
          setToken(r.data.token); setPerms(r.data.perms || null); pw.value = ''; msg.textContent = '';
          paintBar(); probeStaff();
          onDone(r.data);
        } else if (r.status === 401) { msg.textContent = 'اسم المستخدم أو كلمة المرور غلط.'; }
        else if (r.status === 403) { msg.textContent = 'الحساب ده مش مسموح له يدخل البرج.'; }
        else { msg.textContent = reason(r.status, r.data); }
      }).catch(function () { go.disabled = false; msg.textContent = reason(0); });
    };
    pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
    box.append(t, row1, row2, msg);
    host.appendChild(box);
  }

  function storeLink(label) {
    var a = el('a', { href: STORE + '/#/admin', target: '_blank', rel: 'noopener' });
    a.textContent = label;
    a.style.cssText = 'font-size:11px;color:var(--acc)';
    return a;
  }

  // ================= المخزون =================
  var stockRoom = room('mwStock', 'المخزون', 'من قاعدة بيانات المتجر');
  var stockBody = stockRoom.body;
  var stockBtn = el('button', { textContent: 'المخزون' });

  function sbGet(path) {
    return fetch(SB + '/rest/v1/' + path, { headers: { apikey: SBK, Authorization: 'Bearer ' + SBK } })
      .then(function (r) { if (!r.ok) throw new Error('supabase ' + r.status); return r.json(); });
  }
  function sbAll(path, cap) {
    var out = [], off = 0;
    function step() {
      return sbGet(path + '&limit=1000&offset=' + off).then(function (rows) {
        out = out.concat(rows || []);
        off += 1000;
        if ((rows || []).length === 1000 && off < cap) return step();
        return out;
      });
    }
    return step();
  }

  var KIND_AR = { watch: 'ساعات', wallet: 'محافظ', belt: 'أحزمة', bag: 'شنط', other: 'أخرى' };

  function computeStock(prods, vars) {
    var byP = {}, pieces = 0;
    vars.forEach(function (v) { var k = v.product_id; byP[k] = (byP[k] || 0) + (Number(v.stock) || 0); pieces += Number(v.stock) || 0; });
    var st = { models: prods.length, pieces: pieces, out: 0, low: 0, outList: [], byKind: {} };
    prods.forEach(function (p) {
      var s = byP[p.id] || 0;
      var k = p.kind || 'other';
      var g = st.byKind[k] || (st.byKind[k] = { models: 0, pieces: 0, out: 0 });
      g.models++; g.pieces += s;
      if (s <= 0) { st.out++; g.out++; if (st.outList.length < 15) st.outList.push({ id: p.id, s: 0 }); }
      else if (s <= 3) st.low++;
    });
    return st;
  }

  function paintStock(d) {
    stockBody.textContent = '';
    if (!d) { stockBody.textContent = 'بحمّل المخزون من الداتابيز…'; return; }
    var g = el('div', { className: 'mwGrid' });
    function kpi(v, label, cls) { var k = el('div', { className: 'mwK' + (cls ? ' ' + cls : '') }); k.append(el('b', { textContent: v }), el('span', { textContent: label })); g.appendChild(k); }
    kpi(fmt(d.models), 'موديل معروض');
    kpi(fmt(d.pieces), 'قطعة في المخزون');
    kpi(fmt(d.out), 'موديل خلص', d.out ? 'warn' : 'ok');
    kpi(fmt(d.low), 'قرب يخلص (١–٣)');
    stockBody.appendChild(g);

    var t = el('table', { className: 'mwT' });
    t.innerHTML = '<tr><th>النوع</th><th>موديلات</th><th>قطع</th><th>خلص</th></tr>';
    Object.keys(d.byKind).sort(function (a, b) { return d.byKind[b].models - d.byKind[a].models; }).forEach(function (k) {
      var v = d.byKind[k], tr = el('tr');
      tr.innerHTML = '<td>' + esc(KIND_AR[k] || k) + '</td><td>' + fmt(v.models) + '</td><td>' + fmt(v.pieces) + '</td><td>' + (v.out ? '<b style="color:#f06a6a">' + fmt(v.out) + '</b>' : '0') + '</td>';
      t.appendChild(tr);
    });
    stockBody.appendChild(t);

    if (d.outList && d.outList.length) {
      var box = el('div', { className: 'mwItem' });
      box.style.cursor = 'default';
      box.innerHTML = '<b>موديلات خلصت (أول ' + d.outList.length + ')</b>' + d.outList.map(function (x) { return '<small>' + esc(x.name || ('#' + x.id)) + '</small>'; }).join('');
      stockBody.appendChild(box);
    }

    var foot = el('div', { className: 'mwRow' });
    var upd = el('button', { textContent: 'تحديث' });
    var note = el('div', { className: 'mwNote' });
    note.textContent = 'آخر مزامنة من المتجر: ' + (d.last ? hhmm(d.last) : '—') + ' · اتحسب: ' + hhmm(new Date(d.ts).toISOString());
    upd.onclick = function () { loadStock(true); };
    foot.append(upd, note);
    stockBody.appendChild(foot);
  }

  var stockBusy = false;
  function loadStock(force) {
    if (stockBusy) return;
    if (!force) {
      try { var c = JSON.parse(sessionStorage.getItem(SKEY) || 'null'); if (c && c.ts && Date.now() - c.ts < TTL) { paintStock(c); return; } } catch (e) {}
    }
    stockBusy = true;
    paintStock(null);
    var prods, vars;
    sbAll('products?select=id,kind,active&active=eq.true&order=id.asc', 12000)
      .then(function (p) { prods = p; return sbAll('product_variants?select=product_id,stock&order=id.asc', 16000); })
      .then(function (v) { vars = v; return sbGet('products?select=synced_at&order=synced_at.desc&limit=1'); })
      .then(function (last) {
        var d = computeStock(prods, vars);
        d.last = (last && last[0] && last[0].synced_at) || null;
        d.ts = Date.now();
        // أسماء الموديلات اللي خلصت
        var ids = d.outList.map(function (x) { return x.id; });
        if (!ids.length) return d;
        return sbGet('products?select=id,name&id=in.(' + ids.join(',') + ')').then(function (rows) {
          var nm = {}; (rows || []).forEach(function (r) { nm[r.id] = r.name; });
          d.outList.forEach(function (x) { x.name = nm[x.id] || ('#' + x.id); });
          return d;
        }).catch(function () { return d; });
      })
      .then(function (d) {
        try { sessionStorage.setItem(SKEY, JSON.stringify(d)); } catch (e) {}
        paintStock(d);
      })
      .catch(function (e) {
        stockBody.textContent = 'مش قادر أقرا المخزون من الداتابيز: ' + (e && e.message ? e.message : 'خطأ');
      })
      .then(function () { stockBusy = false; });
  }
  stockBtn.onclick = function () { stockRoom.root.classList.add('open'); loadStock(false); };

  // ================= الطلبات =================
  var ordRoom = room('mwOrders', 'طلبات المتجر', 'من سيرفر المتجر');
  var ordBody = ordRoom.body;
  var ordBtn = el('button', { textContent: 'الطلبات' });
  var ST_AR = { new: 'جديد', preparing: 'تم التجهيز', shipped: 'تم الشحن', delivered: 'تم التسليم', canceled: 'ملغي', returned: 'مرتجع' };

  function paintOrders() {
    ordBody.textContent = '';
    if (!token()) {
      ordRoom.badge.className = 'mwBadge off';
      ordRoom.badge.textContent = 'غير متصل';
      authBox(ordBody, 'الطلبات بتتقرا من سيرفر المتجر بجلسة موظف عنده صلاحية «الطلبات».<br>سجل دخول بحساب المتجر بتاعك (نفس الحساب اللي بتستخدمه في لوحة المتجر).', function () { paintOrders(); });
      var n = el('div', { className: 'mwNote' });
      n.textContent = 'ملاحظة: البرج بيقرا بس. مفيش أي تعديل على الطلبات من هنا.';
      ordBody.appendChild(n);
      return;
    }
    ordBody.textContent = 'بحمّل الطلبات…';
    storeGet('/api/tower/orders?limit=30').then(function (r) {
      ordBody.textContent = '';
      if (r.status !== 200) {
        ordRoom.badge.className = 'mwBadge off';
        ordRoom.badge.textContent = 'غير متصل';
        var w = el('div', { className: 'mwItem' });
        w.style.cursor = 'default';
        w.textContent = reason(r.status, r.data);
        ordBody.appendChild(w);
        if (r.status === 401) { setToken(''); setPerms(null); paintBar(); var b = el('button', { textContent: 'تسجيل دخول تاني' }); b.onclick = paintOrders; ordBody.appendChild(b); }
        ordBody.appendChild(storeLink('افتح الطلبات في لوحة المتجر'));
        return;
      }
      ordRoom.badge.className = 'mwBadge on';
      ordRoom.badge.textContent = 'متصل';
      var d = r.data || {}, c = d.counts || {}, rows = d.rows || [];
      var g = el('div', { className: 'mwGrid' });
      function kpi(v, label, cls) { var k = el('div', { className: 'mwK' + (cls ? ' ' + cls : '') }); k.append(el('b', { textContent: fmt(v) }), el('span', { textContent: label })); g.appendChild(k); }
      kpi(c.new || 0, 'جديد', c.new ? 'warn' : 'ok');
      kpi(c.preparing || 0, 'تم التجهيز');
      kpi(c.shipped || 0, 'تم الشحن');
      kpi(c.today || 0, 'النهاردة');
      kpi(c.total || 0, 'إجمالي');
      ordBody.appendChild(g);

      if (!rows.length) { ordBody.appendChild(el('div', { className: 'mwNote', textContent: 'مفيش طلبات لسه.' })); return; }
      rows.forEach(function (o) {
        var it = el('div', { className: 'mwItem' });
        it.style.cursor = 'default';
        var head = el('div', {});
        head.innerHTML = '<b>#' + esc(o.seq || o.id) + '</b> · ' + esc(o.customer || '') + (o.city ? ' · ' + esc(o.city) : '') +
          ' · <b>' + fmt(o.total) + ' ج.م</b>';
        var sub = el('small', {});
        sub.textContent = (ST_AR[o.status] || o.status || '') + ' · ' + hhmm(o.created_at) + (o.items ? ' · ' + o.items + ' قطعة' : '');
        it.append(head, sub);
        ordBody.appendChild(it);
      });
      var foot = el('div', { className: 'mwRow' });
      var rf = el('button', { textContent: 'تحديث', onclick: paintOrders });
      foot.append(rf, storeLink('لوحة المتجر'));
      ordBody.appendChild(foot);
    }).catch(function () {
      ordBody.textContent = '';
      var w = el('div', { className: 'mwItem' }); w.style.cursor = 'default';
      w.textContent = reason(0);
      ordBody.appendChild(w);
      ordBody.appendChild(storeLink('افتح الطلبات في لوحة المتجر'));
    });
  }
  ordBtn.onclick = function () { ordRoom.root.classList.add('open'); paintOrders(); };

  // ================= فيسبوك =================
  var fbRoom = room('mwFb', 'رسايل فيسبوك', 'من سيرفر المتجر');
  var fbBody = fbRoom.body;
  var fbBtn = el('button', { textContent: 'رسايل فيسبوك' });

  // الردود الجاهزة بقت في داتابيز المتجر: بتتقرا وتتكتب من اللوحة ومن البرج، وبتظهر على أي جهاز.
  var cannedRows = [];
  function canned() { return cannedRows; }
  function loadCanned() {
    return storeGet('/api/tower/fb/canned').then(function (r) {
      cannedRows = (r.status === 200 && r.data && r.data.rows) ? r.data.rows : [];
      return cannedRows;
    }).catch(function () { cannedRows = []; return cannedRows; });
  }

  function cannedRow(c) {
    var box = el('div', { className: 'mwItem' });
    box.style.cursor = 'default';
    var t = el('input', { className: 'mwIn', placeholder: 'اسم الرد' });
    t.value = c.title || '';
    var b = el('textarea', { className: 'mwTa', placeholder: 'نص الرد' });
    b.value = c.body || '';
    var msg = el('div', { className: 'mwNote' });
    var save = el('button', { className: 'go', textContent: 'حفظ' });
    save.onclick = function () {
      var title = t.value.trim(), body = b.value.trim();
      if (!title || !body) { toast('اكتب الاسم والنص'); return; }
      save.disabled = true; msg.className = 'mwNote'; msg.textContent = 'بيحفظ…';
      storePostAuth('/api/tower/fb/canned', { id: c.id || undefined, title: title, body: body }).then(function (r) {
        save.disabled = false;
        if (r.status === 200) { cannedRows = (r.data && r.data.rows) || []; toast('اتحفظ'); openCannedEditor(); return; }
        msg.className = 'mwWarn'; msg.textContent = reason(r.status, r.data);
      }).catch(function () { save.disabled = false; msg.className = 'mwWarn'; msg.textContent = reason(0); });
    };
    var del = el('button', { textContent: 'حذف' });
    del.onclick = function () {
      if (!c.id) { box.remove(); return; }
      if (!window.confirm('تحذف الرد الجاهز «' + (c.title || '') + '»؟')) return;
      storeDelete('/api/tower/fb/canned/' + c.id).then(function (r) {
        if (r.status === 200) { cannedRows = (r.data && r.data.rows) || []; toast('اتحذف'); openCannedEditor(); return; }
        msg.className = 'mwWarn'; msg.textContent = reason(r.status, r.data);
      }).catch(function () { msg.className = 'mwWarn'; msg.textContent = reason(0); });
    };
    var row = el('div', { className: 'mwRow' });
    row.append(save, del);
    box.append(t, b, row, msg);
    return box;
  }

  function openCannedEditor() {
    fbBody.textContent = 'بحمّل الردود الجاهزة…';
    loadCanned().then(function (rows) {
      fbBody.textContent = '';
      fbBody.appendChild(el('button', { textContent: 'رجوع للمحادثات', onclick: paintFb }));
      var ttl = el('div', { className: 'mwItem' });
      ttl.style.cursor = 'default';
      ttl.innerHTML = '<b>الردود الجاهزة</b>';
      fbBody.appendChild(ttl);
      var note = el('div', { className: 'mwNote' });
      note.textContent = 'محفوظة في المتجر، فبتظهر على أي جهاز ولأي موظف عنده صلاحية «رسايل فيسبوك». نفس القايمة اللي في لوحة المتجر.';
      fbBody.appendChild(note);
      rows.forEach(function (c) { fbBody.appendChild(cannedRow(c)); });
      var add = el('button', { className: 'go', textContent: 'إضافة رد جاهز' });
      add.onclick = function () { fbBody.appendChild(cannedRow({ id: 0, title: '', body: '' })); };
      fbBody.appendChild(add);
    });
  }

  function paintFb() {
    fbBody.textContent = '';
    if (!token()) {
      fbRoom.badge.className = 'mwBadge off';
      fbRoom.badge.textContent = 'غير متصل';
      authBox(fbBody, 'المحادثات بتيجي من سيرفر المتجر (التوكن على السيرفر بس، مش بيوصل للمتصفح).<br>سجل دخول بحساب المتجر اللي عنده صلاحية «رسايل فيسبوك».', function () { paintFb(); });
      var n = el('div', { className: 'mwNote' });
      n.textContent = 'البرج بيقرا المحادثات، وبيبعت الرد اللي الموظف بيكتبه بنفسه لما يدوس «ابعت الرد». مفيش إرسال تلقائي.';
      fbBody.appendChild(n);
      return;
    }
    fbBody.textContent = 'بحمّل المحادثات…';
    Promise.all([storeGet('/api/tower/fb/conversations'), loadCanned()]).then(function (res) {
      var r = res[0];
      fbBody.textContent = '';
      if (r.status !== 200) {
        fbRoom.badge.className = 'mwBadge off';
        fbRoom.badge.textContent = 'غير متصل';
        var w = el('div', { className: 'mwItem' }); w.style.cursor = 'default';
        w.textContent = reason(r.status, r.data);
        fbBody.appendChild(w);
        if (r.status === 401) { setToken(''); setPerms(null); paintBar(); var b = el('button', { textContent: 'تسجيل دخول تاني' }); b.onclick = paintFb; fbBody.appendChild(b); }
        fbBody.appendChild(storeLink('افتح رسايل فيسبوك في لوحة المتجر'));
        return;
      }
      fbRoom.badge.className = 'mwBadge on';
      fbRoom.badge.textContent = 'متصل';
      var rows = (r.data && r.data.rows) || [];
      if (!rows.length) { fbBody.appendChild(el('div', { className: 'mwNote', textContent: 'مفيش محادثات.' })); return; }
      rows.forEach(function (c) {
        var it = el('div', { className: 'mwItem' });
        var head = el('div', {});
        head.innerHTML = '<b>' + esc(c.name || c.id) + '</b>'
          + (c.unread ? ' <span class="mwBadge on">جديد</span>' : '')
          + (c.window_open ? ' <span class="mwBadge on">الرد مفتوح</span>' : ' <span class="mwBadge off">النافذة مقفولة</span>');
        var sub = el('small', {});
        sub.textContent = (c.snippet || '') + (c.updated_time ? ' · ' + hhmm(c.updated_time) : '');
        it.append(head, sub);
        it.onclick = function () { openConv(c); };
        fbBody.appendChild(it);
      });
      var foot = el('div', { className: 'mwRow' });
      foot.append(el('button', { textContent: 'تحديث', onclick: paintFb }), storeLink('لوحة المتجر'));
      fbBody.appendChild(foot);
    }).catch(function () {
      fbBody.textContent = '';
      var w = el('div', { className: 'mwItem' }); w.style.cursor = 'default';
      w.textContent = reason(0);
      fbBody.appendChild(w);
      fbBody.appendChild(storeLink('افتح رسايل فيسبوك في لوحة المتجر'));
    });
  }

  function openConv(c) {
    fbBody.textContent = 'بفتح المحادثة…';
    storeGet('/api/tower/fb/messages?conversation=' + encodeURIComponent(c.id)).then(function (r) {
      fbBody.textContent = '';
      var back = el('button', { textContent: 'رجوع للمحادثات', onclick: paintFb });
      fbBody.appendChild(back);
      if (r.status !== 200) {
        var w = el('div', { className: 'mwItem' }); w.style.cursor = 'default';
        w.textContent = reason(r.status, r.data);
        fbBody.appendChild(w);
        return;
      }
      var head = el('div', { className: 'mwItem' });
      head.style.cursor = 'default';
      head.innerHTML = '<b>' + esc(c.name || c.id) + '</b>';
      fbBody.appendChild(head);
      var thread = el('div', { className: 'mwItem' });
      thread.style.cursor = 'default';
      var rows = (r.data && r.data.rows) || [];
      if (!rows.length) thread.textContent = 'مفيش رسايل.';
      rows.forEach(function (m) {
        var d = el('div', { className: 'mwMsg' + (m.from === 'page' ? ' me' : '') });
        d.innerHTML = '<i>' + esc(m.from === 'page' ? 'الصفحة' : 'العميل') + (m.created_time ? ' · ' + hhmm(m.created_time) : '') + '</i>' + esc(m.text || '');
        thread.appendChild(d);
      });
      fbBody.appendChild(thread);

      var box = el('div', { className: 'mwItem' });
      box.style.cursor = 'default';
      var ttl = el('b', { textContent: 'الرد على العميل' });
      var open = !!c.window_open;
      var winNote = el('div', { className: open ? 'mwNote' : 'mwWarn' });
      winNote.textContent = open
        ? 'النافذة مفتوحة — ميتا بتسمح بالرد خلال ٢٤ ساعة من آخر رسالة من العميل.'
        : 'النافذة مقفولة — عدّت ٢٤ ساعة من آخر رسالة من العميل، وميتا مش بتسمح بالرد. الإرسال متعطّل على المحادثة دي؛ تقدر تنسخ الرد وتوصله بطريقة تانية.';
      var sel = el('select', { className: 'mwIn' });
      sel.appendChild(el('option', { value: '', textContent: 'اختار رد جاهز…' }));
      canned().forEach(function (x, i) { sel.appendChild(el('option', { value: String(i), textContent: x.title || ('رد ' + (i + 1)) })); });
      var ta = el('textarea', { className: 'mwTa', placeholder: 'نص الرد…' });
      sel.onchange = function () { var c2 = canned()[+sel.value]; if (c2) ta.value = c2.body || ''; };
      var send = el('button', { className: 'go', textContent: 'ابعت الرد' });
      send.disabled = !open;
      if (!open) send.title = 'النافذة مقفولة';
      var copy = el('button', { textContent: 'انسخ الرد' });
      var editCanned = el('button', { textContent: 'تعديل الردود الجاهزة', onclick: openCannedEditor });
      var msg = el('div', { className: 'mwNote' });
      send.onclick = function () {
        var t = ta.value.trim();
        if (!t) { toast('اكتب الرد الأول'); return; }
        if (!window.confirm('هيتبعت للعميل «' + (c.name || c.id) + '» النص ده زي ما هو؟\n\n' + t)) return;
        send.disabled = true;
        msg.className = 'mwNote';
        msg.textContent = 'بيبعت…';
        storePostAuth('/api/tower/fb/reply', { conversation: c.id, text: t }).then(function (r) {
          send.disabled = !open;
          if (r.status === 200 && r.data && r.data.ok) {
            var at = new Date().toISOString();
            msg.className = 'mwOk';
            msg.textContent = 'اتبعت ✓ · ' + hhmm(at);
            var d2 = el('div', { className: 'mwMsg me' });
            d2.innerHTML = '<i>الصفحة · ' + hhmm(at) + '</i>' + esc(t);
            thread.appendChild(d2);
            ta.value = ''; sel.value = '';
            toast('الرسالة اتبعتت');
            return;
          }
          if (r.status === 409) {
            send.disabled = true;
            msg.className = 'mwWarn';
            msg.textContent = (r.data && r.data.detail) || 'النافذة مقفولة — عدّت ٢٤ ساعة من آخر رسالة من العميل، وميتا مش بتسمح بالرد.';
            return;
          }
          msg.className = 'mwWarn';
          msg.textContent = reason(r.status, r.data) + (r.data && r.data.detail ? ' · ' + r.data.detail : '');
        }).catch(function () {
          send.disabled = !open;
          msg.className = 'mwWarn';
          msg.textContent = reason(0);
        });
      };
      copy.onclick = function () {
        var t = ta.value.trim();
        if (!t) { toast('اكتب الرد الأول'); return; }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(t).then(function () { toast('اتنسخ'); }, function () { fallbackCopy(t); });
        } else fallbackCopy(t);
      };
      function fallbackCopy(t) { ta.select(); try { document.execCommand('copy'); toast('اتنسخ'); } catch (e) { toast('انسخ النص يدوي'); } }
      var note = el('div', { className: 'mwNote' });
      note.textContent = 'النص اللي قدامك هو اللي بيتبعت زي ما هو، بضغطة منك على «ابعت الرد». مفيش توليد ولا إرسال تلقائي.';
      box.append(ttl, winNote, sel, ta, send, copy, editCanned, msg, note, storeLink('افتح المحادثة في لوحة المتجر'));
      fbBody.appendChild(box);
    }).catch(function () {
      fbBody.textContent = '';
      var w = el('div', { className: 'mwItem' }); w.style.cursor = 'default';
      w.textContent = reason(0);
      fbBody.appendChild(w);
    });
  }
  fbBtn.onclick = function () { fbRoom.root.classList.add('open'); paintFb(); };

  // ================= الموظفين والصلاحيات (المدير بس) =================
  // المدير بيضيف/يشيل الموظفين ويحدد مين يفتح الطلبات ومين يرد على رسايل فيسبوك — من جوه البرج.
  // الشاشة بتعدّل نفس حسابات المتجر وصلاحياتها (orders / fbmessages)؛ السيرفر هو اللي بيسمح ويرفض.
  // كل الغرف مقفولة على أي حساب لحد ما يفتحها هو من هنا.
  var permRoom = room('mwPerms', 'الموظفين والصلاحيات', 'مين يشوف إيه');
  var permBody = permRoom.body;
  var permBtn = el('button', { textContent: 'الصلاحيات' });
  var staffRows = null, staffOk = false, staffBusy = false;
  var ROOM_AR = { orders: 'الطلبات', fbmessages: 'رسايل فيسبوك' };

  function paintPerms() {
    permBody.textContent = '';
    if (!staffOk) { permBody.appendChild(el('div', { className: 'mwNote', textContent: 'الشاشة دي للمدير بس.' })); return; }
    if (!staffRows) { permBody.textContent = 'بحمّل الموظفين…'; return; }

    var ttl = el('div', { className: 'mwItem' });
    ttl.style.cursor = 'default';
    ttl.innerHTML = '<b>مين يشوف إيه في البرج</b>';
    permBody.appendChild(ttl);
    var note = el('div', { className: 'mwNote' });
    note.textContent = 'علّم على الغرفة اللي الموظف مسموح له يفتحها. التغيير بيسري على طول على السيرفر. الموظف بيعمل تحديث للصفحة، ولو لسه شايف غرفة قديمة يقفل التاب ويفتحه ويسجل دخول تاني.';
    permBody.appendChild(note);

    staffRows.forEach(function (u) {
      var box = el('div', { className: 'mwItem' });
      box.style.cursor = 'default';
      var head = el('div', {});
      head.innerHTML = '<b>' + esc(u.username || ('#' + u.id)) + '</b>' + (u.role === 'manager' ? ' · مدير' : ' · موظف');
      box.appendChild(head);
      Object.keys(ROOM_AR).forEach(function (rk) {
        var row = el('div', { className: 'mwRow' });
        var cb = el('input', { type: 'checkbox' });
        cb.checked = (u.perms || []).indexOf(rk) >= 0;
        cb.disabled = (u.role === 'manager');
        var lab = el('span', { className: 'mwNote', textContent: ROOM_AR[rk] });
        cb.onchange = function () {
          cb.disabled = true;
          storePostAuth('/api/tower/staff/room', { id: u.id, room: rk, allowed: cb.checked }).then(function (r) {
            cb.disabled = (u.role === 'manager');
            if (r.status === 200 && r.data && r.data.rows) { staffRows = r.data.rows; toast('اتحفظ'); paintPerms(); return; }
            cb.checked = !cb.checked;
            toast(reason(r.status, r.data));
          }).catch(function () { cb.disabled = (u.role === 'manager'); cb.checked = !cb.checked; toast(reason(0)); });
        };
        row.append(cb, lab);
        box.appendChild(row);
      });
      if (u.role !== 'manager') {
        var del = el('button', { textContent: 'حذف الموظف' });
        del.style.marginTop = '6px';
        del.onclick = function () {
          if (!window.confirm('تحذف حساب «' + (u.username || '') + '» من المتجر؟ مش هيقدر يدخل البرج ولا المتجر تاني.')) return;
          del.disabled = true;
          storeDelete('/api/tower/staff/' + u.id).then(function (r) {
            del.disabled = false;
            if (r.status === 200 && r.data && r.data.rows) { staffRows = r.data.rows; toast('اتحذف'); paintPerms(); return; }
            toast(reason(r.status, r.data));
          }).catch(function () { del.disabled = false; toast(reason(0)); });
        };
        box.appendChild(del);
      }
      permBody.appendChild(box);
    });

    // إضافة موظف
    var addBox = el('div', { className: 'mwItem' });
    addBox.style.cursor = 'default';
    addBox.appendChild(el('b', { textContent: 'إضافة موظف' }));
    var un = el('input', { className: 'mwIn', placeholder: 'اسم المستخدم', autocomplete: 'off' });
    var pw = el('input', { className: 'mwIn', type: 'password', placeholder: 'كلمة المرور', autocomplete: 'new-password' });
    var go = el('button', { className: 'go', textContent: 'إضافة' });
    var amsg = el('div', { className: 'mwNote' });
    go.onclick = function () {
      var u2 = un.value.trim(), p2 = pw.value;
      if (!u2 || !p2) { amsg.textContent = 'اكتب اسم المستخدم وكلمة المرور.'; return; }
      go.disabled = true; amsg.className = 'mwNote'; amsg.textContent = 'بيضيف…';
      storePostAuth('/api/tower/staff', { username: u2, password: p2 }).then(function (r) {
        go.disabled = false;
        if (r.status === 200 && r.data && r.data.rows) { staffRows = r.data.rows; toast('اتضاف'); paintPerms(); return; }
        amsg.className = 'mwWarn'; amsg.textContent = reason(r.status, r.data);
      }).catch(function () { go.disabled = false; amsg.className = 'mwWarn'; amsg.textContent = reason(0); });
    };
    var r1 = el('div', { className: 'mwRow' }); r1.append(un);
    var r2 = el('div', { className: 'mwRow' }); r2.append(pw, go);
    addBox.append(r1, r2, amsg);
    var hint = el('div', { className: 'mwNote' });
    hint.textContent = 'الحساب الجديد بيدخل بيه الموظف من نفس مكان الدخول ده. الصلاحيات بتتظبط فوق بعد الإضافة.';
    addBox.appendChild(hint);
    permBody.appendChild(addBox);

    var foot = el('div', { className: 'mwRow' });
    foot.append(el('button', { textContent: 'تحديث', onclick: loadStaff }), storeLink('موظفين المتجر'));
    permBody.appendChild(foot);
  }

  function loadStaff() {
    if (staffBusy) return;
    staffBusy = true;
    permBody.textContent = 'بحمّل الموظفين…';
    storeGet('/api/tower/staff').then(function (r) {
      staffBusy = false;
      if (r.status === 200 && r.data && r.data.rows) { staffOk = true; staffRows = r.data.rows; paintPerms(); paintBar(); return; }
      staffOk = false; staffRows = null;
      permBody.textContent = '';
      var w = el('div', { className: 'mwItem' });
      w.style.cursor = 'default';
      w.textContent = reason(r.status, r.data);
      permBody.appendChild(w);
      paintBar();
    }).catch(function () { staffBusy = false; staffOk = false; permBody.textContent = reason(0); paintBar(); });
  }
  permBtn.onclick = function () { permRoom.root.classList.add('open'); loadStaff(); };

  // الشاشة بتظهر للمدير بس: بنسأل السيرفر مرة واحدة بعد الدخول.
  function probeStaff() {
    if (!token()) { staffOk = false; staffRows = null; paintBar(); return; }
    storeGet('/api/tower/staff').then(function (r) {
      staffOk = !!(r.status === 200 && r.data && r.data.rows);
      staffRows = staffOk ? r.data.rows : null;
      paintBar();
    }).catch(function () { staffOk = false; paintBar(); });
  }

  // ---------- الأزرار في الشريط السفلي ----------
  // الغرف بتظهر حسب صلاحية الحساب اللي داخل. قبل الدخول بنعرضها كلها عشان يقدر يسجل.
  var bar = document.querySelector('.bar');
  var barRow = null;
  function paintBar() {
    if (!barRow) return;
    barRow.textContent = '';
    barRow.append(stockBtn);
    if (can('orders')) barRow.append(ordBtn);
    if (can('fbmessages')) barRow.append(fbBtn);
    if (staffOk) barRow.append(permBtn);
  }
  if (bar) { barRow = el('div', { className: 'row' }); bar.appendChild(barRow); paintBar(); }

  // تحديث الصلاحيات عند فتح الصفحة من غير تسجيل دخول تاني (لو السيرفر بيوفر /api/tower/me).
  function refreshPerms() {
    storeGet('/api/tower/me').then(function (r) {
      if (r.status === 200 && r.data && r.data.perms) { setPerms(r.data.perms); paintBar(); }
    }).catch(function () {});
  }
  if (token()) { refreshPerms(); probeStaff(); }

  // ---------- إخفاء «ردود جاهزة» القديمة (المحفوظة في المتصفح) ----------
  // الردود بقت في داتابيز المتجر وبتتقرا وتتكتب من غرفة «رسايل فيسبوك».
  // الكود القديم زي ما هو — الزرار بس مخفي، مفيش أي حذف.
  try {
    var legacyBtns = document.querySelectorAll('button');
    for (var bi = 0; bi < legacyBtns.length; bi++) {
      if ((legacyBtns[bi].textContent || '').trim() === 'ردود جاهزة') {
        legacyBtns[bi].style.display = 'none';
        legacyBtns[bi].setAttribute('data-legacy-hidden', '1');
      }
    }
  } catch (e) {}
})();
