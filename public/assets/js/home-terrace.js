/* Home terraza: secciones debajo del hero. El hero lo maneja home-manizales.js. */
(function () {
  'use strict';
  var db = TC.db, art = TC.art, $ = TC.$, $$ = TC.$$, esc = TC.esc;
  var D, C;
  var filter = 'todos';
  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NEEDS = [
    ['todos', 'Todo'],
    ['manchas', 'Manchas'],
    ['poros', 'Poros y grasa'],
    ['hidratacion', 'Hidratación'],
    ['ojeras', 'Ojeras'],
    ['antioxidante', 'Antioxidante'],
    ['sol', 'Sol'],
    ['frescura', 'Brumas'],
    ['rutina', 'Kits']
  ];
  var SHOWCASE = [
    { need: 'hidratacion', label: 'Hidratación', hint: 'Ácido hialurónico', img: './assets/hero-manizales/dia.webp' },
    { need: 'manchas', label: 'Manchas', hint: 'Aurora Boreal', img: './assets/hero-manizales/aurora.webp' },
    { need: 'sol', label: 'Sol', hint: 'Fotoprotector mineral', img: './assets/hero-manizales/fotoprotector.webp' },
    { need: 'ojeras', label: 'Ojos', hint: 'Contorno de ojos', img: './assets/hero-manizales/contorno-nocturno.webp' },
    { need: 'frescura', label: 'Brumas', hint: 'Rosas Brisa Fresca', img: './assets/hero-manizales/rosas.webp' },
    { need: 'rutina', label: 'Kits', hint: 'Glow & Coffee', img: './assets/img/kit-glow-coffee.jpg' }
  ];

  function cardHTML(p, i) {
    var dp = TC.displayPrice(p), stock = db.stockOf(p), badges = '';
    if (dp.discount) badges += '<span class="badge sale">−' + (dp.discount.type === 'percent' ? dp.discount.value + '%' : db.money(dp.discount.value)) + '</span>';
    else if (p.comparePrice) badges += '<span class="badge sale">Ahorra ' + db.money(p.comparePrice - p.price) + '</span>';
    if (dp.lot) badges += '<span class="badge low">Lote −' + dp.lot.value + '%</span>';
    if (stock <= 0) badges += '<span class="badge out">Agotado</span>';
    else if (stock <= (p.lowStock || 5)) badges += '<span class="badge low">Últimas ' + stock + '</span>';
    if (p.featured) badges += '<span class="badge">Favorito</span>';
    return '<article class="card" data-d="' + (i % 4) + '"><div class="card-in" data-tilt>' +
      '<div class="card-media"><a href="/producto/' + encodeURIComponent(p.slug) + '" target="_top">' + art.productVisual(p) + '</a><button class="btn btn-light btn-sm quick" data-quick="' + p.id + '">Vista rápida</button></div>' +
      '<div class="card-badges">' + badges + '</div>' +
      '<button class="wish ' + (TC.wish.has(p.id) ? 'on' : '') + '" data-wish="' + p.id + '" aria-label="Agregar a deseos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>' +
      '<div class="card-body"><div class="cat">' + esc(p.category) + '</div><h3><a href="/producto/' + encodeURIComponent(p.slug) + '" target="_top">' + esc(p.name) + '</a></h3><div class="sub">' + esc(p.subtitle) + '</div>' +
      '<div class="card-foot"><div class="price">' + TC.priceHTML(p) + '</div><button class="add-btn" ' + (stock <= 0 ? 'disabled style="opacity:.4"' : '') + ' data-add="' + p.id + '" aria-label="Agregar al carrito"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg></button></div></div>' +
      '<div class="card-glare"></div></div></article>';
  }

  function renderGrid() {
    var grid = $('#grid');
    if (!grid) return;
    var list = db.products().filter(function (p) { return filter === 'todos' || (p.needs || []).indexOf(filter) > -1; });
    grid.innerHTML = list.length ? list.map(cardHTML).join('') : '<p class="empty-note">Pronto tendremos algo para esto</p>';
  }

  function syncFilterUI() {
    $$('#filters .chip').forEach(function (c) { c.classList.toggle('on', c.dataset.f === filter); });
    $$('[data-need]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.need === filter); });
  }

  function setFilter(next, scroll) {
    filter = next || 'todos';
    syncFilterUI();
    renderGrid();
    if (scroll) {
      var shop = $('#tienda');
      if (shop) shop.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function shopInit() {
    var filters = $('#filters');
    if (!filters) return;
    filters.innerHTML = NEEDS.map(function (n) {
      return '<button class="chip ' + (n[0] === filter ? 'on' : '') + '" data-f="' + n[0] + '">' + n[1] + '</button>';
    }).join('');
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]');
      if (!b) return;
      setFilter(b.dataset.f, false);
    });
    renderGrid();
    railDrag($('#shopRail'));
    if (!matchMedia('(hover: none)').matches) {
      document.addEventListener('mousemove', function (e) {
        var c = e.target.closest('[data-tilt]');
        if (!c) return;
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.transform = 'rotateY(' + ((x - .5) * 8) + 'deg) rotateX(' + ((.5 - y) * 8) + 'deg)';
        c.style.setProperty('--gx', (x * 100) + '%');
        c.style.setProperty('--gy', (y * 100) + '%');
      });
    }
    TC.refreshShop = renderGrid;
  }

  function railDrag(rail) {
    if (!rail) return;
    var down = false, startX = 0, startLeft = 0, moved = false;
    rail.addEventListener('pointerdown', function (e) {
      down = true; moved = false; startX = e.clientX; startLeft = rail.scrollLeft;
      rail.classList.add('is-drag');
      rail.setPointerCapture(e.pointerId);
    });
    rail.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      rail.scrollLeft = startLeft - dx;
    });
    function end() { down = false; rail.classList.remove('is-drag'); }
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', end);
    rail.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  function showcaseInit() {
    var track = $('#needTrack');
    if (!track) return;
    track.innerHTML = SHOWCASE.map(function (item, i) {
      return '<button type="button" class="need-card" data-need="' + item.need + '">' +
        '<img src="' + item.img + '" alt="">' +
        '<span class="need-index">0' + (i + 1) + '</span>' +
        '<strong>' + esc(item.label) + '</strong>' +
        '<em>' + esc(item.hint) + '</em>' +
        '<i aria-hidden="true">+</i></button>';
    }).join('');
    track.addEventListener('click', function (e) {
      var b = e.target.closest('[data-need]');
      if (b) setFilter(b.dataset.need, true);
    });
    if (!reduceMotion && !matchMedia('(hover: none)').matches) {
      track.addEventListener('pointermove', function (e) {
        var card = e.target.closest('.need-card');
        if (!card) return;
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5;
        var y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = 'translateY(-8px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 10) + 'deg)';
      });
      track.addEventListener('pointerleave', function () {
        $$('.need-card', track).forEach(function (card) { card.style.transform = ''; });
      });
    }
  }

  function kitInit() {
    var box = $('#kitPromo');
    if (!box) return;
    var kit = db.product('kit-glow-coffee') || db.products().find(function (p) { return p.category === 'Kits'; });
    if (!kit) return;
    var name = box.querySelector('[data-kit-name]');
    var desc = box.querySelector('[data-kit-desc]');
    var price = box.querySelector('[data-kit-price]');
    if (name) name.textContent = kit.name;
    if (desc) desc.textContent = kit.description;
    if (price) price.innerHTML = TC.priceHTML(kit);
    var add = box.querySelector('[data-kit-add]');
    if (add) add.dataset.add = kit.id;
    var quick = box.querySelector('[data-kit-quick]');
    if (quick) quick.dataset.quick = kit.id;
    beansInit();
    holdInit();
    storyInit();
  }

  function beansInit() {
    var box = $('.kit-beans');
    if (!box) return;
    var html = '';
    for (var i = 0; i < 11; i++) {
      html += '<b style="left:' + (8 + (i * 8) % 84) + '%;top:' + (12 + (i * 17) % 70) + '%;animation-delay:' + (i * .28) + 's"></b>';
    }
    box.innerHTML = html;
  }

  function holdInit() {
    var hold = $('#kitHold');
    var story = $('#kit');
    if (!hold || !story) return;
    var timer = null;
    function open() { story.classList.add('is-open'); }
    function close() { story.classList.remove('is-open'); }
    hold.addEventListener('pointerdown', function () { timer = setTimeout(open, 280); });
    hold.addEventListener('pointerup', function () { clearTimeout(timer); close(); });
    hold.addEventListener('pointerleave', function () { clearTimeout(timer); close(); });
  }

  function storyInit() {
    var story = $('#kit');
    if (!story || reduceMotion) return;
    var beats = $$('.kit-beats li', story);
    addEventListener('scroll', function () {
      if (innerWidth <= 980) return;
      var r = story.getBoundingClientRect();
      var total = story.offsetHeight - innerHeight;
      var k = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
      var idx = Math.min(beats.length - 1, Math.floor(k * beats.length));
      beats.forEach(function (b, i) { b.classList.toggle('is-on', i === idx); });
    }, { passive: true });
  }

  function bindContent() {
    $$('[data-content]').forEach(function (el) {
      var path = el.dataset.content.split('.');
      var val = path.reduce(function (a, k) { return a && a[k]; }, C);
      if (val) el.textContent = val;
    });
  }

  function marqueeInit() {
    if (!C.marquee) return;
    var html = C.marquee.concat(C.marquee).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
    var a = $('#marquee'), b = $('#marqueeAlt');
    if (a) a.innerHTML = html + html;
    if (b) b.innerHTML = html + html;
  }

  function barInit() {
    var bg = $('#barBg'), sec = $('#bar'), s = D.settings, maps = $('#mapsLink');
    if (maps && s.mapsUrl) maps.href = s.mapsUrl;
    if (!bg || !sec || reduceMotion) return;
    addEventListener('scroll', function () {
      var r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      bg.style.transform = 'translate3d(0,' + (r.top * -.18) + 'px,0) scale(1.05)';
    }, { passive: true });
  }

  function reviewsInit() {
    var g = C.googleRating, sum = $('#gSummary');
    if (!sum || !g) return;
    sum.href = g.url;
    sum.innerHTML = '<b>' + String(g.rating).replace('.', ',') + '</b><div><div class="stars">' + '★★★★★'.slice(0, Math.round(g.rating)) + '</div><small>' + g.count + ' reseñas en Google</small></div>';
    var revs = (C.reviews || []).filter(function (r) { return r.visible !== false; });
    var track = $('#revTrack');
    if (!revs.length) {
      if (track) track.innerHTML = '<p class="rev-empty">Pronto compartiremos nuevas voces de la comunidad.</p>';
      return;
    }
    var stage = document.createElement('div');
    stage.className = 'rev-stage';
    stage.innerHTML = '<q></q><p class="terrace-kicker"></p>';
    track.parentNode.insertBefore(stage, track);
    var qi = 0;
    function paint() {
      stage.querySelector('q').textContent = revs[qi].text;
      stage.querySelector('.terrace-kicker').textContent = revs[qi].author + ' · ' + revs[qi].source;
    }
    paint();
    if (!reduceMotion) setInterval(function () { qi = (qi + 1) % revs.length; paint(); }, 4200);
    var html = revs.map(function (r) {
      return '<article class="rev"><div class="stars">' + '★★★★★'.slice(0, r.rating) + '</div><q>' + esc(r.text) + '</q><div class="who"><span class="av">' + esc((r.author || 'T')[0]) + '</span><div><b>' + esc(r.author) + '</b></div><span class="src" style="font-size:.72rem">' + esc(r.source) + '</span></div></article>';
    }).join('');
    track.innerHTML = html + html;
  }

  function instaInit() {
    var s = D.settings, url = 'https://instagram.com/' + s.instagram;
    var handle = $('#igHandle'), link = $('#igLink'), foot = $('#igFoot'), grid = $('#igGrid');
    if (handle) handle.textContent = '@' + s.instagram;
    if (link) link.href = url;
    if (foot) foot.href = url;
    if (!grid) return;
    grid.innerHTML = (C.instagram || []).slice(0, 6).map(function (g) {
      var ph = g.img ? '<div class="ph" style="background-image:url(\'' + g.img + '\')"></div>' : '<div class="ph gen" style="background:' + g.tone + '">' + art.sun + '</div>';
      return '<a class="ig" href="' + (g.url || url) + '" target="_blank" rel="noopener">' + ph + '<div class="ov"><span style="font-size:.72rem">♥ ' + (g.likes || 0) + '</span><b>' + esc(g.caption) + '</b></div></a>';
    }).join('');
  }

  function fabInit() {
    var hero = document.querySelector('.terrace-hero');
    if (!hero || !('IntersectionObserver' in window)) {
      document.body.classList.add('past-hero');
      return;
    }
    new IntersectionObserver(function (ents) {
      document.body.classList.toggle('past-hero', !ents[0].isIntersecting);
    }, { threshold: 0.18 }).observe(hero);
  }

  function boot() {
    D = db.raw();
    C = D.content || {};
    fabInit();
    if (TC.initCommon) TC.initCommon();
    bindContent();
    marqueeInit();
    showcaseInit();
    kitInit();
    shopInit();
    barInit();
    reviewsInit();
    instaInit();
  }

  (TC.dbReady || Promise.resolve()).then(boot);
})();
