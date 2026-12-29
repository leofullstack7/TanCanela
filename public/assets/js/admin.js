/* =========================================================================
   Tan Canela · Panel admin — núcleo (admin.js)
   Acceso, navegación, utilidades (gráficas, fotos, hojas laterales),
   Dashboard y Pedidos. Los demás módulos viven en admin-modules.js.
   ========================================================================= */
(function () {
  'use strict';
  var db = TC.db, art = TC.art;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = db.money;
  var A = window.A = { $: $, $$: $$, esc: esc, money: money, modules: {}, order: [] };

  /* ---------------- Íconos ---------------- */
  var I = {
    dash: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 4v4h6V4z"/>',
    orders: '<path d="M6 4h12l1 4H5zM5 8h14v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM9 12h6"/>',
    prod: '<path d="M9 3h6v3l2 2v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8l2-2z"/>',
    crm: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3 3 0 0 1 0 6M21 20c0-2.6-1.6-4.8-4-5.6"/>',
    coupon: '<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3zM14 4v16"/>',
    disc: '<path d="M19 5 5 19M7 7h.01M17 17h.01"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    content: '<path d="M4 5h16M4 10h16M4 15h10M4 20h7"/>',
    ver: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    money: '<path d="M12 3v18M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6"/>',
    users: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    cart: '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M5 7h14M10 7V4h4v3M6 7l1 13h10l1-13"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
    wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  A.icon = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (I[k] || '') + '</svg>'; };

  /* ---------------- Utilidades ---------------- */
  A.toast = TC.toast = function (msg, type) {
    var t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.innerHTML = msg; $('#toasts').appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 2600);
  };
  A.src = function (s) { return !s ? '' : /^(data:|https?:|blob:|\/)/.test(s) ? s : '../' + s; };
  A.visual = function (p) { return '<div class="thumb">' + (p.images && p.images.length ? '<img src="' + A.src(p.images[0]) + '" alt="">' : '<div class="tc-svgwrap">' + art.bottle(p) + '</div>') + '</div>'; };
  A.date = function (d, withTime) { if (!d) return '—'; var x = new Date(d); return x.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: withTime ? undefined : 'numeric' }) + (withTime ? ' · ' + x.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : ''); };
  A.ago = function (d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'hace un momento'; if (s < 3600) return 'hace ' + Math.floor(s / 60) + ' min'; if (s < 86400) return 'hace ' + Math.floor(s / 3600) + ' h'; return 'hace ' + Math.floor(s / 86400) + ' d'; };
  A.clone = db.clone;
  A.confirm = function (msg) { return window.confirm(msg); };
  A.csv = function (name, rows) {
    var txt = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click();
  };
  /* Comprime fotos en el navegador (máx. 1000 px, JPEG 82 %) */
  A.compress = function (file, max) {
    max = max || 1000;
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', .82));
        };
        img.onerror = rej; img.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    }).then(function (dataUrl) {
      if (!window.__TC_ADMIN_SYNC) return dataUrl;
      return fetch('/api/admin/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ dataUrl: dataUrl })
      }).then(function (r) { return r.json(); }).then(function (j) { return (j && j.url) || dataUrl; }).catch(function () { return dataUrl; });
    });
  };
  A.statusTag = function (s) {
    var m = { 'Entregado': 'ok', 'Pagado': 'gold', 'Enviado': 'gold', 'Pendiente de pago': 'warn', 'Cancelado': 'bad' };
    return '<span class="tag ' + (m[s] || '') + '">' + esc(s) + '</span>';
  };
  A.STATUSES = ['Pendiente de pago', 'Pagado', 'Enviado', 'Entregado', 'Cancelado'];

  /* ---------------- Hoja lateral ---------------- */
  A.sheet = function (html, narrow) {
    var s = $('#sheet'); s.className = 'sheet' + (narrow ? ' narrow' : ''); s.innerHTML = html;
    requestAnimationFrame(function () { s.classList.add('on'); $('#sheetOv').classList.add('on'); });
    $$('[data-x]', s).forEach(function (b) { b.onclick = A.closeSheet; });
    $$('.tabs', s).forEach(function (t) {
      t.addEventListener('click', function (e) {
        var b = e.target.closest('[data-t]'); if (!b) return;
        $$('[data-t]', t).forEach(function (x) { x.classList.toggle('on', x === b); });
        $$('.tabp', s).forEach(function (p) { p.classList.toggle('on', p.dataset.p === b.dataset.t); });
      });
    });
    return s;
  };
  A.closeSheet = function () { $('#sheet').classList.remove('on'); $('#sheetOv').classList.remove('on'); };
  A.sheetHead = function (title, sub) { return '<div class="sheet-head"><div><div class="mono muted">' + esc(sub || '') + '</div><h2>' + esc(title) + '</h2></div><button class="icon" data-x style="margin-left:auto">' + A.icon('close') + '</button></div>'; };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') A.closeSheet(); });

  /* ---------------- Gráficas SVG ---------------- */
  A.spark = function (vals, color) {
    var max = Math.max.apply(null, vals) || 1, min = Math.min.apply(null, vals), w = 90, h = 36;
    var pts = vals.map(function (v, i) { return [(i / (vals.length - 1)) * w, h - ((v - min) / (max - min || 1)) * (h - 4) - 2]; });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
    return '<svg class="spark" viewBox="0 0 90 36"><path d="' + d + ' L90 36 L0 36Z" fill="' + (color || '#E6C893') + '" opacity=".12"/><path d="' + d + '" fill="none" stroke="' + (color || '#E6C893') + '" stroke-width="1.6"/></svg>';
  };
  A.lineChart = function (el, labels, series, fmt) {
    fmt = fmt || money;
    var W = el.clientWidth || 600, H = el.clientHeight || 260, pad = { l: 8, r: 8, t: 14, b: 26 };
    var max = Math.max.apply(null, series.map(function (s) { return Math.max.apply(null, s.values); })) || 1; max *= 1.15;
    var x = function (i) { return pad.l + i / (labels.length - 1) * (W - pad.l - pad.r); }, y = function (v) { return H - pad.b - v / max * (H - pad.t - pad.b); };
    var smooth = function (vals) {
      var p = vals.map(function (v, i) { return [x(i), y(v)]; }), d = 'M' + p[0][0] + ' ' + p[0][1];
      for (var i = 1; i < p.length; i++) { var cx = (p[i - 1][0] + p[i][0]) / 2; d += ' C' + cx + ' ' + p[i - 1][1] + ' ' + cx + ' ' + p[i][1] + ' ' + p[i][0] + ' ' + p[i][1]; }
      return d;
    };
    var grid = ''; for (var g = 0; g <= 4; g++) { var gy = pad.t + g * (H - pad.t - pad.b) / 4; grid += '<line x1="0" x2="' + W + '" y1="' + gy + '" y2="' + gy + '" stroke="rgba(255,240,215,.06)"/>'; }
    var lbl = labels.map(function (l, i) { return i % Math.ceil(labels.length / 8) === 0 ? '<text x="' + x(i) + '" y="' + (H - 6) + '" fill="rgba(246,239,228,.45)" font-size="10" text-anchor="middle" font-family="Source Code Pro">' + l + '</text>' : ''; }).join('');
    var paths = series.map(function (s, k) {
      var d = smooth(s.values), id = 'gr' + k + Math.random().toString(36).slice(2, 6);
      return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.color + '" stop-opacity=".35"/><stop offset="1" stop-color="' + s.color + '" stop-opacity="0"/></linearGradient></defs>' +
        (s.fill !== false ? '<path d="' + d + ' L' + x(s.values.length - 1) + ' ' + (H - pad.b) + ' L' + x(0) + ' ' + (H - pad.b) + 'Z" fill="url(#' + id + ')"/>' : '') +
        '<path class="draw" d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.width || 2) + '" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="4 5"' : '') + '/>';
    }).join('');
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + grid + paths + lbl + '<line class="hl" x1="0" x2="0" y1="' + pad.t + '" y2="' + (H - pad.b) + '" stroke="rgba(230,200,147,.5)" stroke-dasharray="3 3" opacity="0"/><circle class="hd" r="5" fill="#E6C893" stroke="#1b130f" stroke-width="2" opacity="0"/></svg><div class="tip"></div>';
    $$('path.draw', el).forEach(function (p) { var L = p.getTotalLength(); if (p.getAttribute('stroke-dasharray')) return; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.16,1,.3,1)'; p.style.strokeDashoffset = 0; });
    var svg = $('svg', el), tip = $('.tip', el), hl = $('.hl', el), hd = $('.hd', el);
    svg.addEventListener('mousemove', function (e) {
      var r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * W, i = Math.round((mx - pad.l) / (W - pad.l - pad.r) * (labels.length - 1)); i = Math.max(0, Math.min(labels.length - 1, i));
      hl.setAttribute('x1', x(i)); hl.setAttribute('x2', x(i)); hl.setAttribute('opacity', 1);
      hd.setAttribute('cx', x(i)); hd.setAttribute('cy', y(series[0].values[i])); hd.setAttribute('opacity', 1);
      tip.style.opacity = 1; tip.style.left = (x(i) / W * 100) + '%'; tip.style.top = (y(series[0].values[i]) / H * 100) + '%';
      tip.innerHTML = '<b>' + labels[i] + '</b><br>' + series.map(function (s) { return '<span style="color:' + s.color + '">●</span> ' + s.name + ': ' + (s.fmt || fmt)(s.values[i]); }).join('<br>');
    });
    svg.addEventListener('mouseleave', function () { tip.style.opacity = 0; hl.setAttribute('opacity', 0); hd.setAttribute('opacity', 0); });
  };
  A.donut = function (parts) {
    var total = parts.reduce(function (a, p) { return a + p.v; }, 0) || 1, acc = 0, R = 52, C = 2 * Math.PI * R;
    var arcs = parts.map(function (p) {
      var len = p.v / total * C, s = '<circle r="' + R + '" cx="70" cy="70" fill="none" stroke="' + p.c + '" stroke-width="18" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-acc) + '" transform="rotate(-90 70 70)" style="transition:stroke-width .3s"><title>' + esc(p.l) + ': ' + p.v + '</title></circle>';
      acc += len; return s;
    }).join('');
    return '<div style="display:flex;gap:1.4rem;align-items:center"><svg viewBox="0 0 140 140" width="140" height="140" class="donut">' + arcs + '<text x="70" y="68" text-anchor="middle" fill="#F6EFE4" font-family="Cormorant Garamond" font-size="28">' + total + '</text><text x="70" y="86" text-anchor="middle" fill="rgba(246,239,228,.5)" font-size="9" font-family="Source Code Pro">CLIENTES</text></svg><div class="donut-legend">' +
      parts.map(function (p) { return '<span><i style="background:' + p.c + '"></i>' + esc(p.l) + ' · <b>' + p.v + '</b></span>'; }).join('') + '</div></div>';
  };
  A.COLORS = ['#E6C893', '#C48A68', '#C0B78B', '#AA9C87', '#E0D1BA', '#8fc7c0', '#b98bd1'];

  /* ---------------- Registro y navegación ---------------- */
  A.register = function (key, def) { A.modules[key] = def; A.order.push(key); };
  var current = null;
  function buildMenu() {
    var pending = db.orders().filter(function (o) { return o.status === 'Pendiente de pago' || o.status === 'Pagado'; }).length;
    var low = db.products(true).filter(function (p) { return db.stockOf(p) <= (p.lowStock || 5); }).length;
    $('#menu').innerHTML = A.order.map(function (k) {
      var m = A.modules[k], pill = k === 'pedidos' && pending ? '<span class="pill">' + pending + '</span>' : k === 'productos' && low ? '<span class="pill" style="background:#8a7a3a">' + low + '</span>' : '';
      return '<a href="#' + k + '" data-k="' + k + '" class="' + (k === current ? 'on' : '') + '">' + A.icon(m.icon) + m.label + pill + '</a>';
    }).join('');
  }
  A.refreshMenu = buildMenu;
  function route() {
    var k = (location.hash || '#dashboard').slice(1).split('/')[0];
    if (!A.modules[k]) k = 'dashboard';
    current = k; var m = A.modules[k];
    document.body.classList.toggle('module-other', k !== 'dashboard');
    document.body.classList.remove('menu-open');
    $('#title').textContent = m.title || m.label; $('#crumb').textContent = 'Panel · ' + m.label;
    $('#ver').textContent = 'v' + db.version();
    buildMenu();
    var v = $('#view'); v.innerHTML = ''; v.className = '';
    m.render(v);
    $('#main').scrollTop = 0;
  }
  A.rerender = function () { route(); };
  addEventListener('hashchange', route);
  db.on(function () { $('#ver').textContent = 'v' + db.version(); });

  /* ---------------- Acceso ---------------- */
  function login() {
    window.__TC_ADMIN_SYNC = true;
    $$('[data-sun]').forEach(function (el) { el.innerHTML = art.sun; });
    function enter() {
      var lg = $('#login'); if (lg) lg.remove();
      var app = $('#app'); if (app) app.hidden = false;
      route();
    }
    if (window.__TC_SKIP_LEGACY_LOGIN) {
      return (TC.dbReady || Promise.resolve()).then(enter);
    }
    var ok = sessionStorage.getItem('tc_admin') === '1';
    if (ok) return enter();
    $('#loginForm').onsubmit = function (e) {
      e.preventDefault();
      if ($('#pin').value === (db.raw().settings && db.raw().settings.adminPin)) {
        sessionStorage.setItem('tc_admin', '1');
        $('.login-box').style.transition = '.6s'; $('.login-box').style.opacity = 0; $('.login-box').style.transform = 'scale(.95)'; setTimeout(enter, 450);
      } else { var b = $('.login-box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); A.toast('Clave incorrecta', 'error'); }
    };
    $('#pin').focus();
  }
  $('#logout').onclick = function () { window.location.href = '/api/auth/signout?callbackUrl=/admin/login'; };
  $('#burger').onclick = function () { document.body.classList.toggle('menu-open'); };
  $('#sheetOv').onclick = A.closeSheet;
  setInterval(function () { $('#clock').textContent = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }); }, 1000);

  /* Partículas doradas flotando sobre el fondo */
  (function particles() {
    var cv = $('#particles'), ctx = cv.getContext('2d'), P = [], W, H;
    function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
    size(); addEventListener('resize', size);
    for (var i = 0; i < 60; i++) P.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 1.6 + .3, s: Math.random() * .3 + .05, p: Math.random() * 6 });
    (function loop(t) { ctx.clearRect(0, 0, W, H); P.forEach(function (p) { p.y -= p.s; p.x += Math.sin(t / 3000 + p.p) * .2; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; } ctx.fillStyle = 'rgba(255,230,180,' + (.25 + .25 * Math.sin(t / 700 + p.p)) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); }); requestAnimationFrame(loop); })(0);
  })();

  /* =================================================================== */
  /* DASHBOARD                                                           */
  /* =================================================================== */
  A.register('dashboard', {
    label: 'Dashboard', icon: 'dash', title: 'Resumen',
    render: function (v) {
      var D = db.raw(), orders = D.orders.filter(function (o) { return o.status !== 'Cancelado'; });
      var day = function (d) { return new Date(d).toISOString().slice(0, 10); };
      var days = []; for (var i = 29; i >= 0; i--) { var t = new Date(); t.setDate(t.getDate() - i); days.push(t.toISOString().slice(0, 10)); }
      var salesBy = {}, ordersBy = {}; orders.forEach(function (o) { var k = day(o.date); salesBy[k] = (salesBy[k] || 0) + o.total; ordersBy[k] = (ordersBy[k] || 0) + 1; });
      var sales = days.map(function (d) { return salesBy[d] || 0; }), ocount = days.map(function (d) { return ordersBy[d] || 0; });
      var visitsMap = {}; D.analytics.visits.forEach(function (x) { visitsMap[x.date] = x.count; }); var visits = days.map(function (d) { return visitsMap[d] || 0; });
      var sum = function (a, from, to) { return a.slice(from, to).reduce(function (x, y) { return x + y; }, 0); };
      var s15 = sum(sales, 15), p15 = sum(sales, 0, 15), o15 = sum(ocount, 15), po15 = sum(ocount, 0, 15), v15 = sum(visits, 15), pv15 = sum(visits, 0, 15);
      var delta = function (a, b) { if (!b) return '<span class="delta up">nuevo</span>'; var d = (a - b) / b * 100; return '<span class="delta ' + (d >= 0 ? 'up' : 'down') + '">' + (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(1) + '% vs. 15 días previos</span>'; };
      var newC = D.customers.filter(function (c) { return Date.now() - new Date(c.createdAt) < 30 * 864e5; }).length;
      var ticket = o15 ? s15 / o15 : 0, conv = v15 ? (o15 / v15 * 100) : 0;
      var name = 'equipo Tan Canela', hour = new Date().getHours(), greet = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';

      // top productos
      var sold = {}; orders.forEach(function (o) { o.items.forEach(function (it) { sold[it.name] = (sold[it.name] || 0) + it.qty * it.price; }); });
      var top = Object.keys(sold).map(function (k) { return [k, sold[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6), topMax = top.length ? top[0][1] : 1;
      var low = db.products(true).map(function (p) { return { p: p, s: db.stockOf(p) }; }).filter(function (x) { return x.s <= (x.p.lowStock || 5); });
      var srcs = {}; D.customers.forEach(function (c) { srcs[c.source] = (srcs[c.source] || 0) + 1; });
      var parts = Object.keys(srcs).map(function (k, i) { return { l: k, v: srcs[k], c: A.COLORS[i % A.COLORS.length] }; });

      v.innerHTML =
        (D.meta.demo ? '<div class="notice">Estás viendo <b>datos de demostración</b> (clientes y pedidos ficticios) para que el panel se vea vivo. Bórralos en <a href="#versiones">Versiones → Datos</a> antes de lanzar.</div>' : '') +
        '<div class="box" style="margin-bottom:18px"><div class="welcome-banner"><div style="width:70px;color:var(--gold-2)">' + art.sun + '</div><div><div class="mono muted">' + new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) + '</div><h2>' + greet + ', <em>' + name + '</em></h2></div>' +
        '<div style="margin-left:auto;display:flex;gap:.5rem;flex-wrap:wrap"><a class="btn btn-gold" href="#productos">' + A.icon('plus') + ' Producto</a><a class="btn btn-ghost" href="#crm">Campaña de email</a><a class="btn btn-ghost" href="#cupones">Cupón</a></div></div></div>' +
        '<div class="grid g-kpi anim-in" style="margin-bottom:18px">' +
        kpi('Ventas · 15 días', money(s15), delta(s15, p15), 'money', sales.slice(15)) +
        kpi('Pedidos', o15, delta(o15, po15), 'orders', ocount.slice(15), '#C48A68') +
        kpi('Ticket promedio', money(ticket), '<span class="delta muted">por pedido</span>', 'cart', null) +
        kpi('Visitas', v15.toLocaleString('es-CO'), delta(v15, pv15), 'eye', visits.slice(15), '#C0B78B') +
        kpi('Conversión', conv.toFixed(2) + '%', '<span class="delta muted">pedidos / visitas</span>', 'dash', null) +
        kpi('Clientes nuevos', newC, '<span class="delta muted">últimos 30 días · ' + D.customers.length + ' en total</span>', 'users', null) +
        '</div>' +
        '<div class="grid g-2 anim-in" style="margin-bottom:18px"><div class="box"><h3>Ventas de los últimos 30 días <div class="chart-tabs" id="ctabs"><button class="on" data-s="sales">Ventas</button><button data-s="orders">Pedidos</button><button data-s="visits">Visitas</button></div></h3><div class="chart" id="chart"></div></div>' +
        '<div class="box hov"><h3>Más vendidos <span class="mono">por ingresos</span></h3><div class="bars">' + (top.map(function (t) { return '<div class="row"><span>' + esc(t[0]) + '</span><b>' + money(t[1]) + '</b><div class="bar"><i data-w="' + (t[1] / topMax * 100) + '"></i></div></div>'; }).join('') || '<div class="empty">Sin ventas aún</div>') + '</div></div></div>' +
        '<div class="grid g-3 anim-in">' +
        '<div class="box hov"><h3>Pedidos recientes <a class="mono" href="#pedidos" style="text-decoration:none">ver todos →</a></h3>' + D.orders.slice(0, 6).map(function (o) { return '<div class="feed-item"><span class="dot">#</span><div style="flex:1"><b>#' + o.number + '</b> · ' + esc(o.customer.name) + '<br><small class="muted">' + A.ago(o.date) + '</small></div><div style="text-align:right">' + money(o.total) + '<br>' + A.statusTag(o.status) + '</div></div>'; }).join('') + '</div>' +
        '<div class="box hov"><h3>Alertas de stock <span class="mono">' + low.length + '</span></h3>' + (low.length ? low.map(function (x) { return '<div class="feed-item">' + A.visual(x.p) + '<div style="flex:1"><b>' + esc(x.p.name) + '</b><br><small class="muted">mínimo ' + (x.p.lowStock || 5) + '</small></div><span class="tag ' + (x.s ? 'warn' : 'bad') + '">' + x.s + ' u.</span></div>'; }).join('') : '<div class="empty">' + art.sun + '<p>Todo el inventario está sano</p></div>') + '</div>' +
        '<div class="box hov"><h3>Origen de clientes</h3>' + A.donut(parts) + '<h3 style="margin-top:1.4rem">Actividad del panel</h3>' + (D.versions.slice(0, 4).map(function (x) { return '<div class="feed-item"><span class="dot">✺</span><div><b>v' + x.version + '</b> · ' + esc(x.summary) + '<br><small class="muted">' + A.ago(x.date) + '</small></div></div>'; }).join('') || '<p class="muted">Aún no hay cambios registrados.</p>') + '</div>' +
        '</div>';
      var labels = days.map(function (d) { var x = new Date(d + 'T12:00'); return x.getDate() + '/' + (x.getMonth() + 1); });
      var draw = function (k) {
        var map = { sales: [{ name: 'Ventas', values: sales, color: '#E6C893' }], orders: [{ name: 'Pedidos', values: ocount, color: '#C48A68', fmt: String }], visits: [{ name: 'Visitas', values: visits, color: '#C0B78B', fmt: String }] };
        A.lineChart($('#chart'), labels, map[k], k === 'sales' ? money : String);
      };
      setTimeout(function () { draw('sales'); $$('.bars i', v).forEach(function (b) { b.style.width = b.dataset.w + '%'; }); }, 60);
      $('#ctabs').onclick = function (e) { var b = e.target.closest('[data-s]'); if (!b) return; $$('#ctabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(b.dataset.s); };
      // conteo animado de KPIs
      $$('.kpi .val', v).forEach(function (el) {
        var txt = el.textContent; if (/%$/.test(txt)) return; var n = parseFloat(txt.replace(/[^\d]/g, '')); if (!n) return;
        var pre = txt.match(/^\$/) ? '$' : '', suf = txt.match(/%$/) ? '%' : '', dec = suf ? 2 : 0, t0 = performance.now();
        (function tick(t) { var k = Math.min(1, (t - t0) / 1200), val = n * (1 - Math.pow(1 - k, 3)); el.textContent = pre + (dec ? val.toFixed(2) : Math.round(val).toLocaleString('es-CO')) + suf; if (k < 1) requestAnimationFrame(tick); })(t0);
      });
      function kpi(lbl, val, d, ico, spark, color) {
        return '<div class="box hov kpi"><span class="ico">' + A.icon(ico) + '</span><div class="lbl mono">' + lbl + '</div><div class="val">' + val + '</div>' + d + (spark ? A.spark(spark, color) : '') + '</div>';
      }
    }
  });

  /* =================================================================== */
  /* PEDIDOS                                                             */
  /* =================================================================== */
  var orderFilter = 'Todos', orderQ = '';
  A.register('pedidos', {
    label: 'Pedidos', icon: 'orders', title: 'Pedidos',
    render: function (v) {
      var all = db.orders();
      var counts = {}; all.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
      v.innerHTML = '<div class="box anim-in"><div class="toolbar"><input class="inp" id="oq" placeholder="Buscar por número, cliente o correo" value="' + esc(orderQ) + '">' +
        '<div class="seg" id="ost">' + ['Todos'].concat(A.STATUSES).map(function (s) { return '<button class="' + (s === orderFilter ? 'on' : '') + '" data-s="' + s + '">' + s + '<span class="n">' + (s === 'Todos' ? all.length : counts[s] || 0) + '</span></button>'; }).join('') + '</div>' +
        '<button class="btn btn-ghost" id="oexp" style="margin-left:auto">Exportar CSV</button></div><div class="table-wrap"><table><thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Pago</th><th>Total</th><th>Estado</th></tr></thead><tbody id="otb"></tbody></table></div></div>';
      function list() {
        var q = orderQ.toLowerCase();
        return all.filter(function (o) { return (orderFilter === 'Todos' || o.status === orderFilter) && (!q || (o.number + ' ' + o.customer.name + ' ' + o.customer.email).toLowerCase().indexOf(q) > -1); });
      }
      function draw() {
        var l = list();
        $('#otb').innerHTML = l.length ? l.map(function (o) {
          return '<tr class="click" data-o="' + o.id + '"><td><b>#' + o.number + '</b></td><td>' + A.date(o.date, true) + '</td><td>' + esc(o.customer.name) + '<br><small class="muted">' + esc(o.customer.city || '') + '</small></td><td>' + o.items.reduce(function (a, i) { return a + i.qty; }, 0) + ' u.</td><td><small>' + esc(o.payment) + '</small></td><td>' + money(o.total) + '</td><td>' + A.statusTag(o.status) + '</td></tr>';
        }).join('') : '<tr><td colspan="7"><div class="empty">' + art.sun + '<p>No hay pedidos con este filtro</p></div></td></tr>';
      }
      draw();
      $('#oq').oninput = function () { orderQ = this.value; draw(); };
      $('#ost').onclick = function (e) { var b = e.target.closest('[data-s]'); if (!b) return; orderFilter = b.dataset.s; $$('#ost button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
      $('#otb').onclick = function (e) { var r = e.target.closest('[data-o]'); if (r) openOrder(r.dataset.o); };
      $('#oexp').onclick = function () { A.csv('pedidos-tancanela.csv', [['Número', 'Fecha', 'Cliente', 'Correo', 'Teléfono', 'Ciudad', 'Dirección', 'Productos', 'Subtotal', 'Descuento', 'Cupón', 'Envío', 'Total', 'Pago', 'Estado']].concat(list().map(function (o) { return [o.number, A.date(o.date, true), o.customer.name, o.customer.email, o.customer.phone, o.customer.city, o.customer.address, o.items.map(function (i) { return i.qty + 'x ' + i.name + (i.variantLabel ? ' (' + i.variantLabel + ')' : ''); }).join(' | '), o.subtotal, o.discount, o.couponCode, o.shipping, o.total, o.payment, o.status]; }))); };
    }
  });
  function openOrder(id) {
    var o = db.orders().find(function (x) { return x.id === id; }); if (!o) return;
    var s = A.sheet(A.sheetHead('Pedido #' + o.number, A.date(o.date, true)) +
      '<div class="sheet-body"><div class="grid g-2e"><div class="box"><h3>Cliente</h3><p style="margin:0"><b>' + esc(o.customer.name) + '</b><br>' + esc(o.customer.email) + '<br>' + esc(o.customer.phone) + '<br>' + esc(o.customer.address) + ', ' + esc(o.customer.city) + (o.customer.notes ? '<br><i class="muted">' + esc(o.customer.notes) + '</i>' : '') + '</p>' +
      '<div style="display:flex;gap:.4rem;margin-top:1rem"><a class="btn btn-ghost btn-sm" target="_blank" href="https://wa.me/57' + String(o.customer.phone).replace(/\D/g, '').replace(/^57/, '') + '?text=' + encodeURIComponent('Hola ' + o.customer.name.split(' ')[0] + ', te escribimos de Tan Canela sobre tu pedido #' + o.number + ' ☀') + '">' + A.icon('wa') + ' WhatsApp</a><a class="btn btn-ghost btn-sm" href="mailto:' + esc(o.customer.email) + '?subject=' + encodeURIComponent('Tu pedido #' + o.number + ' en Tan Canela') + '">' + A.icon('mail') + ' Correo</a></div></div>' +
      '<div class="box"><h3>Estado</h3><select class="inp" id="ostat">' + A.STATUSES.map(function (x) { return '<option ' + (x === o.status ? 'selected' : '') + '>' + x + '</option>'; }).join('') + '</select><p class="muted" style="font-size:.8rem">Pago: ' + esc(o.payment) + (o.couponCode ? '<br>Cupón: <b>' + esc(o.couponCode) + '</b>' : '') + '<br>Entrega: ' + (o.delivery === 'recoger' ? 'Recoge en tienda' : 'Envío a domicilio') + '</p></div></div>' +
      '<div class="box" style="margin-top:18px"><h3>Productos</h3><table><tbody>' + o.items.map(function (i) { var p = db.product(i.productId); return '<tr><td><div class="cell-prod">' + (p ? A.visual(p) : '') + '<div><b>' + esc(i.name) + '</b><small class="muted">' + esc(i.variantLabel) + '</small></div></div></td><td>×' + i.qty + '</td><td style="text-align:right">' + money(i.price * i.qty) + '</td></tr>'; }).join('') +
      '<tr><td colspan="2" class="muted">Subtotal</td><td style="text-align:right">' + money(o.subtotal) + '</td></tr>' + (o.discount ? '<tr><td colspan="2" class="muted">Cupón</td><td style="text-align:right">−' + money(o.discount) + '</td></tr>' : '') + '<tr><td colspan="2" class="muted">Envío</td><td style="text-align:right">' + (o.shipping ? money(o.shipping) : 'Gratis') + '</td></tr><tr><td colspan="2"><b>Total</b></td><td style="text-align:right;font-family:var(--serif);font-size:1.5rem">' + money(o.total) + '</td></tr></tbody></table></div></div>' +
      '<div class="sheet-foot"><button class="btn btn-ghost" data-x>Cerrar</button><button class="btn btn-gold" id="osave">Guardar estado</button></div>');
    $('#osave', s).onclick = function () { var st = $('#ostat', s).value; if (st !== o.status) { if (st === 'Cancelado') o.items.forEach(function (i) { db.adjustStock(i.productId, i.variantId, i.qty, 'Cancelación pedido #' + o.number, true); }); db.setOrderStatus(o.id, st); A.toast('Pedido #' + o.number + ' → ' + st); } A.closeSheet(); A.rerender(); };
  }

  document.addEventListener('DOMContentLoaded', login);
  A.boot = route;
})();
