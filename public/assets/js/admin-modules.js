/* =========================================================================
   Tan Canela · Panel admin — módulos (admin-modules.js)
   PRODUCTOS (fotos, variaciones propias, stock) · CRM (email marketing en
   lote con mensajes sugeridos) · CUPONES (incluye pop-up de primera visita)
   · DESCUENTOS (por producto o lote) · CONTENIDO · VERSIONES
   ========================================================================= */
(function () {
  'use strict';
  var db = TC.db, art = TC.art, $ = A.$, $$ = A.$$, esc = A.esc, money = A.money;
  var D = function () { return db.raw(); };

  /* Guarda un módulo completo registrando versión con snapshot previo */
  A.commitModule = function (key, before, summary, action) {
    db.commit(key === 'settings' ? 'contenido' : key === 'content' ? 'contenido' : key, action || 'editar', summary, { type: 'module', key: key, data: before });
  };

  /* =================================================================== */
  /* PRODUCTOS                                                           */
  /* =================================================================== */
  var prodView = 'catalogo', prodQ = '';
  var SVG_TYPES = [['spray', 'Atomizador'], ['beads', 'Frasco con perlas'], ['petals', 'Frasco con pétalos'], ['dropper', 'Gotero'], ['tube', 'Tubo'], ['airless', 'Airless'], ['jar', 'Tarro'], ['box', 'Caja / kit'], ['pump', 'Dispensador']];
  var NEEDS = [['manchas', 'Manchas'], ['tono', 'Tono'], ['poros', 'Poros'], ['grasa', 'Grasa'], ['hidratacion', 'Hidratación'], ['lineas', 'Líneas'], ['ojeras', 'Ojeras'], ['bolsas', 'Bolsas'], ['elasticidad', 'Elasticidad'], ['antioxidante', 'Antioxidante'], ['sol', 'Sol'], ['proteccion', 'Protección'], ['bronceado', 'Bronceado'], ['frescura', 'Frescura'], ['rutina', 'Kit / rutina'], ['regalo', 'Regalo']];

  A.register('productos', {
    label: 'Productos', icon: 'prod', title: 'Productos e inventario',
    render: function (v) {
      v.innerHTML = '<div class="toolbar anim-in"><div class="seg" id="pv"><button data-v="catalogo">Catálogo</button><button data-v="inventario">Inventario</button><button data-v="movimientos">Movimientos</button><button data-v="variaciones">Biblioteca de variaciones</button></div>' +
        '<input class="inp" id="pq" placeholder="Buscar producto o SKU" value="' + esc(prodQ) + '"><button class="btn btn-gold" id="pnew" style="margin-left:auto">' + A.icon('plus') + ' Nuevo producto</button></div><div id="pbody" class="anim-in"></div>';
      $$('#pv button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === prodView); });
      $('#pv').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; prodView = b.dataset.v; $$('#pv button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
      $('#pq').oninput = function () { prodQ = this.value; draw(); };
      $('#pnew').onclick = function () { editProduct(null); };
      function match(p) { var q = prodQ.toLowerCase(); return !q || (p.name + ' ' + p.subtitle + ' ' + p.sku + ' ' + p.category + ' ' + (p.variants || []).map(function (x) { return x.sku; }).join(' ')).toLowerCase().indexOf(q) > -1; }
      function draw() {
        var b = $('#pbody'), list = db.products(true).filter(match);
        if (prodView === 'catalogo') {
          b.innerHTML = '<div class="box"><div class="table-wrap"><table><thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Variaciones</th><th>Stock</th><th>Vendidos</th><th>Estado</th><th></th></tr></thead><tbody>' +
            list.map(function (p) {
              var st = db.stockOf(p), r = db.priceRange(p);
              return '<tr class="click" data-e="' + p.id + '"><td><div class="cell-prod">' + A.visual(p) + '<div><b>' + esc(p.name) + '</b><small class="muted">' + esc(p.subtitle) + ' · ' + esc(p.sku || '') + '</small></div></div></td><td>' + esc(p.category) + '</td><td>' + (r[0] === r[1] ? money(r[0]) : money(r[0]) + ' – ' + money(r[1])) + '</td><td>' + (p.variants.length ? '<span class="tag gold">' + p.variants.length + ' · ' + p.attributes.map(function (a) { return esc(a.name); }).join(', ') + '</span>' : '<span class="muted">—</span>') + '</td>' +
                '<td><span class="tag ' + (st <= 0 ? 'bad' : st <= (p.lowStock || 5) ? 'warn' : 'ok') + '">' + st + ' u.</span></td><td>' + (p.sold || 0) + '</td><td>' + (p.active ? '<span class="tag ok">Visible</span>' : '<span class="tag">Oculto</span>') + (p.onShelf !== false ? ' <span class="tag">Repisa</span>' : '') + '</td>' +
                '<td style="white-space:nowrap"><button class="icon" data-dup="' + p.id + '" title="Duplicar">' + A.icon('copy') + '</button><button class="icon" data-del="' + p.id + '" title="Eliminar">' + A.icon('trash') + '</button></td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else if (prodView === 'inventario') {
          var rows = [];
          list.forEach(function (p) { if (p.variants.length) p.variants.forEach(function (x) { rows.push({ p: p, v: x }); }); else rows.push({ p: p, v: null }); });
          b.innerHTML = '<div class="box"><p class="muted" style="margin-top:0">Ajusta el stock por SKU. Cada movimiento queda registrado con su motivo.</p><div class="table-wrap"><table><thead><tr><th>Producto</th><th>Presentación</th><th>SKU</th><th>Stock</th><th>Mínimo</th><th>Ajuste</th></tr></thead><tbody>' +
            rows.map(function (r) {
              var st = r.v ? +r.v.stock : +r.p.stock, k = r.p.id + '|' + (r.v ? r.v.id : '');
              return '<tr><td><div class="cell-prod">' + A.visual(r.p) + '<b>' + esc(r.p.name) + '</b></div></td><td>' + (r.v ? esc(Object.values(r.v.options).join(' · ')) : '<span class="muted">Única</span>') + '</td><td class="mono" style="font-size:.6rem">' + esc(r.v ? r.v.sku : r.p.sku) + '</td>' +
                '<td><span class="tag ' + (st <= 0 ? 'bad' : st <= (r.p.lowStock || 5) ? 'warn' : 'ok') + '" style="font-size:.85rem">' + st + '</span></td><td>' + (r.p.lowStock || 5) + '</td>' +
                '<td><div style="display:flex;gap:.3rem;align-items:center"><input class="inp" style="width:70px" type="number" value="1" min="1" data-qty="' + k + '"><select class="inp" style="width:150px" data-why="' + k + '"><option>Ingreso de mercancía</option><option>Ajuste por conteo</option><option>Producto dañado</option><option>Venta en tienda física</option><option>Muestra / regalo</option></select><button class="btn btn-ghost btn-sm" data-adj="' + k + '" data-s="1">+ Entrada</button><button class="btn btn-danger btn-sm" data-adj="' + k + '" data-s="-1">− Salida</button></div></td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else if (prodView === 'movimientos') {
          var mv = D().stockMoves.slice(0, 200);
          b.innerHTML = '<div class="box"><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Producto</th><th>Presentación</th><th>Cantidad</th><th>Motivo</th></tr></thead><tbody>' +
            (mv.length ? mv.map(function (m) { var p = db.product(m.productId), x = p && db.variant(p, m.variantId); return '<tr><td>' + A.date(m.date, true) + '</td><td>' + esc(p ? p.name : '(eliminado)') + '</td><td>' + (x ? esc(Object.values(x.options).join(' · ')) : '—') + '</td><td><span class="tag ' + (m.qty > 0 ? 'ok' : 'bad') + '">' + (m.qty > 0 ? '+' : '') + m.qty + '</span></td><td>' + esc(m.reason) + '</td></tr>'; }).join('') : '<tr><td colspan="5"><div class="empty">Aún no hay movimientos. Se registran con cada venta y ajuste.</div></td></tr>') + '</tbody></table></div></div>';
        } else {
          var lib = D().attributeLibrary;
          b.innerHTML = '<div class="box"><h3>Biblioteca de variaciones <span class="mono">reutilizables en cualquier producto</span></h3><p class="muted" style="margin-top:0">Crea tus propios tipos de variación (Tamaño, Aroma, Tono, Edición…) con sus valores. Luego los eliges al editar un producto.</p><div id="libList">' +
            lib.map(function (a, i) { return '<div class="attr"><div class="attr-head"><b>' + esc(a.name) + '</b><button class="icon" data-ldel="' + i + '" style="margin-left:auto">' + A.icon('trash') + '</button></div>' + a.values.map(function (x, j) { return '<span class="tag">' + esc(x) + ' <span class="x" data-lv="' + i + '|' + j + '">✕</span></span>'; }).join('') + ' <span class="val-input"><input placeholder="+ valor y Enter" data-ladd="' + i + '"></span></div>'; }).join('') +
            '</div><div style="display:flex;gap:.5rem;margin-top:1rem"><input class="inp" id="libName" placeholder="Nueva variación, ej: Aroma" style="max-width:280px"><button class="btn btn-gold" id="libAdd">' + A.icon('plus') + ' Crear variación</button></div></div>';
          var saveLib = function (sum) { var before = A.clone(D().attributeLibrary); return function () { A.commitModule('attributeLibrary', before, sum); draw(); }; };
          $('#libAdd').onclick = function () { var n = $('#libName').value.trim(); if (!n) return; var done = saveLib('Creó la variación “' + n + '”'); D().attributeLibrary.push({ name: n, values: [] }); done(); };
          b.onclick = function (e) {
            var d = e.target.closest('[data-ldel]'), lv = e.target.closest('[data-lv]');
            if (d && A.confirm('¿Eliminar esta variación de la biblioteca? Los productos que ya la usan no cambian.')) { var done = saveLib('Eliminó una variación de la biblioteca'); D().attributeLibrary.splice(+d.dataset.ldel, 1); done(); }
            if (lv) { var ij = lv.dataset.lv.split('|'); var done2 = saveLib('Editó valores de variación'); D().attributeLibrary[+ij[0]].values.splice(+ij[1], 1); done2(); }
          };
          $$('[data-ladd]', b).forEach(function (inp) { inp.onkeydown = function (e) { if (e.key !== 'Enter' || !inp.value.trim()) return; var done = saveLib('Agregó el valor “' + inp.value.trim() + '”'); D().attributeLibrary[+inp.dataset.ladd].values.push(inp.value.trim()); done(); }; });
        }
      }
      $('#pbody').addEventListener('click', function (e) {
        var adj = e.target.closest('[data-adj]');
        if (adj) { e.stopPropagation(); var k = adj.dataset.adj, q = +$('[data-qty="' + k + '"]').value || 1, why = $('[data-why="' + k + '"]').value, ids = k.split('|'); db.adjustStock(ids[0], ids[1] || null, q * +adj.dataset.s, why); A.toast('Stock actualizado'); A.refreshMenu(); draw(); return; }
        var dup = e.target.closest('[data-dup]');
        if (dup) { e.stopPropagation(); var p = A.clone(db.product(dup.dataset.dup)); p.id = db.uid('p'); p.slug = p.slug + '-copia'; p.name += ' (copia)'; p.active = false; p.sold = 0; p.variants.forEach(function (x) { x.id = db.uid('v'); x.stock = 0; }); p.stock = 0; db.saveProduct(p, 'Duplicó “' + p.name + '”'); draw(); A.toast('Producto duplicado (oculto)'); return; }
        var del = e.target.closest('[data-del]');
        if (del) { e.stopPropagation(); var pp = db.product(del.dataset.del); if (A.confirm('¿Eliminar “' + pp.name + '”? Podrás restaurarlo desde Versiones.')) { db.deleteProduct(pp.id); draw(); A.toast('Producto eliminado'); } return; }
        var ed = e.target.closest('[data-e]'); if (ed) editProduct(ed.dataset.e);
      });
      draw();
      var h = location.hash.split('/')[1]; if (h) editProduct(h === 'nuevo' ? null : h);
    }
  });

  function pageTab(pg) {
    var field = function (label, key, rows) { return '<label class="field"><span>' + label + '</span><textarea data-pg="' + key + '" rows="' + rows + '">' + esc(key === 'benefits' ? (pg.benefits || []).join('\n') : pg[key] || '') + '</textarea></label>'; };
    var hero = function (title, hint, key) { return '<div><div class="section-title">' + title + '</div><p class="muted" style="font-size:.8rem;margin-top:-.4rem">' + hint + '</p><div data-hero="' + key + '"></div></div>'; };
    return '<div class="tabp" data-p="w"><p class="muted" style="margin-top:0">Cada producto tiene su propia página, que se crea sola al guardar.</p>' +
      '<div class="grid g-2e">' + hero('Banner en computador', '1920 × 640 px (3:1), JPG, PNG o WebP. Deja el producto y el texto lejos de los bordes.', 'heroDesktop') +
      hero('Banner en celular', '1080 × 900 px (6:5). Si no lo subes, se recorta el de computador.', 'heroMobile') + '</div>' +
      '<label class="field" style="max-width:260px"><span>Estilo de la página</span><select data-pg="style">' + [['auto', 'Automático'], ['arco', 'Arco cálido'], ['editorial', 'Editorial'], ['sereno', 'Sereno']].map(function (o) { return '<option value="' + o[0] + '"' + ((pg.style || 'auto') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      field('Descripción corta (tarjetas, vista rápida y buscadores)', 'short', 2) +
      field('Beneficios (uno por línea)', 'benefits', 5) +
      '<div class="row">' + field('Contenido neto (si no hay variaciones)', 'size', 1) + field('Frecuencia de uso', 'frequency', 1) + '</div>' +
      field('Tipo de piel recomendado', 'skinType', 2) + field('Precauciones', 'precautions', 2) + '</div>';
  }

  function editProduct(id) {
    var orig = id ? db.product(id) : null;
    var p = orig ? A.clone(orig) : { id: '', slug: '', name: '', subtitle: '', category: 'Sérums', needs: [], price: 0, comparePrice: null, description: '', howTo: '', ingredients: [], images: [], svg: { type: 'dropper', glass: '#e8d8c0', liquid: '#c48a68', cap: '#f3efe8' }, attributes: [], variants: [], stock: 0, lowStock: 5, active: true, onShelf: true, featured: false, sku: '', order: D().products.length, shelfUse: 'svg' };
    var pg = p.page = Object.assign({}, p.page);
    var cats = Array.from(new Set(D().products.map(function (x) { return x.category; }).concat(['Sérums', 'Rostro', 'Ojos', 'Sol', 'Tónicos', 'Kits', 'Corporal'])));
    var s = A.sheet(A.sheetHead(orig ? p.name : 'Nuevo producto', orig ? 'Editar producto' : 'Crear producto') +
      '<div class="sheet-body"><div class="tabs"><button class="on" data-t="g">General</button><button data-t="f">Fotos</button><button data-t="v">Precio y variaciones</button><button data-t="i">Ficha</button><button data-t="w">Página</button>' + (orig ? '<button data-t="h">Historial</button>' : '') + '</div>' +
      '<div class="tabp on" data-p="g"><div class="row"><label class="field"><span>Nombre</span><input name="name" value="' + esc(p.name) + '"></label><label class="field"><span>Subtítulo</span><input name="subtitle" value="' + esc(p.subtitle) + '"></label></div>' +
      '<div class="row"><label class="field"><span>Categoría</span><input name="category" list="cats" value="' + esc(p.category) + '"><datalist id="cats">' + cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</datalist></label><label class="field"><span>SKU base</span><input name="sku" value="' + esc(p.sku) + '"></label><label class="field"><span>Orden en tienda</span><input name="order" type="number" value="' + (p.order || 0) + '"></label></div>' +
      '<label class="field"><span>Descripción</span><textarea name="description" rows="4">' + esc(p.description) + '</textarea></label>' +
      '<div style="display:flex;gap:1.6rem;flex-wrap:wrap;margin:.6rem 0"><label class="switch"><input type="checkbox" name="active" ' + (p.active ? 'checked' : '') + '><i></i>Visible en la tienda</label><label class="switch"><input type="checkbox" name="onShelf" ' + (p.onShelf !== false ? 'checked' : '') + '><i></i>Mostrar en la repisa del inicio</label><label class="switch"><input type="checkbox" name="featured" ' + (p.featured ? 'checked' : '') + '><i></i>Favorito</label></div></div>' +
      '<div class="tabp" data-p="f"><p class="muted" style="margin-top:0">Arrastra para ordenar. La primera es la foto principal. Las fotos se optimizan automáticamente.</p><div class="photos" id="photos"></div>' +
      '<div class="section-title">Ilustración del envase <span class="tag">se usa en la repisa y cuando no hay foto</span></div><div class="grid g-2e"><div><div class="row"><label class="field"><span>Tipo de envase</span><select data-svg="type">' + SVG_TYPES.map(function (t) { return '<option value="' + t[0] + '" ' + ((p.svg || {}).type === t[0] ? 'selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="row"><label class="field"><span>Envase</span><input type="color" data-svg="glass" value="' + ((p.svg || {}).glass || '#e8d8c0') + '"></label><label class="field"><span>Contenido</span><input type="color" data-svg="liquid" value="' + ((p.svg || {}).liquid || '#c48a68') + '"></label><label class="field"><span>Tapa</span><input type="color" data-svg="cap" value="' + ((p.svg || {}).cap || '#f3efe8') + '"></label></div>' +
      '<label class="field"><span>En la repisa del inicio mostrar</span><select name="shelfUse"><option value="svg" ' + (p.shelfUse !== 'photo' ? 'selected' : '') + '>La ilustración (recomendado: estética uniforme)</option><option value="photo" ' + (p.shelfUse === 'photo' ? 'selected' : '') + '>La foto principal (ideal PNG sin fondo)</option></select></label></div><div class="box" style="display:grid;place-items:center;background:radial-gradient(#e9dcc6,#b8a382)"><div class="preview-svg" id="svgPrev"></div></div></div></div>' +
      '<div class="tabp" data-p="v"><div class="row"><label class="field"><span>Precio base (COP)</span><input name="price" type="number" min="0" step="100" value="' + (p.price || 0) + '"></label><label class="field"><span>Precio antes (tachado, opcional)</span><input name="comparePrice" type="number" min="0" step="100" value="' + (p.comparePrice || '') + '"></label><label class="field"><span>Stock mínimo (alerta)</span><input name="lowStock" type="number" min="0" value="' + (p.lowStock || 5) + '"></label></div>' +
      '<div id="simpleStock"><label class="field" style="max-width:220px"><span>Stock disponible</span><input name="stock" type="number" min="0" value="' + (p.stock || 0) + '"></label></div>' +
      '<div class="section-title">Variaciones <span class="tag gold">opcional</span></div><p class="muted" style="margin-top:-.4rem">Agrega tipos de variación (Tamaño, Tipo, Acabado o los que crees tú). Cada combinación tiene su propio precio, SKU y stock.</p><div id="attrs"></div>' +
      '<div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center"><select class="inp" id="attrPick" style="max-width:240px"><option value="">+ Elegir de la biblioteca…</option>' + D().attributeLibrary.map(function (a) { return '<option>' + esc(a.name) + '</option>'; }).join('') + '</select><input class="inp" id="attrNew" placeholder="o crea una nueva: ej. Aroma" style="max-width:240px"><button class="btn btn-ghost" id="attrAdd">Agregar</button></div>' +
      '<div id="varWrap"></div></div>' +
      '<div class="tabp" data-p="i"><div class="field"><span>¿Para qué necesidades sirve? (alimenta los filtros y al chat Canela)</span><div id="needs">' + NEEDS.map(function (n) { return '<label class="tag" style="cursor:pointer"><input type="checkbox" class="checkbox" value="' + n[0] + '" ' + ((p.needs || []).indexOf(n[0]) > -1 ? 'checked' : '') + '> ' + n[1] + '</label>'; }).join(' ') + '</div></div>' +
      '<label class="field"><span>Modo de uso</span><textarea name="howTo" rows="3">' + esc(p.howTo) + '</textarea></label><div class="section-title">Ingredientes destacados</div><div id="ings"></div><button class="btn btn-ghost btn-sm" id="ingAdd">' + A.icon('plus') + ' Ingrediente</button></div>' +
      pageTab(pg) +
      (orig ? '<div class="tabp" data-p="h"><div class="timeline">' + (D().versions.filter(function (x) { return x.snapshot && x.snapshot.id === p.id; }).map(function (x) { return '<div class="tl"><div class="when">' + A.date(x.date, true) + ' · v' + x.version + '</div><b>' + esc(x.summary) + '</b></div>'; }).join('') || '<p class="muted">Sin cambios registrados todavía.</p>') + '</div><div class="section-title">Movimientos de stock</div>' + (D().stockMoves.filter(function (m) { return m.productId === p.id; }).slice(0, 30).map(function (m) { return '<div class="feed-item"><span class="dot">' + (m.qty > 0 ? '+' : '−') + '</span><div style="flex:1">' + esc(m.reason) + '<br><small class="muted">' + A.date(m.date, true) + '</small></div><b>' + (m.qty > 0 ? '+' : '') + m.qty + '</b></div>'; }).join('') || '<p class="muted">Sin movimientos.</p>') + '</div>' : '') +
      '</div><div class="sheet-foot">' + (orig ? '<a class="btn btn-ghost" target="_blank" href="/producto/' + encodeURIComponent(p.slug) + '" style="margin-right:auto">Ver página ↗</a>' : '') + '<button class="btn btn-ghost" data-x>Cancelar</button><button class="btn btn-gold" id="psave">Guardar producto</button></div>');

    /* -- fotos -- */
    function drawPhotos() {
      var box = $('#photos', s);
      box.innerHTML = p.images.map(function (src, i) { return '<div class="photo" draggable="true" data-i="' + i + '"><img src="' + A.src(src) + '" alt="">' + (i === 0 ? '<span class="tag gold main-badge">Principal</span>' : '') + '<div class="ph-actions">' + (i ? '<button data-main="' + i + '" title="Hacer principal">★</button>' : '') + '<button data-rm="' + i + '" title="Quitar">✕</button></div></div>'; }).join('') +
        '<label class="drop" id="drop"><input type="file" accept="image/*" multiple hidden id="fileIn"><span>＋<br>Subir fotos<br><small>o arrástralas aquí</small></span></label>';
      var drop = $('#drop', s), fin = $('#fileIn', s);
      fin.onchange = function () { addFiles(fin.files); };
      drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = function () { drop.classList.remove('over'); };
      drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); };
      var dragI = null;
      $$('.photo', box).forEach(function (el) {
        el.ondragstart = function () { dragI = +el.dataset.i; };
        el.ondragover = function (e) { e.preventDefault(); el.classList.add('drag-over'); }; el.ondragleave = function () { el.classList.remove('drag-over'); };
        el.ondrop = function (e) { e.preventDefault(); if (dragI === null) return; var to = +el.dataset.i, it = p.images.splice(dragI, 1)[0]; p.images.splice(to, 0, it); dragI = null; drawPhotos(); };
      });
      box.onclick = function (e) {
        var m = e.target.closest('[data-main]'), r = e.target.closest('[data-rm]');
        if (m) { var it = p.images.splice(+m.dataset.main, 1)[0]; p.images.unshift(it); drawPhotos(); }
        if (r) { p.images.splice(+r.dataset.rm, 1); drawPhotos(); }
      };
    }
    function addFiles(files) {
      var arr = Array.prototype.slice.call(files).filter(function (f) { return /^image\//.test(f.type); });
      A.toast('Optimizando ' + arr.length + ' foto(s)…');
      Promise.all(arr.map(function (f) { return A.compress(f, 1000); })).then(function (urls) { p.images = p.images.concat(urls); drawPhotos(); A.toast('Fotos listas ☀'); });
    }
    drawPhotos();

    /* -- banners de la página -- */
    function drawHero(key) {
      var box = $('[data-hero="' + key + '"]', s);
      box.innerHTML = (pg[key] ? '<img src="' + A.src(pg[key]) + '" alt="" style="width:100%;border-radius:12px;display:block;margin-bottom:.5rem;aspect-ratio:' + (key === 'heroDesktop' ? '3/1' : '6/5') + ';object-fit:cover">' : '<p class="muted">Sin imagen: se usa el banner diseñado automáticamente.</p>') +
        '<label class="btn btn-ghost btn-sm">Subir imagen<input type="file" accept="image/*" hidden></label>' + (pg[key] ? ' <button type="button" class="btn btn-ghost btn-sm">Quitar</button>' : '');
      $('input', box).onchange = function (e) {
        var file = e.target.files[0]; if (!file) return;
        A.toast('Optimizando banner…');
        A.compress(file, key === 'heroDesktop' ? 1920 : 1080).then(function (url) {
          if (window.__TC_ADMIN_SYNC && /^data:/.test(url)) return A.toast('No se pudo subir la imagen. Intenta con una más liviana.', 'error');
          pg[key] = url; drawHero(key);
        });
      };
      var rm = $('button', box); if (rm) rm.onclick = function () { delete pg[key]; drawHero(key); };
    }
    drawHero('heroDesktop'); drawHero('heroMobile');

    function drawSvg() { p.svg = p.svg || {}; $$('[data-svg]', s).forEach(function (i) { p.svg[i.dataset.svg] = i.value; }); $('#svgPrev', s).innerHTML = art.bottle(p); }
    $$('[data-svg]', s).forEach(function (i) { i.oninput = drawSvg; }); drawSvg();

    /* -- variaciones -- */
    function drawAttrs() {
      $('#attrs', s).innerHTML = p.attributes.map(function (a, i) {
        return '<div class="attr"><div class="attr-head"><b>' + esc(a.name) + '</b><span class="muted" style="font-size:.75rem">' + a.values.length + ' valores</span><button class="icon" data-adel="' + i + '" style="margin-left:auto">' + A.icon('trash') + '</button></div>' +
          a.values.map(function (x, j) { return '<span class="tag gold">' + esc(x) + ' <span class="x" data-vdel="' + i + '|' + j + '">✕</span></span>'; }).join('') + ' <span class="val-input"><input placeholder="+ valor y Enter" data-vadd="' + i + '"></span>' +
          (lib(a.name) ? ' ' + lib(a.name).values.filter(function (x) { return a.values.indexOf(x) < 0; }).map(function (x) { return '<button class="tag" data-vquick="' + i + '|' + esc(x) + '">+ ' + esc(x) + '</button>'; }).join('') : '') + '</div>';
      }).join('');
      $('#simpleStock', s).style.display = p.attributes.length ? 'none' : '';
      $$('[data-vadd]', s).forEach(function (inp) { inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); var val = inp.value.trim(); if (val) { addVal(+inp.dataset.vadd, val); } } }; });
      drawVariants();
    }
    function lib(name) { return D().attributeLibrary.find(function (a) { return a.name.toLowerCase() === name.toLowerCase(); }); }
    function addVal(i, val) {
      var a = p.attributes[i]; if (a.values.indexOf(val) > -1) return; a.values.push(val);
      var L = lib(a.name); if (L && L.values.indexOf(val) < 0) { L.values.push(val); db.save(); }
      regen(); drawAttrs();
    }
    function regen() {
      // Genera todas las combinaciones conservando precio/stock existentes
      var combos = [{}];
      p.attributes.filter(function (a) { return a.values.length; }).forEach(function (a) { var next = []; combos.forEach(function (c) { a.values.forEach(function (v) { var o = Object.assign({}, c); o[a.name] = v; next.push(o); }); }); combos = next; });
      if (!p.attributes.length || !Object.keys(combos[0]).length) { p.variants = []; return; }
      p.variants = combos.map(function (o, k) {
        var ex = p.variants.find(function (x) { return Object.keys(o).every(function (key) { return x.options[key] === o[key]; }) && Object.keys(x.options).length === Object.keys(o).length; });
        return ex || { id: db.uid('v'), options: o, price: +p.price || 0, stock: 0, sku: ((p.sku || 'TC') + '-' + Object.values(o).join('-')).toUpperCase().replace(/\s+/g, '') };
      });
    }
    function drawVariants() {
      var w = $('#varWrap', s);
      if (!p.variants.length) { w.innerHTML = ''; return; }
      w.innerHTML = '<div class="section-title">Combinaciones <span class="tag">' + p.variants.length + '</span><span style="margin-left:auto;display:flex;gap:.4rem"><input class="inp" id="bulkPrice" type="number" placeholder="Precio para todas" style="width:170px"><button class="btn btn-ghost btn-sm" id="bulkApply">Aplicar</button></span></div><div class="table-wrap"><table class="var-table"><thead><tr><th>Presentación</th><th>SKU</th><th>Precio</th><th>Stock</th><th></th></tr></thead><tbody>' +
        p.variants.map(function (x, i) { return '<tr><td><b>' + esc(Object.values(x.options).join(' · ')) + '</b></td><td><input data-vf="sku" data-vi="' + i + '" value="' + esc(x.sku) + '"></td><td><input type="number" step="100" data-vf="price" data-vi="' + i + '" value="' + x.price + '"></td><td><input type="number" data-vf="stock" data-vi="' + i + '" value="' + x.stock + '"></td><td><button class="icon" data-vrm="' + i + '" title="Quitar combinación">' + A.icon('trash') + '</button></td></tr>'; }).join('') + '</tbody></table></div>';
      $$('[data-vf]', w).forEach(function (inp) { inp.oninput = function () { var x = p.variants[+inp.dataset.vi], f = inp.dataset.vf; x[f] = f === 'sku' ? inp.value : +inp.value; }; });
      $('#bulkApply', w).onclick = function () { var v = +$('#bulkPrice', w).value; if (v) { p.variants.forEach(function (x) { x.price = v; }); drawVariants(); } };
    }
    s.addEventListener('click', function (e) {
      var ad = e.target.closest('[data-adel]'), vd = e.target.closest('[data-vdel]'), vr = e.target.closest('[data-vrm]'), vq = e.target.closest('[data-vquick]');
      if (ad) { p.attributes.splice(+ad.dataset.adel, 1); regen(); drawAttrs(); }
      if (vd) { var ij = vd.dataset.vdel.split('|'); p.attributes[+ij[0]].values.splice(+ij[1], 1); regen(); drawAttrs(); }
      if (vr) { p.variants.splice(+vr.dataset.vrm, 1); drawVariants(); }
      if (vq) { var k = vq.dataset.vquick.split('|'); addVal(+k[0], k.slice(1).join('|')); }
    });
    $('#attrAdd', s).onclick = function () {
      var name = $('#attrNew', s).value.trim() || $('#attrPick', s).value; if (!name) return A.toast('Elige o escribe una variación', 'error');
      if (p.attributes.some(function (a) { return a.name.toLowerCase() === name.toLowerCase(); })) return A.toast('Ya existe esa variación', 'error');
      if (!lib(name)) { D().attributeLibrary.push({ name: name, values: [] }); db.save(); A.toast('“' + name + '” se guardó en tu biblioteca de variaciones'); }
      p.attributes.push({ name: name, values: [] }); $('#attrNew', s).value = ''; $('#attrPick', s).value = ''; drawAttrs();
      setTimeout(function () { var ins = $$('[data-vadd]', s); if (ins.length) ins[ins.length - 1].focus(); }, 50);
    };
    drawAttrs();

    /* -- ingredientes -- */
    function drawIngs() {
      $('#ings', s).innerHTML = p.ingredients.map(function (g, i) { return '<div style="display:flex;gap:.4rem;margin-bottom:.4rem"><input class="inp" style="width:70px;text-align:center" data-ig="icon" data-ii="' + i + '" value="' + esc(g.icon) + '"><input class="inp" data-ig="name" data-ii="' + i + '" value="' + esc(g.name) + '"><button class="icon" data-igrm="' + i + '">' + A.icon('trash') + '</button></div>'; }).join('');
      $$('[data-ig]', s).forEach(function (inp) { inp.oninput = function () { p.ingredients[+inp.dataset.ii][inp.dataset.ig] = inp.value; }; });
      $$('[data-igrm]', s).forEach(function (b) { b.onclick = function () { p.ingredients.splice(+b.dataset.igrm, 1); drawIngs(); }; });
    }
    $('#ingAdd', s).onclick = function () { p.ingredients.push({ icon: '☕', name: '' }); drawIngs(); };
    drawIngs();

    /* -- guardar -- */
    $('#psave', s).onclick = function () {
      var f = function (n) { return $('[name="' + n + '"]', s); };
      p.name = f('name').value.trim(); p.subtitle = f('subtitle').value.trim(); p.category = f('category').value.trim() || 'General';
      p.sku = f('sku').value.trim(); p.order = +f('order').value || 0; p.description = f('description').value.trim(); p.howTo = f('howTo').value.trim();
      p.active = f('active').checked; p.onShelf = f('onShelf').checked; p.featured = f('featured').checked; p.shelfUse = f('shelfUse').value;
      p.price = +f('price').value || 0; p.comparePrice = +f('comparePrice').value || null; p.lowStock = +f('lowStock').value || 0; p.stock = +f('stock').value || 0;
      p.needs = $$('#needs input:checked', s).map(function (i) { return i.value; });
      p.ingredients = p.ingredients.filter(function (g) { return g.name.trim(); });
      p.attributes = p.attributes.filter(function (a) { return a.values.length; });
      if (!p.name) return A.toast('El producto necesita un nombre', 'error');
      if (p.variants.length) { if (p.variants.some(function (x) { return !(+x.price > 0); })) return A.toast('Cada combinación necesita precio', 'error'); p.price = Math.min.apply(null, p.variants.map(function (x) { return +x.price; })); }
      else if (!(p.price > 0)) return A.toast('Define un precio', 'error');
      if (!p.slug) p.slug = p.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'producto';
      // La dirección de la página debe ser única
      var baseSlug = p.slug, n = 2;
      while (D().products.some(function (x) { return x.slug === p.slug && x.id !== p.id; })) p.slug = baseSlug + '-' + n++;
      $$('[data-pg]', s).forEach(function (i) { pg[i.dataset.pg] = i.value.trim(); });
      pg.benefits = (pg.benefits || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!p.id) p.id = 'p_' + p.slug + '_' + Date.now().toString(36).slice(-4);
      // registrar movimientos si cambió el stock desde el editor
      if (orig) {
        if (!p.variants.length && +orig.stock !== p.stock) D().stockMoves.unshift({ id: db.uid('mv'), productId: p.id, variantId: null, qty: p.stock - orig.stock, reason: 'Edición de producto', date: new Date().toISOString() });
        p.variants.forEach(function (x) { var o = orig.variants.find(function (y) { return y.id === x.id; }); var before = o ? +o.stock : 0; if (before !== +x.stock) D().stockMoves.unshift({ id: db.uid('mv'), productId: p.id, variantId: x.id, qty: x.stock - before, reason: 'Edición de producto', date: new Date().toISOString() }); });
      }
      try { db.saveProduct(p); } catch (err) { return A.toast('No se pudo guardar: ' + err.message, 'error'); }
      A.toast('☀ “' + esc(p.name) + '” guardado · v' + db.version());
      A.closeSheet(); A.rerender();
    };
  }

  /* =================================================================== */
  /* CRM                                                                 */
  /* =================================================================== */
  var crmSeg = 'todos', crmQ = '', selected = {};
  function stats(c) {
    var os = D().orders.filter(function (o) { return o.customerId === c.id || o.customer.email.toLowerCase() === c.email.toLowerCase(); });
    var valid = os.filter(function (o) { return o.status !== 'Cancelado'; });
    var last = valid.reduce(function (m, o) { return !m || o.date > m ? o.date : m; }, null);
    var cartEv = (c.events || []).filter(function (e) { return e.type === 'carrito' || e.type === 'checkout_inicio'; }).map(function (e) { return e.date; }).sort().pop();
    return { orders: valid.length, spent: valid.reduce(function (a, o) { return a + o.total; }, 0), last: last, abandoned: cartEv && (!last || cartEv > last), list: os };
  }
  var SEGMENTS = {
    todos: ['Todos', function () { return true; }],
    vip: ['VIP', function (c, s) { return c.tags.indexOf('VIP') > -1 || s.orders >= 3 || s.spent >= 400000; }],
    nuevos: ['Nuevos (30 días)', function (c) { return Date.now() - new Date(c.createdAt) < 30 * 864e5; }],
    leads: ['Sin compra', function (c, s) { return !s.orders; }],
    carrito: ['Carrito abandonado', function (c, s) { return s.abandoned; }],
    recompra: ['Para recompra', function (c, s) { return s.last && Date.now() - new Date(s.last) > 25 * 864e5 && Date.now() - new Date(s.last) < 70 * 864e5; }],
    inactivos: ['Inactivos +60 días', function (c, s) { return s.orders && Date.now() - new Date(s.last) > 60 * 864e5; }]
  };
  A.register('crm', {
    label: 'CRM', icon: 'crm', title: 'Clientes y email marketing',
    render: function (v) {
      var cs = D().customers.map(function (c) { return { c: c, s: stats(c) }; });
      var counts = {}; Object.keys(SEGMENTS).forEach(function (k) { counts[k] = cs.filter(function (x) { return SEGMENTS[k][1](x.c, x.s); }).length; });
      v.innerHTML = '<div class="grid g-kpi anim-in" style="margin-bottom:18px">' +
        mini('Clientes', cs.length) + mini('Compradores', cs.filter(function (x) { return x.s.orders; }).length) + mini('Valor promedio', money(cs.reduce(function (a, x) { return a + x.s.spent; }, 0) / (cs.filter(function (x) { return x.s.orders; }).length || 1))) + mini('Campañas enviadas', D().campaigns.length) + '</div>' +
        '<div class="box anim-in"><div class="toolbar"><div class="seg" id="segs">' + Object.keys(SEGMENTS).map(function (k) { return '<button data-g="' + k + '" class="' + (k === crmSeg ? 'on' : '') + '">' + SEGMENTS[k][0] + '<span class="n">' + counts[k] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="toolbar"><input class="inp" id="cq" placeholder="Buscar nombre, correo, ciudad o etiqueta" value="' + esc(crmQ) + '"><span class="muted" id="selInfo"></span><div style="margin-left:auto;display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn btn-ghost" id="cadd">' + A.icon('plus') + ' Cliente</button><button class="btn btn-ghost" id="cexp">Exportar CSV</button><button class="btn btn-ghost" id="chist">Historial de campañas</button><button class="btn btn-gold" id="cmail">' + A.icon('mail') + ' Email marketing</button></div></div>' +
        '<div class="table-wrap"><table><thead><tr><th><input type="checkbox" class="checkbox" id="call"></th><th>Cliente</th><th>Ciudad</th><th>Origen</th><th>Pedidos</th><th>Total</th><th>Última actividad</th><th>Etiquetas</th></tr></thead><tbody id="ctb"></tbody></table></div></div>';
      function list() {
        var q = crmQ.toLowerCase();
        return cs.filter(function (x) { return SEGMENTS[crmSeg][1](x.c, x.s) && (!q || (x.c.name + ' ' + x.c.email + ' ' + x.c.city + ' ' + x.c.tags.join(' ')).toLowerCase().indexOf(q) > -1); })
          .sort(function (a, b) { return (b.c.lastSeen || '') > (a.c.lastSeen || '') ? 1 : -1; });
      }
      function draw() {
        var l = list();
        $('#ctb').innerHTML = l.length ? l.map(function (x) {
          var c = x.c;
          return '<tr class="click" data-c="' + c.id + '"><td><input type="checkbox" class="checkbox" data-sel="' + c.id + '" ' + (selected[c.id] ? 'checked' : '') + '></td><td><div class="cell-prod"><span class="thumb" style="width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#c48a68,#6b3f26);color:#fff;font-family:var(--serif);font-size:1.1rem">' + esc(c.name[0] || '?') + '</span><div><b style="font-size:1.05rem">' + esc(c.name) + '</b><small class="muted">' + esc(c.email) + '</small></div></div></td><td>' + esc(c.city || '—') + '</td><td><small>' + esc(c.source) + '</small></td><td>' + x.s.orders + '</td><td>' + money(x.s.spent) + '</td><td><small>' + A.ago(c.lastSeen || c.createdAt) + '</small></td><td>' + c.tags.map(function (t) { return '<span class="tag gold">' + esc(t) + '</span>'; }).join('') + (x.s.abandoned ? '<span class="tag warn">Carrito</span>' : '') + '</td></tr>';
        }).join('') : '<tr><td colspan="8"><div class="empty">' + art.sun + '<p>No hay clientes en este segmento</p></div></td></tr>';
        var n = Object.keys(selected).filter(function (k) { return selected[k]; }).length;
        $('#selInfo').textContent = n ? n + ' seleccionado(s)' : '';
      }
      draw();
      $('#segs').onclick = function (e) { var b = e.target.closest('[data-g]'); if (!b) return; crmSeg = b.dataset.g; $$('#segs button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
      $('#cq').oninput = function () { crmQ = this.value; draw(); };
      $('#call').onchange = function () { var on = this.checked; list().forEach(function (x) { selected[x.c.id] = on; }); draw(); };
      $('#ctb').onclick = function (e) {
        var cb = e.target.closest('[data-sel]'); if (cb) { e.stopPropagation(); selected[cb.dataset.sel] = cb.checked; draw(); return; }
        var r = e.target.closest('[data-c]'); if (r) openCustomer(r.dataset.c);
      };
      $('#cexp').onclick = function () { A.csv('clientes-tancanela.csv', [['Nombre', 'Correo', 'Teléfono', 'Ciudad', 'Origen', 'Pedidos', 'Total', 'Etiquetas', 'Registro', 'Acepta correos']].concat(list().map(function (x) { var c = x.c; return [c.name, c.email, c.phone, c.city, c.source, x.s.orders, x.s.spent, c.tags.join(' '), A.date(c.createdAt), c.consent ? 'Sí' : 'No']; }))); };
      $('#cadd').onclick = function () { openCustomer(null); };
      $('#chist').onclick = campaignHistory;
      $('#cmail').onclick = function () {
        var ids = Object.keys(selected).filter(function (k) { return selected[k]; });
        var rec = ids.length ? D().customers.filter(function (c) { return ids.indexOf(c.id) > -1; }) : list().map(function (x) { return x.c; });
        composer(rec, ids.length ? 'Selección manual' : SEGMENTS[crmSeg][0], crmSeg);
      };
      function mini(l, v) { return '<div class="box hov kpi"><div class="lbl mono">' + l + '</div><div class="val" style="font-size:2rem">' + v + '</div></div>'; }
    }
  });

  var EV = { registro: ['✦', 'Se registró'], compra: ['$', 'Compró'], carrito: ['🛒', 'Agregó al carrito'], deseo: ['♥', 'Guardó en deseos'], vista: ['👁', 'Vio un producto'], cupon_bienvenida: ['✺', 'Recibió cupón de bienvenida'], chat_usuario: ['💬', 'Escribió en el chat'], chat_lead: ['💬', 'Dejó su correo en el chat'], chat_necesidad: ['💬', 'Consultó una necesidad'], asesor_rutina: ['✨', 'Completó el asesor de rutina'], newsletter: ['✉', 'Se unió al newsletter'], checkout_inicio: ['→', 'Inició checkout'], email: ['✉', 'Recibió email'], nota: ['✎', 'Nota'] };
  function openCustomer(id) {
    var c = id ? D().customers.find(function (x) { return x.id === id; }) : null, isNew = !c;
    if (!c) c = { id: db.uid('c'), name: '', email: '', phone: '', city: '', source: 'Manual', tags: [], consent: true, createdAt: new Date().toISOString(), lastSeen: new Date().toISOString(), notes: '', events: [] };
    var st = stats(c), evs = (c.events || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var fmtEv = function (e) { var d = e.data || {}; return d.product || d.text || (d.order ? 'Pedido #' + d.order + (d.total ? ' · ' + money(d.total) : '') : '') || d.code || d.need || d.subject || d.source || ''; };
    var s = A.sheet(A.sheetHead(isNew ? 'Nuevo cliente' : c.name, isNew ? 'CRM' : 'Cliente desde ' + A.date(c.createdAt)) +
      '<div class="sheet-body"><div class="grid g-kpi" style="margin-bottom:18px"><div class="box kpi"><div class="lbl mono">Pedidos</div><div class="val">' + st.orders + '</div></div><div class="box kpi"><div class="lbl mono">Total comprado</div><div class="val">' + money(st.spent) + '</div></div><div class="box kpi"><div class="lbl mono">Última compra</div><div class="val" style="font-size:1.4rem">' + (st.last ? A.date(st.last) : '—') + '</div></div></div>' +
      '<div class="grid g-2e"><div><div class="row"><label class="field"><span>Nombre</span><input name="name" value="' + esc(c.name) + '"></label><label class="field"><span>Correo</span><input name="email" value="' + esc(c.email) + '"></label></div><div class="row"><label class="field"><span>Celular</span><input name="phone" value="' + esc(c.phone) + '"></label><label class="field"><span>Ciudad</span><input name="city" value="' + esc(c.city) + '"></label></div>' +
      '<div class="field"><span>Etiquetas</span><div id="tags"></div><input class="inp" id="tagIn" placeholder="+ etiqueta y Enter (VIP, Piel grasa, Mayorista…)" style="margin-top:.4rem"></div>' +
      '<label class="field"><span>Notas internas</span><textarea name="notes" rows="3">' + esc(c.notes || '') + '</textarea></label><label class="switch"><input type="checkbox" name="consent" ' + (c.consent ? 'checked' : '') + '><i></i>Acepta recibir correos</label>' +
      (isNew ? '' : '<div style="display:flex;gap:.4rem;margin-top:1rem;flex-wrap:wrap">' + (c.phone ? '<a class="btn btn-ghost btn-sm" target="_blank" href="https://wa.me/57' + String(c.phone).replace(/\D/g, '').replace(/^57/, '') + '">' + A.icon('wa') + ' WhatsApp</a>' : '') + '<button class="btn btn-ghost btn-sm" id="c1mail">' + A.icon('mail') + ' Enviar email</button></div>') + '</div>' +
      '<div><div class="section-title" style="margin-top:0">Línea de tiempo</div><div class="timeline">' + (evs.map(function (e) { var m = EV[e.type] || ['•', e.type]; return '<div class="tl"><div class="when">' + A.date(e.date, true) + '</div><b>' + m[0] + ' ' + m[1] + '</b> <span class="muted">' + esc(fmtEv(e)) + '</span></div>'; }).join('') || '<p class="muted">Sin interacciones todavía.</p>') + '</div></div></div></div>' +
      '<div class="sheet-foot">' + (isNew ? '' : '<button class="btn btn-danger" id="cdel" style="margin-right:auto">Eliminar</button>') + '<button class="btn btn-ghost" data-x>Cerrar</button><button class="btn btn-gold" id="csave">Guardar</button></div>');
    var tags = c.tags.slice();
    function drawTags() { $('#tags', s).innerHTML = tags.map(function (t, i) { return '<span class="tag gold">' + esc(t) + ' <span class="x" data-t="' + i + '">✕</span></span>'; }).join('') || '<span class="muted">Sin etiquetas</span>'; }
    drawTags();
    $('#tags', s).onclick = function (e) { var x = e.target.closest('[data-t]'); if (x) { tags.splice(+x.dataset.t, 1); drawTags(); } };
    $('#tagIn', s).onkeydown = function (e) { if (e.key === 'Enter' && this.value.trim()) { tags.push(this.value.trim()); this.value = ''; drawTags(); } };
    if (TC.phoneIntl) TC.phoneIntl.init(s);
    var phoneWrap = s.querySelector('.phone-intl');
    if (phoneWrap && c.phone) TC.phoneIntl.setValue(phoneWrap, c.phone);
    if ($('#c1mail', s)) $('#c1mail', s).onclick = function () { composer([c], c.name, 'uno'); };
    if ($('#cdel', s)) $('#cdel', s).onclick = function () { if (!A.confirm('¿Eliminar a ' + c.name + ' del CRM?')) return; var before = A.clone(D().customers); D().customers = D().customers.filter(function (x) { return x.id !== c.id; }); A.commitModule('customers', before, 'Eliminó al cliente ' + c.name, 'eliminar'); A.closeSheet(); A.rerender(); };
    $('#csave', s).onclick = function () {
      var f = function (n) { return $('[name="' + n + '"]', s); };
      var email = f('email').value.trim();
      if (!email || !/@/.test(email)) return A.toast('Correo inválido', 'error');
      if (isNew && db.customerByEmail(email)) return A.toast('Ese correo ya existe en el CRM', 'error');
      var pw = s.querySelector('.phone-intl');
      var phoneVal = pw && TC.phoneIntl ? TC.phoneIntl.toDisplay(pw) : f('phone').value.trim();
      c.name = f('name').value.trim() || email.split('@')[0]; c.email = email; c.phone = phoneVal; c.city = f('city').value.trim(); c.notes = f('notes').value; c.consent = f('consent').checked; c.tags = tags;
      if (isNew) { c.events.push({ type: 'registro', date: new Date().toISOString(), data: { source: 'Manual' } }); D().customers.unshift(c); }
      db.save(); A.toast('Cliente guardado'); A.closeSheet(); A.rerender();
    };
  }

  /* ---------- Email marketing: plantillas sugeridas ---------- */
  function topProduct() { var p = db.products().slice().sort(function (a, b) { return (b.sold || 0) - (a.sold || 0); })[0]; return p ? p.name : 'nuestros favoritos'; }
  function activeSale() { var d = D().discounts.find(function (x) { return x.active && x.value; }); return d; }
  function suggestions(segKey) {
    var wc = db.welcomeCoupon(), sale = activeSale(), top = topProduct(), reb = D().coupons.find(function (c) { return c.active && !c.welcome && c.type !== 'shipping'; });
    var T = [
      { k: 'bienvenida', seg: ['nuevos', 'leads'], name: 'Bienvenida bajo el sol', why: 'Para personas nuevas o que aún no compran', cta: 'Descubrir la tienda', coupon: wc && wc.code, v: [
        ['{{nombre}}, bienvenida a Tan Canela ☀', 'Hola {{nombre}},\n\nGracias por llegar a nuestra cuevita. Aquí el café es protagonista: lo llevamos a fórmulas limpias, con 92 % de materias primas naturales, para que tu piel se vea intensa, radiante y llena de vida.\n\nPara tu primera compra te regalamos el código {{cupon}}.\n\nCon cariño,\nEquipo Tan Canela'],
        ['Un regalo para tu primera rutina, {{nombre}}', '{{nombre}}, qué alegría tenerte aquí.\n\n¿No sabes por dónde empezar? Habla con Canela, nuestra asesora en la web, y en un minuto te arma tu rutina ideal.\n\nY como bienvenida: usa {{cupon}} en tu primera compra ☕'],
        ['Tu piel, como el mejor café', 'Hola {{nombre}},\n\nEmpieza tu ritual con nuestro favorito: {{producto}}. Te dejamos {{cupon}} para que lo pruebes con descuento.\n\nBajo el sol,\nTan Canela'] ] },
      { k: 'carrito', seg: ['carrito'], name: 'Carrito abandonado', why: 'Recupera ventas que quedaron a medio camino', cta: 'Volver a mi carrito', coupon: reb && reb.code, v: [
        ['{{nombre}}, tu carrito te está esperando ☀', 'Hola {{nombre}},\n\nVimos que dejaste algunos productos en tu carrito. Los guardamos para ti, pero el stock es limitado.\n\nSi tienes alguna duda, responde este correo o escríbenos por WhatsApp. Estamos para ayudarte.'],
        ['¿Te ayudamos a terminar tu compra?', '{{nombre}}, a veces la vida pasa 💛\n\nTu selección sigue disponible. Para animarte, usa {{cupon}} al finalizar tu compra.'],
        ['Último aviso: tu ritual sigue aquí', 'Hola {{nombre}},\n\nTus productos siguen apartados por poco tiempo. Recuerda que el envío es gratis desde {{envio}}.'] ] },
      { k: 'recompra', seg: ['recompra'], name: 'Recompra del ritual', why: 'Compraron hace 1 a 2 meses: es hora de reponer', cta: 'Reponer mi rutina', v: [
        ['{{nombre}}, ¿cómo va tu ritual?', 'Hola {{nombre}},\n\nYa pasó un mes desde tu última compra. Si tu sérum está por acabarse, este es un buen momento para reponer y no romper la constancia: es lo que hace la diferencia en la piel.\n\nTe esperamos.'],
        ['Hora de reponer tu favorito ☕', '{{nombre}}, tu piel ya se acostumbró a lo bueno.\n\nRepón tu rutina hoy y recibe envío gratis desde {{envio}}.'],
        ['Tu siguiente paso en el cuidado', 'Hola {{nombre}},\n\n¿Ya probaste {{producto}}? Combina perfecto con lo que llevaste la última vez.'] ] },
      { k: 'vip', seg: ['vip'], name: 'Acceso VIP', why: 'Para tus mejores clientes', cta: 'Ver mi acceso VIP', coupon: reb && reb.code, v: [
        ['{{nombre}}, eres parte del círculo bajo el sol ✨', 'Hola {{nombre}},\n\nGracias por elegirnos una y otra vez. Antes que nadie, queremos que veas lo nuevo de Tan Canela. Como agradecimiento, usa {{cupon}} esta semana.'],
        ['Un detalle solo para ti', '{{nombre}}, las clientas como tú hacen posible esta marca.\n\nTe invitamos al Sensorial Bar a probar nuestras próximas fórmulas. Responde este correo y te reservamos un espacio.'],
        ['Primero tú: lanzamiento privado', 'Hola {{nombre}},\n\nTenemos algo nuevo y queremos que lo descubras primero. Entra antes que todos con tu código {{cupon}}.'] ] },
      { k: 'reactivar', seg: ['inactivos'], name: 'Te extrañamos', why: 'Reactiva a quienes no compran hace +60 días', cta: 'Volver a Tan Canela', coupon: reb && reb.code, v: [
        ['{{nombre}}, te extrañamos ☀', 'Hola {{nombre}},\n\nHace un tiempo no te vemos por aquí. Tenemos novedades que te van a encantar y un regalo para tu regreso: {{cupon}}.'],
        ['Volvamos a empezar tu ritual', '{{nombre}}, tu piel merece un nuevo comienzo.\n\nHabla con Canela en la web y descubre qué rutina te queda mejor hoy.'],
        ['Algo cambió en Tan Canela', 'Hola {{nombre}},\n\nRenovamos nuestra tienda en línea. Ven a conocerla, prueba el asesor de rutina y llévate {{cupon}}.'] ] },
      { k: 'promo', seg: ['todos'], name: sale ? 'Promoción: ' + sale.name : 'Novedades y favoritos', why: sale ? 'Anuncia el descuento activo' : 'Comunicación general', cta: 'Ver promoción', v: [
        [sale ? sale.name + ': −' + sale.value + (sale.type === 'percent' ? '%' : '') + ' ☀' : 'Lo más amado de Tan Canela', 'Hola {{nombre}},\n\n' + (sale ? 'Estos días tenemos ' + sale.name + ' con ' + sale.value + (sale.type === 'percent' ? ' %' : '') + ' de descuento.' : 'Te contamos cuáles son los favoritos de nuestra comunidad.') + ' Nuestro más vendido: {{producto}}.\n\nNos vemos bajo el sol.'],
        ['Tu dosis de café para la piel', '{{nombre}}, el café despierta la piel igual que despierta tus mañanas.\n\nConoce {{producto}} y el resto de nuestras fórmulas.'],
        ['El ritual Glow & Coffee', 'Hola {{nombre}},\n\nToda la rutina de día y noche en una caja que se regala sola. ¿Para ti o para alguien especial?'] ] }
    ];
    T.forEach(function (t) { t.score = t.seg.indexOf(segKey) > -1 ? 2 : 0; });
    return T.sort(function (a, b) { return b.score - a.score; });
  }
  function merge(text, c, coupon) {
    var s = D().settings;
    return text.replace(/{{nombre}}/g, (c && c.name ? c.name.split(' ')[0] : 'amiga')).replace(/{{cupon}}/g, coupon || '').replace(/{{producto}}/g, topProduct()).replace(/{{envio}}/g, money(s.freeShippingFrom)).replace(/{{ciudad}}/g, c && c.city || '');
  }
  function emailPreview(subject, body, cta, c, coupon) {
    return '<div class="email-frame"><div class="eh">' + art.sun + '<b>tancanela</b><small style="font-family:var(--mono);font-size:.6rem;letter-spacing:.2em">BAJO EL SOL</small></div><div class="eb"><div style="font-family:var(--serif);font-size:1.5rem;margin-bottom:.6rem">' + esc(merge(subject, c, coupon)) + '</div>' + esc(merge(body, c, coupon)) +
      (coupon ? '<div style="margin:1rem 0;padding:1rem;border:1px dashed #b99579;border-radius:12px;text-align:center;font-family:var(--mono);letter-spacing:.2em;color:#b0775a;font-size:1.2rem">' + esc(coupon) + '</div>' : '') + '<div style="text-align:center"><a class="ecta">' + esc(cta || 'Ir a la tienda') + '</a></div></div><div class="ef">Tan Canela · ' + esc(D().settings.address) + '<br>Recibes este correo porque te uniste a nuestra comunidad. <u>Cancelar suscripción</u></div></div>';
  }
  function composer(recipients, label, segKey) {
    var withConsent = recipients.filter(function (c) { return c.consent !== false && c.email; });
    var tpls = suggestions(segKey), cur = tpls[0], vi = 0;
    var coupons = D().coupons.filter(function (c) { return c.active; });
    var s = A.sheet(A.sheetHead('Email marketing', 'Campaña para: ' + label) +
      '<div class="sheet-body"><div class="notice">Se enviará a <b>' + withConsent.length + '</b> de ' + recipients.length + ' destinatarios (solo quienes aceptaron recibir correos).' + (D().settings.emailEndpoint ? '' : ' El envío real se activa al conectar el proveedor de correo; mientras tanto la campaña queda <b>en cola</b> y registrada en el CRM.') + '</div>' +
      '<div class="grid g-2e"><div><div class="section-title" style="margin-top:0">Mensajes sugeridos</div><div id="tpls"></div>' +
      '<label class="field"><span>Asunto</span><input id="esub"></label><label class="field"><span>Mensaje</span><textarea id="ebody" rows="9"></textarea></label>' +
      '<div style="display:flex;gap:.3rem;flex-wrap:wrap;margin:-.4rem 0 .8rem">' + ['{{nombre}}', '{{cupon}}', '{{producto}}', '{{envio}}', '{{ciudad}}'].map(function (t) { return '<button class="tag" data-ins="' + t + '">' + t + '</button>'; }).join('') + '<button class="tag gold" id="regen" style="margin-left:auto">↻ Otra sugerencia</button></div>' +
      '<div class="row"><label class="field"><span>Cupón incluido</span><select id="ecp"><option value="">Sin cupón</option>' + coupons.map(function (c) { return '<option>' + esc(c.code) + '</option>'; }).join('') + '</select></label><label class="field"><span>Texto del botón</span><input id="ecta"></label></div></div>' +
      '<div><div class="section-title" style="margin-top:0">Vista previa <span class="tag" id="pvWho"></span></div><div id="eprev"></div></div></div></div>' +
      '<div class="sheet-foot"><button class="btn btn-ghost" data-x>Cancelar</button><button class="btn btn-ghost" id="etest">Enviarme prueba</button><button class="btn btn-gold" id="esend">' + A.icon('mail') + ' Enviar a ' + withConsent.length + '</button></div>');
    function drawT() { $('#tpls', s).innerHTML = tpls.map(function (t, i) { return '<div class="tpl ' + (t === cur ? 'on' : '') + '" data-ti="' + i + '"><b>' + esc(t.name) + '</b>' + (t.score ? ' <span class="tag gold">recomendado</span>' : '') + '<br><small class="muted">' + esc(t.why) + '</small></div>'; }).join(''); }
    function load() { var v = cur.v[vi % cur.v.length]; $('#esub', s).value = v[0]; $('#ebody', s).value = v[1]; $('#ecta', s).value = cur.cta; $('#ecp', s).value = cur.coupon || ''; prev(); }
    function prev() { var c = withConsent[0] || recipients[0]; $('#pvWho', s).textContent = c ? 'como la verá ' + c.name.split(' ')[0] : ''; $('#eprev', s).innerHTML = emailPreview($('#esub', s).value, $('#ebody', s).value, $('#ecta', s).value, c, $('#ecp', s).value); }
    drawT(); load();
    $('#tpls', s).onclick = function (e) { var t = e.target.closest('[data-ti]'); if (!t) return; cur = tpls[+t.dataset.ti]; vi = 0; drawT(); load(); };
    $('#regen', s).onclick = function () { vi++; load(); };
    ['#esub', '#ebody', '#ecta', '#ecp'].forEach(function (k) { $(k, s).oninput = prev; $(k, s).onchange = prev; });
    var lastFocus = $('#ebody', s); $('#esub', s).onfocus = function () { lastFocus = this; }; $('#ebody', s).onfocus = function () { lastFocus = this; };
    $$('[data-ins]', s).forEach(function (b) { b.onclick = function () { var el = lastFocus, p = el.selectionStart || el.value.length; el.value = el.value.slice(0, p) + b.dataset.ins + el.value.slice(p); prev(); el.focus(); }; });
    $('#etest', s).onclick = function () { var to = D().settings.email; A.toast('Prueba preparada para ' + esc(to) + (D().settings.emailEndpoint ? '' : ' (pendiente de proveedor)')); };
    $('#esend', s).onclick = function () {
      if (!withConsent.length) return A.toast('No hay destinatarios con consentimiento', 'error');
      var camp = { id: db.uid('cmp'), date: new Date().toISOString(), subject: $('#esub', s).value, body: $('#ebody', s).value, cta: $('#ecta', s).value, coupon: $('#ecp', s).value, segment: label, template: cur.name, recipients: withConsent.map(function (c) { return c.id; }), count: withConsent.length, status: D().settings.emailEndpoint ? 'Enviando' : 'En cola · pendiente de proveedor' };
      D().campaigns.unshift(camp);
      withConsent.forEach(function (c) { c.events.push({ type: 'email', date: camp.date, data: { subject: merge(camp.subject, c, camp.coupon) } }); });
      db.commit('crm', 'campaña', 'Campaña “' + camp.subject.replace(/{{\w+}}/g, '…') + '” para ' + camp.count + ' clientes', null);
      if (D().settings.emailEndpoint) {
        fetch(D().settings.emailEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ campaign: camp, recipients: withConsent.map(function (c) { return { email: c.email, name: c.name, subject: merge(camp.subject, c, camp.coupon), body: merge(camp.body, c, camp.coupon) }; }) }) })
          .then(function () { camp.status = 'Enviada'; db.save(); A.toast('Campaña enviada ☀'); }).catch(function () { camp.status = 'Error de envío'; db.save(); A.toast('Error al enviar. Revisa el proveedor.', 'error'); });
      } else A.toast('Campaña registrada para ' + camp.count + ' clientes ☀');
      selected = {}; A.closeSheet(); A.rerender();
    };
  }
  function campaignHistory() {
    var cs = D().campaigns;
    A.sheet(A.sheetHead('Historial de campañas', 'CRM') + '<div class="sheet-body">' + (cs.length ? '<table><thead><tr><th>Fecha</th><th>Asunto</th><th>Segmento</th><th>Destinatarios</th><th>Estado</th></tr></thead><tbody>' + cs.map(function (c) { return '<tr><td>' + A.date(c.date, true) + '</td><td>' + esc(c.subject) + '<br><small class="muted">' + esc(c.template || '') + (c.coupon ? ' · ' + esc(c.coupon) : '') + '</small></td><td>' + esc(c.segment) + '</td><td>' + c.count + '</td><td><span class="tag ' + (c.status === 'Enviada' ? 'ok' : 'warn') + '">' + esc(c.status) + '</span></td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty">' + art.sun + '<p>Aún no has enviado campañas</p></div>') + '</div>');
  }

  /* =================================================================== */
  /* CUPONES                                                             */
  /* =================================================================== */
  var TYPE_LBL = { percent: '% de descuento', fixed: 'Valor fijo', shipping: 'Envío gratis' };
  A.register('cupones', {
    label: 'Cupones', icon: 'coupon', title: 'Cupones',
    render: function (v) {
      var cps = D().coupons, pop = D().content.popup, signups = D().customers.filter(function (c) { return c.source === 'Pop-up bienvenida'; }).length;
      v.innerHTML = '<div class="grid g-2 anim-in"><div class="box"><h3>Cupones <button class="btn btn-gold btn-sm" id="cnew" style="margin-left:auto">' + A.icon('plus') + ' Nuevo cupón</button></h3><div class="table-wrap"><table><thead><tr><th>Código</th><th>Beneficio</th><th>Condiciones</th><th>Usos</th><th>Vigencia</th><th>Activo</th><th></th></tr></thead><tbody>' +
        cps.map(function (c, i) {
          return '<tr class="click" data-ci="' + i + '"><td><b class="mono" style="font-size:.85rem;letter-spacing:.12em">' + esc(c.code) + '</b>' + (c.welcome ? '<br><span class="tag gold">Pop-up 1ª visita</span>' : '') + '</td><td>' + (c.type === 'percent' ? c.value + ' %' : c.type === 'fixed' ? money(c.value) : 'Envío gratis') + '</td><td><small>' + (c.minAmount ? 'Mín. ' + money(c.minAmount) : 'Sin mínimo') + (c.onePerCustomer ? '<br>1 por cliente' : '') + '</small></td><td>' + (c.uses || 0) + (c.maxUses ? ' / ' + c.maxUses : '') + '</td><td><small>' + (c.startsAt || c.endsAt ? (c.startsAt || '…') + ' → ' + (c.endsAt || '…') : 'Siempre') + '</small></td>' +
            '<td><label class="switch" onclick="event.stopPropagation()"><input type="checkbox" data-ctog="' + i + '" ' + (c.active ? 'checked' : '') + '><i></i></label></td><td><button class="icon" data-cdel="' + i + '">' + A.icon('trash') + '</button></td></tr>';
        }).join('') + '</tbody></table></div></div>' +
        '<div class="box"><h3>Pop-up de primera visita</h3><p class="muted" style="margin-top:0">Aparece la primera vez que alguien entra a la web, pide nombre y correo (se guardan en el CRM) y entrega el cupón.</p>' +
        '<label class="switch" style="margin-bottom:1rem"><input type="checkbox" id="pen" ' + (pop.enabled ? 'checked' : '') + '><i></i>Pop-up activo</label>' +
        '<label class="field"><span>Título</span><input id="ptit" value="' + esc(pop.title) + '"></label><label class="field"><span>Texto</span><textarea id="ptxt" rows="3">' + esc(pop.text) + '</textarea></label>' +
        '<div class="row"><label class="field"><span>Cupón que entrega</span><select id="pcp">' + cps.map(function (c) { return '<option ' + (c.code === pop.couponCode ? 'selected' : '') + '>' + esc(c.code) + '</option>'; }).join('') + '</select></label><label class="field"><span>Aparece a los (seg.)</span><input id="pdel" type="number" min="0" value="' + (pop.delay || 4) + '"></label></div>' +
        '<button class="btn btn-gold" id="psv">Guardar pop-up</button><div class="kpi" style="margin-top:1.4rem"><div class="lbl mono">Registros por el pop-up</div><div class="val">' + signups + '</div></div>' +
        '<p class="muted" style="font-size:.75rem">Para volver a verlo en tu navegador, borra la clave <code>tc_welcome_seen</code> del almacenamiento local o abre la web en modo incógnito.</p></div></div>';
      $('#cnew').onclick = function () { editCoupon(-1); };
      v.querySelector('tbody').onclick = function (e) {
        var t = e.target.closest('[data-ctog]'); if (t) { var before = A.clone(D().coupons); var c = cps[+t.dataset.ctog]; c.active = t.checked; A.commitModule('coupons', before, (c.active ? 'Activó' : 'Desactivó') + ' el cupón ' + c.code); A.toast('Cupón ' + c.code + (c.active ? ' activo' : ' pausado')); return; }
        var d = e.target.closest('[data-cdel]'); if (d) { e.stopPropagation(); var cc = cps[+d.dataset.cdel]; if (A.confirm('¿Eliminar el cupón ' + cc.code + '?')) { var b2 = A.clone(D().coupons); cps.splice(+d.dataset.cdel, 1); A.commitModule('coupons', b2, 'Eliminó el cupón ' + cc.code, 'eliminar'); A.rerender(); } return; }
        var r = e.target.closest('[data-ci]'); if (r) editCoupon(+r.dataset.ci);
      };
      $('#psv').onclick = function () {
        var before = A.clone(D().content);
        Object.assign(D().content.popup, { enabled: $('#pen').checked, title: $('#ptit').value, text: $('#ptxt').value, couponCode: $('#pcp').value, delay: +$('#pdel').value || 0 });
        A.commitModule('content', before, 'Actualizó el pop-up de primera visita'); A.toast('Pop-up guardado ☀');
      };
    }
  });
  function editCoupon(i) {
    var c = i > -1 ? A.clone(D().coupons[i]) : { id: db.uid('cp'), code: '', type: 'percent', value: 10, minAmount: 0, maxUses: 0, uses: 0, startsAt: '', endsAt: '', active: true, welcome: false, onePerCustomer: false, note: '' };
    var s = A.sheet(A.sheetHead(i > -1 ? c.code : 'Nuevo cupón', 'Cupones') + '<div class="sheet-body">' +
      '<div class="row"><label class="field"><span>Código</span><div style="display:flex;gap:.4rem"><input name="code" value="' + esc(c.code) + '" style="text-transform:uppercase;font-family:var(--mono);letter-spacing:.12em"><button class="btn btn-ghost btn-sm" id="gen" type="button">Generar</button></div></label></div>' +
      '<div class="row"><label class="field"><span>Tipo</span><select name="type">' + Object.keys(TYPE_LBL).map(function (k) { return '<option value="' + k + '" ' + (c.type === k ? 'selected' : '') + '>' + TYPE_LBL[k] + '</option>'; }).join('') + '</select></label><label class="field"><span>Valor</span><input name="value" type="number" min="0" value="' + c.value + '"></label></div>' +
      '<div class="row"><label class="field"><span>Compra mínima (COP)</span><input name="minAmount" type="number" min="0" step="1000" value="' + (c.minAmount || 0) + '"></label><label class="field"><span>Usos máximos (0 = ilimitado)</span><input name="maxUses" type="number" min="0" value="' + (c.maxUses || 0) + '"></label></div>' +
      '<div class="row"><label class="field"><span>Desde</span><input name="startsAt" type="date" value="' + (c.startsAt || '') + '"></label><label class="field"><span>Hasta</span><input name="endsAt" type="date" value="' + (c.endsAt || '') + '"></label></div>' +
      '<label class="field"><span>Nota interna</span><input name="note" value="' + esc(c.note || '') + '"></label>' +
      '<div style="display:grid;gap:.8rem"><label class="switch"><input type="checkbox" name="active" ' + (c.active ? 'checked' : '') + '><i></i>Activo</label><label class="switch"><input type="checkbox" name="onePerCustomer" ' + (c.onePerCustomer ? 'checked' : '') + '><i></i>Un uso por cliente</label><label class="switch"><input type="checkbox" name="welcome" ' + (c.welcome ? 'checked' : '') + '><i></i>Entregarlo en el pop-up de primera visita</label></div></div>' +
      '<div class="sheet-foot"><button class="btn btn-ghost" data-x>Cancelar</button><button class="btn btn-gold" id="csv">Guardar cupón</button></div>', true);
    $('#gen', s).onclick = function () { $('[name="code"]', s).value = 'CANELA' + Math.random().toString(36).slice(2, 6).toUpperCase(); };
    $('#csv', s).onclick = function () {
      var f = function (n) { return $('[name="' + n + '"]', s); };
      c.code = f('code').value.trim().toUpperCase().replace(/\s+/g, ''); if (!c.code) return A.toast('Escribe un código', 'error');
      if (D().coupons.some(function (x, k) { return k !== i && x.code === c.code; })) return A.toast('Ese código ya existe', 'error');
      c.type = f('type').value; c.value = +f('value').value || 0; c.minAmount = +f('minAmount').value || 0; c.maxUses = +f('maxUses').value || 0; c.startsAt = f('startsAt').value; c.endsAt = f('endsAt').value; c.note = f('note').value;
      c.active = f('active').checked; c.onePerCustomer = f('onePerCustomer').checked; c.welcome = f('welcome').checked;
      var before = A.clone(D().coupons);
      if (c.welcome) { D().coupons.forEach(function (x) { x.welcome = false; }); D().content.popup.couponCode = c.code; }
      if (i > -1) D().coupons[i] = c; else D().coupons.unshift(c);
      A.commitModule('coupons', before, (i > -1 ? 'Editó' : 'Creó') + ' el cupón ' + c.code, i > -1 ? 'editar' : 'crear');
      A.toast('Cupón ' + c.code + ' guardado'); A.closeSheet(); A.rerender();
    };
  }

  /* =================================================================== */
  /* DESCUENTOS                                                          */
  /* =================================================================== */
  A.register('descuentos', {
    label: 'Descuentos', icon: 'disc', title: 'Descuentos automáticos',
    render: function (v) {
      var ds = D().discounts;
      v.innerHTML = '<div class="toolbar anim-in"><p class="muted" style="margin:0">Se aplican solos en la tienda y el carrito, sin código. Úsalos por producto, por categoría o por lote (ej. “lleva 2 sérums y ahorra 12 %”).</p><button class="btn btn-gold" id="dnew" style="margin-left:auto">' + A.icon('plus') + ' Nuevo descuento</button></div>' +
        '<div class="grid g-3 anim-in">' + (ds.map(function (d, i) {
          var target = d.scope === 'all' ? 'Toda la tienda' : d.scope === 'category' ? 'Categoría ' + d.category : d.productIds.map(function (id) { var p = db.product(id); return p ? p.name : ''; }).filter(Boolean).join(', ');
          return '<div class="box hov" data-di="' + i + '" style="cursor:pointer"><div style="display:flex;align-items:center;gap:.6rem"><span class="tag ' + (d.active && d.value ? 'ok' : '') + '">' + (d.active && d.value ? 'Activo' : 'Inactivo') + '</span>' + ((d.minQty || 1) > 1 ? '<span class="tag gold">Lote ×' + d.minQty + '</span>' : '') + '<label class="switch" style="margin-left:auto" onclick="event.stopPropagation()"><input type="checkbox" data-dtog="' + i + '" ' + (d.active ? 'checked' : '') + '><i></i></label></div>' +
            '<div class="serif" style="font-size:3rem;line-height:1;margin:.8rem 0 .2rem;color:var(--gold-2)">−' + (d.type === 'percent' ? d.value + '%' : money(d.value)) + '</div><b style="font-size:1.05rem">' + esc(d.name) + '</b><p class="muted" style="font-size:.82rem;margin:.4rem 0 0">' + esc(target || '—') + '</p><p class="muted" style="font-size:.75rem">' + (d.startsAt || d.endsAt ? (d.startsAt || '…') + ' → ' + (d.endsAt || '…') : 'Sin fecha límite') + '</p></div>';
        }).join('') || '<div class="box empty">' + art.sun + '<p>Crea tu primer descuento</p></div>') + '</div>';
      $('#dnew').onclick = function () { editDiscount(-1); };
      v.onclick = function (e) {
        var t = e.target.closest('[data-dtog]'); if (t) { var before = A.clone(ds); ds[+t.dataset.dtog].active = t.checked; A.commitModule('discounts', before, (t.checked ? 'Activó' : 'Desactivó') + ' “' + ds[+t.dataset.dtog].name + '”'); A.rerender(); return; }
        var c = e.target.closest('[data-di]'); if (c) editDiscount(+c.dataset.di);
      };
    }
  });
  function editDiscount(i) {
    var d = i > -1 ? A.clone(D().discounts[i]) : { id: db.uid('d'), name: '', type: 'percent', value: 10, scope: 'products', productIds: [], category: '', minQty: 1, startsAt: '', endsAt: '', active: true };
    var prods = db.products(true), cats = Array.from(new Set(prods.map(function (p) { return p.category; })));
    var s = A.sheet(A.sheetHead(i > -1 ? d.name : 'Nuevo descuento', 'Descuentos') + '<div class="sheet-body"><div class="grid g-2e"><div>' +
      '<label class="field"><span>Nombre (se muestra al cliente)</span><input name="name" value="' + esc(d.name) + '" placeholder="Ej: Semana del sol"></label>' +
      '<div class="row"><label class="field"><span>Tipo</span><select name="type"><option value="percent" ' + (d.type === 'percent' ? 'selected' : '') + '>Porcentaje</option><option value="fixed" ' + (d.type === 'fixed' ? 'selected' : '') + '>Valor fijo por unidad</option></select></label><label class="field"><span>Valor</span><input name="value" type="number" min="0" value="' + d.value + '"></label></div>' +
      '<label class="field"><span>Aplica a</span><select name="scope"><option value="products" ' + (d.scope === 'products' ? 'selected' : '') + '>Productos específicos</option><option value="category" ' + (d.scope === 'category' ? 'selected' : '') + '>Una categoría</option><option value="all" ' + (d.scope === 'all' ? 'selected' : '') + '>Toda la tienda</option></select></label>' +
      '<div id="scP" class="field"><span>Productos</span>' + prods.map(function (p) { return '<label class="tag" style="cursor:pointer"><input type="checkbox" class="checkbox" value="' + p.id + '" ' + (d.productIds.indexOf(p.id) > -1 ? 'checked' : '') + '> ' + esc(p.name) + '</label>'; }).join(' ') + '</div>' +
      '<label id="scC" class="field"><span>Categoría</span><select name="category">' + cats.map(function (c) { return '<option ' + (c === d.category ? 'selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>Unidades mínimas (descuento por lote)</span><input name="minQty" type="number" min="1" value="' + (d.minQty || 1) + '"><small>1 = siempre. 2 o más = se activa al llevar esa cantidad de productos del grupo.</small></label>' +
      '<div class="row"><label class="field"><span>Desde</span><input name="startsAt" type="date" value="' + (d.startsAt || '') + '"></label><label class="field"><span>Hasta</span><input name="endsAt" type="date" value="' + (d.endsAt || '') + '"></label></div>' +
      '<label class="switch"><input type="checkbox" name="active" ' + (d.active ? 'checked' : '') + '><i></i>Activo</label></div>' +
      '<div><div class="section-title" style="margin-top:0">Así quedan los precios</div><div id="dprev"></div></div></div></div>' +
      '<div class="sheet-foot">' + (i > -1 ? '<button class="btn btn-danger" id="ddel" style="margin-right:auto">Eliminar</button>' : '') + '<button class="btn btn-ghost" data-x>Cancelar</button><button class="btn btn-gold" id="dsv">Guardar descuento</button></div>');
    var f = function (n) { return $('[name="' + n + '"]', s); };
    function read() { d.name = f('name').value.trim(); d.type = f('type').value; d.value = +f('value').value || 0; d.scope = f('scope').value; d.category = f('category').value; d.minQty = Math.max(1, +f('minQty').value || 1); d.startsAt = f('startsAt').value; d.endsAt = f('endsAt').value; d.active = f('active').checked; d.productIds = $$('#scP input:checked', s).map(function (x) { return x.value; }); }
    function prev() {
      read();
      $('#scP', s).style.display = d.scope === 'products' ? '' : 'none'; $('#scC', s).style.display = d.scope === 'category' ? '' : 'none';
      var aff = prods.filter(function (p) { return d.scope === 'all' || (d.scope === 'category' && p.category === d.category) || (d.scope === 'products' && d.productIds.indexOf(p.id) > -1); });
      $('#dprev', s).innerHTML = aff.length ? '<table><tbody>' + aff.map(function (p) { var b = db.priceRange(p)[0], n = d.type === 'percent' ? Math.round(b * (1 - d.value / 100)) : Math.max(0, b - d.value); return '<tr><td><div class="cell-prod">' + A.visual(p) + '<b>' + esc(p.name) + '</b></div></td><td><s class="muted">' + money(b) + '</s></td><td style="color:var(--gold-2)">' + money(n) + '</td></tr>'; }).join('') + '</tbody></table>' + (d.minQty > 1 ? '<p class="muted" style="font-size:.8rem">Se aplica cuando el carrito tiene ' + d.minQty + ' o más unidades de estos productos.</p>' : '') : '<p class="muted">Selecciona a qué productos aplica.</p>';
    }
    s.addEventListener('input', prev); s.addEventListener('change', prev); prev();
    if ($('#ddel', s)) $('#ddel', s).onclick = function () { if (!A.confirm('¿Eliminar este descuento?')) return; var before = A.clone(D().discounts); D().discounts.splice(i, 1); A.commitModule('discounts', before, 'Eliminó el descuento “' + d.name + '”', 'eliminar'); A.closeSheet(); A.rerender(); };
    $('#dsv', s).onclick = function () {
      read(); if (!d.name) return A.toast('Ponle un nombre', 'error'); if (d.scope === 'products' && !d.productIds.length) return A.toast('Elige al menos un producto', 'error');
      var before = A.clone(D().discounts); if (i > -1) D().discounts[i] = d; else D().discounts.unshift(d);
      A.commitModule('discounts', before, (i > -1 ? 'Editó' : 'Creó') + ' el descuento “' + d.name + '”', i > -1 ? 'editar' : 'crear');
      A.toast('Descuento guardado'); A.closeSheet(); A.rerender();
    };
  }

  /* =================================================================== */
  /* CONTENIDO                                                           */
  /* =================================================================== */
  var contentTab = 'inicio';
  A.register('contenido', {
    label: 'Contenido', icon: 'content', title: 'Contenido del sitio',
    render: function (v) {
      var C = D().content, S = D().settings;
      v.innerHTML = '<div class="box anim-in"><div class="tabs" id="ctabs">' + [['inicio', 'Inicio'], ['historia', 'Historia del café'], ['bar', 'Sensorial Bar'], ['resenas', 'Reseñas Google'], ['instagram', 'Instagram'], ['ajustes', 'Ajustes']].map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === contentTab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="cbody"></div></div>';
      $('#ctabs').onclick = function (e) { var b = e.target.closest('[data-t]'); if (!b) return; contentTab = b.dataset.t; $$('#ctabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
      function fld(label, key, val, area) { return '<label class="field"><span>' + label + '</span>' + (area ? '<textarea data-k="' + key + '" rows="' + (area === true ? 3 : area) + '">' + esc(val) + '</textarea>' : '<input data-k="' + key + '" value="' + esc(val) + '">') + '</label>'; }
      function saveBtn() { return '<div style="display:flex;gap:.5rem;margin-top:1rem"><button class="btn btn-gold" id="csave">Guardar y publicar</button><a class="btn btn-ghost" href="../index.html" target="_blank">Ver sitio ↗</a></div>'; }
      function draw() {
        var b = $('#cbody');
        if (contentTab === 'inicio') {
          b.innerHTML = '<div class="grid g-2e"><div>' + fld('Etiqueta superior', 'hero.eyebrow', C.hero.eyebrow) + fld('Título (la última palabra va en cursiva dorada; usa coma para partir la línea)', 'hero.title', C.hero.title) + fld('Subtítulo', 'hero.subtitle', C.hero.subtitle, true) + fld('Texto del botón', 'hero.cta', C.hero.cta) + '</div><div>' + fld('Frases de la marquesina (una por línea)', 'marquee', C.marquee.join('\n'), 8) + '<p class="muted" style="font-size:.8rem">Los productos que aparecen en las repisas del inicio se eligen en Productos → “Mostrar en la repisa del inicio”, y su orden con “Orden en tienda”.</p></div></div>' + saveBtn();
        } else if (contentTab === 'historia') {
          b.innerHTML = fld('Título', 'story.title', C.story.title) + fld('Texto', 'story.text', C.story.text, true) + '<div class="section-title">Pasos (sticky al hacer scroll)</div><div class="grid g-3">' + C.story.steps.map(function (st, i) { return '<div class="box">' + fld('Número', 'story.steps.' + i + '.k', st.k) + fld('Título', 'story.steps.' + i + '.t', st.t) + fld('Texto', 'story.steps.' + i + '.d', st.d, true) + '</div>'; }).join('') + '</div><div class="section-title">Cifras animadas</div><div class="grid g-3">' + C.story.stats.map(function (st, i) { return '<div class="box"><div class="row">' + fld('Número', 'story.stats.' + i + '.n', st.n) + fld('Sufijo', 'story.stats.' + i + '.s', st.s) + '</div>' + fld('Descripción', 'story.stats.' + i + '.l', st.l) + '</div>'; }).join('') + '</div>' + saveBtn();
        } else if (contentTab === 'bar') {
          b.innerHTML = '<div class="grid g-2e"><div>' + fld('Título', 'bar.title', C.bar.title) + fld('Texto', 'bar.text', C.bar.text, 5) + '</div><div><p class="muted">Dirección, horario y correo se editan en <b>Ajustes</b>. La foto de fondo es la del Sensorial Bar (assets/img/sensorial-bar.jpg).</p></div></div>' + saveBtn();
        } else if (contentTab === 'resenas') {
          b.innerHTML = '<div class="notice">La conexión automática con Google Reviews necesita la API de Google Places y el ID del negocio (ver PENDIENTES.md). Mientras tanto, registra aquí las reseñas reales y la calificación.</div><div class="row">' + fld('Calificación Google', 'googleRating.rating', C.googleRating.rating) + fld('Número de reseñas', 'googleRating.count', C.googleRating.count) + fld('Enlace a la ficha de Google', 'googleRating.url', C.googleRating.url) + '</div>' +
            '<div class="section-title">Reseñas <button class="btn btn-ghost btn-sm" id="radd" style="margin-left:auto">' + A.icon('plus') + ' Reseña</button></div><div id="rlist">' + C.reviews.map(function (r, i) {
              return '<div class="attr"><div class="row"><label class="field"><span>Autor</span><input data-k="reviews.' + i + '.author" value="' + esc(r.author) + '"></label><label class="field"><span>Estrellas</span><select data-k="reviews.' + i + '.rating">' + [5, 4, 3, 2, 1].map(function (n) { return '<option ' + (+r.rating === n ? 'selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label><label class="field"><span>Fecha</span><input type="date" data-k="reviews.' + i + '.date" value="' + String(r.date).slice(0, 10) + '"></label><label class="field"><span>Fuente</span><input data-k="reviews.' + i + '.source" value="' + esc(r.source) + '"></label></div>' + fld('Texto', 'reviews.' + i + '.text', r.text, 2) + '<div style="display:flex;gap:1rem;align-items:center"><label class="switch"><input type="checkbox" data-k="reviews.' + i + '.visible" ' + (r.visible !== false ? 'checked' : '') + '><i></i>Visible</label><button class="btn btn-danger btn-sm" data-rdel="' + i + '" style="margin-left:auto">Quitar</button></div></div>';
            }).join('') + '</div>' + saveBtn();
          $('#radd').onclick = function () { collect(); C.reviews.unshift({ id: db.uid('r'), author: '', rating: 5, date: new Date().toISOString(), text: '', source: 'Google', visible: true }); draw(); };
          $$('[data-rdel]', b).forEach(function (x) { x.onclick = function () { collect(); C.reviews.splice(+x.dataset.rdel, 1); draw(); }; });
        } else if (contentTab === 'instagram') {
          b.innerHTML = '<div class="notice">Para traer las publicaciones automáticamente se necesita conectar la cuenta de Instagram (Meta Graph API) con un token de acceso (ver PENDIENTES.md). Mientras tanto, sube aquí las publicaciones destacadas: se muestran en la sección “Síguenos”.</div>' +
            '<div class="section-title">Publicaciones <button class="btn btn-ghost btn-sm" id="iadd" style="margin-left:auto">' + A.icon('plus') + ' Publicación</button></div><div class="grid g-3">' + C.instagram.map(function (g, i) {
              return '<div class="box"><label class="photo" style="display:block;cursor:pointer;margin-bottom:.8rem;' + (g.img ? '' : 'background:' + g.tone) + '"><input type="file" accept="image/*" hidden data-iimg="' + i + '">' + (g.img ? '<img src="' + A.src(g.img) + '">' : '<span style="display:grid;place-items:center;height:100%">Subir foto</span>') + '</label>' + fld('Texto', 'instagram.' + i + '.caption', g.caption) + '<div class="row">' + fld('Enlace al post', 'instagram.' + i + '.url', g.url) + fld('Likes', 'instagram.' + i + '.likes', g.likes) + '</div><label class="field"><span>Color de respaldo</span><input type="color" data-k="instagram.' + i + '.tone" value="' + (g.tone || '#c9a27f') + '"></label><button class="btn btn-danger btn-sm" data-idel="' + i + '">Quitar</button></div>';
            }).join('') + '</div>' + saveBtn();
          $('#iadd').onclick = function () { collect(); C.instagram.unshift({ id: db.uid('ig'), caption: 'Nuevo post', tone: '#c9a27f', likes: 0, url: 'https://instagram.com/' + S.instagram }); draw(); };
          $$('[data-idel]', b).forEach(function (x) { x.onclick = function () { collect(); C.instagram.splice(+x.dataset.idel, 1); draw(); }; });
          $$('[data-iimg]', b).forEach(function (inp) { inp.onchange = function () { var i = +inp.dataset.iimg; collect(); A.compress(inp.files[0], 900).then(function (u) { C.instagram[i].img = u; draw(); }); }; });
        } else {
          b.innerHTML = '<div class="grid g-2e"><div><div class="section-title" style="margin-top:0">Contacto</div>' + fld('WhatsApp (con indicativo, sin +)', 's.whatsapp', S.whatsapp) + fld('Mensaje inicial de WhatsApp', 's.whatsappMessage', S.whatsappMessage) + fld('Usuario de Instagram (sin @)', 's.instagram', S.instagram) + fld('Correo', 's.email', S.email) + fld('Dirección', 's.address', S.address) + fld('Horario', 's.hours', S.hours) + fld('Enlace de Google Maps', 's.mapsUrl', S.mapsUrl) + '</div>' +
            '<div><div class="section-title" style="margin-top:0">Envíos</div><div class="row">' + fld('Costo de envío (COP)', 's.shippingFlat', S.shippingFlat) + fld('Envío gratis desde (COP)', 's.freeShippingFrom', S.freeShippingFrom) + '</div>' +
            '<div class="section-title">Integraciones</div>' + fld('Endpoint de IA para Canela (opcional)', 's.aiEndpoint', S.aiEndpoint || '') + fld('Endpoint de envío de correos (opcional)', 's.emailEndpoint', S.emailEndpoint || '') + '<p class="muted" style="font-size:.78rem">Se configuran cuando el backend esté desplegado. Ver PENDIENTES.md.</p>' +
            '<div class="section-title">Correos de pedido</div>' + fld('Correo que recibe los pedidos nuevos', 's.orderNotifyEmail', S.orderNotifyEmail || '') + fld('Datos para transferencia (se incluyen en el correo de quien compra)', 's.transferInfo', S.transferInfo || '', 4) + '<p class="muted" style="font-size:.78rem">Si dejas el correo vacío, los avisos llegan al configurado en el servidor o, si no hay, a “' + esc(S.email) + '”. Guarda los cambios antes de enviar la prueba.</p><button class="btn btn-ghost btn-sm" id="omtest">' + A.icon('mail') + ' Enviarme una prueba</button>' +
            '<div class="section-title">Seguridad</div>' + fld('Clave del panel', 's.adminPin', S.adminPin) + '</div></div>' + saveBtn();
        }
        var sv = $('#csave'); if (sv) sv.onclick = save;
        var ot = $('#omtest'); if (ot) ot.onclick = function () {
          ot.disabled = true;
          fetch('/api/admin/email/test', { method: 'POST', credentials: 'include' })
            .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); A.toast('Prueba enviada a ' + esc(j.to) + ' ☀'); }); })
            .catch(function (e) { A.toast('No se envió: ' + esc(e.message), 'error'); })
            .then(function () { ot.disabled = false; });
        };
      }
      function setPath(obj, path, val) { var ks = path.split('.'), o = obj; for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]]; var last = ks[ks.length - 1]; var old = o[last]; o[last] = typeof old === 'number' ? (+val || 0) : val; }
      function collect() {
        $$('#cbody [data-k]').forEach(function (el) {
          var k = el.dataset.k, val = el.type === 'checkbox' ? el.checked : el.value;
          if (k === 'marquee') { C.marquee = val.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); return; }
          if (/^reviews\.\d+\.rating$/.test(k)) val = +val;
          if (/^reviews\.\d+\.date$/.test(k)) val = new Date(val + 'T12:00').toISOString();
          if (k.indexOf('s.') === 0) { var sk = k.slice(2); S[sk] = (typeof S[sk] === 'number') ? (+val || 0) : val; return; }
          setPath(C, k, val);
        });
      }
      var beforeC = A.clone(C), beforeS = A.clone(S);
      function save() {
        collect();
        if (contentTab === 'ajustes') { A.commitModule('settings', beforeS, 'Actualizó los ajustes del sitio'); beforeS = A.clone(S); }
        else { var names = { inicio: 'el inicio', historia: 'la historia del café', bar: 'el Sensorial Bar', resenas: 'las reseñas', instagram: 'las publicaciones de Instagram' }; A.commitModule('content', beforeC, 'Editó ' + names[contentTab]); beforeC = A.clone(C); }
        A.toast('☀ Publicado · v' + db.version()); $('#ver').textContent = 'v' + db.version();
      }
      draw();
    }
  });

  /* =================================================================== */
  /* VERSIONES                                                           */
  /* =================================================================== */
  var verFilter = 'todos', verTab = 'historial';
  var MOD_LBL = { settings: 'Ajustes', content: 'Contenido', productos: 'Productos', contenido: 'Contenido', coupons: 'Cupones', discounts: 'Descuentos', crm: 'CRM', customers: 'CRM', pedidos: 'Pedidos', sistema: 'Sistema', attributeLibrary: 'Variaciones' };
  A.register('versiones', {
    label: 'Versiones', icon: 'ver', title: 'Versiones y respaldos',
    render: function (v) {
      var vs = D().versions;
      v.innerHTML = '<div class="grid g-kpi anim-in" style="margin-bottom:18px"><div class="box kpi"><div class="lbl mono">Versión publicada</div><div class="val">v' + db.version() + '</div></div><div class="box kpi"><div class="lbl mono">Cambios registrados</div><div class="val">' + (D().meta.versionCounter || 0) + '</div></div><div class="box kpi"><div class="lbl mono">Último cambio</div><div class="val" style="font-size:1.4rem">' + (vs[0] ? A.ago(vs[0].date) : '—') + '</div></div></div>' +
        '<div class="box anim-in"><div class="tabs" id="vtabs"><button data-t="historial" class="' + (verTab === 'historial' ? 'on' : '') + '">Historial de cambios</button><button data-t="datos" class="' + (verTab === 'datos' ? 'on' : '') + '">Respaldos y datos</button></div><div id="vbody"></div></div>';
      $('#vtabs').onclick = function (e) { var b = e.target.closest('[data-t]'); if (!b) return; verTab = b.dataset.t; $$('#vtabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
      function draw() {
        var b = $('#vbody');
        if (verTab === 'historial') {
          var mods = Array.from(new Set(vs.map(function (x) { return x.module; })));
          var list = vs.filter(function (x) { return verFilter === 'todos' || x.module === verFilter; });
          b.innerHTML = '<div class="toolbar"><div class="seg" id="vf"><button data-f="todos" class="' + (verFilter === 'todos' ? 'on' : '') + '">Todos</button>' + mods.map(function (m) { return '<button data-f="' + m + '" class="' + (verFilter === m ? 'on' : '') + '">' + (MOD_LBL[m] || m) + '</button>'; }).join('') + '</div></div>' +
            (list.length ? '<div class="timeline">' + list.map(function (x) {
              return '<div class="tl"><div class="when">' + A.date(x.date, true) + ' · ' + esc(x.author) + '</div><b>v' + x.version + '</b> <span class="tag">' + esc(MOD_LBL[x.module] || x.module) + '</span> <span class="tag">' + esc(x.action) + '</span><div>' + esc(x.summary) + '</div>' + (x.snapshot ? '<div class="acts"><button class="btn btn-ghost btn-sm" data-restore="' + x.id + '">↺ Restaurar estado anterior a este cambio</button></div>' : '') + '</div>';
            }).join('') + '</div>' : '<div class="empty">' + art.sun + '<p>Cada cambio que hagas en el panel queda registrado aquí, con su número de versión y la opción de volver atrás.</p></div>');
          $('#vf').onclick = function (e) { var x = e.target.closest('[data-f]'); if (!x) return; verFilter = x.dataset.f; draw(); };
          $$('[data-restore]', b).forEach(function (btn) { btn.onclick = function () { restore(btn.dataset.restore); }; });
        } else {
          b.innerHTML = '<div class="grid g-2e"><div class="box"><h3>Respaldo completo</h3><p class="muted">Descarga todo (productos, fotos, clientes, pedidos, cupones, contenido y versiones) en un archivo JSON. Úsalo como copia de seguridad o para migrar al servidor.</p><button class="btn btn-gold" id="bexp">Descargar respaldo</button> <label class="btn btn-ghost" style="cursor:pointer">Importar respaldo<input type="file" accept="application/json" id="bimp" hidden></label></div>' +
            '<div class="box"><h3>Datos de demostración</h3><p class="muted">' + (D().meta.demo ? 'El panel tiene clientes y pedidos ficticios para mostrar cómo se ve. Bórralos antes de lanzar la tienda.' : 'Los datos de demostración ya fueron eliminados.') + '</p>' + (D().meta.demo ? '<button class="btn btn-danger" id="bdemo">Borrar clientes y pedidos demo</button>' : '') + '<h3 style="margin-top:1.6rem">Restablecer</h3><p class="muted">Vuelve todo al estado inicial de fábrica (se pierde lo que no esté respaldado).</p><button class="btn btn-danger" id="breset">Restablecer todo</button></div></div>';
          $('#bexp').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D(), null, 1)], { type: 'application/json' })); a.download = 'tancanela-respaldo-v' + db.version() + '-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); };
          $('#bimp').onchange = function () { var fr = new FileReader(); fr.onload = function () { try { var data = JSON.parse(fr.result); if (!data.meta || !data.products) throw new Error('Archivo no válido'); if (!A.confirm('¿Reemplazar todos los datos actuales por este respaldo?')) return; if (window.__TC_ADMIN_SYNC) { fetch('/api/admin/import', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) { if (!r.ok) throw new Error('No se pudo importar'); location.reload(); }).catch(function (e) { A.toast('No se pudo importar: ' + e.message, 'error'); }); return; } localStorage.setItem('tc_db_v1', JSON.stringify(data)); location.reload(); } catch (e) { A.toast('No se pudo importar: ' + e.message, 'error'); } }; fr.readAsText(this.files[0]); };
          if ($('#bdemo')) $('#bdemo').onclick = function () { if (A.confirm('¿Borrar los clientes y pedidos de demostración?')) { db.clearDemo(); A.toast('Datos demo eliminados'); A.rerender(); } };
          $('#breset').onclick = function () { if (A.confirm('Esto borra TODOS los cambios. ¿Continuar?') && A.confirm('¿Seguro? Descarga un respaldo antes si lo necesitas.')) { Promise.resolve(db.reset()).then(function () { location.reload(); }); } };
        }
      }
      draw();
    }
  });
  function restore(id) {
    var x = D().versions.find(function (y) { return y.id === id; }); if (!x || !x.snapshot) return;
    if (!A.confirm('¿Restaurar el estado anterior a: “' + x.summary + '”?')) return;
    var snap = x.snapshot;
    if (snap.type === 'product') {
      var cur = db.product(snap.id), before = cur ? A.clone(cur) : null;
      D().products = D().products.filter(function (p) { return p.id !== snap.id; });
      if (snap.data) D().products.push(A.clone(snap.data));
      db.commit('productos', 'restaurar', 'Restauró “' + (snap.data ? snap.data.name : (before && before.name)) + '” a la versión anterior a v' + x.version, { type: 'product', id: snap.id, data: before });
    } else if (snap.type === 'module') {
      var prev = A.clone(D()[snap.key] !== undefined ? D()[snap.key] : D()[snap.key]);
      D()[snap.key] = A.clone(snap.data);
      db.commit(x.module, 'restaurar', 'Restauró ' + (MOD_LBL[snap.key] || snap.key) + ' a la versión anterior a v' + x.version, { type: 'module', key: snap.key, data: prev });
    }
    A.toast('↺ Restaurado · ahora v' + db.version()); A.rerender();
  }
})();
