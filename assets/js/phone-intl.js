/* Tan Canela · Celular con prefijo de país (bandera + indicativo) */
(function () {
  'use strict';

  var COUNTRIES = [
    { dial: '57', flag: '🇨🇴', label: 'Colombia' },
    { dial: '1', flag: '🇺🇸', label: 'EE. UU.' },
    { dial: '52', flag: '🇲🇽', label: 'México' },
    { dial: '34', flag: '🇪🇸', label: 'España' },
    { dial: '51', flag: '🇵🇪', label: 'Perú' },
    { dial: '593', flag: '🇪🇨', label: 'Ecuador' },
    { dial: '58', flag: '🇻🇪', label: 'Venezuela' },
    { dial: '54', flag: '🇦🇷', label: 'Argentina' },
    { dial: '56', flag: '🇨🇱', label: 'Chile' },
    { dial: '507', flag: '🇵🇦', label: 'Panamá' },
    { dial: '506', flag: '🇨🇷', label: 'Costa Rica' }
  ];

  function digits(s) {
    return String(s || '').replace(/\D/g, '');
  }

  function optionsHtml(selectedDial) {
    return COUNTRIES.map(function (c) {
      var sel = c.dial === selectedDial ? ' selected' : '';
      return '<option value="' + c.dial + '"' + sel + '>' + c.flag + ' +' + c.dial + '</option>';
    }).join('');
  }

  function parseFull(raw) {
    var all = digits(raw);
    if (!all) return { dial: '57', national: '' };
    var sorted = COUNTRIES.slice().sort(function (a, b) {
      return b.dial.length - a.dial.length;
    });
    var i;
    for (i = 0; i < sorted.length; i++) {
      var d = sorted[i].dial;
      if (all.indexOf(d) === 0 && all.length > d.length + 5) {
        return { dial: d, national: all.slice(d.length) };
      }
    }
    if (all.length === 10 && all.charAt(0) === '3') return { dial: '57', national: all };
    return { dial: '57', national: all };
  }

  function sync(wrap) {
    var cc = wrap.querySelector('.phone-intl__cc');
    var num = wrap.querySelector('.phone-intl__num');
    var hid = wrap.querySelector('input[name="phone"]');
    if (!cc || !num || !hid) return;
    var n = digits(num.value);
    var d = cc.value;
    hid.value = n ? '+' + d + ' ' + n : '';
  }

  function validate(wrap) {
    var num = wrap.querySelector('.phone-intl__num');
    if (!num) return;
    var n = digits(num.value);
    if (n.length && n.length < 7) {
      num.setCustomValidity('Indica un número válido (mínimo 7 dígitos).');
    } else {
      num.setCustomValidity('');
    }
  }

  function upgradeField(field) {
    if (!field || field.querySelector('.phone-intl')) return;
    var old = field.querySelector('input[name="phone"]');
    if (!old || old.type === 'hidden') return;

    var required = old.required;
    var parsed = parseFull(old.value);
    var wrap = document.createElement('div');
    wrap.className = 'phone-intl';
    wrap.innerHTML =
      '<select class="phone-intl__cc" aria-label="Código de país">' +
      optionsHtml(parsed.dial) +
      '</select>' +
      '<input class="phone-intl__num" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="300 123 4567">' +
      '<input type="hidden" name="phone" value="">';
    old.replaceWith(wrap);

    var num = wrap.querySelector('.phone-intl__num');
    if (required) num.required = true;
    num.value = parsed.national;

    function onChange() {
      sync(wrap);
      validate(wrap);
    }
    wrap.querySelector('.phone-intl__cc').addEventListener('change', onChange);
    num.addEventListener('input', onChange);
    onChange();
  }

  function setValue(wrap, raw) {
    if (!wrap) return;
    var p = parseFull(raw);
    var cc = wrap.querySelector('.phone-intl__cc');
    var num = wrap.querySelector('.phone-intl__num');
    if (cc) cc.value = p.dial;
    if (num) num.value = p.national;
    sync(wrap);
    validate(wrap);
  }

  function getDigits(wrap) {
    if (!wrap) return '';
    sync(wrap);
    var cc = wrap.querySelector('.phone-intl__cc');
    var num = wrap.querySelector('.phone-intl__num');
    var d = cc ? cc.value : '57';
    var n = digits(num ? num.value : '');
    return n ? d + n : '';
  }

  function toDisplay(wrap) {
    sync(wrap);
    var hid = wrap.querySelector('input[name="phone"]');
    return hid ? hid.value : '';
  }

  window.TC = window.TC || {};
  window.TC.phoneIntl = {
    init: function (root) {
      var scope = root || document;
      scope.querySelectorAll('.field').forEach(function (field) {
        if (field.querySelector('input[name="phone"]:not([type="hidden"])')) upgradeField(field);
      });
    },
    setValue: setValue,
    getDigits: getDigits,
    toDisplay: toDisplay,
    parse: parseFull,
    waDigits: function (raw) {
      return digits(raw).replace(/^0+/, '');
    }
  };
})();