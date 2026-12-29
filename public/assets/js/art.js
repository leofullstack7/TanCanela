/* =========================================================================
   Tan Canela · Ilustraciones vectoriales (art.js)
   Envases en SVG para la repisa del hero y como respaldo cuando un
   producto todavía no tiene fotografía. Cada producto define en
   product.svg = { type, glass, liquid, cap, accent }.
   ========================================================================= */
(function () {
  'use strict';
  var n = 0;
  function id(p) { n++; return p + n; }

  function label(x, y, w, color, size, rot) {
    var t = rot ? ' transform="rotate(-90 ' + x + ' ' + y + ')"' : '';
    return '<text x="' + x + '" y="' + y + '"' + t + ' text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="' + (size || 11) + '" letter-spacing="0.5" fill="' + (color || '#3a2a20') + '">tancanela</text>';
  }

  function bottle(p) {
    var s = p.svg || { type: 'pump', glass: '#eee', liquid: '#ddd', cap: '#fff' };
    var g = id('g'), sh = id('s'), lq = id('l');
    var defs = '<defs>' +
      '<linearGradient id="' + sh + '" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".18" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".05"/><stop offset=".8" stop-color="#000" stop-opacity=".0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>' +
      '<linearGradient id="' + g + '" x1="0" x2="1"><stop offset="0" stop-color="' + s.glass + '"/><stop offset=".5" stop-color="' + s.glass + '" stop-opacity=".85"/><stop offset="1" stop-color="' + s.glass + '"/></linearGradient>' +
      '<linearGradient id="' + lq + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.liquid + '" stop-opacity=".75"/><stop offset="1" stop-color="' + s.liquid + '"/></linearGradient>' +
      '</defs>';
    var body = '';
    switch (s.type) {
      case 'spray':
        body = '<rect x="38" y="62" width="44" height="128" rx="10" fill="url(#' + g + ')"/>' +
          '<rect x="41" y="74" width="38" height="113" rx="8" fill="url(#' + lq + ')" opacity=".75"/>' +
          '<rect x="49" y="44" width="22" height="20" rx="3" fill="' + s.cap + '"/><rect x="52" y="30" width="16" height="16" rx="3" fill="' + s.cap + '"/><rect x="66" y="34" width="10" height="5" rx="2" fill="' + s.cap + '"/>' +
          '<rect x="38" y="62" width="44" height="128" rx="10" fill="url(#' + sh + ')"/>' + label(60, 130, 0, '#fff7ee', 12, true);
        break;
      case 'beads':
      case 'petals':
        var dots = '';
        for (var i = 0; i < 46; i++) {
          var x = 36 + Math.random() * 48, y = 96 + Math.random() * 88, r = s.type === 'beads' ? 2.2 + Math.random() * 2.4 : 3 + Math.random() * 3.5;
          dots += s.type === 'beads' ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + s.liquid + '" opacity="' + (.6 + Math.random() * .4).toFixed(2) + '"/>' :
            '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + r.toFixed(1) + '" ry="' + (r * .55).toFixed(1) + '" transform="rotate(' + Math.floor(Math.random() * 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="#e79a88" opacity="' + (.5 + Math.random() * .4).toFixed(2) + '"/>';
        }
        body = '<rect x="30" y="84" width="60" height="106" rx="12" fill="url(#' + g + ')" opacity=".9"/>' + dots +
          '<rect x="50" y="68" width="20" height="18" fill="#d8d6d2"/><rect x="44" y="56" width="32" height="14" rx="3" fill="#cfd3d6"/><rect x="54" y="40" width="12" height="18" rx="3" fill="' + s.cap + '"/><rect x="52" y="34" width="22" height="7" rx="3" fill="' + s.cap + '"/>' +
          '<rect x="30" y="84" width="60" height="106" rx="12" fill="url(#' + sh + ')"/>' + label(60, 180, 0, '#6b5a4c', 10);
        break;
      case 'dropper':
        body = '<rect x="32" y="88" width="56" height="102" rx="10" fill="url(#' + g + ')"/>' +
          '<rect x="46" y="70" width="28" height="20" rx="2" fill="#e9e6e0"/><path d="M50 70 Q50 40 60 40 Q70 40 70 70Z" fill="' + s.cap + '"/>' +
          '<rect x="32" y="88" width="56" height="102" rx="10" fill="url(#' + sh + ')"/>' +
          '<rect x="38" y="130" width="44" height="34" fill="none"/>' + label(60, 150, 0, '#f3ead9', 12) +
          '<text x="60" y="163" text-anchor="middle" font-family="Source Code Pro, monospace" font-size="5" fill="#f3ead9" opacity=".8">AURORA BOREAL</text>';
        break;
      case 'tube':
        body = '<path d="M34 72 L86 72 L82 176 Q60 184 38 176Z" fill="' + s.glass + '"/>' +
          '<rect x="34" y="64" width="52" height="10" rx="2" fill="#e4e0d8"/>' +
          '<path d="M50 176 L70 176 L68 196 L52 196Z" fill="' + s.cap + '"/><ellipse cx="60" cy="197" rx="8" ry="3" fill="#d9dce0"/>' +
          '<path d="M34 72 L86 72 L82 176 Q60 184 38 176Z" fill="url(#' + sh + ')"/>' + label(60, 125, 0, '#3a2a20', 12, true) +
          '<line x1="44" y1="84" x2="44" y2="166" stroke="#c9b9a3" stroke-width=".6"/>';
        break;
      case 'airless':
        var h = s.big ? 120 : 100, top = 190 - h;
        body = '<rect x="34" y="' + top + '" width="52" height="' + h + '" rx="8" fill="url(#' + g + ')"/>' +
          '<rect x="34" y="' + (top - 26) + '" width="52" height="28" rx="6" fill="' + s.cap + '" stroke="#e8e2d8"/>' +
          '<rect x="34" y="' + top + '" width="52" height="' + h + '" rx="8" fill="url(#' + sh + ')"/>' +
          '<line x1="34" y1="' + (top + 2) + '" x2="86" y2="' + (top + 2) + '" stroke="#ddd5c8"/>' +
          label(60, top + h / 2, 0, '#2f2520', 12) +
          '<rect x="44" y="' + (top + h / 2 + 8) + '" width="32" height="2" rx="1" fill="' + (s.accent || '#c9a56a') + '"/>';
        break;
      case 'jar':
        body = '<rect x="26" y="120" width="68" height="70" rx="12" fill="url(#' + g + ')"/>' +
          '<rect x="24" y="104" width="72" height="20" rx="6" fill="' + s.cap + '"/>' +
          '<rect x="26" y="120" width="68" height="70" rx="12" fill="url(#' + sh + ')"/>' + label(60, 160, 0, '#fff2e4', 12) +
          '<text x="60" y="174" text-anchor="middle" font-family="Source Code Pro, monospace" font-size="5" fill="#fff2e4" opacity=".85">BAJO EL SOL</text>';
        break;
      case 'box':
        body = '<path d="M14 110 L106 110 L106 190 L14 190Z" fill="' + s.glass + '"/>' +
          '<path d="M14 110 L28 70 L120 70 L106 110Z" fill="#f1e2d6"/>' +
          '<path d="M30 84 q10 -14 22 -4 q-8 12 -22 4z M44 96 q14 -10 22 2 q-12 8 -22 -2z" fill="' + s.liquid + '" opacity=".9"/>' +
          '<circle cx="62" cy="80" r="3" fill="#7a3f2a"/><circle cx="70" cy="86" r="2.6" fill="#7a3f2a"/>' +
          '<text x="60" y="146" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="14" fill="#4a3a30">Glow &amp; Coffee</text>' +
          label(60, 166, 0, '#7a6a5c', 9);
        break;
      default:
        body = '<rect x="36" y="70" width="48" height="120" rx="10" fill="url(#' + g + ')"/><rect x="48" y="50" width="24" height="22" fill="' + s.cap + '"/>' + label(60, 135);
    }
    return '<svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="tc-bottle" aria-hidden="true">' + defs + body + '</svg>';
  }

  /* Imagen principal: foto si existe, si no la ilustración. */
  function productVisual(p, cls) {
    if (p.images && p.images.length) {
      var src = p.images[0], alt = ((p.page || {}).alts || {})[src] || p.name;
      var set = /^\/assets\/productos\/.+\.webp$/.test(src) ? ' srcset="' + src.replace(/\.webp$/, '-600.webp') + ' 600w, ' + src + ' 1086w" sizes="(max-width: 700px) 90vw, 360px"' : '';
      return '<img class="' + (cls || '') + '" src="' + src + '"' + set + ' alt="' + String(alt).replace(/"/g, '&quot;') + '" loading="lazy" decoding="async">';
    }
    return '<div class="tc-svgwrap ' + (cls || '') + '">' + bottle(p) + '</div>';
  }

  var sun = '<svg viewBox="0 0 120 70" class="tc-sun" aria-hidden="true"><g stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none">' +
    (function () { var s = ''; for (var i = 0; i <= 16; i++) { var a = Math.PI + (Math.PI * i / 16), r1 = 22, r2 = (i % 2 ? 34 : 40); s += '<line x1="' + (60 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (60 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (60 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (60 + Math.sin(a) * r2).toFixed(1) + '"/>'; } return s; })() +
    '<path d="M42 60 A18 18 0 0 1 78 60"/></g></svg>';

  window.TC = window.TC || {};
  window.TC.art = { bottle: bottle, productVisual: productVisual, sun: sun };
})();
