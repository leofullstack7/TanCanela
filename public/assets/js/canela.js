/* =========================================================================
   Tan Canela · Chat "Canela" (canela.js)
   - Orbe de partículas que se UNE (forma el sol de la marca) cada vez que
     Canela responde y se SEPARA cuando el usuario escribe.
   - Cada mensaje del bot se arma con partículas que convergen en la burbuja.
   - Motor de respuestas local (reglas + asesor de rutina). Si en Ajustes se
     configura `aiEndpoint`, las preguntas libres se envían a la IA real
     (ver docs/PENDIENTES.md).
   ========================================================================= */
(function () {
  'use strict';
  var db = TC.db, art = TC.art, $ = TC.$, $$ = TC.$$, esc = TC.esc, money = db.money;
  var sec = $('#canela'); if (!sec) return;
  var body = $('#chatBody'), chipsEl = $('#chatChips'), form = $('#chatForm'), input = $('#chatInput');
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var PALETTE = ['#E6C893', '#C48A68', '#E0D1BA', '#C0B78B', '#F6EFE4', '#B99579'];

  /* =================================================================== */
  /* Orbe de partículas                                                  */
  /* =================================================================== */
  var orb = { cv: $('#orb'), P: [], mode: 'scatter', energy: 0 };
  (function setupOrb() {
    var cv = orb.cv, ctx = cv.getContext('2d'), S;
    function size() { S = cv.offsetWidth * dpr; cv.width = cv.height = S; }
    size(); addEventListener('resize', function () { size(); buildTargets(); });
    function buildTargets() {
      var pts = [], c = S / 2, cy = S * .62, R = S * .2;
      // arco del sol
      for (var a = 0; a <= 1; a += 1 / 70) pts.push([c + Math.cos(Math.PI + a * Math.PI) * R, cy + Math.sin(Math.PI + a * Math.PI) * R]);
      // rayos
      for (var i = 0; i <= 16; i++) {
        var ang = Math.PI + Math.PI * i / 16, r1 = R * 1.25, r2 = R * (i % 2 ? 1.75 : 2.05);
        for (var k = 0; k <= 1; k += 1 / 9) pts.push([c + Math.cos(ang) * (r1 + (r2 - r1) * k), cy + Math.sin(ang) * (r1 + (r2 - r1) * k)]);
      }
      // línea del horizonte (ondas, como el logo)
      for (var x = -1; x <= 1; x += 1 / 40) pts.push([c + x * R * 1.9, cy + 14 * dpr + Math.sin(x * 9) * 3 * dpr]);
      // relleno tenue
      for (var j = 0; j < 60; j++) { var rr = Math.random() * R * .9, aa = Math.PI + Math.random() * Math.PI; pts.push([c + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]); }
      if (!orb.P.length) pts.forEach(function (p) { orb.P.push({ x: Math.random() * S, y: Math.random() * S, vx: 0, vy: 0, tx: p[0], ty: p[1], ox: Math.random() * S, oy: Math.random() * S, r: (Math.random() * 1.3 + .7) * dpr, c: PALETTE[Math.floor(Math.random() * PALETTE.length)], ph: Math.random() * 6.28 }); });
      else orb.P.forEach(function (p, i) { var t = pts[i % pts.length]; p.tx = t[0]; p.ty = t[1]; });
    }
    buildTargets();
    var visible = false;
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
    (function loop(t) {
      requestAnimationFrame(loop); if (!visible) return;
      ctx.clearRect(0, 0, S, S);
      ctx.globalCompositeOperation = 'lighter';
      orb.energy *= .96;
      orb.P.forEach(function (p) {
        var gx, gy, k;
        if (orb.mode === 'form') {
          var wob = orb.energy * 6 * dpr;
          gx = p.tx + Math.sin(t / 300 + p.ph) * (1.2 * dpr + wob); gy = p.ty + Math.cos(t / 340 + p.ph) * (1.2 * dpr + wob); k = .085;
        } else {
          gx = S / 2 + Math.cos(t / 2200 + p.ph * 3) * S * .36 * Math.sin(p.ph) + (p.ox - S / 2) * .4;
          gy = S / 2 + Math.sin(t / 1900 + p.ph * 2) * S * .34 * Math.cos(p.ph * 1.3) + (p.oy - S / 2) * .4; k = .02;
        }
        p.vx = (p.vx + (gx - p.x) * k) * .82; p.vy = (p.vy + (gy - p.y) * k) * .82;
        p.x += p.vx; p.y += p.vy;
        ctx.beginPath(); ctx.fillStyle = p.c; ctx.globalAlpha = .55 + .45 * Math.sin(t / 500 + p.ph) * .5 + .2;
        ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    })(0);
  })();
  function orbForm() { orb.mode = 'form'; orb.energy = 1; }
  function orbScatter() { orb.mode = 'scatter'; orb.P.forEach(function (p) { p.vx += (Math.random() - .5) * 14 * dpr; p.vy += (Math.random() - .5) * 14 * dpr; }); }

  /* =================================================================== */
  /* FX del chat: partículas que arman / separan burbujas                */
  /* =================================================================== */
  var fx = { cv: $('#chatFx'), P: [], running: false };
  var fctx = fx.cv.getContext('2d');
  function fxSize() { var r = fx.cv.parentElement.getBoundingClientRect(); fx.cv.width = r.width * dpr; fx.cv.height = r.height * dpr; fx.cv.style.width = r.width + 'px'; fx.cv.style.height = r.height + 'px'; }
  fxSize(); addEventListener('resize', fxSize);
  function fxRun() {
    if (fx.running) return; fx.running = true;
    (function loop() {
      fctx.clearRect(0, 0, fx.cv.width, fx.cv.height);
      fctx.globalCompositeOperation = 'lighter';
      fx.P = fx.P.filter(function (p) { return p.life > 0; });
      fx.P.forEach(function (p) {
        if (p.mode === 'gather') { p.x += (p.tx - p.x) * p.k; p.y += (p.ty - p.y) * p.k; p.k = Math.min(.25, p.k * 1.04); if (Math.abs(p.tx - p.x) < 1 && Math.abs(p.ty - p.y) < 1) p.life -= .06; }
        else { p.vx *= .95; p.vy = p.vy * .95 + .05; p.x += p.vx; p.y += p.vy; p.life -= .018; }
        fctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        fctx.fillStyle = p.c; fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 6.283); fctx.fill();
      });
      fctx.globalAlpha = 1; fctx.globalCompositeOperation = 'source-over';
      if (fx.P.length) requestAnimationFrame(loop); else { fx.running = false; fctx.clearRect(0, 0, fx.cv.width, fx.cv.height); }
    })();
  }
  function rectIn(el) {
    var c = fx.cv.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: (r.left - c.left) * dpr, y: (r.top - c.top) * dpr, w: r.width * dpr, h: r.height * dpr };
  }
  /* Las partículas llegan desde todos lados y se unen en la burbuja */
  function gatherInto(el, cb) {
    fxSize();
    var r = rectIn(el), W = fx.cv.width, H = fx.cv.height, n = Math.min(260, 80 + Math.round(r.w * r.h / (90 * dpr * dpr)));
    for (var i = 0; i < n; i++) {
      var side = Math.random();
      var sx = side < .5 ? (Math.random() < .5 ? -10 : W * .25 * Math.random()) : Math.random() * W, sy = side < .5 ? Math.random() * H : (Math.random() < .5 ? -10 : H + 10);
      fx.P.push({ mode: 'gather', x: sx, y: sy, tx: r.x + Math.random() * r.w, ty: r.y + Math.random() * r.h, k: .03 + Math.random() * .03, r: (Math.random() * 1.6 + .6) * dpr, c: PALETTE[i % PALETTE.length], life: 1.4 });
    }
    fxRun();
    setTimeout(cb, 620);
  }
  /* Las partículas se separan desde la burbuja del usuario */
  function burstFrom(el) {
    fxSize();
    var r = rectIn(el);
    for (var i = 0; i < 120; i++) {
      var x = r.x + Math.random() * r.w, y = r.y + Math.random() * r.h, a = Math.random() * 6.283, s = (Math.random() * 6 + 2) * dpr;
      fx.P.push({ mode: 'burst', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2 * dpr, r: (Math.random() * 1.6 + .5) * dpr, c: i % 3 ? '#F6EFE4' : '#E6C893', life: 1 });
    }
    fxRun();
  }

  /* =================================================================== */
  /* Mensajes                                                            */
  /* =================================================================== */
  var queue = Promise.resolve();
  function scrollDown() { body.scrollTop = body.scrollHeight; }
  function userSay(text) {
    var m = document.createElement('div'); m.className = 'msg user bursting'; m.textContent = text;
    body.appendChild(m); scrollDown();
    requestAnimationFrame(function () { burstFrom(m); });
    orbScatter();
    logEvent('chat_usuario', { text: text.slice(0, 140) });
  }
  function botSay(html, opts) {
    opts = opts || {};
    queue = queue.then(function () {
      return new Promise(function (res) {
        var t = document.createElement('div'); t.className = 'msg bot'; t.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
        body.appendChild(t); scrollDown();
        setTimeout(function () {
          t.remove();
          var m = document.createElement('div'); m.className = 'msg bot assembling'; m.innerHTML = html;
          body.appendChild(m); scrollDown();
          orbForm();
          gatherInto(m, function () { m.classList.remove('assembling'); scrollDown(); setChips(opts.chips); res(); });
        }, Math.min(1400, 500 + html.replace(/<[^>]+>/g, '').length * 6));
      });
    });
    return queue;
  }
  function setChips(list) {
    chipsEl.innerHTML = (list || []).map(function (c) { return '<button class="qr" data-say="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
  }
  chipsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-say]'); if (b) handle(b.dataset.say); });

  function recCard(p) {
    var vis = p.images && p.images.length ? '<img src="' + p.images[0] + '" alt="">' : '<div class="tc-svgwrap">' + art.bottle(p) + '</div>';
    return '<div class="rec">' + vis + '<div><b>' + esc(p.name) + '</b><small>' + esc(p.subtitle) + ' · ' + TC.priceHTML(p).replace(/<s>.*?<\/s>/, '') + '</small></div><button class="btn btn-light btn-sm" data-add="' + p.id + '">+</button></div>';
  }
  function recs(slugs) { return '<div class="recs">' + slugs.map(function (s) { var p = db.product(s) || db.product('p_' + s); return p && p.active ? recCard(p) : ''; }).join('') + '</div>'; }
  function logEvent(type, data) { try { db.trackEvent(type, data); } catch (e) { } }

  /* =================================================================== */
  /* Cerebro de Canela                                                   */
  /* =================================================================== */
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var NEEDS = {
    manchas: { k: ['mancha', 'tono', 'desigual', 'paño', 'pano', 'melasma', 'opaca', 'luminosidad', 'iluminar'], p: ['aurora-boreal', 'pomelo-vitamina-c', 'fotoprotector-mineral'], t: 'Para manchas y tono desigual mi favorito es <b>Aurora Boreal</b>, que trabaja de noche. De día acompáñalo con <b>Pomelo</b> (vitamina C) y siempre con protector: sin sol no hay manchas nuevas ☀' },
    poros: { k: ['poro', 'grasa', 'brillo', 'acne', 'granito', 'espinilla', 'grasosa', 'oleosa'], p: ['niacinamida', 'bruma-rosas'], t: 'Para poros y exceso de grasa te recomiendo la <b>Niacinamida con pétalos de rosas</b>: regula el brillo y afina la textura. La <b>Bruma Rosas</b> refresca durante el día sin engrasar.' },
    hidratacion: { k: ['hidrat', 'seca', 'reseca', 'tirante', 'linea', 'arruga', 'deshidrat'], p: ['acido-hialuronico', 'bruma-rosas'], t: 'Tu piel pide agua 💧 El <b>Ácido Hialurónico encapsulado</b> hidrata profundo y rellena líneas finas. Sella con la <b>Bruma Rosas</b> para un efecto jugoso.' },
    ojeras: { k: ['ojera', 'bolsa', 'ojos', 'parpado', 'cansad', 'hinchad'], p: ['hebe-contorno'], t: '<b>Hebe</b> es nuestro contorno con cafeína y punta metálica fría. Desinflama al instante y suaviza ojeras: úsalo mañana y noche.' },
    elasticidad: { k: ['elastic', 'firme', 'flacid', 'antioxid', 'envejec', 'vitamina c', 'radiante'], p: ['pomelo-vitamina-c', 'acido-hialuronico'], t: 'Para firmeza y antioxidación, <b>Pomelo</b> con vitamina C y café es ideal en la mañana. Súmale ácido hialurónico para un efecto más relleno.' },
    sol: { k: ['sol', 'protector', 'bloqueador', 'spf', 'solar'], p: ['fotoprotector-mineral'], t: 'Nuestro <b>Fotoprotector mineral SPF 50+</b> no deja rastro blanco y lo tienes en versión natural o con color. Reaplícalo cada 2 o 3 horas.' },
    bronceado: { k: ['bronce', 'broncear', 'dorad', 'playa', 'piscina', 'tan '], p: ['crema-bronceadora'], t: 'Para un dorado bonito tenemos la <b>Crema bronceadora</b> en dos versiones: <i>Rápido</i> para color inmediato y <i>Duradero</i> para un tono que se queda.' },
    frescura: { k: ['fresc', 'bruma', 'maquillaje', 'fijar', 'refresc'], p: ['bruma-rosas'], t: 'La <b>Bruma Rosas</b> es multipropósito: prepara, refresca y fija el maquillaje.' }
  };
  var quiz = null;

  function startQuiz() {
    quiz = { step: 1 };
    botSay('¡Hagamos tu rutina! ✨ Primera pregunta: ¿cómo sientes tu piel la mayor parte del día?', { chips: ['Seca', 'Mixta', 'Grasa', 'Sensible'] });
  }
  function quizStep(t) {
    var n = norm(t);
    if (quiz.step === 1) {
      quiz.skin = n; quiz.step = 2;
      return botSay('Perfecto. ¿Qué es lo que más te gustaría cuidar?', { chips: ['Manchas', 'Poros y grasa', 'Hidratación', 'Ojeras', 'Firmeza', 'Protección solar'] });
    }
    if (quiz.step === 2) {
      quiz.need = detectNeed(n) || 'hidratacion'; quiz.step = 3;
      return botSay('¿Y cuánto tiempo le dedicas a tu rutina?', { chips: ['Solo lo esencial', 'Me encanta mi ritual'] });
    }
    if (quiz.step === 3) {
      var full = /ritual|encanta|complet/.test(n), need = NEEDS[quiz.need];
      var base = need.p.slice();
      if (base.indexOf('fotoprotector-mineral') < 0) base.push('fotoprotector-mineral');
      if (/seca|sensible/.test(quiz.skin) && base.indexOf('acido-hialuronico') < 0) base.splice(1, 0, 'acido-hialuronico');
      if (/grasa|mixta/.test(quiz.skin) && base.indexOf('niacinamida') < 0) base.splice(1, 0, 'niacinamida');
      if (!full) base = base.slice(0, 2);
      quiz = null;
      logEvent('asesor_rutina', { need: need.p[0] });
      botSay('Esta es tu rutina sugerida, hecha con café y mucho cariño ☕' + recs(full ? base : base) + (full ? '<p style="margin:.7rem 0 0;font-size:.85rem;opacity:.8">¿Quieres todo junto? El kit <b>Glow &amp; Coffee</b> trae la rutina completa con ahorro.</p>' : ''), { chips: full ? ['Ver kit Glow & Coffee', 'Envíos', 'Hablar con una asesora'] : ['Quiero la rutina completa', 'Envíos', 'Pagos'] });
      if (!localStorage.getItem('tc_visitor_email')) botSay('Si me dejas tu correo te envío esta rutina y un regalo para tu primera compra 🎁', { chips: ['Ahora no'] });
      return;
    }
  }
  function detectNeed(n) {
    var best = null;
    Object.keys(NEEDS).forEach(function (k) { if (!best && NEEDS[k].k.some(function (w) { return n.indexOf(w) > -1; })) best = k; });
    if (!best && /firmeza/.test(n)) best = 'elasticidad';
    return best;
  }

  function reply(text) {
    var n = norm(text), s = db.raw().settings;
    if (quiz) return quizStep(text);
    var email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
    if (email) {
      db.upsertCustomer({ email: email[0], name: localStorage.getItem('tc_visitor_name') || email[0].split('@')[0], source: 'Chat Canela' }, 'chat_lead', {});
      localStorage.setItem('tc_visitor_email', email[0]);
      var wc = db.welcomeCoupon();
      return botSay('¡Listo! Te registré con <b>' + esc(email[0]) + '</b> ☀' + (wc ? ' Usa el código <b>' + esc(wc.code) + '</b> en tu primera compra.' : ''), { chips: ['Ver productos', 'Hazme una rutina'] });
    }
    if (/^(hola|buen|hey|holi|que tal)/.test(n)) return botSay('¡Hola! Soy Canela ☀ ¿Te ayudo a encontrar tu rutina ideal o tienes alguna pregunta?', { chips: ['Hazme una rutina', 'Envíos', 'Tienda física'] });
    if (/rutina|recomien|asesor|que me sirve|que uso|test/.test(n) && !/completa/.test(n)) return startQuiz();
    if (/kit|glow|regalo|caja|completa/.test(n)) return botSay('El kit <b>Glow &amp; Coffee</b> es la rutina completa de día y noche en una caja preciosa, perfecta para regalar.' + recs(['kit-glow-coffee']), { chips: ['Envíos', 'Pagos'] });
    if (/envio|envian|domicilio|llega|despacho|ciudad/.test(n)) return botSay('Enviamos a toda Colombia en 2 a 5 días hábiles 🚚 El envío cuesta ' + money(s.shippingFlat) + ' y es <b>gratis desde ' + money(s.freeShippingFrom) + '</b>. En Manizales también puedes recoger en el Sensorial Bar.', { chips: ['Pagos', 'Tienda física'] });
    if (/pago|pagar|tarjeta|nequi|pse|transfer|contra ?entrega|daviplata/.test(n)) return botSay('Puedes pagar con tarjeta, PSE o Nequi a través de la pasarela segura, o por transferencia. Todo se hace en el checkout en un par de pasos 🔒', { chips: ['Ver productos', 'Cupones'] });
    if (/tienda|donde|ubica|direcc|horario|visitar|fisica|sensorial/.test(n)) return botSay('Nuestro <b>Sensorial Bar</b> está en ' + esc(s.address) + '. Horario: ' + esc(s.hours) + '. Es una cuevita cálida con olor a café: ¡te esperamos! <br><a class="btn btn-light btn-sm" style="margin-top:.6rem" href="' + s.mapsUrl + '" target="_blank" rel="noopener">Cómo llegar →</a>', { chips: ['Hazme una rutina', 'Envíos'] });
    if (/cupon|descuento|promo|oferta|codigo/.test(n)) {
      var wc2 = db.welcomeCoupon(); var sales = (db.raw().discounts || []).filter(function (d) { return d.active && d.value; }).map(function (d) { return d.name + ' (−' + d.value + (d.type === 'percent' ? '%' : '') + ')'; });
      return botSay((sales.length ? 'Ahora mismo tenemos: <b>' + sales.map(esc).join(', ') + '</b>. ' : '') + (wc2 ? 'Y si es tu primera compra, usa <b>' + esc(wc2.code) + '</b> ✨' : ''), { chips: ['Ver productos', 'Hazme una rutina'] });
    }
    if (/cafe|ingrediente|natural|invima|registro|vegano|cruelty|formul/.test(n)) return botSay('El café es nuestro protagonista ☕: aporta antioxidantes y cafeína que despiertan la piel. Nuestras fórmulas tienen <b>92 % de materias primas naturales</b> y registro sanitario.', { chips: ['Hazme una rutina', 'Ver productos'] });
    if (/humano|asesora|persona|whatsapp|llamar|hablar/.test(n)) return botSay('¡Claro! Una asesora del equipo te atiende por WhatsApp 💬 <br><a class="btn btn-light btn-sm" style="margin-top:.6rem" target="_blank" rel="noopener" href="' + TC.waLink('Hola, vengo del chat de Canela en la web ☀') + '">Abrir WhatsApp →</a>');
    if (/producto|catalogo|ver todo|tienda online/.test(n)) { document.querySelector('#tienda').scrollIntoView({ behavior: 'smooth' }); return botSay('Te llevo a la tienda ✨ Si quieres, filtra por lo que necesitas tu piel.'); }
    if (/ahora no|no gracias|luego/.test(n)) return botSay('¡Sin problema! Aquí estaré cuando me necesites ☀', { chips: ['Hazme una rutina', 'Envíos', 'Tienda física'] });
    if (/gracias|genial|perfecto|super/.test(n)) return botSay('¡Con todo el gusto! Que tu piel brille bajo el sol ☀', { chips: ['Hazme una rutina', 'Ver productos'] });
    var need = detectNeed(n);
    if (need) { logEvent('chat_necesidad', { need: need }); return botSay(NEEDS[need].t + recs(NEEDS[need].p), { chips: ['Hazme una rutina', 'Envíos', 'Pagos'] }); }
    // IA real (opcional)
    if (s.aiEndpoint) return askAI(text);
    return botSay('Mmm, aún estoy aprendiendo 🌱 Puedo ayudarte con tu rutina de piel, productos, envíos, pagos o nuestra tienda. ¿Qué te gustaría saber?', { chips: ['Hazme una rutina', 'Envíos', 'Hablar con una asesora'] });
  }

  function askAI(text) {
    var s = db.raw().settings;
    return fetch(s.aiEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { return botSay(esc(j.reply || '…'), { chips: ['Hazme una rutina', 'Envíos'] }); })
      .catch(function () { return botSay('Tuve un problema de conexión. ¿Te comunico con una asesora?', { chips: ['Hablar con una asesora'] }); });
  }

  function handle(text) {
    text = (text || '').trim(); if (!text) return;
    setChips([]);
    userSay(text);
    setTimeout(function () { reply(text); }, 450);
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); var t = input.value; input.value = ''; handle(t); });
  input.addEventListener('input', function () { if (input.value.length === 1) orbScatter(); });
  $('#chatReset').addEventListener('click', function () { body.innerHTML = ''; quiz = null; greet(); });

  /* ---------------- Entrada de la sección ---------------- */
  var title = $('#canelaTitle');
  title.innerHTML = title.textContent.split('').map(function (c, i) { return '<span class="ch" style="transition-delay:' + (i * 80) + 'ms">' + c + '</span>'; }).join('');
  var greeted = false;
  function greet() {
    var name = localStorage.getItem('tc_visitor_name');
    botSay('¡Hola' + (name ? ' ' + esc(name.split(' ')[0]) : '') + '! Soy <b>Canela</b> ☀ tu asesora de piel. ¿Qué te gustaría cuidar hoy?', { chips: ['Hazme una rutina', 'Manchas', 'Poros y grasa', 'Hidratación', 'Ojeras', 'Envíos'] });
  }
  new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) {
        sec.classList.add('in');
        if (!greeted) { greeted = true; setTimeout(function () { orbForm(); greet(); }, 700); }
      }
    });
  }, { threshold: .35 }).observe(sec);
})();
