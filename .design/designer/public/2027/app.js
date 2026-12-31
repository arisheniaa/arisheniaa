(async () => {
  const $ = (id) => document.getElementById(id), { draw, W, H, seconds } = Cards, KEY = 'ny2027-2';
  const PREDICTIONS = window.PREDICTIONS.map((x) => `${window.LEAD(x)} ${x[1]}`.trim()), PICS = window.PREDICTIONS.map((x) => x[0]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');

  /* Память: сегодняшняя открытка и уже выпавшие предсказания. Без доступа к памяти сайт тоже работает. */
  let mem = { day: '', card: '', n: -1, seen: [] };
  try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
  /* Счетчик: пустой запрос к своему же серверу, без имен и куки. new = первый раз в этом браузере, open = вытянуто предсказание. */
  const hit = (q) => fetch('hit.txt?' + q, { cache: 'no-store', keepalive: true }).catch(() => {});
  hit(mem.been ? 'visit' : 'visit&new'); mem.been = 1; store();
  const drawn = () => mem.day === today && PREDICTIONS[mem.n];

  await Promise.race([Promise.all([Cards.ready(), Cards.fortuneReady()]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  const table = $('table'), tilt = [-5, 3, -2, 5, 4, -4, 2, -3], lift = [4, -5, 3, -2, -4, 5, -3, 4];
  const order = [['arlekin', 'Арлекин'], ['nebo', 'Звездное небо'], ['marka', 'Полоска'], ['cheshuya', 'Чешуя'], ['shashki', 'Шашки'], ['karamel', 'Карамель'], ['goroh', 'Горох'], ['klinya', 'Клинья'],
    ['duga', 'Дуги'], ['zigzag', 'Зигзаг'], ['kletka', 'Клетка'], ['romb', 'Ромб'], ['cirk', 'Цирк'], ['poloska', 'Красная полоска'], ['iskry', 'Искры'], ['leta', 'Лента']].map(([id, name]) => ({ id, name }));
  // у кого сегодня выпала открытка, которой на столе больше нет, увидит свое предсказание под первой
  if (mem.day === today && !order.some((c) => c.id === mem.card)) mem.card = order[0].id;
  const big = document.createElement('canvas'); big.width = W; big.height = H;
  const bx = big.getContext('2d');
  const backOf = (id, w) => { const c = document.createElement('canvas'); c.width = w; c.height = w * 1.4; draw(bx, id, { mode: 'back', p: 0.12 }); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, c.width, c.height); return c; };

  const buttons = order.map((d, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'card'; b.dataset.id = d.id;
    b.style.cssText = `--r:${tilt[(i * 3) % 8]}deg;--y:${lift[(i * 5) % 8]}px;--i:${i};--fx:${(3.5 - (i % 8)) * 40}px`;
    b.append(backOf(d.id, 340)); b.addEventListener('click', () => pick(b, d.id)); table.append(b); return b;
  });
  table.classList.add('deal');

  function refresh() {
    const has = drawn();
    buttons.forEach((b, i) => {
      const mine = has && b.dataset.id === mem.card;
      b.classList.toggle('mine', mine); b.disabled = has && !mine; b.classList.remove('gone');
      b.setAttribute('aria-label', mine ? 'Открыть сегодняшнюю открытку' : `Вытянуть открытку ${i + 1}, узор «${order[i].name}»`);
    });
  }

  function pick(btn, id) {
    if (!drawn()) {
      let left = PREDICTIONS.map((_, i) => i).filter((i) => !mem.seen.includes(i));
      if (!left.length) { mem.seen = []; left = PREDICTIONS.map((_, i) => i); }
      const n = left[Math.floor(Math.random() * left.length)];
      mem = { ...mem, day: today, card: id, n, seen: [...mem.seen, n] }; store(); hit('open=' + (n + 1));
    }
    show(btn);
  }

  /* Рисунок грузим только для выпавшей карточки. Не успел за 4 секунды, показываем без него. */
  const picOf = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); setTimeout(() => ok(im.complete && im.naturalWidth ? im : null), 4000); im.src = `pics/${PICS[n]}.webp`; });
  let busy = false;
  let raf = 0, blob = null, last = null;
  async function show(btn) {
    if (busy) return; busy = true;
    last = btn; const id = mem.card, text = PREDICTIONS[mem.n], o = { text: window.PREDICTIONS[mem.n][1], lead: window.LEAD(window.PREDICTIONS[mem.n]), look: mem.n % 3, pic: await picOf(mem.n) }; busy = false;
    const box = $('open'), flip = $('flip'), live = $('live').getContext('2d');
    Cards.fortune(live, { ...o, p: 0.12 });
    blob = null; Cards.fortune(bx, { ...o, p: 0.12 });
    big.toBlob((b) => { blob = b; const im = $('save-img'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(b); im.alt = text; }, 'image/png');
    const old = document.querySelector('.backface'); old.replaceChildren(backOfCache(id));
    box.hidden = false; document.querySelector('main').inert = true;
    const from = btn.getBoundingClientRect(), to = $('stage').getBoundingClientRect(); btn.classList.add('gone');
    if (calm) flip.style.transform = 'rotateY(180deg)';
    else {
      box.classList.add('start');
      const dx = from.x + from.width / 2 - to.x - to.width / 2, dy = from.y + from.height / 2 - to.y - to.height / 2, k = btn.offsetWidth / to.width, r = getComputedStyle(btn).getPropertyValue('--r');
      flip.style.transform = 'rotateY(180deg)';
      const a = flip.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${k}) rotateZ(${r}) rotateY(0deg)`, easing: 'cubic-bezier(.3,.7,.2,1)' },
        { transform: 'translate(0,0) scale(.94) rotateZ(0deg) rotateY(0deg)', offset: 0.42, easing: 'cubic-bezier(.5,0,.2,1)' },
        { transform: 'translate(0,0) scale(1) rotateZ(0deg) rotateY(180deg)' }], { duration: 1500 });
      requestAnimationFrame(() => (box.style.backgroundColor = 'var(--sky)'));
      await a.finished.catch(() => {}); box.classList.remove('start');
    }
    $('said').textContent = 'Твое предсказание: ' + text; $('save').focus({ preventScroll: true });
    if (!calm) { // оживает после переворота; 30 кадров хватает и бережет батарею
      const t0 = performance.now() - 0.12 * seconds * 1000; let prev = 0;
      const tick = (t) => { raf = requestAnimationFrame(tick); if (t - prev < 32 || document.hidden) return; prev = t; Cards.fortune(live, { ...o, p: ((t - t0) / 1000 / seconds) % 1 }); };
      raf = requestAnimationFrame(tick);
    }
  }
  const cache = {}; const backOfCache = (id) => (cache[id] = cache[id] || backOf(id, 760));

  function close() { if ($('open').classList.contains('start')) return; cancelAnimationFrame(raf); $('open').hidden = true; $('open').style.backgroundColor = ''; document.querySelector('main').inert = false; table.classList.remove('deal'); refresh(); last && last.focus({ preventScroll: true }); }
  $('back').addEventListener('click', close);
  addEventListener('keydown', (e) => {
    if ($('open').hidden) return;
    if (e.key === 'Escape') close();
  });

  const file = () => new File([blob], 'otkrytka-2027.png', { type: 'image/png' });
  // На айфоне скачивание из браузера и Телеграма ненадежно, поэтому открываем системное окно с пунктом «Сохранить изображение»
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  $('save').addEventListener('click', async () => {
    if (!blob) return;
    if (ios && navigator.canShare && navigator.canShare({ files: [file()] })) {
      try { await navigator.share({ files: [file()] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = $('save-img').src; a.download = 'otkrytka-2027.png'; a.click();
  });
  refresh();
})();
