/* =========================================================================
   Tan Canela · Checkout (checkout.js)
   3 pasos: datos → envío → pago. Cupones, descuentos por lote, envío
   gratis, creación del pedido, descuento de stock y registro en el CRM.
   El pago en línea está en modo demostración hasta conectar la pasarela.
   ========================================================================= */
(function () {
  'use strict';
  var db = TC.db, art = TC.art, $ = TC.$, $$ = TC.$$, esc = TC.esc, money = db.money;
  var data = { coupon: null }, step = 1;

  function start() {
  TC.initCommon();
  if (TC.phoneIntl) TC.phoneIntl.init($('#s1'));

  // Prellenar con lo que sabemos del visitante
  var em = localStorage.getItem('tc_visitor_email'), nm = localStorage.getItem('tc_visitor_name');
  if (em) $('#s1').email.value = em; if (nm) $('#s1').name.value = nm;
  if (em) {
    var fill = function (c) {
      if (!c) return;
      var pw = $('#s1').querySelector('.phone-intl');
      if (c.phone && pw && TC.phoneIntl) TC.phoneIntl.setValue(pw, c.phone);
      if (c.city) $('#s2').city.value = c.city;
    };
    var c = db.customerByEmail(em);
    if (c) fill(c);
    else if (db.lookupCustomer) db.lookupCustomer(em).then(fill);
  }

  function totals() {
    var c = TC.cart.compute(), pickup = data.delivery === 'recoger', discount = 0, freeShip = false, msg = '';
    if (data.coupon) {
      var v = db.validateCoupon(data.coupon, c.subtotal, $('#s1').email.value);
      if (v.ok) { discount = v.amount; freeShip = v.freeShipping; } else { msg = v.msg; data.coupon = null; }
    }
    var shipping = pickup || freeShip ? 0 : c.shipping;
    return { c: c, discount: discount, shipping: shipping, total: Math.max(0, c.subtotal - discount + shipping), msg: msg };
  }

  function renderSummary() {
    var t = totals(), box = $('#summary');
    if (!t.c.lines.length && step < 4) { box.innerHTML = '<h3>Tu pedido</h3><div class="drawer-empty">' + art.sun + '<p>Tu carrito está vacío.</p><a class="btn btn-dark btn-sm" href="index.html#tienda">Ir a la tienda</a></div>'; return; }
    box.innerHTML = '<h3>Tu pedido</h3>' + t.c.lines.map(function (l) {
      return '<div class="line" style="grid-template-columns:60px 1fr auto"><div class="thumb" style="width:60px;height:70px">' + art.productVisual(l.p) + '</div><div><h4 style="font-size:1.05rem">' + esc(l.p.name) + ' <small>×' + l.qty + '</small></h4><small>' + esc(l.v ? Object.values(l.v.options).join(' · ') : l.p.subtitle) + '</small>' + (l.discount ? '<br><small style="color:#a0634a">✺ ' + esc(l.discount.name) + '</small>' : '') + '</div><div>' + money(l.total) + '</div></div>';
    }).join('') +
      '<div class="coupon-row"><input id="cpIn" placeholder="Cupón" value="' + esc(data.coupon || localStorage.getItem('tc_coupon') || '') + '"><button class="btn btn-line btn-sm" id="cpBtn">' + (data.coupon ? 'Quitar' : 'Aplicar') + '</button></div>' +
      (t.msg ? '<p style="color:#a0634a;font-size:.8rem;margin:-.4rem 0 .6rem">' + esc(t.msg) + '</p>' : '') +
      '<div class="totals"><div><span>Subtotal</span><span>' + money(t.c.subtotal) + '</span></div>' +
      (t.c.saved ? '<div><span>Descuentos automáticos</span><span style="color:#a0634a">incluidos (−' + money(t.c.saved) + ')</span></div>' : '') +
      (data.coupon ? '<div><span>Cupón ' + esc(data.coupon) + '</span><span style="color:#a0634a">−' + money(t.discount) + '</span></div>' : '') +
      '<div><span>Envío</span><span>' + (t.shipping ? money(t.shipping) : 'Gratis') + '</span></div>' +
      '<div class="big" style="border-top:1px solid rgba(43,33,27,.12);padding-top:.6rem;margin-top:.3rem"><span>Total</span><span>' + money(t.total) + '</span></div></div>' +
      '<p class="mono" style="font-size:.58rem;color:#85725f;text-align:center">🔒 Pago protegido · Envíos a toda Colombia</p>';
    $('#cpBtn').onclick = function () {
      if (data.coupon) { data.coupon = null; localStorage.removeItem('tc_coupon'); renderSummary(); return; }
      var code = $('#cpIn').value.trim(); if (!code) return;
      var v = db.validateCoupon(code, t.c.subtotal, $('#s1').email.value);
      if (v.ok) { data.coupon = v.coupon.code; TC.toast('✺ ' + v.msg); } else TC.toast(v.msg, 'error');
      renderSummary();
    };
  }
  // Si llegó con cupón del pop-up, lo intentamos aplicar
  var saved = localStorage.getItem('tc_coupon');
  if (saved) { var cc = TC.cart.compute(); if (db.validateCoupon(saved, cc.subtotal, em).ok) data.coupon = saved; }

  function go(n) {
    step = n;
    $$('.co-step').forEach(function (s) { s.classList.toggle('on', +s.dataset.step === n); });
    $$('.co-steps span').forEach(function (s, i) { s.classList.toggle('done', i < n); });
    scrollTo({ top: $('#coGrid').offsetTop - 120, behavior: 'smooth' });
  }
  $$('[data-back]').forEach(function (b) { b.onclick = function () { go(+b.dataset.back); }; });
  $$('.pay-opt').forEach(function (l) {
    l.addEventListener('change', function () {
      var name = l.querySelector('input').name;
      $$('.pay-opt input[name="' + name + '"]').forEach(function (i) { i.closest('.pay-opt').classList.toggle('on', i.checked); });
      if (name === 'delivery') { data.delivery = l.querySelector('input').value; $('#addrFields').style.display = data.delivery === 'recoger' ? 'none' : ''; $$('#addrFields input[required]').forEach(function (i) { i.required = data.delivery !== 'recoger'; }); renderSummary(); }
    });
  });

  $('#s1').onsubmit = function (e) {
    e.preventDefault(); var f = e.target;
    if (!TC.cart.compute().lines.length) { TC.toast('Tu carrito está vacío', 'error'); return; }
    var pw = f.querySelector('.phone-intl');
    var phoneVal = pw && TC.phoneIntl ? TC.phoneIntl.toDisplay(pw) : f.phone.value.trim();
    data.customer = { name: f.name.value.trim(), email: f.email.value.trim(), phone: phoneVal, doc: f.doc.value.trim(), consent: f.consent.checked };
    localStorage.setItem('tc_visitor_email', data.customer.email); localStorage.setItem('tc_visitor_name', data.customer.name);
    db.upsertCustomer({ name: data.customer.name, email: data.customer.email, phone: data.customer.phone, source: 'Checkout', consent: data.customer.consent }, 'checkout_inicio', { total: TC.cart.compute().subtotal });
    go(2);
  };
  $('#s2').onsubmit = function (e) {
    e.preventDefault(); var f = e.target;
    data.delivery = f.delivery.value;
    data.shipping = data.delivery === 'recoger' ? { city: 'Manizales', address: 'Recoge en Sensorial Bar', dept: 'Caldas' } : { city: f.city.value.trim(), address: f.address.value.trim(), dept: f.dept.value, notes: f.notes.value.trim() };
    go(3); renderSummary();
  };
  $('#s3').onsubmit = function (e) {
    e.preventDefault();
    var pay = e.target.pay.value, t = totals();
    if (pay === 'Pago en tienda' && data.delivery !== 'recoger') { TC.toast('El pago en tienda aplica solo si recoges en el Sensorial Bar', 'error'); return; }
    // Validar stock final
    var bad = t.c.lines.find(function (l) { return l.qty > db.stockOf(l.p, l.v && l.v.id); });
    if (bad) { TC.toast('No hay suficiente stock de ' + bad.p.name, 'error'); return; }
    var btn = $('#payBtn'); btn.disabled = true; btn.innerHTML = 'Procesando…';
    // TODO(pasarela): aquí se redirige a Wompi / Mercado Pago. Ver docs/PENDIENTES.md
    setTimeout(function () {
      Promise.resolve(db.createOrder({
        customer: { name: data.customer.name, email: data.customer.email, phone: data.customer.phone, city: data.shipping.city, address: data.shipping.address, doc: data.customer.doc, notes: data.shipping.notes || '' },
        items: t.c.lines.map(function (l) { return { productId: l.p.id, variantId: l.v ? l.v.id : null, name: l.p.name, variantLabel: l.v ? Object.values(l.v.options).join(' · ') : '', price: l.unit, qty: l.qty }; }),
        subtotal: t.c.subtotal, discount: t.discount, couponCode: data.coupon || '', shipping: t.shipping, total: t.total,
        delivery: data.delivery, status: pay === 'Pasarela en línea' ? 'Pagado' : 'Pendiente de pago', payment: pay === 'Pasarela en línea' ? 'Pasarela (demo)' : pay
      })).then(function (o) {
        TC.cart.clear(); localStorage.removeItem('tc_coupon');
        done(o, pay);
      }).catch(function (err) {
        btn.disabled = false; btn.innerHTML = 'Confirmar y pagar <span class="arrow">→</span>';
        TC.toast((err && err.message) || 'No se pudo crear el pedido', 'error');
      });
    }, 1400);
  };

  function done(o, pay) {
    var s = db.raw().settings;
    $('#s4').innerHTML = '<div class="co-done">' + art.sun + '<div class="mono" style="color:var(--canela);margin-top:1rem">Pedido #' + o.number + '</div><h3 style="font-size:2.6rem;margin:.4rem 0">¡Gracias, ' + esc(o.customer.name.split(' ')[0]) + '!</h3>' +
      '<p style="color:#6e5d4f;max-width:44ch;margin:0 auto 1.4rem">' + (pay === 'Transferencia' ? 'Te enviaremos los datos bancarios a ' + esc(o.customer.email) + '. Tu pedido se despacha al confirmar el pago.' : pay === 'Pago en tienda' ? 'Te esperamos en el Sensorial Bar para entregarte tu pedido.' : 'Recibimos tu pago. Te avisaremos por correo cuando tu pedido salga hacia ti.') + '</p>' +
      '<div style="display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap"><a class="btn btn-dark" href="/">Volver al inicio</a><a class="btn btn-line" target="_blank" rel="noopener" href="' + TC.waLink('Hola, acabo de hacer el pedido #' + o.number + ' en la web ☀') + '">Confirmar por WhatsApp</a></div></div>';
    go(4); $('#summary').style.display = 'none';
    confetti();
  }
  function confetti() {
    var colors = ['#E0D1BA', '#B99579', '#C0B78B', '#C48A68', '#E6C893'];
    for (var i = 0; i < 80; i++) {
      var d = document.createElement('div'); d.className = 'fly'; d.style.width = d.style.height = (6 + Math.random() * 8) + 'px'; d.style.background = colors[i % 5]; d.style.boxShadow = 'none';
      document.body.appendChild(d);
      var x = innerWidth / 2, y = innerHeight / 2, a = Math.random() * 6.28, r = 200 + Math.random() * 400;
      d.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)', opacity: 1 }, { transform: 'translate(' + (x + Math.cos(a) * r) + 'px,' + (y + Math.sin(a) * r + 300) + 'px) rotate(' + (Math.random() * 720) + 'deg)', opacity: 0 }], { duration: 1600 + Math.random() * 1000, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = function () { this.effect.target.remove(); };
    }
  }
  renderSummary();
  }
  (TC.dbReady || Promise.resolve()).then(start);
})();
