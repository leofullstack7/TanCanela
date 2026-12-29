/* =========================================================================
   Tan Canela · Página de inicio (home.js)
   Hero "pared de la tienda" con repisas, luces y tarjeta que cambia al
   pasar el cursor; historia sticky; tienda; ritual horizontal; parallax.
   ========================================================================= */
(function () {
  'use strict';
  var db = TC.db, art = TC.art, $ = TC.$, $$ = TC.$$, esc = TC.esc, money = db.money;
  var D, C;
  var isTouch = matchMedia('(hover: none)').matches;

  /* ---------------- Contenido editable ---------------- */
  function getPath(o, path) { return path.split('.').reduce(function (a, k) { return a && a[k]; }, o); }
  function bindContent() {
    $$('[data-content]').forEach(function (el) { el.textContent = getPath(C, el.dataset.content) || ''; });
    var t = C.hero.title || '', parts = t.split(/,\s*/);
    var words = parts.length > 1 ? parts : [t];
    $('#heroTitle').innerHTML = words.map(function (w, i) {
      var txt = esc(w) + (i < words.length - 1 ? ',' : '');
      if (i === words.length - 1) { var ws = txt.split(' '); var last = ws.pop(); txt = ws.join(' ') + ' <em>' + last + '</em>'; }
      return '<span class="split-line"><span>' + txt + '</span></span>';
    }).join('');
    var st = C.story.title.split(' '), lw = st.pop();
    $('#storyTitle').innerHTML = esc(st.join(' ')) + ' <em>' + esc(lw) + '</em>';
    var m = C.marquee.concat(C.marquee).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
    $('#marquee').innerHTML = m + m;
  }

  /* ---------------- Preloader ---------------- */
  function preloader() {
    var pl = $('#preloader'); $('#plSun').innerHTML = art.sun;
    var done = function () { pl.classList.add('done'); document.body.classList.add('ready'); };
    if (sessionStorage.getItem('tc_pl')) { setTimeout(done, 350); }
    else { sessionStorage.setItem('tc_pl', '1'); setTimeout(done, 1900); }
  }

  /* =================================================================== */
  /* HERO                                                                */
  /* =================================================================== */
  var hero, shelvesEl, card, active = null, autoTimer = null, idleTimer = null, heroProducts = [];

  function buildBeans() {
    var s = '<svg viewBox="0 0 1000 54" preserveAspectRatio="none"><defs><radialGradient id="bn" cx=".4" cy=".35"><stop offset="0" stop-color="#7a4a2c"/><stop offset="1" stop-color="#2d170c"/></radialGradient></defs>';
    for (var i = 0; i < 520; i++) {
      var x = Math.random() * 1000, y = 20 + Math.random() * 34 - Math.sin(x / 1000 * Math.PI) * 6, r = 4 + Math.random() * 3, a = Math.random() * 180;
      s += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + a.toFixed(0) + ')"><ellipse rx="' + r.toFixed(1) + '" ry="' + (r * .68).toFixed(1) + '" fill="url(#bn)"/><path d="M' + (-r * .8).toFixed(1) + ' 0 Q0 ' + (r * .25).toFixed(1) + ' ' + (r * .8).toFixed(1) + ' 0" stroke="#1a0c05" stroke-width=".8" fill="none"/></g>';
    }
    $('#beans').innerHTML = s + '</svg>';
  }

  function buildShelves() {
    heroProducts = db.products().filter(function (p) { return p.onShelf !== false; });
    var top = heroProducts.slice(0, Math.ceil(heroProducts.length / 2)), bottom = heroProducts.slice(top.length);
    [top, bottom].forEach(function (list, si) {
      $('[data-shelf="' + si + '"]').innerHTML = list.map(function (p) {
        var usePhoto = p.images && p.images.length && (p.shelfUse === 'photo' || !p.svg);
        var vis = usePhoto ? '<img src="' + p.images[0] + '" alt="">' : art.bottle(p);
        return '<div class="prod" tabindex="0" role="button" aria-label="' + esc(p.name) + '" data-pid="' + p.id + '"><span class="ptag">' + esc(p.name) + '</span>' + vis + '</div>';
      }).join('');
    });
  }

  function layoutLights() {
    var ceil = $('#ceiling'), beams = $('#beams'), hr = hero.getBoundingClientRect();
    ceil.innerHTML = ''; beams.innerHTML = '';
    if (innerWidth <= 960) return;
    var topPlank = $('.s-top .plank').getBoundingClientRect();
    $$('.prod', hero).forEach(function (el) {
      var r = el.getBoundingClientRect(), cx = r.left + r.width / 2 - hr.left, isTop = el.closest('.s-top');
      var startY = isTop ? 0 : topPlank.bottom - hr.top;
      if (isTop) { var dl = document.createElement('span'); dl.className = 'downlight'; dl.style.left = cx + 'px'; dl.dataset.pid = el.dataset.pid; ceil.appendChild(dl); }
      var b = document.createElement('div'); b.className = 'beam'; b.dataset.pid = el.dataset.pid;
      var navH = 76, top = isTop ? navH + 6 : startY;
      b.style.left = cx + 'px'; b.style.top = top + 'px'; b.style.height = (r.bottom - hr.top - top - 4) + 'px';
      b.style.width = (isTop ? 260 : 200) + 'px'; b.style.marginLeft = -(isTop ? 130 : 100) + 'px';
      beams.appendChild(b);
    });
    if (active) setActive(active, true);
  }

  function ingHTML(p) { return (p.ingredients || []).slice(0, 4).map(function (g) { return '<span><i>' + g.icon + '</i>' + esc(g.name) + '</span>'; }).join(''); }

  function placeCard(el) {
    if (innerWidth <= 960) return;
    var hr = hero.getBoundingClientRect(), r = el.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
    var cx = r.left + r.width / 2 - hr.left, left = cx < hr.width / 2 ? r.right - hr.left + 40 : r.left - hr.left - cw - 40;
    left = Math.max(20, Math.min(hr.width - cw - 20, left));
    var top = r.top - hr.top + r.height / 2 - ch / 2;
    top = Math.max(96, Math.min(hr.height - ch - 120, top));
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }

  function fillCard(p) {
    var q = function (k) { return card.querySelector('[data-ic="' + k + '"]'); };
    q('cat').textContent = p.category + (p.variants && p.variants.length ? ' · ' + p.variants.length + ' presentaciones' : '');
    q('name').textContent = p.name; q('sub').textContent = p.subtitle; q('desc').textContent = p.description;
    q('ings').innerHTML = ingHTML(p); q('price').innerHTML = TC.priceHTML(p);
    q('add').dataset.pid = p.id;
  }

  function setActive(pid, instant) {
    var p = db.product(pid); if (!p) return;
    var el = $('.prod[data-pid="' + pid + '"]', hero); if (!el) return;
    var changed = active !== pid; active = pid;
    shelvesEl.classList.add('has-active');
    $$('.prod', hero).forEach(function (x) { x.classList.toggle('active', x === el); });
    $$('.beam,.downlight', hero).forEach(function (x) { x.classList.toggle('on', x.dataset.pid === pid); });
    if (changed && !instant) {
      card.classList.add('changing');
      setTimeout(function () { fillCard(p); placeCard(el); card.classList.remove('changing'); }, 260);
    } else { fillCard(p); placeCard(el); }
  }

  function autoplay(on) {
    clearInterval(autoTimer);
    if (!on) return;
    autoTimer = setInterval(function () {
      var ids = heroProducts.map(function (p) { return p.id; }), i = ids.indexOf(active);
      setActive(ids[(i + 1) % ids.length]);
    }, 4200);
  }

  function heroInit() {
    hero = $('#inicio'); shelvesEl = $('#shelves'); card = $('#infoCard');
    buildBeans(); buildShelves();
    shelvesEl.addEventListener('mouseover', function (e) {
      var el = e.target.closest('.prod'); if (!el) return;
      autoplay(false); clearTimeout(idleTimer); setActive(el.dataset.pid);
    });
    shelvesEl.addEventListener('mouseleave', function () { clearTimeout(idleTimer); idleTimer = setTimeout(function () { autoplay(true); }, 6000); });
    shelvesEl.addEventListener('click', function (e) {
      var el = e.target.closest('.prod'); if (!el) return;
      if (isTouch && active !== el.dataset.pid) { autoplay(false); setActive(el.dataset.pid); return; }
      TC.openProduct(el.dataset.pid);
    });
    shelvesEl.addEventListener('focusin', function (e) { var el = e.target.closest('.prod'); if (el) { autoplay(false); setActive(el.dataset.pid); } });
    shelvesEl.addEventListener('keydown', function (e) { var el = e.target.closest('.prod'); if (el && e.key === 'Enter') TC.openProduct(el.dataset.pid); });
    card.querySelector('[data-ic="add"]').addEventListener('click', function (e) { TC.cart.add(this.dataset.pid, null, 1, this); });
    card.addEventListener('mouseenter', function () { autoplay(false); clearTimeout(idleTimer); });

    // Parallax con el mouse
    var layers = $$('[data-depth]', hero), sign = $('#sign'), tx = 0, ty = 0, cx = 0, cy = 0;
    if (!isTouch) {
      hero.addEventListener('mousemove', function (e) { tx = (e.clientX / innerWidth - .5); ty = (e.clientY / innerHeight - .5); });
      (function loop() {
        cx += (tx - cx) * .06; cy += (ty - cy) * .06;
        layers.forEach(function (l) { var d = +l.dataset.depth; l.style.transform = 'translate3d(' + (-cx * d * 2) + 'px,' + (-cy * d * 1.5) + 'px,0)'; });
        sign.style.transform = 'translateX(-50%) translate3d(' + (cx * 14) + 'px,' + (cy * 8) + 'px,0)';
        shelvesEl.style.transform = 'translate3d(' + (cx * 8) + 'px,' + (cy * 5) + 'px,0)';
        requestAnimationFrame(loop);
      })();
    }
    // scroll: la escena se aleja suavemente
    addEventListener('scroll', function () {
      var y = scrollY; if (y > innerHeight * 1.2) return;
      $('#cave').style.transform = 'translateY(' + y * .25 + 'px) scale(' + (1 + y / 4000) + ')';
      sign.style.opacity = Math.max(0, 1 - y / 500);
    }, { passive: true });

    var ready = function () { layoutLights(); setActive(heroProducts[0].id, true); autoplay(true); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(ready, 80); }); else setTimeout(ready, 300);
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layoutLights, 150); });
    dust();
  }

  /* Polvo flotando en los haces de luz */
  function dust() {
    var cv = $('#dust'), ctx = cv.getContext('2d'), W, H, dpr = Math.min(2, devicePixelRatio || 1), P = [];
    function size() { W = cv.width = hero.offsetWidth * dpr; H = cv.height = hero.offsetHeight * dpr; cv.style.width = hero.offsetWidth + 'px'; cv.style.height = hero.offsetHeight + 'px'; }
    size(); addEventListener('resize', size);
    for (var i = 0; i < 140; i++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .3, vx: (Math.random() - .5) * .0003, vy: -Math.random() * .0004 - .00005, a: Math.random() * Math.PI * 2 });
    var visible = true;
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);
    (function loop(t) {
      requestAnimationFrame(loop); if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      var beam = active ? $('.beam.on') : null, bx = null;
      if (beam) bx = parseFloat(beam.style.left) * dpr;
      P.forEach(function (p) {
        p.x += p.vx + Math.sin(t / 2000 + p.a) * .00008; p.y += p.vy; p.a += .01;
        if (p.y < 0) { p.y = 1; p.x = Math.random(); } if (p.x < 0) p.x = 1; if (p.x > 1) p.x = 0;
        var px = p.x * W, py = p.y * H, near = bx !== null ? Math.max(0, 1 - Math.abs(px - bx) / (130 * dpr)) : 0;
        var alpha = .12 + near * .75 * (.6 + .4 * Math.sin(t / 400 + p.a));
        ctx.beginPath(); ctx.fillStyle = 'rgba(255,236,196,' + alpha.toFixed(3) + ')'; ctx.arc(px, py, p.r * dpr * (1 + near), 0, 6.283); ctx.fill();
      });
    })(0);
  }

  /* =================================================================== */
  /* Historia                                                            */
  /* =================================================================== */
  function storyInit() {
    $('#steps').innerHTML = C.story.steps.map(function (s) { return '<div class="step"><span class="k">' + esc(s.k) + '</span><h3>' + esc(s.t) + '</h3><p>' + esc(s.d) + '</p></div>'; }).join('');
    $('#stats').innerHTML = C.story.stats.map(function (s) { return '<div class="stat reveal"><b data-count-to="' + s.n + '" data-suffix="' + esc(s.s) + '">0</b><span>' + esc(s.l) + '</span></div>'; }).join('');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); }); }, { rootMargin: '-40% 0px -40% 0px' });
    $$('.step').forEach(function (s) { io.observe(s); });
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; co.unobserve(e.target);
        var el = e.target, to = +el.dataset.countTo, t0 = performance.now();
        (function tick(t) { var k = Math.min(1, (t - t0) / 1800), v = Math.round(to * (1 - Math.pow(1 - k, 4))); el.textContent = v.toLocaleString('es-CO') + el.dataset.suffix; if (k < 1) requestAnimationFrame(tick); })(t0);
      });
    }, { threshold: .6 });
    $$('[data-count-to]').forEach(function (e) { co.observe(e); });
    // granos orbitando
    var o = ''; for (var i = 0; i < 9; i++) { var a = i / 9 * 360; o += '<g transform="rotate(' + a + ' 100 100) translate(100 20)"><ellipse rx="9" ry="6" fill="#6b4329"/><path d="M-7 0 Q0 2 7 0" stroke="#2d170c" fill="none"/></g>'; }
    var bo = $('#beanOrbit'); bo.innerHTML = '<g id="bo">' + o + '</g>';
    var ang = 0; (function spin() { ang += .12; bo.firstChild.setAttribute('transform', 'rotate(' + ang + ' 100 100)'); requestAnimationFrame(spin); })();
  }

  /* =================================================================== */
  /* Tienda                                                              */
  /* =================================================================== */
  var NEEDS = [['todos', 'Todo'], ['manchas', 'Manchas'], ['poros', 'Poros y grasa'], ['hidratacion', 'Hidratación'], ['ojeras', 'Ojeras'], ['antioxidante', 'Antioxidante'], ['sol', 'Sol'], ['rutina', 'Kits']];
  var filter = 'todos';
  function cardHTML(p, i) {
    var dp = TC.displayPrice(p), stock = db.stockOf(p), badges = '';
    if (dp.discount) badges += '<span class="badge sale">−' + (dp.discount.type === 'percent' ? dp.discount.value + '%' : money(dp.discount.value)) + '</span>';
    else if (p.comparePrice) badges += '<span class="badge sale">Ahorra ' + money(p.comparePrice - p.price) + '</span>';
    if (dp.lot) badges += '<span class="badge low">Lote −' + dp.lot.value + '%</span>';
    if (stock <= 0) badges += '<span class="badge out">Agotado</span>'; else if (stock <= (p.lowStock || 5)) badges += '<span class="badge low">Últimas ' + stock + '</span>';
    if (p.featured) badges += '<span class="badge">Favorito</span>';
    return '<article class="card reveal" data-d="' + (i % 4) + '"><div class="card-in" data-tilt>' +
      '<div class="card-media"><a href="/producto/' + encodeURIComponent(p.slug) + '" target="_top">' + art.productVisual(p) + '</a><button class="btn btn-light btn-sm quick" data-quick="' + p.id + '">Vista rápida</button></div>' +
      '<div class="card-badges">' + badges + '</div>' +
      '<button class="wish ' + (TC.wish.has(p.id) ? 'on' : '') + '" data-wish="' + p.id + '" aria-label="Agregar a deseos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>' +
      '<div class="card-body"><div class="cat mono">' + esc(p.category) + '</div><h3><a href="/producto/' + encodeURIComponent(p.slug) + '" target="_top">' + esc(p.name) + '</a></h3><div class="sub">' + esc(p.subtitle) + '</div>' +
      '<div class="card-foot"><div class="price">' + TC.priceHTML(p) + '</div><button class="add-btn" ' + (stock <= 0 ? 'disabled style="opacity:.4"' : '') + ' data-add="' + p.id + '" aria-label="Agregar al carrito"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg></button></div></div>' +
      '<div class="card-glare"></div></div></article>';
  }
  function renderGrid() {
    var list = db.products().filter(function (p) { return filter === 'todos' || (p.needs || []).indexOf(filter) > -1; });
    $('#grid').innerHTML = list.length ? list.map(cardHTML).join('') : '<p class="empty-note">Pronto tendremos algo para esto ☀</p>';
    TC.observeReveal($('#grid'));
  }
  function shopInit() {
    $('#filters').innerHTML = NEEDS.map(function (n) { return '<button class="chip ' + (n[0] === filter ? 'on' : '') + '" data-f="' + n[0] + '">' + n[1] + '</button>'; }).join('');
    $('#filters').addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f;
      $$('#filters .chip').forEach(function (c) { c.classList.toggle('on', c === b); });
      var g = $('#grid'); g.style.opacity = 0; g.style.transform = 'translateY(20px)'; g.style.transition = 'all .4s';
      setTimeout(function () { renderGrid(); g.style.opacity = 1; g.style.transform = ''; }, 300);
    });
    renderGrid();
    // inclinación 3D + brillo
    if (!isTouch) {
      document.addEventListener('mousemove', function (e) {
        var c = e.target.closest('[data-tilt]'); if (!c) return;
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.transform = 'rotateY(' + ((x - .5) * 12) + 'deg) rotateX(' + ((.5 - y) * 10) + 'deg) translateY(-6px)';
        c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%');
        c.onmouseleave = function () { c.style.transform = ''; };
      });
    }
  }

  /* =================================================================== */
  /* Ritual horizontal sticky                                            */
  /* =================================================================== */
  var ROUTINE = {
    day: [['bruma-rosas', 'Despierta la piel'], ['acido-hialuronico', 'Hidrata profundo'], ['hebe-contorno', 'Mirada fresca'], ['pomelo-vitamina-c', 'Escudo antioxidante'], ['fotoprotector-mineral', 'Protege del sol']],
    night: [['aurora-boreal', 'Renueva mientras duermes'], ['niacinamida', 'Afina y equilibra'], ['hebe-contorno', 'Descanso visible']]
  };
  function ritualInit() {
    var sec = $('#ritual'), track = $('#ritualTrack'), bar = $('#ritualBar'), tog = $('#ritualToggle');
    function render(mode) {
      track.innerHTML = ROUTINE[mode].map(function (r, i) {
        var p = db.product(r[0]); if (!p) return '';
        return '<div class="r-card"><span class="n">' + (i + 1) + '</span><div class="tc-svgwrap">' + art.bottle(p) + '</div><h4>' + esc(p.name) + '</h4><p>' + esc(r[1]) + '</p><button class="btn btn-sm ' + (mode === 'night' ? 'btn-light' : 'btn-dark') + '" style="margin-top:1rem" data-add="' + p.id + '">Agregar</button></div>';
      }).join('') + '<div class="r-card" style="justify-content:center;text-align:center"><span class="n">✺</span><h4>Kit completo</h4><p>Toda la rutina en la caja Glow &amp; Coffee</p><button class="btn btn-sm btn-dark" style="margin-top:1rem" data-quick="p_kit-glow-coffee">Ver kit</button></div>';
      $('#ritualWord').textContent = mode === 'day' ? 'bajo el sol' : 'bajo la luna';
      sec.classList.toggle('night-mode', mode === 'night');
      tog.classList.toggle('night', mode === 'night');
      $$('button', tog).forEach(function (b) { b.classList.toggle('on', b.dataset.mode === mode); });
      onScroll();
    }
    tog.addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (b) render(b.dataset.mode); });
    function onScroll() {
      if (innerWidth <= 860) { track.style.transform = ''; return; }
      var r = sec.getBoundingClientRect(), total = sec.offsetHeight - innerHeight, k = Math.min(1, Math.max(0, -r.top / total));
      var max = track.scrollWidth - innerWidth + innerWidth * .08;
      track.style.transform = 'translate3d(' + (-k * Math.max(0, max)) + 'px,0,0)';
      bar.style.width = k * 100 + '%';
    }
    addEventListener('scroll', onScroll, { passive: true });
    render('day');
  }

  /* =================================================================== */
  /* Sensorial Bar, reseñas, Instagram                                   */
  /* =================================================================== */
  function barInit() {
    var bg = $('#barBg'), sec = $('#bar'), s = D.settings;
    $('#mapsLink').href = s.mapsUrl;
    addEventListener('scroll', function () {
      var r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      bg.style.transform = 'translate3d(0,' + (r.top * -.18) + 'px,0) scale(1.05)';
    }, { passive: true });
    // parallax genérico
    var px = $$('[data-parallax]');
    addEventListener('scroll', function () { px.forEach(function (el) { var r = el.parentElement.getBoundingClientRect(); el.style.transform = 'translateY(' + (r.top * -(+el.dataset.parallax)) + 'px)'; }); }, { passive: true });
  }
  function reviewsInit() {
    var g = C.googleRating, sum = $('#gSummary');
    sum.href = g.url;
    sum.innerHTML = '<b>' + String(g.rating).replace('.', ',') + '</b><div><div class="stars">' + '★★★★★'.slice(0, Math.round(g.rating)) + '</div><small>' + g.count + ' reseñas en Google</small></div><svg width="26" height="26" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20H24v8h11.3C33.7 33 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-4z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-4z"/></svg>';
    var revs = C.reviews.filter(function (r) { return r.visible !== false; });
    var html = revs.map(function (r) {
      return '<article class="rev"><div class="stars">' + '★★★★★'.slice(0, r.rating) + '<span style="opacity:.25">' + '★★★★★'.slice(r.rating) + '</span></div><q>' + esc(r.text) + '</q><div class="who"><span class="av">' + esc(r.author[0]) + '</span><div><b>' + esc(r.author) + '</b><br><small style="opacity:.6">' + new Date(r.date).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }) + '</small></div><span class="src mono" style="font-size:.6rem">' + esc(r.source) + '</span></div></article>';
    }).join('');
    $('#revTrack').innerHTML = html + html;
  }
  function instaInit() {
    var s = D.settings, url = 'https://instagram.com/' + s.instagram;
    $('#igHandle').textContent = '@' + s.instagram; $('#igLink').href = url; $('#igFoot').href = url;
    $('#igGrid').innerHTML = C.instagram.slice(0, 6).map(function (g, i) {
      var ph = g.img ? '<div class="ph" style="background-image:url(\'' + g.img + '\')"></div>' : '<div class="ph gen" style="background:radial-gradient(circle at 30% 20%,rgba(255,255,255,.35),transparent 60%),' + g.tone + '">' + art.sun + '</div>';
      return '<a class="ig reveal" data-d="' + (i % 4) + '" href="' + (g.url || url) + '" target="_blank" rel="noopener">' + ph + '<div class="ov"><span class="mono" style="font-size:.6rem">♥ ' + (g.likes || 0) + '</span><b>' + esc(g.caption) + '</b></div></a>';
    }).join('');
    TC.observeReveal($('#igGrid'));
    var cards = $$('.ig');
    addEventListener('scroll', function () { cards.forEach(function (c, i) { var r = c.getBoundingClientRect(); c.style.setProperty('--ty', (r.top - innerHeight / 2) * (i % 2 ? -.06 : .04) + 'px'); }); }, { passive: true });
  }

  /* ---------------- Arranque ---------------- */
  function boot() {
    D = db.raw(); C = D.content;
    bindContent();
    preloader();
    TC.initCommon();
    heroInit();
    storyInit();
    shopInit();
    ritualInit();
    barInit();
    reviewsInit();
    instaInit();
    TC.observeReveal();
    TC.refreshShop = renderGrid;
  }
  (TC.dbReady || Promise.resolve()).then(boot);
})();
