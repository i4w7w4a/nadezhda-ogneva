(() => {
  const hero = document.querySelector('.hero');
  const controls = hero.querySelector('.slide-controls');
  const photos = hero.querySelector('.photographs');
  const slides = [...photos.querySelectorAll('.slide')];
  const names = ['Массаж лица', 'Скульптурный массаж гуаша', 'Подготовка маски'];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const viewer = document.querySelector('.viewer');
  const status = controls.querySelector('.slide-status');
  const cycleMs = 2700;
  const seriesCycleMs = 4200;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;

  // Each gallery has its own clock. Restart from a full interval after an interaction.
  function playback(area, nav, delay, subject, advance, threshold = 0) {
    const toggle = nav.querySelector('.autoplay');
    const live = nav.querySelector('[aria-live]');
    let playing = !reducedMotion.matches;
    let visible = !('IntersectionObserver' in window);
    let touching = false;
    let timer;

    function schedule() {
      clearTimeout(timer);
      if (!playing || document.hidden || !visible || touching || viewer.open) return;
      timer = setTimeout(advance, delay);
    }
    function play(value) {
      playing = value;
      toggle.classList.toggle('paused', !value);
      toggle.setAttribute('aria-label', (value ? 'Приостановить' : 'Включить') + ' смену ' + subject);
      live.setAttribute('aria-live', value ? 'off' : 'polite');
      schedule();
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
        schedule();
      }, {threshold}).observe(area);
    }
    function onTouch(event) {
      touching = event.touches.length > 0;
      schedule();
    }
    for (const name of ['touchstart', 'touchend', 'touchcancel']) {
      area.addEventListener(name, onTouch, {passive:true});
    }
    toggle.addEventListener('click', () => play(!playing));
    document.addEventListener('visibilitychange', schedule);
    viewer.addEventListener('close', schedule);
    reducedMotion.addEventListener('change', event => play(!event.matches));
    nav.hidden = false;
    play(playing);
    return schedule;
  }

  const schedule = playback(hero, controls, cycleMs, 'фотографий', () => changePhoto(1, true));

  function changePhoto(step, automatic = false) {
    const next = (index + step + slides.length) % slides.length;
    const image = slides[next].querySelector('img');
    if (automatic && !image.naturalWidth) return schedule();
    photos.classList.toggle('manual', !automatic);
    slides[index].classList.remove('active');
    index = next;
    slides[index].classList.add('active');
    controls.querySelector('.current').textContent = String(index + 1).padStart(2, '0');
    controls.style.setProperty('--number', index);
    status.textContent = (index + 1) + ' из ' + slides.length + '. ' + names[index];
    schedule();
  }
  controls.querySelector('.prev').addEventListener('click', () => changePhoto(-1));
  controls.querySelector('.next').addEventListener('click', () => changePhoto(1));
  controls.addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      changePhoto(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let origin = null;
  hero.addEventListener('touchstart', event => {
    origin = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  hero.addEventListener('touchend', event => {
    if (origin && !event.touches.length) {
      const dx = event.changedTouches[0].clientX - origin.clientX;
      const dy = event.changedTouches[0].clientY - origin.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) changePhoto(dx > 0 ? -1 : 1);
    }
    origin = null;
  }, {passive:true});
  hero.addEventListener('touchcancel', () => {origin = null}, {passive:true});

  // Start the comparison timer only when the portraits come into view.
  const results = document.querySelector('#results');
  const album = results.querySelector('.results-album');
  const pairs = [...album.querySelectorAll('.photo-pair')];
  const seriesNav = results.querySelector('.results-nav');
  const expand = results.querySelector('.expand-series');
  let series = 0;

  const scheduleSeries = playback(album, seriesNav, seriesCycleMs, 'серий',
    () => selectSeries(series + 1, true), .35);

  function selectSeries(i, automatic = false) {
    const next = (i + pairs.length) % pairs.length;
    const active = pairs[next];
    if (automatic && (!active.querySelector('img').naturalWidth ||
        album.querySelector(':focus-visible'))) return scheduleSeries();
    series = next;
    album.classList.toggle('auto-transition', automatic);
    for (const pair of pairs) {
      pair.inert = pair !== active;
      pair.classList.toggle('selected', pair === active);
    }
    const count = active.dataset.count;
    expand.href = active.href;
    expand.querySelector('span').textContent = count === '2' ? 'Обе фотографии' :
      'Все ' + count + (count === '4' ? ' фотографии' : ' фотографий');
    seriesNav.querySelector('.current').textContent = String(series + 1).padStart(2, '0');
    seriesNav.style.setProperty('--number', series);
    const caption = active.querySelector('figure:last-child figcaption').textContent;
    seriesNav.querySelector('.series-status').textContent =
      'Серия ' + (series + 1) + ' из ' + pairs.length + '. До и ' + caption.toLowerCase() + '.';
    scheduleSeries();
  }
  seriesNav.querySelector('.prev').addEventListener('click', () => selectSeries(series - 1));
  seriesNav.querySelector('.next').addEventListener('click', () => selectSeries(series + 1));
  results.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const refocus = album.contains(document.activeElement);
    selectSeries(series + (event.key === 'ArrowLeft' ? -1 : 1));
    if (refocus) pairs[series].focus({preventScroll:true});
  });
  let gesture;
  album.addEventListener('touchstart', event => {
    gesture = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  album.addEventListener('touchend', event => {
    if (gesture && !event.touches.length) {
      const dx = event.changedTouches[0].clientX - gesture.clientX;
      const dy = event.changedTouches[0].clientY - gesture.clientY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (event.cancelable) event.preventDefault();
        selectSeries(series + (dx > 0 ? -1 : 1));
      }
    }
    gesture = null;
  }, {passive:false});
  album.addEventListener('touchcancel', () => {gesture = null});

  if (typeof viewer.showModal === 'function') {
    const grid = viewer.querySelector('.cert-grid');
    const cards = [...grid.querySelectorAll('.cert-card')];
    const label = viewer.querySelector('.viewer-label');
    const back = viewer.querySelector('.view-all');
    const detail = viewer.querySelector('.cert-detail');
    const surface = viewer.querySelector('.cert-stage');
    const photo = surface.querySelector('img');
    const minus = detail.querySelector('.zoom-out');
    const plus = detail.querySelector('.zoom-in');
    const fit = detail.querySelector('.zoom-fit');
    const fingers = new Map();
    const clamp = (n, lower, upper) => Math.min(upper, Math.max(lower, n));
    let resultsMode = false;
    let current = 0, scale = 1, panX = 0, panY = 0;

    function position(x, y) {
      const dx = Math.max(0, (photo.offsetWidth * scale - surface.clientWidth) / 2);
      const dy = Math.max(0, (photo.offsetHeight * scale - surface.clientHeight) / 2);
      panX = clamp(x, -dx, dx);
      panY = clamp(y, -dy, dy);
      photo.style.transform = 'translate3d(' + panX + 'px,' + panY + 'px,0) scale(' + scale + ')';
    }
    function zoom(value, x = 0, y = 0) {
      const next = clamp(value, 1, 5);
      const ratio = next / scale;
      scale = next;
      position(x - (x - panX) * ratio, y - (y - panY) * ratio);
      surface.classList.toggle('enlarged', scale > 1);
      fit.textContent = Math.round(scale * 100) + '%';
      minus.disabled = scale <= 1;
      plus.disabled = scale >= 5;
    }
    function setDetail(open) {
      viewer.classList.toggle('zoomed', open);
      detail.hidden = !open;
      grid.hidden = open;
      back.hidden = !open || resultsMode;
      label.hidden = open && !resultsMode;
      label.textContent = resultsMode ? 'До и после' : 'Сертификаты';
      fingers.clear();
    }
    function overview() {
      setDetail(false);
      cards[current].focus({preventScroll:true});
    }
    function showDocument(i) {
      const collection = resultsMode ? pairs : cards;
      current = (i + collection.length) % collection.length;
      const card = collection[current];
      const title = resultsMode
        ? 'До и ' + card.querySelector('figure:last-child figcaption').textContent.toLowerCase()
        : card.querySelector('span').textContent;
      const count = document.createElement('span');
      count.textContent = (current + 1) + ' из ' + collection.length;
      viewer.querySelector('.caption').replaceChildren(count, title);
      const opening = detail.hidden;
      setDetail(true);
      photo.src = resultsMode ? card.href : card.querySelector('img').src;
      photo.alt = resultsMode ? 'Фотографии клиентки. ' + title : 'Сертификат — ' + title;
      if (resultsMode) selectSeries(current);
      zoom(1);
      if (motion.matches && !opening) {
        photo.animate([{opacity:.32}, {opacity:1}], {duration:360, easing:'ease-out'});
      }
      if (opening && !resultsMode) back.focus({preventScroll:true});
    }
    function openViewer(event, showSeries) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      resultsMode = showSeries;
      viewer.classList.toggle('album-open', showSeries);
      viewer.setAttribute('aria-label', showSeries ? 'Фотографии клиенток' : 'Сертификаты Надежды Огневой');
      surface.setAttribute('aria-label', showSeries ? 'Область просмотра фотографий' : 'Область просмотра сертификата');
      detail.querySelector('.prev').setAttribute('aria-label', showSeries ? 'Предыдущая серия' : 'Предыдущий сертификат');
      detail.querySelector('.next').setAttribute('aria-label', showSeries ? 'Следующая серия' : 'Следующий сертификат');
      setDetail(false);
      if (showSeries) showDocument(series);
      viewer.showModal();
      schedule();
      scheduleSeries();
    }
    for (const link of [...pairs, expand]) {
      link.setAttribute('aria-haspopup','dialog');
      link.addEventListener('click', event => openViewer(event, true));
    }
    document.querySelector('.certificates').addEventListener('click', event => openViewer(event, false));
    cards.forEach((card, i) => card.addEventListener('click', () => showDocument(i)));
    back.addEventListener('click', overview);
    viewer.querySelector('.close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', event => {
      if (event.target === viewer) viewer.close();
    });
    viewer.addEventListener('cancel', event => {
      if (resultsMode || detail.hidden) return;
      event.preventDefault();
      overview();
    });
    viewer.querySelector('.prev').addEventListener('click', () => showDocument(current - 1));
    viewer.querySelector('.next').addEventListener('click', () => showDocument(current + 1));
    minus.addEventListener('click', () => zoom(scale / 1.5));
    plus.addEventListener('click', () => zoom(scale * 1.5));
    fit.addEventListener('click', () => zoom(1));
    viewer.addEventListener('keydown', event => {
      if (detail.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
      switch (event.key) {
        case 'ArrowLeft': showDocument(current - 1); break;
        case 'ArrowRight': showDocument(current + 1); break;
        case '+': case '=': zoom(scale * 1.5); break;
        case '-': zoom(scale / 1.5); break;
        case '0': zoom(1); break;
        default: return;
      }
      event.preventDefault();
    });
    window.addEventListener('resize', () => {
      if (viewer.open && !detail.hidden) position(panX, panY);
    });
    // Work in coordinates relative to the centre of the fitted document.
    function point(e) {
      const bounds = surface.getBoundingClientRect();
      return {x:e.clientX - bounds.left - bounds.width / 2, y:e.clientY - bounds.top - bounds.height / 2};
    }
    function pinch() {
      const [a, b] = fingers.values();
      return {x:(a.x + b.x)/2, y:(a.y + b.y)/2, span:Math.max(1,Math.hypot(a.x - b.x, a.y - b.y))};
    }
    let start = null;
    surface.addEventListener('pointerdown', e => {
      if (e.button !== 0 || fingers.size >= 2) return;
      surface.setPointerCapture(e.pointerId);
      const p = point(e);
      fingers.set(e.pointerId, p);
      start = fingers.size === 1 ? p : null;
    });
    surface.addEventListener('pointermove', e => {
      if (!fingers.has(e.pointerId)) return;
      const before = fingers.size === 2 ? pinch() : fingers.get(e.pointerId);
      fingers.set(e.pointerId, point(e));
      const after = fingers.size === 2 ? pinch() : fingers.get(e.pointerId);
      if (fingers.size === 2) zoom(scale * after.span / before.span, before.x, before.y);
      if (scale > 1) {
        position(panX + after.x - before.x, panY + after.y - before.y);
        if (start && Math.hypot(after.x - start.x, after.y - start.y) > 5) start = null;
      }
    });
    surface.addEventListener('pointerup', e => {
      if (!fingers.delete(e.pointerId) || !start) return;
      const p = point(e);
      const dx = p.x - start.x, dy = p.y - start.y;
      start = null;
      if (Math.hypot(dx, dy) < 6) zoom(scale > 1 ? 1 : 2, p.x, p.y);
      else if (scale === 1 && Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        showDocument(current + (dx > 0 ? -1 : 1));
      }
    });
    surface.addEventListener('pointercancel', e => {fingers.delete(e.pointerId); start = null});
    surface.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const p = point(e);
      zoom(scale * Math.exp(-e.deltaY * .002), p.x, p.y);
    }, {passive:false});
  }

  // Keep the native summary accessible, delaying the close until the answer folds away.
  for (const item of document.querySelectorAll('.questions details')) {
    const summary = item.querySelector('summary');
    const answer = item.querySelector('div');
    let transition;
    summary.addEventListener('click', event => {
      if (!motion.matches || !answer.animate || event.defaultPrevented) return;
      event.preventDefault();
      const opening = !item.open || item.hasAttribute('data-closing');
      const from = item.open ? answer.getBoundingClientRect().height : 0;
      const opacity = item.open ? Number(getComputedStyle(answer).opacity) : 0;
      transition?.cancel();
      item.open = true;
      item.toggleAttribute('data-closing', !opening);
      answer.inert = !opening;
      const full = answer.getBoundingClientRect().height;
      const to = opening ? full : 0;
      const fraction = Math.abs(to - from) / Math.max(1, full);
      transition = answer.animate([
        {height:from + 'px', opacity},
        {height:to + 'px', opacity:opening ? 1 : 0}
      ], {
        duration:Math.max(180, (opening ? 560 : 445) * Math.sqrt(fraction)),
        easing:'cubic-bezier(.25,.68,.23,1)', fill:'both'
      });
      const current = transition;
      current.onfinish = () => {
        if (transition !== current) return;
        item.open = opening;
        item.removeAttribute('data-closing');
        answer.inert = false;
        current.cancel();
        transition = null;
      };
    });
    motion.addEventListener('change', () => transition?.finish());
  }

  // Slowly move the light and botanical shadows without repositioning the text.
  const finePointer = matchMedia('(any-hover:hover) and (any-pointer:fine) and (min-width:761px)');
  const light = document.querySelector('.ambient-light');
  const foliage = [...document.querySelectorAll('.leaf-shadow,.faq-art')];
  const visible = new Set(foliage);
  let u = .5, v = .5, goalU = u, goalV = v;
  let lightFrame = 0, lastTime = 0;
  function paintLight(now) {
    lightFrame = 0;
    const t = 1 - Math.exp(-Math.min(now - lastTime, 50) / 370);
    lastTime = now;
    u += (goalU - u) * t;
    v += (goalV - v) * t;
    light.style.transform = 'translate3d(' + u * innerWidth + 'px,' + v * innerHeight + 'px,0) translate(-50%,-50%)';
    for (const leaf of visible) {
      const amplitude = leaf.classList.contains('faq-art') ? 19 : -43;
      leaf.style.setProperty('--sx', ((u - .5) * amplitude).toFixed(2) + 'px');
      leaf.style.setProperty('--sy', ((v - .5) * amplitude * .75).toFixed(2) + 'px');
    }
    if (Math.abs(goalU - u) + Math.abs(goalV - v) > .0006) queueLight();
  }
  function queueLight() {
    if (motion.matches && finePointer.matches && !lightFrame) lightFrame = requestAnimationFrame(paintLight);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      }
      queueLight();
    }, {rootMargin:'120px'});
    foliage.forEach(leaf => observer.observe(leaf));
  }
  function resetLight() {
    light.classList.remove('lit');
    goalU = goalV = .5;
    if (motion.matches && finePointer.matches) return queueLight();
    cancelAnimationFrame(lightFrame);
    lightFrame = 0;
    u = v = .5;
    for (const leaf of foliage) {
      leaf.style.removeProperty('--sx');
      leaf.style.removeProperty('--sy');
    }
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !finePointer.matches || !motion.matches || viewer.open) return;
    goalU = event.clientX / innerWidth;
    goalV = event.clientY / innerHeight;
    light.classList.add('lit');
    queueLight();
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave', resetLight);
  window.addEventListener('blur', resetLight);
  finePointer.addEventListener('change', resetLight);
  motion.addEventListener('change', resetLight);

  // Project the foreground across the section boundary, slowing its apparent rise.
  const stage = hero.querySelector('.stage');
  const plane = document.querySelector('.olive-plane');
  const branch = plane.querySelector('.spray');
  const mobile = matchMedia('(max-width:760px)');
  const study = document.querySelector('.study');
  const near = study.querySelector('.close-up');
  const far = study.querySelector('.lighthouse img');
  let tx = 0, ty = 0, x = 0, y = 0, target = 0, travel = 0, depth = 0, depthTarget = 0;
  let frame = 0, height = 0, size = 0;
  const smooth = value => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  function renderBranch(distance) {
    const compact = mobile.matches;
    const shift = distance * (compact ? .42 : .52);
    const focus = smooth(shift / (size * (compact ? .29 : .34)));
    const soft = compact ? smooth((shift / size - .28) / .64)
                         : smooth((shift - size * .37) / (height * .82));
    const fade = compact ? smooth((shift / size - .37) / .65)
                         : smooth((distance / height - 1) / 1.02);
    // On small screens the branch glides into the margin before it meets the copy.
    const toMargin = compact ? smooth((shift / size - .295) / .38) : 0;
    plane.style.setProperty('--dy', shift.toFixed(2) + 'px');
    plane.style.setProperty('--dx', (size * (.028 * focus - .26 * toMargin - .06 * soft)).toFixed(2) + 'px');
    plane.style.setProperty('--angle', (14 - focus * 7 + soft * 12).toFixed(2) + 'deg');
    plane.style.setProperty('--blur', ((compact ? 3 : 5) * (1 - focus) + soft * 13).toFixed(2) + 'px');
    plane.style.setProperty('--alpha', ((.85 + focus * .12) * (1 - fade)).toFixed(3));
  }
  function paint() {
    frame = 0;
    if (!motion.matches) return;
    x += (tx - x) * .083;
    y += (ty - y) * .083;
    travel += (target - travel) * .14;
    depth += (depthTarget - depth) * .13;
    for (const layer of [stage, plane]) {
      layer.style.setProperty('--mx', x.toFixed(4));
      layer.style.setProperty('--my', y.toFixed(4));
    }
    stage.style.setProperty('--travel', Math.min(1,travel).toFixed(4));
    renderBranch((target * .74 + travel * .26) * height);
    near.style.transform = 'translate3d(0,' + (-depth * 17).toFixed(2) + 'px,0)';
    far.style.transform = 'scale(1.075) translate3d(0,' + (depth * 1.9).toFixed(2) + '%,0)';
    if (Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(travel-target)+Math.abs(depthTarget-depth) > .001) queue();
  }
  function queue() {
    if (!frame && motion.matches) frame = requestAnimationFrame(paint);
  }
  function measure() {
    if (!motion.matches) return;
    const layers = study.getBoundingClientRect();
    const scroll = Math.max(0, Math.min(2.1, window.scrollY / height));
    const offset = Math.max(-1, Math.min(1, 1 - 2*layers.bottom / (innerHeight + layers.height)));
    if (scroll !== target || offset !== depthTarget) {
      target = scroll;
      depthTarget = offset;
      queue();
    }
  }
  function resetPointer() {tx = ty = 0; queue()}
  function setMotion() {
    height = hero.offsetHeight || 1;
    size = branch.offsetWidth || 1;
    if (motion.matches) {
      measure();
      queue();
    } else {
      stage.removeAttribute('style');
      plane.removeAttribute('style');
      near.style.transform = far.style.transform = '';
    }
  }
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !motion.matches) return;
    const b = hero.getBoundingClientRect();
    tx = 2 * (event.clientX - b.left) / b.width - 1;
    ty = 2 * (event.clientY - b.top) / b.height - 1;
    queue();
  }, {passive:true});
  hero.addEventListener('pointerleave', resetPointer);
  window.addEventListener('scroll', measure, {passive:true});
  window.addEventListener('resize', setMotion, {passive:true});
  motion.addEventListener('change', setMotion);
  if ('ResizeObserver' in window) new ResizeObserver(setMotion).observe(hero);
  setMotion();
})();
