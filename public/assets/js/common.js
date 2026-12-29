/* =========================================================================
   Tan Canela · Funciones compartidas del sitio (common.js)
   Carrito, lista de deseos, menú, cursor, toasts, modal de producto,
   pop-up de bienvenida con cupón y enlaces de WhatsApp.
   ========================================================================= */
(function () {
  'use strict';
  var db = TC.db, art = TC.art, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = db.money;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  TC.$ = $; TC.$$ = $$; TC.esc = esc;

  /* ---------------- Toasts ---------------- */
  TC.toast = function (msg, type) {
    var box = $('#toasts'); if (!box) return;
    var t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.innerHTML = msg;
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 500); }, 2800);
  };

  /* ---------------- Precios con descuentos por lote ---------------- */
  function discountMatches(d, p) {
    return d.scope === 'all' || (d.scope === 'products' && (d.productIds || []).indexOf(p.id) > -1) || (d.scope === 'category' && d.category === p.category);
  }
  function activeDiscounts() {
    var t = Date.now();
    return (db.raw().discounts || []).filter(function (d) {
      if (!d.active || !d.value) return false;
      if (d.startsAt && new Date(d.startsAt).getTime() > t) return false;
      if (d.endsAt && new Date(d.endsAt).getTime() + 86400000 < t) return false;
      return true;
    });
  }
  /* Precio que se muestra en catálogo (descuento sin mínimo de unidades) */
  TC.displayPrice = function (p, v) {
    var base = v ? +v.price : (p.variants && p.variants.length ? db.priceRange(p)[0] : +p.price);
    var best = null, lot = null;
    activeDiscounts().forEach(function (d) {
      if (!discountMatches(d, p)) return;
      if ((d.minQty || 1) > 1) { if (!lot || d.value > lot.value) lot = d; return; }
      if (!best || d.value > best.value) best = d;
    });
    var price = base;
    if (best) price = best.type === 'percent' ? Math.round(base * (1 - best.value / 100)) : Math.max(0, base - best.value);
    var compare = best ? base : (p.comparePrice && !v ? p.comparePrice : null);
    return { price: price, compare: compare, discount: best, lot: lot, from: !v && p.variants && p.variants.length > 1 && db.priceRange(p)[0] !== db.priceRange(p)[1] };
  };
  TC.priceHTML = function (p, v) {
    var d = TC.displayPrice(p, v);
    return (d.from ? '<span style="font-size:.7em;opacity:.7">desde </span>' : '') + (d.compare ? '<s>' + money(d.compare) + '</s> ' : '') + money(d.price);
  };

  /* ---------------- Carrito ---------------- */
  var CART = 'tc_cart', WISH = 'tc_wish';
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } }
  function write(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  TC.cart = {
    items: function () { return read(CART).filter(function (l) { return db.product(l.productId); }); },
    add: function (pid, vid, qty, fromEl) {
      var p = db.product(pid); if (!p) return;
      if (p.variants && p.variants.length && !vid) { TC.openProduct(pid); return; }
      var stock = db.stockOf(p, vid);
      var items = read(CART), key = pid + '|' + (vid || '');
      var line = items.find(function (l) { return l.key === key; });
      var cur = line ? line.qty : 0;
      qty = qty || 1;
      if (cur + qty > stock) { TC.toast(stock ? 'Solo quedan ' + stock + ' unidades disponibles' : 'Producto agotado por ahora', 'error'); return; }
      if (line) line.qty += qty; else items.push({ key: key, productId: pid, variantId: vid || null, qty: qty });
      write(CART, items);
      db.trackEvent('carrito', { product: p.name });
      TC.updateCounts(true);
      if (fromEl) flyTo(fromEl, '[data-open="cart"]');
      TC.toast('☀ ' + esc(p.name) + ' se agregó a tu carrito');
      TC.renderCart();
    },
    setQty: function (key, qty) {
      var items = read(CART), l = items.find(function (x) { return x.key === key; }); if (!l) return;
      var p = db.product(l.productId), stock = db.stockOf(p, l.variantId);
      if (qty > stock) { TC.toast('Solo hay ' + stock + ' disponibles', 'error'); qty = stock; }
      if (qty <= 0) items = items.filter(function (x) { return x.key !== key; }); else l.qty = qty;
      write(CART, items); TC.updateCounts(); TC.renderCart();
    },
    clear: function () { write(CART, []); TC.updateCounts(); },
    /* Cálculo completo con descuentos automáticos por producto / lote */
    compute: function () {
      var items = TC.cart.items(), discounts = activeDiscounts();
      var lines = items.map(function (l) {
        var p = db.product(l.productId), v = db.variant(p, l.variantId);
        return { key: l.key, p: p, v: v, qty: l.qty, base: v ? +v.price : +p.price };
      });
      lines.forEach(function (ln) {
        var best = null;
        discounts.forEach(function (d) {
          if (!discountMatches(d, ln.p)) return;
          var groupQty = lines.filter(function (o) { return discountMatches(d, o.p); }).reduce(function (a, o) { return a + o.qty; }, 0);
          if ((d.minQty || 1) > groupQty) return;
          if (!best || d.value > best.value) best = d;
        });
        ln.discount = best;
        ln.unit = best ? (best.type === 'percent' ? Math.round(ln.base * (1 - best.value / 100)) : Math.max(0, ln.base - best.value)) : ln.base;
        ln.total = ln.unit * ln.qty;
        ln.saved = (ln.base - ln.unit) * ln.qty;
      });
      var subtotal = lines.reduce(function (a, l) { return a + l.total; }, 0);
      var saved = lines.reduce(function (a, l) { return a + l.saved; }, 0);
      var s = db.raw().settings;
      var shipping = !lines.length ? 0 : (subtotal >= s.freeShippingFrom ? 0 : +s.shippingFlat);
      return { lines: lines, subtotal: subtotal, saved: saved, shipping: shipping, count: lines.reduce(function (a, l) { return a + l.qty; }, 0) };
    }
  };

  TC.wish = {
    items: function () { return read(WISH).filter(function (id) { return db.product(id); }); },
    has: function (id) { return read(WISH).indexOf(id) > -1; },
    toggle: function (id, btn) {
      var w = read(WISH), i = w.indexOf(id), p = db.product(id);
      if (i > -1) { w.splice(i, 1); TC.toast('Se quitó de tu lista de deseos'); }
      else { w.push(id); TC.toast('♥ ' + esc(p.name) + ' está en tu lista de deseos'); db.trackEvent('deseo', { product: p.name }); if (btn) flyTo(btn, '[data-open="wish"]'); }
      write(WISH, w);
      $$('[data-wish="' + id + '"]').forEach(function (b) { b.classList.toggle('on', i === -1); });
      TC.updateCounts(true); TC.renderWish();
    }
  };

  TC.updateCounts = function (bump) {
    var c = TC.cart.compute().count, w = TC.wish.items().length;
    $$('[data-count="cart"]').forEach(function (el) { el.textContent = c; el.classList.toggle('on', c > 0); if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } });
    $$('[data-count="wish"]').forEach(function (el) { el.textContent = w; el.classList.toggle('on', w > 0); });
  };

  function flyTo(from, toSel) {
    var to = $(toSel); if (!from || !to) return;
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    for (var i = 0; i < 6; i++) (function (i) {
      var d = document.createElement('div'); d.className = 'fly'; document.body.appendChild(d);
      var sx = a.left + a.width / 2 - 11 + (Math.random() - .5) * 30, sy = a.top + a.height / 2 - 11 + (Math.random() - .5) * 30;
      var ex = b.left + b.width / 2 - 11, ey = b.top + b.height / 2 - 11;
      d.animate([
        { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(1)', opacity: 1 },
        { transform: 'translate(' + ((sx + ex) / 2) + 'px,' + (Math.min(sy, ey) - 120) + 'px) scale(.8)', opacity: 1, offset: .5 },
        { transform: 'translate(' + ex + 'px,' + ey + 'px) scale(.2)', opacity: .2 }
      ], { duration: 900 + i * 70, easing: 'cubic-bezier(.5,0,.2,1)', delay: i * 40 }).onfinish = function () { d.remove(); };
    })(i);
  }

  function lineThumb(p) { return '<div class="thumb">' + art.productVisual(p) + '</div>'; }

  TC.renderCart = function () {
    var body = $('#cartBody'), foot = $('#cartFoot'); if (!body) return;
    var c = TC.cart.compute(), s = db.raw().settings;
    if (!c.lines.length) {
      body.innerHTML = '<div class="drawer-empty">' + art.sun + '<p class="serif" style="font-size:1.5rem">Tu carrito está esperando un poco de sol</p><a href="index.html#tienda" class="btn btn-dark btn-sm" data-close>Ver productos</a></div>';
      foot.innerHTML = ''; foot.style.display = 'none'; return;
    }
    foot.style.display = '';
    body.innerHTML = c.lines.map(function (l, i) {
      return '<div class="line" style="animation-delay:' + i * 60 + 'ms">' + lineThumb(l.p) +
        '<div><h4>' + esc(l.p.name) + '</h4><small>' + esc(l.v ? Object.values(l.v.options).join(' · ') : l.p.subtitle) + '</small>' +
        (l.discount ? '<div><small style="color:#a0634a">✺ ' + esc(l.discount.name) + '</small></div>' : '') +
        '<div class="qty"><button data-q="' + l.key + '" data-d="-1">−</button><span>' + l.qty + '</span><button data-q="' + l.key + '" data-d="1">+</button></div><br><button class="rm" data-q="' + l.key + '" data-d="x">Quitar</button></div>' +
        '<div class="price" style="font-size:1.15rem;text-align:right">' + (l.saved ? '<s style="display:block">' + money(l.base * l.qty) + '</s>' : '') + money(l.total) + '</div></div>';
    }).join('');
    var missing = Math.max(0, s.freeShippingFrom - c.subtotal), pct = Math.min(100, c.subtotal / s.freeShippingFrom * 100);
    foot.innerHTML = '<div style="font-size:.82rem">' + (missing ? 'Te faltan <b>' + money(missing) + '</b> para envío gratis ☀' : '¡Tienes <b>envío gratis</b>! ☀') + '</div><div class="ship-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="totals">' + (c.saved ? '<div><span>Ahorras</span><span style="color:#a0634a">−' + money(c.saved) + '</span></div>' : '') + '<div><span>Envío</span><span>' + (c.shipping ? money(c.shipping) : 'Gratis') + '</span></div><div class="big"><span>Total</span><span>' + money(c.subtotal + c.shipping) + '</span></div></div>' +
      '<a href="/checkout" class="btn btn-dark" style="width:100%">Finalizar compra <span class="arrow">→</span></a>' +
      '<p style="text-align:center;font-size:.75rem;color:#85725f;margin:.7rem 0 0">¿Tienes un cupón? Lo aplicas en el siguiente paso.</p>';
  };
  document.addEventListener('click', function (e) {
    var q = e.target.closest('[data-q]'); if (!q) return;
    var key = q.dataset.q, l = TC.cart.items().find(function (x) { return x.key === key; }); if (!l) return;
    TC.cart.setQty(key, q.dataset.d === 'x' ? 0 : l.qty + (+q.dataset.d));
  });

  TC.renderWish = function () {
    var body = $('#wishBody'); if (!body) return;
    var w = TC.wish.items();
    if (!w.length) { body.innerHTML = '<div class="drawer-empty">' + art.sun + '<p class="serif" style="font-size:1.5rem">Guarda aquí lo que te enamore</p></div>'; return; }
    body.innerHTML = w.map(function (id, i) {
      var p = db.product(id);
      return '<div class="line" style="animation-delay:' + i * 60 + 'ms">' + lineThumb(p) + '<div><h4>' + esc(p.name) + '</h4><small>' + esc(p.subtitle) + '</small><div class="price" style="font-size:1.1rem">' + TC.priceHTML(p) + '</div><button class="rm" data-wish-rm="' + id + '">Quitar</button></div>' +
        '<button class="btn btn-dark btn-sm" data-add="' + id + '">Agregar</button></div>';
    }).join('');
  };
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-wish-rm]'); if (r) TC.wish.toggle(r.dataset.wishRm);
    var w = e.target.closest('[data-wish]'); if (w) { e.preventDefault(); e.stopPropagation(); TC.wish.toggle(w.dataset.wish, w); }
    var a = e.target.closest('[data-add]'); if (a) { e.preventDefault(); e.stopPropagation(); TC.cart.add(a.dataset.add, a.dataset.variant || null, 1, a); }
    var qv = e.target.closest('[data-quick]'); if (qv) { e.preventDefault(); TC.openProduct(qv.dataset.quick); }
  });

  /* ---------------- Drawers / overlay ---------------- */
  var openEl = null;
  TC.openLayer = function (el) {
    TC.closeLayers(); openEl = el; el.classList.add('on'); $('#overlay').classList.add('on'); document.body.classList.add('lock');
  };
  TC.closeLayers = function () {
    $$('.drawer.on,.modal.on,.welcome.on').forEach(function (x) { x.classList.remove('on'); });
    var o = $('#overlay'); if (o) o.classList.remove('on'); document.body.classList.remove('lock'); openEl = null;
  };
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); if (o.dataset.open === 'cart') { TC.renderCart(); TC.openLayer($('#cartDrawer')); } else { TC.renderWish(); TC.openLayer($('#wishDrawer')); } }
    if (e.target.closest('[data-close]') || e.target.id === 'overlay' || e.target.classList.contains('modal') || e.target.classList.contains('welcome')) TC.closeLayers();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') TC.closeLayers(); });

  /* ---------------- Modal de producto con variaciones ---------------- */
  TC.openProduct = function (id) {
    var p = db.product(id); if (!p) return;
    var box = $('#modalBox'), sel = {}, qty = 1, imgIdx = 0;
    (p.attributes || []).forEach(function (a) {
      var first = p.variants.find(function (v) { return +v.stock > 0; }) || p.variants[0];
      sel[a.name] = first ? first.options[a.name] : a.values[0];
    });
    db.trackEvent('vista', { product: p.name });
    function currentVariant() {
      if (!p.variants || !p.variants.length) return null;
      return p.variants.find(function (v) { return Object.keys(sel).every(function (k) { return v.options[k] === sel[k]; }); }) || null;
    }
    function render() {
      var v = currentVariant(), hasVar = p.variants && p.variants.length, stock = hasVar ? (v ? +v.stock : 0) : +p.stock;
      var dp = TC.displayPrice(p, v || (hasVar ? p.variants[0] : null));
      var imgs = p.images || [];
      var mainVis = imgs.length ? '<img src="' + imgs[imgIdx] + '" alt="' + esc(p.name) + '">' : '<div class="tc-svgwrap">' + art.bottle(p) + '</div>';
      box.innerHTML = '<button class="close" data-close>✕</button>' +
        '<div class="pm-media"><div class="main-vis">' + mainVis + '</div>' +
        (imgs.length > 1 ? '<div class="thumbs">' + imgs.map(function (s, i) { return '<button data-img="' + i + '" class="' + (i === imgIdx ? 'on' : '') + '"><img src="' + s + '" alt=""></button>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="pm-info"><div class="mono" style="color:var(--canela)">' + esc(p.category) + '</div><h2>' + esc(p.name) + '</h2><div class="sub">' + esc(p.subtitle) + '</div>' +
        '<div class="price">' + (dp.compare ? '<s>' + money(dp.compare) + '</s>' : '') + money(dp.price) + (dp.discount ? '<small>' + esc(dp.discount.name) + '</small>' : '') + (dp.lot ? '<small style="background:var(--olive);color:var(--ink)">−' + dp.lot.value + '% llevando ' + dp.lot.minQty + '+</small>' : '') + '</div>' +
        '<p>' + esc((p.page && p.page.short) || p.description) + '</p>' +
        '<a class="pm-page" href="/producto/' + encodeURIComponent(p.slug) + '" target="_top">Ver la página del producto →</a>' +
        (p.attributes || []).map(function (a) {
          return '<div class="opt-group"><label class="mono">' + esc(a.name) + ': <b style="letter-spacing:0;text-transform:none;font-family:var(--sans)">' + esc(sel[a.name]) + '</b></label><div class="opts">' + a.values.map(function (val) {
            var test = Object.assign({}, sel); test[a.name] = val;
            var vv = p.variants.find(function (x) { return Object.keys(test).every(function (k) { return x.options[k] === test[k]; }); });
            return '<button class="opt ' + (sel[a.name] === val ? 'on' : '') + (!vv || +vv.stock <= 0 ? ' na' : '') + '" data-attr="' + esc(a.name) + '" data-val="' + esc(val) + '">' + esc(val) + '</button>';
          }).join('') + '</div></div>';
        }).join('') +
        '<div class="stock-note ' + (stock > 0 && stock <= (p.lowStock || 5) ? 'low' : '') + '">' + (stock <= 0 ? 'Agotado en esta presentación' : stock <= (p.lowStock || 5) ? '¡Últimas ' + stock + ' unidades!' : 'Disponible · ' + stock + ' en stock') + '</div>' +
        '<div class="pm-actions"><div class="qty"><button data-mq="-1">−</button><span>' + qty + '</span><button data-mq="1">+</button></div>' +
        '<button class="btn btn-dark" id="pmAdd" ' + (stock <= 0 ? 'disabled' : '') + '>Agregar al carrito <span class="arrow">→</span></button>' +
        '<button class="wish ' + (TC.wish.has(p.id) ? 'on' : '') + '" style="position:static" data-wish="' + p.id + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></div>' +
        '<div class="tabs"><div class="tab-btns"><button class="on" data-tab="0">Ingredientes</button>' + (p.howTo ? '<button data-tab="1">Modo de uso</button>' : '') + '<button data-tab="2">Envíos</button></div>' +
        '<div class="tab-panel" data-panel="0"><div class="ing-list">' + (p.ingredients || []).map(function (g) { return '<span>' + g.icon + ' ' + esc(g.name) + '</span>'; }).join('') + '</div></div>' +
        '<div class="tab-panel" data-panel="1" hidden>' + esc(p.howTo || '') + '</div>' +
        '<div class="tab-panel" data-panel="2" hidden>Envíos a toda Colombia en 2 a 5 días hábiles. Gratis desde ' + money(db.raw().settings.freeShippingFrom) + '. En Manizales puedes recoger en el Sensorial Bar.</div></div></div>';
      box.querySelectorAll('[data-attr]').forEach(function (b) { b.onclick = function () { sel[b.dataset.attr] = b.dataset.val; qty = 1; render(); }; });
      box.querySelectorAll('[data-mq]').forEach(function (b) { b.onclick = function () { qty = Math.max(1, Math.min(stock || 1, qty + (+b.dataset.mq))); render(); }; });
      box.querySelectorAll('[data-img]').forEach(function (b) { b.onclick = function () { imgIdx = +b.dataset.img; render(); }; });
      box.querySelectorAll('[data-tab]').forEach(function (b) {
        b.onclick = function () { box.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.toggle('on', x === b); }); box.querySelectorAll('[data-panel]').forEach(function (x) { x.hidden = x.dataset.panel !== b.dataset.tab; }); };
      });
      var add = $('#pmAdd'); if (add) add.onclick = function () { TC.cart.add(p.id, v ? v.id : null, qty, add); };
    }
    render();
    TC.openLayer($('#modal'));
  };

  /* ---------------- Pop-up de bienvenida (primera visita) ---------------- */
  function welcome() {
    var cfg = db.raw().content.popup, box = $('#welcomeBox');
    if (!box || !cfg.enabled || localStorage.getItem('tc_welcome_seen')) return;
    var coupon = db.welcomeCoupon(); if (!coupon) return;
    setTimeout(function () {
      if (document.querySelector('.drawer.on,.modal.on')) return;
      localStorage.setItem('tc_welcome_seen', '1');
      var label = coupon.type === 'percent' ? coupon.value + ' % de descuento' : coupon.type === 'fixed' ? money(coupon.value) + ' de descuento' : 'envío gratis';
      box.innerHTML = '<div class="welcome-art"><div>' + art.sun + '</div></div><div class="welcome-form"><button class="close" data-close style="position:absolute;top:14px;right:14px">✕</button>' +
        '<div class="mono" style="color:var(--canela)">Primera visita</div><h3>' + esc(cfg.title) + '</h3><p style="color:#6e5d4f">' + esc(cfg.text) + ' <b>' + label + '</b>.</p>' +
        '<form id="welcomeForm"><label class="field"><span>Tu nombre</span><input name="name" required placeholder="¿Cómo te llamas?"></label><label class="field"><span>Tu correo</span><input name="email" type="email" required placeholder="tu@correo.com"></label>' +
        '<label style="display:flex;gap:.5rem;font-size:.75rem;color:#6e5d4f;margin:.4rem 0 1rem"><input type="checkbox" name="consent" checked required> Acepto recibir novedades y el tratamiento de mis datos.</label>' +
        '<button class="btn btn-dark" style="width:100%">Quiero mi regalo <span class="arrow">→</span></button></form><div id="welcomeOut"></div></div>';
      TC.openLayer($('#welcome'));
      $('#welcomeForm').onsubmit = function (e) {
        e.preventDefault();
        var f = e.target, name = f.name.value.trim(), email = f.email.value.trim();
        db.upsertCustomer({ name: name, email: email, source: 'Pop-up bienvenida' }, 'cupon_bienvenida', { code: coupon.code });
        localStorage.setItem('tc_visitor_email', email); localStorage.setItem('tc_visitor_name', name);
        f.style.display = 'none';
        $('#welcomeOut').innerHTML = '<div class="coupon-reveal"><span class="mono">Hola ' + esc(name.split(' ')[0]) + ', tu código es</span><b>' + esc(coupon.code) + '</b><button class="btn btn-line btn-sm" id="copyCp">Copiar código</button></div>';
        localStorage.setItem('tc_coupon', coupon.code);
        $('#copyCp').onclick = function () { try { navigator.clipboard.writeText(coupon.code); } catch (er) { } TC.toast('Código copiado. Se aplicará en el checkout ☀'); };
      };
    }, (cfg.delay || 4) * 1000);
  }

  /* ---------------- Enlaces de configuración ---------------- */
  function bindSettings() {
    var s = db.raw().settings;
    var wa = 'https://wa.me/' + s.whatsapp + '?text=' + encodeURIComponent(s.whatsappMessage || '');
    $$('[data-wa]').forEach(function (a) { a.href = wa; a.target = '_blank'; });
    $$('[data-setting]').forEach(function (el) { el.textContent = s[el.dataset.setting] || ''; });
    $$('[data-sun]').forEach(function (el) { el.innerHTML = art.sun; });
    var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
    var v = $('#siteVersion'); if (v) v.textContent = db.version();
  }
  TC.waLink = function (text) { var s = db.raw().settings; return 'https://wa.me/' + s.whatsapp + '?text=' + encodeURIComponent(text || s.whatsappMessage); };

  /* ---------------- Menú sticky + progreso ---------------- */
  function navInit() {
    var nav = $('#nav'), prog = $('#progress'), last = 0;
    function onScroll() {
      var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
      if (nav) {
        nav.classList.toggle('scrolled', y > 40);
        nav.classList.toggle('hidden', y > last && y > 600 && !nav.classList.contains('open'));
      }
      last = y;
      if (prog) prog.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var b = $('#burger'); if (b) b.onclick = function () { nav.classList.toggle('open'); };
    $$('#navLinks a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });
    // sección activa
    var links = $$('#navLinks a[href^="#"]');
    if ('IntersectionObserver' in window && links.length) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) { if (en.isIntersecting) links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); }); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (a) { var t = $(a.getAttribute('href')); if (t) io.observe(t); });
    }
  }

  /* ---------------- Cursor ---------------- */
  function cursorInit() {
    var c = $('#cursor'), r = $('#cursorRing'); if (!c || matchMedia('(hover: none)').matches) return;
    var x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; c.style.transform = 'translate(' + x + 'px,' + y + 'px)'; });
    (function loop() { rx += (x - rx) * .18; ry += (y - ry) * .18; r.style.transform = 'translate(' + rx + 'px,' + ry + 'px)'; requestAnimationFrame(loop); })();
    document.addEventListener('mouseover', function (e) { r.classList.toggle('hot', !!e.target.closest('a,button,.prod,.card,.ig,input,.opt,.chip')); });
  }

  /* ---------------- Revelado ---------------- */
  TC.observeReveal = function (root) {
    var els = $$('.reveal:not(.in),.mask-reveal:not(.in)', root);
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: .15 });
    els.forEach(function (e) { io.observe(e); });
  };

  /* Botones magnéticos */
  function magnetic() {
    if (matchMedia('(hover: none)').matches) return;
    document.addEventListener('mousemove', function (e) {
      var b = e.target.closest('.btn,.icon-btn,.wa'); if (!b) return;
      var r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.translate = (dx * .18) + 'px ' + (dy * .25) + 'px';
      b.onmouseleave = function () { b.style.translate = ''; };
    });
  }

  TC.initCommon = function () {
    bindSettings(); navInit(); cursorInit(); magnetic();
    TC.updateCounts(); TC.renderCart(); TC.renderWish();
    TC.observeReveal();
    db.trackVisit();
    welcome();
    var nf = $('#newsForm');
    if (nf) nf.onsubmit = function (e) { e.preventDefault(); var em = nf.querySelector('input').value; db.upsertCustomer({ email: em, name: localStorage.getItem('tc_visitor_name') || em.split('@')[0], source: 'Newsletter' }, 'newsletter', {}); localStorage.setItem('tc_visitor_email', em); nf.reset(); TC.toast('☀ Bienvenida al club bajo el sol'); };
    var wa = $('.wa'); if (wa) setTimeout(function () { wa.classList.add('tip'); setTimeout(function () { wa.classList.remove('tip'); }, 4000); }, 9000);
  };
})();
