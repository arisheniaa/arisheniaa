(async () => {
  const $ = (id) => document.getElementById(id), { list, draw, W, H, seconds } = Cards, KEY = 'ny2027-2';
  const PREDICTIONS = window.PREDICTIONS.map((x) => `${window.LEAD(x)} ${x[1]}`), PICS = window.PREDICTIONS.map((x) => x[0]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
  const SITE = 'https://arisheniaa.ru/2027/';

  /* Память: сегодняшняя открытка и уже выпавшие предсказания. Без доступа к памяти сайт тоже работает. */
  let mem = { day: '', card: '', n: -1, seen: [] };
  try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
  const drawn = () => mem.day === today && PREDICTIONS[mem.n] && list.some((c) => c.id === mem.card);

  await Promise.race([Promise.all([Cards.ready(), Cards.fortuneReady()]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  const table = $('table'), tilt = [-5, 3, -2, 6, 4, -6, 2, -3], lift = [6, -8, 4, -2, -6, 8, -4, 5];
  const order = ['romb', 'shary', 'marka', 'klin', 'shashki', 'zvezda', 'goroh', 'poloska'].map((id) => list.find((c) => c.id === id));
  const big = document.createElement('canvas'); big.width = W; big.height = H;
  const bx = big.getContext('2d');
  const backOf = (id, w) => { const c = document.createElement('canvas'); c.width = w; c.height = w * 1.4; draw(bx, id, { mode: 'back', p: 0.12 }); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, c.width, c.height); return c; };

  const buttons = order.map((d, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'card'; b.dataset.id = d.id;
    b.style.cssText = `--r:${tilt[i]}deg;--y:${lift[i]}px;--i:${i};--fx:${(3.5 - i) * 40}px`;
    b.append(backOf(d.id, 380)); b.addEventListener('click', () => pick(b, d.id)); table.append(b); return b;
  });
  table.classList.add('deal');

  function refresh() {
    const has = drawn();
    $('lead').textContent = has ? 'Твоя открытка на сегодня уже открыта. Следующую можно вытянуть завтра' : 'Под одной из них твое предсказание на 2027 год';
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
      mem = { day: today, card: id, n, seen: [...mem.seen, n] }; store();
    }
    show(btn);
  }

  /* Рисунок грузим только для выпавшей карточки. Не успел за 4 секунды, показываем без него. */
  const picOf = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); setTimeout(() => ok(im.complete && im.naturalWidth ? im : null), 4000); im.src = `pics/${PICS[n]}.webp`; });
  let busy = false;
  let raf = 0, blob = null, last = null;
  async function show(btn) {
    if (busy) return; busy = true;
    last = btn; const id = mem.card, text = PREDICTIONS[mem.n], o = { text: window.PREDICTIONS[mem.n][1], lead: window.LEAD(window.PREDICTIONS[mem.n]), look: mem.n % 3, pic: await picOf(mem.n), sign: 'arisheniaa.ru/2027' }; busy = false;
    const box = $('open'), flip = $('flip'), live = $('live').getContext('2d');
    Cards.fortune(live, { ...o, p: 0.12 });
    blob = null; Cards.fortune(bx, { ...o, p: 0.12 });
    big.toBlob((b) => { blob = b; const im = $('save-img'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(b); im.alt = text; }, 'image/png');
    const old = document.querySelector('.backface'); old.replaceChildren(backOfCache(id));
    $('note').textContent = 'Новую открытку можно вытянуть завтра';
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
    $('said').textContent = 'Твое предсказание: ' + text; $('share').focus({ preventScroll: true });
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
  $('save').addEventListener('click', () => {
    if (!blob) return;
    const a = document.createElement('a'); a.href = $('save-img').src; a.download = 'otkrytka-2027.png'; a.click();
    $('note').textContent = 'Если картинка не сохранилась, зажми открытку пальцем и выбери «Сохранить»';
  });
  $('share').addEventListener('click', async () => {
    const text = `Мое предсказание на 2027: ${PREDICTIONS[mem.n]}. Вытяни свое:`;
    try {
      if (navigator.share) {
        const f = blob && { files: [file()], text: `${text} ${SITE}` };
        await navigator.share(f && navigator.canShare && navigator.canShare(f) ? f : { text, url: SITE });
      } else { await navigator.clipboard.writeText(`${text} ${SITE}`); $('note').textContent = 'Текст и ссылка скопированы, вставь их в чат'; }
    } catch (e) { if (e.name !== 'AbortError') $('note').textContent = 'Скопируй ссылку и отправь друзьям: arisheniaa.ru/2027'; }
  });
  refresh();
})();
