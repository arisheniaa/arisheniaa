/* Дополнительные узоры для рубашек на главной. Рисует только узор, без рамки и текста. */
(() => {
  const { W, H, colors: C, star, rhomb, add } = Cards, PI = Math.PI;
  const LILAC = '#CDBBEA', HONEY = '#F4CF6B', BROWN = '#4B2A1F', MINT = '#CFE3CF';
  const bg = (c, k) => { c.fillStyle = k; c.fillRect(0, 0, W, H); };
  const dot = (c, x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); };
  const poly = (c, k, ...q) => { c.fillStyle = k; c.beginPath(); q.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
  const put = (id, name, pattern) => add({ id, name, pattern, plaque() {} });

  put('arlekin', 'Арлекин', (c) => {
    bg(c, C.pink); const w = 216, h = 504;
    for (let r = 0; r <= 3; r++) for (let q = 0; q <= 5; q++) { rhomb(c, q * w, r * h, w, h); c.fillStyle = C.wine; c.fill(); }
    for (let r = 0; r <= 6; r++) for (let q = 0; q <= 10; q++) if ((r + q) % 2) dot(c, q * w / 2, r * h / 2, 13, HONEY);
  });
  put('karamel', 'Карамель', (c) => {
    bg(c, C.cream); c.save(); c.translate(W / 2, H / 2); c.rotate(-PI / 4);
    for (let x = -1400; x < 1400; x += 210) [[0, 74, C.wine], [92, 22, C.orange], [132, 44, C.pink]].forEach(([d, w, k]) => { c.fillStyle = k; c.fillRect(x + d, -1400, w, 2800); });
    c.restore();
  });
  put('iskry', 'Искры', (c) => {
    bg(c, C.blue); const w = 216, h = 302.4;
    for (let r = 0; r <= 10; r++) for (let q = -1; q <= 5; q++) {
      const x = q * w + (r % 2 ? w / 2 : 0), y = r * h / 2; if (r % 2) continue;
      rhomb(c, x + w / 2, y + h / 2, w * .84, h * .84); c.fillStyle = C.red; c.fill(); star(c, x + w / 2, y + h / 2, 62, 4, .2); c.fillStyle = HONEY; c.fill();
      star(c, x, y, 58, 8, .32); c.fillStyle = C.cream; c.fill();
    }
  });
  put('kletka', 'Клетка', (c) => {
    bg(c, C.cream); const s = 216; c.fillStyle = C.green + 'b8';
    for (let x = 0; x < W; x += s) c.fillRect(x, 0, s / 2, H);
    for (let y = 0; y < H; y += s) c.fillRect(0, y, W, s / 2);
    c.fillStyle = C.red; for (let x = s * .75; x < W; x += s) c.fillRect(x - 6, 0, 12, H); for (let y = s * .75; y < H; y += s) c.fillRect(0, y - 6, W, 12);
  });
  put('cheshuya', 'Чешуя', (c) => {
    const r = 90, K = [C.orange, C.pink, C.wine, HONEY]; bg(c, C.pink);
    for (let j = 18; j >= -1; j--) for (let i = -1; i <= 6; i++) { const x = i * r * 2 + (j % 2 ? r : 0), y = j * r; dot(c, x, y, r, C.cream); dot(c, x, y, r * .82, K[(j + 4) % 4]); dot(c, x, y, r * .42, C.cream); }
  });
  put('zigzag', 'Зигзаг', (c) => {
    const K = [C.wine, C.cream, C.red, C.pink], h = 84, w = 135; bg(c, C.cream);
    for (let j = -2; j < 20; j++) { c.fillStyle = K[(j + 4) % 4]; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(i * w, j * h + (i % 2 ? 0 : 100)); for (let i = 8; i >= 0; i--) c.lineTo(i * w, (j + 1) * h + 1 + (i % 2 ? 0 : 100)); c.fill(); }
  });
  put('nebo', 'Звездное небо', (c) => {
    bg(c, C.green); const w = 216, h = 216;
    for (let r = 0; r <= 14; r++) for (let q = -1; q <= 5; q++) { const o = r % 2, x = q * w + (o ? w / 2 : 0), y = r * h / 2; star(c, x, y, o ? 34 : 66, o ? 4 : 8, o ? .3 : .4); c.fillStyle = o ? C.pink : HONEY; c.fill(); }
  });
  put('cirk', 'Цирк', (c) => {
    bg(c, C.cream); const n = 5, w = W / n, K = [C.orange, C.sky, BROWN, C.sky, C.orange];
    for (let i = 0; i < n; i++) { const x = i * w; poly(c, K[i], [x, 0], [x + w, 0], [x + w / 2 + 14, H / 2], [x + w / 2 - 14, H / 2]); poly(c, K[i], [x, H], [x + w, H], [x + w / 2 + 14, H / 2], [x + w / 2 - 14, H / 2]); }
  });
  put('klinya', 'Клинья', (c) => {
    bg(c, C.cream); const w = W / 6; for (let r = 0; r < 2; r++) for (let i = -1; i <= 6; i++) { const x = i * w + (r ? w / 2 : 0), y = r * H / 2; poly(c, C.red, [x, y + H / 2], [x + w / 2, y], [x + w, y + H / 2]); }
  });
  put('duga', 'Дуги', (c) => {
    const s = 216, K = [[C.blue, C.cream, C.orange], [C.cream, C.red, C.sky], [HONEY, C.wine, C.cream], [LILAC, C.cream, C.red]]; bg(c, C.cream);
    for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) {
      const [a, b, d] = K[(r * 3 + q) % 4], t = (r + q) % 2; c.save(); c.beginPath(); c.rect(q * s, r * s, s + 1, s + 1); c.clip(); c.fillStyle = a; c.fill();
      const x = q * s + (t ? s : 0), y = (r + 1) * s; dot(c, x, y, s * .92, b); dot(c, x, y, s * .62, d); dot(c, x, y, s * .32, a); c.restore();
    }
  });
  put('leta', 'Лента', (c) => {
    bg(c, MINT); const w = 216;
    for (let i = 0; i < 6; i++) { const x = i * w; for (let y = 0; y <= H + 60; y += 63) { dot(c, x + 26, y, 34, C.red); dot(c, x + 82, y, 34, C.red); } c.fillStyle = C.red; c.fillRect(x + 20, 0, 68, H); for (let y = 31; y < H; y += 63) dot(c, x + 54, y, 13, C.cream); c.fillStyle = C.wine; c.fillRect(x + 157, 0, 10, H); }
  });
})();
