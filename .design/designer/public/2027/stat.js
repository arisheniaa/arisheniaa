(async () => {
  const $ = (id) => document.getElementById(id), num = (n) => (n || 0).toLocaleString('ru-RU');
  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  const load = async () => {
    try {
      const r = await fetch('stat.json', { cache: 'no-store' }); if (!r.ok) throw 0; const s = await r.json();
      $('v').textContent = num(s.visit); $('p').textContent = num(s.new); $('o').textContent = num(s.open);
      $('days').replaceChildren(...Object.entries(s.days).sort().reverse().map(([d, x]) => { const tr = document.createElement('tr'); tr.append(el('td', d.split('-').reverse().slice(0, 2).join('.')), el('td', num(x.visit)), el('td', num(x.new)), el('td', num(x.open))); return tr; }));
      $('top').replaceChildren(...Object.entries(s.cards).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([n, k]) => { const p = PREDICTIONS[n - 1], li = document.createElement('li'); li.append(el('b', num(k)), el('span', p ? `${LEAD(p)} ${p[1]}`.trim() : 'Номер ' + n)); return li; }));
      $('msg').hidden = true; $('data').hidden = false;
    } catch (e) { if ($('data').hidden) $('msg').textContent = 'Цифр пока нет. Обнови страницу через минуту'; }
  };
  await load(); setInterval(load, 60000);
})();
