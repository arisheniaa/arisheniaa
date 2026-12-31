/* Открытки 2027. Один движок для всего: сайт, PNG, видео и мастерская.
   Cards.draw(ctx, id, { p, mode, text, figure }) рисует открытку 1080×1512.
   p     — фаза петли от 0 до 1 (6 секунд, конец совпадает с началом)
   mode  — 'card' (поздравление), 'fortune' (свой текст), 'blank' (пустой шаблон), 'back' (рубашка) */
(function (root) {
  const W = 1080, H = 1512, TAU = Math.PI * 2, CX = W / 2;
  const C = {
    red: '#CF2028', wine: '#6B1226', plum: '#2B0D1E', sky: '#B7D3F2', blue: '#2F5FA8',
    pink: '#F5B7C6', cream: '#FFF4E3', green: '#0E3D2C', gold: '#DDA23A', orange: '#E9560C'
  };
  const sin = (x) => Math.sin(x * TAU), cos = (x) => Math.cos(x * TAU);
  const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ── кирпичики ─────────────────────────────────────────── */
  function star(c, x, y, r, n = 8, inner = 0.42, rot = 0) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * inner : r;
      c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    c.closePath();
  }
  function rhomb(c, x, y, w, h) {
    c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x + w / 2, y); c.lineTo(x, y + h / 2); c.lineTo(x - w / 2, y); c.closePath();
  }
  const FONT = { display: 'KDisplay', text: 'KText', script: 'KScript', cond: 'KCond' };
  const font = (f, s) => `${f === 'cond' ? 800 : 400} ${s}px ${FONT[f]}, serif`;

  function lines(c, arr, cx, y, color) {
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (const l of arr) {
      y += l.dy; c.fillStyle = l.color || color; c.font = font(l.f || 'display', l.s);
      c.fillText(l.t, cx + (l.dx || 0), y);
    }
    return y;
  }
  /* Перенос с подбором размера: ровные строки, короткие предлоги не висят в конце. */
  function wrap(c, text, maxW) {
    const words = text.replace(/ (—|–) /g, '\u00a0$1 ').replace(/(^|[ («])([А-Яа-яA-Za-z]{1,2}) /g, '$1$2\u00a0').replace(/(^|[ («])([А-Яа-я]{1,2}) /g, '$1$2\u00a0').split(' ');
    const greedy = (w) => {
      const out = []; let cur = '';
      for (const x of words) {
        const t = cur ? cur + ' ' + x : x;
        if (cur && c.measureText(t).width > w) { out.push(cur); cur = x; } else cur = t;
      }
      out.push(cur); return out;
    };
    const best = greedy(maxW);
    let lo = maxW * 0.45, hi = maxW;
    for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; greedy(m).length > best.length ? (lo = m) : (hi = m); }
    return greedy(hi);
  }
  function para(c, text, cx, cy, w, h, o) {
    const f = o.f || 'text', lh = o.lh || 1.22; let s = o.max || 84, ls;
    const T = f === 'cond' ? text.toUpperCase() : text;
    for (; s > 26; s -= 2) {
      c.font = font(f, s); ls = wrap(c, T, w);
      if (ls.length * s * lh <= h && ls.every((l) => c.measureText(l).width <= w)) break;
    }
    c.fillStyle = o.color; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const top = cy - (ls.length * s * lh) / 2 + s * lh * 0.5 + s * 0.3;
    ls.forEach((l, i) => c.fillText(l, cx, top + i * s * lh));
  }

  /* ── рамки ─────────────────────────────────────────────── */
  const P = {
    notch(c, x, y, w, h, r) { // углы выкушены внутрь
      c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
      c.lineTo(x + w, y + h - r); c.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
      c.lineTo(x + r, y + h); c.arc(x, y + h, r, 0, -Math.PI / 2, true);
      c.lineTo(x, y + r); c.arc(x, y, r, Math.PI / 2, 0, true); c.closePath();
    },
    scallop(c, x, y, w, h, nx, ny) { // волна по краю
      const a = w / nx, b = h / ny, k = 0.62; c.beginPath(); c.moveTo(x, y);
      for (let i = 0; i < nx; i++) c.bezierCurveTo(x + a * i + a * 0.15, y - a * k, x + a * i + a * 0.85, y - a * k, x + a * (i + 1), y);
      for (let i = 0; i < ny; i++) c.bezierCurveTo(x + w + b * k, y + b * i + b * 0.15, x + w + b * k, y + b * i + b * 0.85, x + w, y + b * (i + 1));
      for (let i = 0; i < nx; i++) c.bezierCurveTo(x + w - a * i - a * 0.15, y + h + a * k, x + w - a * i - a * 0.85, y + h + a * k, x + w - a * (i + 1), y + h);
      for (let i = 0; i < ny; i++) c.bezierCurveTo(x - b * k, y + h - b * i - b * 0.15, x - b * k, y + h - b * i - b * 0.85, x, y + h - b * (i + 1));
      c.closePath();
    },
    stamp(c, x, y, w, h, nx, ny) { // зубцы марки
      const a = w / nx, b = h / ny, r = Math.min(a, b) * 0.29, PI = Math.PI; c.beginPath(); c.moveTo(x, y);
      for (let i = 0; i < nx; i++) { const m = x + a * (i + 0.5); c.lineTo(m - r, y); c.arc(m, y, r, PI, 0, true); }
      c.lineTo(x + w, y);
      for (let i = 0; i < ny; i++) { const m = y + b * (i + 0.5); c.lineTo(x + w, m - r); c.arc(x + w, m, r, -PI / 2, PI / 2, true); }
      c.lineTo(x + w, y + h);
      for (let i = 0; i < nx; i++) { const m = x + w - a * (i + 0.5); c.lineTo(m + r, y + h); c.arc(m, y + h, r, 0, PI, true); }
      c.lineTo(x, y + h);
      for (let i = 0; i < ny; i++) { const m = y + h - b * (i + 0.5); c.lineTo(x, m + r); c.arc(x, m, r, PI / 2, -PI / 2, true); }
      c.closePath();
    },
    arch(c, x, y, w, h) { // окно с аркой
      c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath();
    },
    round(c, x, y, w, h, r) {
      c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }
  };
  /* Лента с петельками по периметру: одна непрерывная линия. */
  let curlPts = null;
  function curl(c, x, y, w, h, p, color) {
    if (!curlPts) {
      const nx = 4, ny = 6, per = 2 * (w + h), N = 1600, R = 34; curlPts = [];
      const r = 70, sx = w - 2 * r, sy = h - 2 * r, arc = (Math.PI / 2) * r, L = 2 * (sx + sy) + 4 * arc, n = 2 * (nx + ny);
      const at = (d) => { // точка и нормаль на скругленном прямоугольнике
        d = ((d % L) + L) % L;
        const segs = [[sx, 0], [arc, 0], [sy, 1], [arc, 1], [sx, 2], [arc, 2], [sy, 3], [arc, 3]];
        for (const [len, k] of segs.map((s, i) => [s[0], i])) {
          if (d > len) { d -= len; continue; }
          const side = k >> 1, ang = side * Math.PI / 2;
          const cs = [[x + w - r, y + r], [x + w - r, y + h - r], [x + r, y + h - r], [x + r, y + r]][side];
          if (k % 2) { const a = ang - Math.PI / 2 + d / r; return [cs[0] + Math.cos(a) * r, cs[1] + Math.sin(a) * r, a]; }
          const st = [[x + r, y], [x + w, y + r], [x + w - r, y + h], [x, y + h - r]][side];
          return [st[0] + Math.cos(ang) * d, st[1] + Math.sin(ang) * d, ang - Math.PI / 2];
        }
        return [x + r, y, -Math.PI / 2];
      };
      for (let i = 0; i <= N; i++) {
        const u = i / N * n, ph = (u % 1) * TAU, d = (i / N) * L;
        const [px, py, a] = at(d - Math.sin(ph) * R * 1.55), off = (Math.cos(ph) > 0 ? 1 : 0.45) * Math.cos(ph) * R * 0.8;
        curlPts.push([px + Math.cos(a) * off, py + Math.sin(a) * off]);
      }
    }
    c.save(); c.strokeStyle = color; c.lineWidth = 9; c.lineJoin = c.lineCap = 'round';
    c.beginPath(); curlPts.forEach((q, i) => {
      const b = 3 * sin(p + i / 200), a = 3 * cos(p + i / 200);
      i ? c.lineTo(q[0] + a, q[1] + b) : c.moveTo(q[0] + a, q[1] + b);
    });
    c.stroke(); c.restore();
  }

  /* ── коза ──────────────────────────────────────────────── */
  const G = {
    body: 'M122 262C170 232 250 250 300 238C338 228 350 176 362 128L446 152C440 226 428 292 408 340C396 396 372 420 330 420L172 420C104 420 88 330 122 262Z',
    head: 'M352 98C368 62 418 58 446 88C472 112 512 142 522 166C528 188 506 202 482 196C442 200 402 194 376 172C350 152 342 124 352 98Z',
    ear: 'M372 118C334 104 298 124 282 160C318 172 360 162 386 138Z',
    horn: 'M404 74C400 -22 288 -58 222 12C184 56 200 118 246 122C274 122 280 94 260 84C244 72 250 48 270 34C306 8 352 24 362 86Z',
    beard: 'M478 194C480 228 466 258 444 274C440 246 430 220 436 192Z',
    tail: 'M130 268C104 250 84 222 90 196C116 200 142 226 152 254Z',
    leg: 'M0 0L46 0L38 150L8 150Z', hoof: 'M8 128L38 128L41 158L4 158Z',
    rug: 'M168 226L310 222C322 290 322 330 318 366L160 366C152 320 154 280 168 226Z'
  };
  let GP = null;
  function goat(c, x, y, k, o) {
    GP = GP || Object.fromEntries(Object.entries(G).map(([n, d]) => [n, new Path2D(d)]));
    const p = o.p || 0, nod = 0.035 * sin(p * 2), wag = 0.25 * sin(p * 6);
    c.save(); c.translate(x, y); c.scale(o.flip ? -k : k, k); c.translate(-300, -300);
    const put = (path, col) => { c.fillStyle = col; c.fill(path); };
    const leg = (lx, ly, col) => { c.save(); c.translate(lx, ly); put(GP.leg, col); put(GP.hoof, o.horn); c.restore(); };
    leg(170, 396, o.shade); leg(312, 396, o.shade);
    c.save(); c.translate(140, 262); c.rotate(wag); c.translate(-140, -262); put(GP.tail, o.body); c.restore();
    leg(112, 392, o.body); leg(356, 392, o.body);
    put(GP.body, o.body);
    // попона с узором
    c.save(); c.clip(GP.body); c.clip(GP.rug); c.fillStyle = o.rug[0]; c.fillRect(100, 200, 300, 240);
    c.fillStyle = o.rug[1];
    for (let r = -1; r < 6; r++) for (let q = 0; q < 8; q++) { rhomb(c, 150 + q * 34, 226 + r * 46, 34, 46); c.fill(); }
    c.fillStyle = o.rug[2]; c.fillRect(100, 346, 300, 24); c.restore();
    c.fillStyle = o.rug[2]; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(168 + i * 18, 374, 7, 0, TAU); c.fill(); }
    // голова кивает
    c.save(); c.translate(385, 170); c.rotate(nod); c.translate(-385, -170);
    c.save(); c.translate(456, 196); c.rotate(-wag * 0.4); c.translate(-456, -196); put(GP.beard, o.shade); c.restore();
    put(GP.horn, o.horn);
    c.save(); c.clip(GP.horn); c.strokeStyle = o.hornLine; c.lineWidth = 6;
    for (let i = 0; i < 11; i++) { const a = -0.25 - i * 0.36; c.beginPath(); c.moveTo(300 + Math.cos(a) * 30, 62 + Math.sin(a) * 26); c.lineTo(300 + Math.cos(a) * 150, 62 + Math.sin(a) * 150); c.stroke(); }
    c.restore();
    put(GP.head, o.body); put(GP.ear, o.shade);
    c.fillStyle = o.cheek; c.beginPath(); c.arc(428, 158, 17, 0, TAU); c.fill();
    c.strokeStyle = o.ink; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.arc(428, 116, 15, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.lineWidth = 4.5; c.beginPath(); c.moveTo(508, 176); c.quadraticCurveTo(492, 184, 474, 178); c.stroke();
    c.fillStyle = o.ink; c.beginPath(); c.ellipse(504, 157, 4, 6, -0.7, 0, TAU); c.fill();
    c.restore();
    // шарф
    c.lineCap = 'round'; c.strokeStyle = o.scarf; c.lineWidth = 38;
    c.beginPath(); c.moveTo(356, 196); c.quadraticCurveTo(394, 226, 432, 212); c.stroke();
    c.save(); c.translate(372, 214); c.rotate(0.12 + 0.12 * sin(p * 2 + 0.2)); c.fillStyle = o.scarf; c.fillRect(-20, 0, 38, 112);
    c.fillStyle = o.rug[1]; c.fillRect(-20, 72, 38, 9); c.fillRect(-20, 88, 38, 9);
    c.strokeStyle = o.scarf; c.lineWidth = 5; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-16 + i * 8, 112); c.lineTo(-17 + i * 8.5, 126); c.stroke(); }
    c.restore(); c.restore();
  }
  const GOAT = { body: C.cream, shade: '#EBD5BC', horn: C.gold, hornLine: '#B47B1E', ink: C.wine, cheek: C.pink, scarf: C.red, rug: [C.red, C.pink, C.wine] };

  /* ── елочный шар: узор натянут на сферу и вращается ────── */
  function ball(c, x, y, R, spin, kind, cols, swing, top) {
    c.save(); c.translate(x, top); c.rotate(swing); c.translate(0, y - top);
    c.strokeStyle = cols.thread; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -R - 34); c.lineTo(0, top - y - 40); c.stroke();
    let g = c.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 1.4); // мягкое свечение
    g.addColorStop(0, cols.glow + 'aa'); g.addColorStop(0.35, cols.glow + '40'); g.addColorStop(1, cols.glow + '00');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.4, 0, TAU); c.fill();
    c.fillStyle = C.gold; P.round(c, -R * 0.15, -R - 20, R * 0.3, 32, 7); c.fill();
    c.strokeStyle = C.gold; c.lineWidth = 6; c.beginPath(); c.arc(0, -R - 30, 13, 0, TAU); c.stroke();
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.save(); c.clip(); c.fillStyle = cols.a; c.fillRect(-R, -R, 2 * R, 2 * R);
    const pt = (lon, lat) => [R * Math.cos(lat) * Math.sin(lon), R * Math.sin(lat)];
    const patch = (pts, col) => {
      if (!pts.some(([l]) => Math.cos(l) > 0.02)) return;
      c.fillStyle = col; c.beginPath();
      pts.forEach(([l, t]) => { let m = Math.atan2(Math.sin(l), Math.cos(l)); m = clamp(m, -Math.PI / 2, Math.PI / 2); const q = pt(m, t); c.lineTo(q[0], q[1]); });
      c.closePath(); c.fill();
    };
    const edge = (a, b, n = 6) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    if (kind === 'rhomb') {
      const n = 12, dl = TAU / n, dt = Math.PI / 6;
      for (let r = -3; r <= 3; r++) for (let i = 0; i < n; i++) {
        const l = i * dl + spin * dl * 2, t = r * dt, u = [l, clamp(t - dt / 2, -1.57, 1.57)], d = [l, clamp(t + dt / 2, -1.57, 1.57)], a = [l - dl / 2, t], b = [l + dl / 2, t];
        if (Math.abs(t) > 1.5) continue;
        patch([...edge(u, b), ...edge(b, d), ...edge(d, a), ...edge(a, u)], (i + r) % 2 ? cols.b : cols.c);
      }
    } else if (kind === 'stripe') {
      const n = 16, dl = TAU / n;
      for (let i = 0; i < n; i += 2) { const l = i * dl + spin * dl * 2; patch([...edge([l, -1.57], [l, 1.57], 14), ...edge([l + dl, 1.57], [l + dl, -1.57], 14)], cols.b); }
      patch([...edge([-1.57, -0.2], [1.57, -0.2], 12), ...edge([1.57, 0.2], [-1.57, 0.2], 12)], cols.c);
    } else {
      for (let r = -2; r <= 2; r++) for (let i = 0; i < 10; i++) {
        const l = (i + (r & 1) / 2) * TAU / 10 + spin * TAU / 10, t = r * 0.5, z = Math.cos(l); if (z < 0.05) continue;
        const q = pt(l, t); c.save(); c.translate(q[0], q[1]); c.scale(z, Math.cos(t)); star(c, 0, 0, R * 0.17, 6, 0.42); c.fillStyle = (i + r) % 2 ? cols.b : cols.c; c.fill(); c.restore();
      }
    }
    g = c.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.05, 0, 0, R * 1.05); // объем
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.28, 'rgba(255,255,255,.08)'); g.addColorStop(0.62, 'rgba(60,5,20,.10)'); g.addColorStop(0.93, 'rgba(60,5,20,.55)'); g.addColorStop(1, 'rgba(255,190,130,.55)');
    c.fillStyle = g; c.fillRect(-R, -R, 2 * R, 2 * R);
    c.save(); c.translate(-R * 0.42, -R * 0.48); c.rotate(-0.75); c.scale(1, 0.5); g = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.24); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 0.24, 0, TAU); c.fill(); c.restore();
    c.restore(); c.restore();
  }
  function glitter(c, x, y, w, h, n, seed, p, col) {
    const r = rng(seed); c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = x + r() * w, b = y + r() * h, s = 1.5 + r() * 5, f = r(), v = 0.5 + 0.5 * sin(p * (1 + Math.floor(r() * 3)) + f);
      c.globalAlpha = v * v * 0.95; star(c, a, b, s * (0.6 + v), 4, 0.25); c.fill();
    }
    c.globalAlpha = 1;
  }
  /* Граненая звезда-подвеска, свет обходит грани по кругу. */
  function jewel(c, x, y, R, p, pal) {
    c.save(); c.translate(x, y - R * 2.4); c.rotate(0.05 * sin(p)); c.translate(0, R * 2.4);
    c.strokeStyle = pal[2]; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -R); c.lineTo(0, -y - 60); c.stroke();
    let g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.35); g.addColorStop(0, '#FFD28Acc'); g.addColorStop(1, '#FFD28A00'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.35, 0, TAU); c.fill();
    const lay = (r, inner, n, rot, a, b) => {
      for (let i = 0; i < n * 2; i++) {
        const t = rot + (i * Math.PI) / n - Math.PI / 2, u = t + Math.PI / n, q = i % 2 ? r * inner : r, s = i % 2 ? r : r * inner;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * q, Math.sin(t) * q); c.lineTo(Math.cos(u) * s, Math.sin(u) * s); c.closePath();
        c.fillStyle = i % 2 ? a : b; c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 1; c.stroke();
        c.fillStyle = `rgba(255,255,255,${0.42 * Math.pow(0.5 + 0.5 * Math.cos((t + u) / 2 - p * TAU), 5)})`; c.fill();
      }
    };
    lay(R * 0.8, 0.5, 8, Math.PI / 8, pal[0], pal[1]); lay(R, 0.34, 8, 0, pal[2], pal[3]); lay(R * 0.5, 0.45, 8, Math.PI / 8, pal[4], pal[0]);
    c.fillStyle = pal[2]; c.beginPath(); c.arc(0, 0, R * 0.09, 0, TAU); c.fill(); c.restore();
  }
  /* Бумажное зерно */
  let grainTile = null;
  function grain(c) {
    if (!grainTile) {
      grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256;
      const g = grainTile.getContext('2d'), d = g.createImageData(256, 256), r = rng(7);
      for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 17; }
      g.putImageData(d, 0, 0);
    }
    c.fillStyle = c.createPattern(grainTile, 'repeat'); c.fillRect(0, 0, W, H);
  }
  const bg = (c, col) => { c.fillStyle = col; c.fillRect(0, 0, W, H); };
  const outline = (c, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(); };

  /* ── восемь открыток ───────────────────────────────────── */
  const list = [
    { id: 'romb', name: 'Ромб', ink: C.wine, box: [CX, 756, 540, 640],
      pattern(c, p) {
        bg(c, C.pink); const w = 108, h = 151.2;
        for (let r = 0; r <= 20; r++) for (let q = 0; q <= 10; q++) {
          const x = q * w + (r % 2 ? w / 2 : 0), y = r * h / 2; if (r % 2) continue;
          const k = 1 - 0.55 * Math.pow(0.5 + 0.5 * sin(p - (x + y) / 1900), 6);
          rhomb(c, x, y, w * k, h * k); c.fillStyle = (q + r / 2) % 2 ? C.red : C.wine; c.fill();
        }
      },
      plaque(c) { P.notch(c, 180, 296, 720, 920, 74); c.fillStyle = C.cream; c.fill(); P.notch(c, 206, 322, 668, 868, 74); outline(c, C.red, 7); P.notch(c, 226, 342, 628, 828, 74); outline(c, C.wine, 2.5); },
      card(c, p) { lines(c, [{ t: 'С Новым', s: 150, dy: 670 }, { t: 'годом', f: 'script', s: 236, dy: 178, dx: 10, color: C.red }, { t: '2027', s: 92, dy: 190 }], CX, 0, C.wine);
        for (const s of [-1, 1]) { star(c, CX + s * 168, 1026, 24, 8, 0.4, p * TAU / 8 * s); c.fillStyle = C.red; c.fill(); } } },

    { id: 'marka', name: 'Марка', ink: C.wine, box: [CX, 930, 610, 420], pic: [CX - 8, 512, 0.6], disc: C.red, full: [CX, 756, 620, 800],
      pattern(c, p) { bg(c, C.sky); c.fillStyle = C.blue; for (let i = -2; i < 22; i++) c.fillRect(i * 108 + p * 108, 0, 54, H); },
      plaque(c) { P.stamp(c, 130, 206, 820, 1100, 14, 19); c.fillStyle = C.cream; c.fill(); },
      card(c, p) {
        c.save(); c.beginPath(); c.rect(196, 272, 688, 728); c.fillStyle = C.red; c.fill(); c.clip();
        c.fillStyle = C.cream; c.beginPath(); c.ellipse(CX, 1050, 560, 190, 0, 0, TAU); c.fill();
        const r = rng(11); for (let i = 0; i < 46; i++) { const x = 196 + r() * 688, y = ((r() + p * (1 + (i % 2))) % 1) * 760 + 250, s = 3 + r() * 6; c.beginPath(); c.arc(x + 14 * sin(p + r()), y, s, 0, TAU); c.fill(); }
        goat(c, 525, 690, 1.12, { ...GOAT, p, scarf: C.blue, rug: [C.blue, C.sky, C.wine], cheek: '#F28C8C' }); c.restore();
        lines(c, [{ t: 'Год козы', s: 122, dy: 1136 }, { t: 'упрямый, теплый, твой', f: 'script', s: 70, dy: 92, color: C.red }], CX, 0, C.wine);
      } },

    { id: 'poloska', name: 'Полоска', ink: C.wine, box: [CX, 756, 560, 640],
      pattern(c, p) { bg(c, C.red); c.fillStyle = C.wine; for (let i = -2; i < 12; i++) c.fillRect(i * 108 * 1 - p * 108, 0, 54, H); },
      plaque(c, p) {
        P.scallop(c, 190, 316, 700, 880, 7, 9); c.fillStyle = C.cream; c.fill(); outline(c, C.pink, 16);
        const pts = []; const n = 14, m = 18; for (let i = 0; i < n; i++) pts.push([216 + i * 648 / n, 342]); for (let i = 0; i < m; i++) pts.push([864, 342 + i * 828 / m]);
        for (let i = 0; i < n; i++) pts.push([864 - i * 648 / n, 1170]); for (let i = 0; i < m; i++) pts.push([216, 1170 - i * 828 / m]);
        pts.forEach(([x, y], i) => { const on = 0.5 + 0.5 * sin(p * 2 - i / 8); c.fillStyle = C.red; c.beginPath(); c.arc(x, y, 5 + on * 6, 0, TAU); c.fill(); });
      },
      card(c) { lines(c, [{ t: 'Пусть', f: 'script', s: 170, dy: 560, color: C.red }, { t: 'будет', s: 168, dy: 160 }, { t: 'тепло', s: 226, dy: 190 }, { t: 'весь 2027', f: 'script', s: 104, dy: 150, color: C.red }], CX, 0, C.wine); } },

    { id: 'klin', name: 'Клинья', ink: C.wine, box: [CX, 756, 500, 640],
      pattern(c, p) {
        bg(c, C.sky); const n = 6, w = W / n; c.fillStyle = C.red;
        for (let r = 0; r < 2; r++) for (let i = -1; i <= n; i++) { const y = r * H / 2, x = i * w + (r ? w / 2 : 0), s = 34 * sin(p + i / n + r / 2); c.beginPath(); c.moveTo(x, y + H / 2); c.lineTo(x + w / 2 + s, y); c.lineTo(x + w, y + H / 2); c.closePath(); c.fill(); }
      },
      plaque(c) { c.beginPath(); c.ellipse(CX, 756, 390, 540, 0, 0, TAU); c.fillStyle = C.cream; c.fill(); c.beginPath(); c.ellipse(CX, 756, 362, 512, 0, 0, TAU); outline(c, C.red, 6); },
      card(c) { lines(c, [{ t: 'Счастья', s: 176, dy: 640 }, { t: 'больше,', f: 'script', s: 164, dy: 152, color: C.red }, { t: 'чем планов', s: 118, dy: 142 }, { t: '2027', s: 84, dy: 158, color: C.red }], CX, 0, C.wine); } },

    { id: 'shashki', name: 'Шашки', ink: C.wine, box: [CX, 756, 500, 660],
      pattern(c, p) {
        const w = W / 8, h = H / 11, fills = [C.pink, C.wine, C.sky, C.wine];
        for (let r = 0; r < 11; r++) for (let q = 0; q < 8; q++) {
          const odd = (r + q) % 2; c.fillStyle = odd ? C.cream : fills[(r * 2 + q) % 4 + (r % 2 ? 0 : 0)] || C.wine; c.fillRect(q * w, r * h, w + 1, h + 1);
          const dark = !odd && c.fillStyle.toLowerCase() === C.wine.toLowerCase(), t = clamp(sin(p - (r + q) / 19) * 1.6 - 0.3, 0, 1), e = t * t * (3 - 2 * t);
          star(c, (q + 0.5) * w, (r + 0.5) * h, 37, 6, 0.45, e * Math.PI / 3 * (odd ? 1 : -1)); c.fillStyle = odd ? C.gold : dark ? C.cream : C.red; c.fill();
        }
      },
      plaque(c, p) { P.round(c, 135, 274.9, 810, 962.2, 2); c.fillStyle = C.cream; c.fill(); curl(c, 215, 355, 650, 802, p, C.wine); },
      card(c) { lines(c, [{ t: 'Загадай', s: 148, dy: 668 }, { t: 'и никому', f: 'script', s: 146, dy: 150, color: C.red }, { t: 'не говори', s: 126, dy: 142 }], CX, 0, C.wine); } },

    { id: 'goroh', name: 'Горох', ink: C.wine, box: [CX, 960, 540, 440], pic: [CX - 8, 545, 0.72], full: [CX, 830, 560, 800],
      pattern(c, p) { bg(c, C.plum); c.fillStyle = C.sky; const w = 180, h = 189; for (let r = -1; r <= 17; r++) for (let q = 0; q <= 6; q++) { c.beginPath(); c.arc(q * w + (r % 2 ? w / 2 : 0), r * h / 2 + p * h, 27, 0, TAU); c.fill(); } },
      plaque(c) { P.arch(c, 170, 210, 740, 1112); c.fillStyle = C.pink; c.fill(); P.arch(c, 198, 238, 684, 1056); outline(c, C.wine, 5); },
      card(c, p) {
        c.save(); P.arch(c, 201, 241, 678, 1050); c.clip(); c.fillStyle = C.cream; c.beginPath(); c.ellipse(CX, 1300, 520, 420, 0, 0, TAU); c.fill();
        c.fillStyle = C.wine; [[330, 470], [470, 350], [700, 400], [770, 560], [280, 640]].forEach(([x, y], i) => { star(c, x, y, 16 + 8 * sin(p * 2 + i / 5), 8, 0.35); c.fill(); });
        const k = 0.74; goat(c, 367, 800, k, { ...GOAT, p }); goat(c, 713, 800, k, { ...GOAT, p: p + 0.5, flip: true, scarf: C.blue, rug: [C.sky, C.blue, C.wine] });
        const b = 1 + 0.12 * Math.pow(0.5 + 0.5 * sin(p * 4), 3); c.translate(CX, 520); c.scale(b * 1.15, b * 1.15); c.fillStyle = C.red; c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-82, -14, -46, -70, 0, -32); c.bezierCurveTo(46, -70, 82, -14, 0, 44); c.fill(); c.restore();
        lines(c, [{ t: 'Вместе', s: 134, dy: 1112 }, { t: 'теплее', f: 'script', s: 156, dy: 122, color: C.red }], CX, 0, C.wine);
      } },

    { id: 'shary', name: 'Шары', ink: C.cream, cond: true, box: [CX, 1130, 860, 460],
      pattern(c, p) {
        bg(c, C.green);
        ball(c, 262, 400, 172, p, 'stripe', { a: C.cream, b: C.red, c: C.gold, glow: '#FF9A5A', thread: '#7FA08F' }, 0.03 * sin(p + 0.1), -200);
        ball(c, 820, 300, 146, p, 'star', { a: C.wine, b: C.pink, c: C.gold, glow: '#FF7F9A', thread: '#7FA08F' }, -0.035 * sin(p), -200);
        ball(c, 640, 640, 222, p, 'rhomb', { a: C.orange, b: C.cream, c: C.wine, glow: '#FFB05A', thread: '#7FA08F' }, 0.025 * sin(p + 0.35), -200);
        glitter(c, 40, 120, 1000, 800, 90, 5, p, '#FFE3AE');
      },
      plaque() {},
      card(c) {
        c.fillStyle = C.cream; c.textAlign = 'left'; c.font = font('cond', 316); c.fillText('С НОВЫМ', 58, 1190); c.fillText('ГОДОМ', 58, 1424);
        c.font = font('text', 33); ['Пусть все хрупкое', 'доедет целым,', 'а все тяжелое', 'останется в 2026'].forEach((t, i) => c.fillText(t, 776, 1290 + i * 43));
      } },

    { id: 'zvezda', name: 'Звезда', ink: C.cream, cond: true, box: [CX, 1150, 860, 430],
      pattern(c, p) { bg(c, C.orange); jewel(c, CX, 520, 348, p, [C.wine, C.red, C.cream, C.pink, C.gold]); glitter(c, 60, 80, 960, 860, 80, 9, p, '#FFF0D0'); },
      plaque() {},
      card(c) {
        c.fillStyle = C.cream; c.textAlign = 'center'; c.font = font('cond', 282); c.fillText('ГОРИ ЯРЧЕ', CX, 1240);
        c.font = font('text', 38); c.fillText('С Новым 2027 годом! Пусть света хватит', CX, 1342); c.fillText('и тебе, и тем, кто рядом', CX, 1392);
      } }
  ];
  /* Светлый постер под фигурку из ChatGPT. Только для мастерской, в общий список и на сайт не входит. */
  const svet = { id: 'svet', name: 'Светлая', ink: C.green, plaque() {}, pattern(c) { bg(c, '#FFF3E8'); },
    poster(c, p, o) {
      const f = o.figure, top = f && f.top || 0, bx = 1010, bh = 1010, x = 540;
      c.save(); c.translate(x, -260); c.rotate(0.022 * sin(p)); c.translate(-x, 260);
      if (f) {
        const pd = f.pad || 0, k = Math.min(bx / (f.width - pd * 1.3), bh / (f.height - pd * 1.3)) * (o.figureScale || 1) * 1.04, y = 190 - pd * k;
        const g = c.createLinearGradient(x - 9, 0, x + 9, 0); g.addColorStop(0, '#E9CF9C'); g.addColorStop(0.5, '#FFF0CF'); g.addColorStop(1, '#D9B877'); c.fillStyle = g; c.fillRect(x - 8, -300, 16, 300 + 196);
        c.drawImage(f, x - f.width * k / 2, y, f.width * k, f.height * k);
      } else ball(c, x, 660, 330, p, 'rhomb', { a: C.orange, b: C.cream, c: C.wine, glow: '#FFB05A', thread: '#D9B877' }, 0, -260);
      c.restore();
      if (o.text) para(c, o.text, CX, 1340, 960, 270, { f: 'cond', lh: 0.9, max: 200, color: C.green });
      else { c.fillStyle = C.green; c.textAlign = 'center'; c.font = font('cond', 180); c.fillText('С НОВЫМ ГОДОМ', CX, 1424); }
    } };
  const byId = Object.fromEntries([...list, svet].map((x) => [x.id, x]));

  function draw(c, id, o = {}) {
    const d = byId[id], p = (((o.p || 0) % 1) + 1) % 1, mode = o.mode || 'card';
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.lineJoin = 'round';
    d.pattern(c, p);
    if (d.poster) { if (mode === 'card' || mode === 'fortune') d.poster(c, p, o); }
    else if (mode !== 'back') {
      c.save(); d.plaque(c, p); c.restore();
      if (mode === 'card') d.card(c, p);
      if (mode === 'fortune') {
        const f = o.figure; let [x, y, w, h] = f && d.full || d.box;
        if (f && !d.cond) { const top = y - h / 2, fh = h * 0.62, k = Math.min(w / f.width, fh / f.height) * (o.figureScale || 1); c.drawImage(f, x - f.width * k / 2, top + fh - f.height * k + 8 * sin(p), f.width * k, f.height * k); y = top + h * 0.83; h *= 0.32; }
        if (d.pic && !f && d.disc) { c.fillStyle = d.disc; c.beginPath(); c.arc(CX, 500, 214, 0, TAU); c.fill(); }
        if (d.pic && !f) goat(c, ...d.pic, { ...GOAT, p, ...(d.disc ? { scarf: C.blue, rug: [C.blue, C.sky, C.wine] } : {}) });
        if (o.text) para(c, o.text, x, y, w, h, { f: d.cond ? 'cond' : 'text', lh: d.cond ? 0.92 : 1.2, max: d.cond ? 190 : 82, color: d.ink });
        if (o.sign) { const s = { romb: 1128, marka: 1236, poloska: 1108, klin: 1168, shashki: 1078, goroh: 1236, shary: 1452, zvezda: 1452 }[id]; c.font = font('text', 27); c.textAlign = 'center'; c.fillStyle = d.ink; c.globalAlpha = 0.8; c.fillText(o.sign, CX, s); c.globalAlpha = 1; }
      }
    }
    grain(c); c.restore();
  }
  const ready = () => Promise.all(Object.entries(FONT).flatMap(([k, f]) => ['Ая', '27A'].map((t) => document.fonts.load(font(k, 40), t))));
  root.Cards = { W, H, list, extra: [svet], draw, ready, star, rhomb, add: (d) => { byId[d.id] = d; }, colors: C, seconds: 6 };
})(window);
