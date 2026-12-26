(() => {
  const products = [
    { image: 'fotoprotector', slug: 'fotoprotector-mineral', name: 'Fotoprotector mineral', type: 'Protección solar · 55 ml', description: 'Fotoprotector mineral SPF 50+ para tu ritual de día.' },
    { image: 'aurora', slug: 'aurora-boreal', name: 'Aurora Boreal', type: 'Tónico · 30 ml', description: 'Tónico facial iluminador para tu ritual de noche.' },
    { image: 'pomelo', slug: 'pomelo-vitamina-c', name: 'Sérum de vitamina C Pomelo', type: 'Cuidado facial · 50 ml', description: 'Sérum con vitamina C y pomelo, presentado en perlas turquesa.' },
    { image: 'rosas', slug: 'perfume-mist-rosas-brisa-fresca', name: 'Rosas Brisa Fresca', type: 'Perfume Mist · 125 ml', description: 'Una bruma perfumada con aroma a rosas.' },
    { image: 'coral', slug: 'brillo-coral', name: 'Brillo Coral', type: 'Perfume · 50 ml', description: 'Una fragancia en un frasco transparente con remolinos coral.' },
  ];
  const rituals = {
    day: { title: 'Empieza con luz', description: 'Descubre el sérum de vitamina C Pomelo y el fotoprotector mineral SPF 50+.', product: 2, period: 'day' },
    night: { title: 'Baja el ritmo', description: 'Descubre Aurora Boreal, el tónico iluminador para cerrar tu ritual facial.', product: 1, period: 'night' },
    scent: { title: 'Un toque de rosas', description: 'Explora Rosas Brisa Fresca y Brillo Coral en la terraza iluminada.', product: 3, period: 'night' },
  };
  const stage = document.querySelector('.terrace-stage');
  const scene = stage.querySelector('.terrace-scene');
  const card = stage.querySelector('.terrace-card');
  const close = card.querySelector('.terrace-close');
  const buy = card.querySelector('[data-product-buy]');
  const storeLink = document.querySelector('.terrace-footer a');
  const storeUrl = document.getElementById('tienda')
    ? '#tienda'
    : (location.protocol === 'file:' ? '../index.html#tienda' : './legacy-home.html#tienda');
  if (storeLink) storeLink.href = storeUrl;
  const shopNav = document.querySelector('[data-terrace-shop]');
  if (shopNav) shopNav.href = storeUrl;
  const spots = Array.from(stage.querySelectorAll('[data-spot]'));
  const periodButtons = stage.querySelectorAll('[data-time]');
  const ritualButtons = document.querySelectorAll('[data-ritual]');
  const ritualDetail = document.querySelector('.terrace-ritual-detail');
  const ritualImage = document.querySelector('.terrace-ritual-image');
  const hero = stage.closest('.terrace-hero');
  const hotspots = stage.querySelector('.terrace-hotspots');
  const journeys = Object.fromEntries(['day', 'night'].map(period => {
    const panel = stage.querySelector(`[data-journey="${period}"]`);
    const [forward, reverse] = stage.querySelectorAll(`[data-journey-clip="${period}"]`);
    return [period, { panel, forward, reverse }];
  }));
  const next = document.querySelector('[data-terrace-next]');
  const motionAllowed = matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
  const clock = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', hour: 'numeric', hourCycle: 'h23' });
  let manualPeriod = null;
  let scheduledPeriod = null;
  let active = null;
  let highlighted = 2;
  let suppressFocus = false;
  let selectedRitual = rituals.day;
  let purchasable = null;
  let catalogReady = false;
  let currentJourney;
  let video;
  let reverseVideo;
  let activeClip = null;
  let pendingClip = null;
  let restoreTerraceFocus = false;

  const night = new Image(1672, 941);
  night.alt = '';
  night.decoding = 'async';
  night.className = 'terrace-night';
  night.src = './assets/hero-manizales/terraza-nocturna.webp';
  scene.append(night);


  function setPhase(phase) {
    hero.dataset.phase = phase;
    hotspots.inert = phase !== 'terrace';
    if (phase !== 'terrace') dismiss(false);
  }

  function resetJourney() {
    pendingClip = null;
    activeClip = null;
    restoreTerraceFocus = false;
    setPhase('terrace');
    for (const clip of [video, reverseVideo]) {
      clip.pause();
      clip.classList.remove('is-active');
      if (clip.readyState && clip.currentTime > 0) clip.currentTime = 0;
    }
  }

  function enableJourney() {
    const playable = motionAllowed.matches && !video.error;
    hero.classList.toggle('has-video', playable);
    next.href = `#${playable ? hero.id : currentJourney.panel.querySelector('article').id}`;
    if (!playable) {
      resetJourney();
      return;
    }
    if (!video.hasAttribute('src')) {
      video.preload = 'auto';
      video.src = video.dataset.src;
    }
    if (!hero.dataset.phase) setPhase('terrace');
  }

  function prepareReverse() {
    if (!reverseVideo.hasAttribute('src')) {
      reverseVideo.preload = 'auto';
      reverseVideo.src = reverseVideo.dataset.src;
    }
  }

  function failPlayback(clip) {
    if (pendingClip !== clip && activeClip !== clip) return;
    resetJourney();
    if (clip === video) setPhase('product');
  }

  function playJourney(clip) {
    if (pendingClip || activeClip === clip) return;
    const previous = activeClip;
    const start = previous ? Math.max(0, previous.duration - previous.currentTime) : 0;
    pendingClip = clip;
    if (hero.dataset.phase === 'terrace') setPhase('loading');
    previous?.pause();
    if (clip === reverseVideo) prepareReverse();
    if (clip.currentTime !== start) clip.currentTime = start;
    window.scrollTo({ top: window.scrollY + hero.getBoundingClientRect().top, behavior: 'instant' });
    clip.play().catch(() => failPlayback(clip));
  }

  for (const clip of stage.querySelectorAll('[data-journey-clip]')) {
    clip.addEventListener('playing', () => {
      if (pendingClip !== clip) return;
      activeClip?.classList.remove('is-active');
      activeClip = clip;
      pendingClip = null;
      clip.classList.add('is-active');
      setPhase('playing');
    });
    clip.addEventListener('ended', () => {
      if (activeClip !== clip || pendingClip) return;
      const restoreFocus = clip === reverseVideo && restoreTerraceFocus;
      restoreTerraceFocus = false;
      activeClip = null;
      clip.classList.remove('is-active');
      setPhase(clip === video ? 'product' : 'terrace');
      if (clip === video) prepareReverse();
      if (restoreFocus) next.focus({ preventScroll: true });
    });
    clip.addEventListener('error', () => {
      if (clip === video) enableJourney();
      if (clip === reverseVideo) failPlayback(clip);
    });
  }
  motionAllowed.addEventListener('change', enableJourney);

  function useJourneyGesture(direction) {
    if (!hero.classList.contains('has-video') || document.body.classList.contains('lock') ||
        Math.abs(hero.getBoundingClientRect().top) > 8) return false;
    const phase = hero.dataset.phase;
    if (pendingClip) return true;
    if (phase === 'playing') {
      playJourney(direction > 0 ? video : reverseVideo);
      return true;
    }
    if (direction > 0 && phase === 'terrace') {
      playJourney(video);
      return true;
    }
    if (direction < 0 && phase === 'product') {
      playJourney(reverseVideo);
      return true;
    }
    return false;
  }

  window.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.cancelable || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (useJourneyGesture(event.deltaY)) event.preventDefault();
  }, { passive: false });
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.target.closest?.('input, textarea, select, button, a, [contenteditable]')) return;
    if (['ArrowDown', 'PageDown', 'ArrowUp', 'PageUp', ' '].includes(event.key)) {
      const direction = event.key.endsWith('Up') || event.shiftKey ? -1 : 1;
      if (useJourneyGesture(direction)) event.preventDefault();
    }
  });

  next.addEventListener('click', event => {
    if (!hero.classList.contains('has-video')) return;
    event.preventDefault();
    playJourney(video);
  });
  for (const { panel, reverse } of Object.values(journeys)) {
    const back = panel.querySelector('.terrace-journey-back');
    back.addEventListener('click', () => {
      restoreTerraceFocus = document.activeElement === back;
      playJourney(reverse);
    });
  }

  function updatePeriod() {
    const hour = Number(clock.format(new Date()));
    const currentSchedule = hour >= 18 || hour < 6 ? 'night' : 'day';
    if (scheduledPeriod !== null && scheduledPeriod !== currentSchedule) manualPeriod = null;
    scheduledPeriod = currentSchedule;
    const period = manualPeriod ?? scheduledPeriod;
    stage.dataset.period = period;
    if (currentJourney !== journeys[period]) {
      if (currentJourney) {
        resetJourney();
        currentJourney.panel.hidden = true;
      }
      currentJourney = journeys[period];
      video = currentJourney.forward;
      reverseVideo = currentJourney.reverse;
      currentJourney.panel.hidden = false;
      next.firstElementChild.textContent = period === 'night' ? 'Descubre el ritual de noche' : 'Descubre la bruma';
      enableJourney();
    }
    for (const button of periodButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.time === period));
    }
  }

  function formatName(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function positionCard() {
    if (card.hidden || active === null) return;
    const bounds = stage.getBoundingClientRect();
    const anchor = spots[active].getBoundingClientRect();
    const reference = spots[0].getBoundingClientRect().top - bounds.top;
    const margin = 12;
    const width = card.offsetWidth;
    const center = anchor.left + anchor.width / 2 - bounds.left;
    const left = Math.max(margin, Math.min(center - width / 2, bounds.width - width - margin));
    const preferredTop = Math.max(hero.classList.contains('has-video') ? 66 : margin, reference - 244);
    const lastTop = Math.max(margin, bounds.height - card.offsetHeight - margin);
    const top = Math.min(preferredTop, lastTop);
    card.style.setProperty('--card-left', `${left}px`);
    card.style.setProperty('--card-top', `${top}px`);
  }

  new ResizeObserver(positionCard).observe(hotspots);

  function renderCard() {
    if (active === null) return;
    const product = products[active];
    const names = [product.name, ...(active === 3 ? ['Perfume Mist Rosas Brisa Fresca', 'Brisa Fresca'] : [])].map(formatName);
    purchasable = catalogReady ? TC.db.products().find(item =>
      item.slug === product.slug || names.includes(formatName(item.name))
    ) : null;
    card.querySelector('[data-product-type]').textContent = product.type;
    card.querySelector('[data-product-name]').textContent = product.name;
    card.querySelector('[data-product-description]').textContent = purchasable?.description || product.description;
    card.querySelector('[data-product-price]').innerHTML = purchasable ? TC.priceHTML(purchasable) : '';
    const action = purchasable ? 'Comprar' : catalogReady ? 'Consultar por Instagram' : 'Ver tienda';
    buy.firstChild.textContent = action + ' ';
    buy.href = purchasable || !catalogReady ? storeUrl : 'https://www.instagram.com/tan_canela/';
    card.hidden = false;
    positionCard();
  }

  function select(index) {
    if (index === active) return;
    active = index;
    if (index !== null && index !== highlighted) {
      highlighted = index;
      scene.style.setProperty('--light-x', spots[index].style.getPropertyValue('--x'));
      scene.style.setProperty('--light-floor', spots[index].style.getPropertyValue('--bottom'));
    }
    for (const [i, spot] of spots.entries()) {
      spot.setAttribute('aria-expanded', String(i === active));
    }
    card.hidden = index === null;
    renderCard();
  }

  function dismiss(restoreFocus) {
    if (active === null) return;
    const spot = spots[active];
    select(null);
    if (restoreFocus) {
      suppressFocus = true;
      spot.focus({ preventScroll: true });
      suppressFocus = false;
    }
  }

  for (const [index, spot] of spots.entries()) {
    spot.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !card.contains(document.activeElement)) select(index);
    });
    spot.addEventListener('focus', () => {
      if (!suppressFocus && spot.matches(':focus-visible')) select(index);
    });
    spot.addEventListener('click', () => select(index));
    spot.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      select(index);
      buy.focus({ preventScroll: true });
    });
  }
  stage.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !stage.contains(document.activeElement)) dismiss(false);
  });
  stage.addEventListener('focusout', event => {
    if (event.relatedTarget && !stage.contains(event.relatedTarget) && !stage.matches(':hover')) dismiss(false);
  });
  close.addEventListener('click', () => dismiss(true));
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss(card.contains(document.activeElement));
  });

  buy.addEventListener('click', event => {
    if (!purchasable) return;
    event.preventDefault();
    TC.openProduct(purchasable.id);
    document.querySelector('#modalBox button')?.focus();
  });

  for (const button of periodButtons) {
    button.addEventListener('click', () => {
      manualPeriod = button.dataset.time;
      updatePeriod();
    });
  }
  updatePeriod();
  setInterval(updatePeriod, 15000);
  document.addEventListener('visibilitychange', updatePeriod);

  for (const button of ritualButtons) {
    button.addEventListener('click', () => {
      selectedRitual = rituals[button.dataset.ritual];
      for (const option of ritualButtons) option.setAttribute('aria-pressed', String(option === button));
      ritualImage.dataset.ritualImage = button.dataset.ritual;
      ritualDetail.querySelector('h3').textContent = selectedRitual.title;
      ritualDetail.querySelector('p').textContent = selectedRitual.description;
    });
  }
  const ritualLink = document.querySelector('.terrace-ritual-link');
  if (ritualLink) {
    ritualLink.addEventListener('click', () => {
      manualPeriod = selectedRitual.period;
      updatePeriod();
      select(selectedRitual.product);
      spots[selectedRitual.product].focus({ preventScroll: true });
    });
  }

  TC.dbReady.then(() => {
    catalogReady = true;
    const catalog = TC.db.products();
    const mistNames = ['Rosas Brisa Fresca', 'Perfume Mist Rosas Brisa Fresca', 'Brisa Fresca'].map(formatName);
    const journeyProducts = {
      night: catalog.find(item => item.slug === 'hebe-contorno'),
      day: catalog.find(item => item.slug === products[3].slug || mistNames.includes(formatName(item.name))),
    };
    journeys.night.panel.querySelector('[data-journey-buy]').href = storeUrl;
    for (const [period, product] of Object.entries(journeyProducts)) {
      if (!product) continue;
      const { panel } = journeys[period];
      const price = panel.querySelector('[data-journey-price]');
      const action = panel.querySelector('[data-journey-buy]');
      price.innerHTML = TC.priceHTML(product);
      price.hidden = false;
      if (product.description) panel.querySelector('.terrace-journey-description').textContent = product.description;
      action.firstChild.textContent = 'Comprar ';
      action.href = storeUrl;
      action.removeAttribute('target');
      action.addEventListener('click', event => {
        event.preventDefault();
        TC.openProduct(product.id);
        document.querySelector('#modalBox button')?.focus();
      });
    }
    renderCard();
    TC.updateCounts();
  });
})();
