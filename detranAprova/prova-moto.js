/* Prova de moto 8-bit. Uso:
 *   <script src="prova-moto.js" defer></script>
 *   <prova-moto nome="Ikaelly"></prova-moto>
 * Sem dependências. Tudo é desenhado pixel a pixel em 320x180. */
(function (root) {
  'use strict';

  const W = 320, H = 180, DUR = 37;

  /* ---------- cores ---------- */
  const hex = h => {
    const n = parseInt(h, 16);
    return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  };
  const C = {
    ink: hex('1d1530'), white: hex('fff8ec'), cream: hex('ecdcd0'), blue: hex('2568d8'),
    skin: hex('d99a6c'), skinD: hex('b8744c'), skinL: hex('efb788'), blush: hex('e07f68'),
    lip: hex('b8414f'), hair: hex('5a2a1c'), hairD: hex('3a1a18'), hairL: hex('9a4f28'), hairH: hex('c9773a'),
    jean: hex('34508f'), jeanD: hex('263a70'), red: hex('d8323c'), redD: hex('982038'), redL: hex('ff6d5a'),
    black: hex('2a2438'), grey: hex('6d6880'), greyL: hex('aaa6b8'), silver: hex('dcd9e2'),
    yellow: hex('ffcb3d'), orange: hex('f47a2c'), green: hex('3fae5a'), greenD: hex('24694f'),
    road: hex('4c4662'), roadD: hex('433d58'), roadL: hex('5a5372'), navy: hex('1b1a44'), gold: hex('d99a2b'),
  };

  /* ---------- mini motor de pixels ---------- */
  class Buf {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
    clear(c = 0) { this.d.fill(c); return this; }
    px(x, y, c) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const v = typeof c === 'function' ? c(x, y) : c;
      if (v) this.d[y * this.w + x] = v;
    }
    rect(x, y, w, h, c) {
      if (typeof c === 'number') {
        x = Math.round(x); y = Math.round(y);
        const x0 = Math.max(0, x), x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
        if (x1 > x0) for (let j = Math.max(0, y); j < y1; j++) this.d.fill(c, j * this.w + x0, j * this.w + x1);
        return;
      }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    }
    ell(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const a = (x - cx) / (rx + .3), b = (y - cy) / (ry + .3);
        if (a * a + b * b <= 1) this.px(x, y, c);
      }
    }
    disc(cx, cy, r, c) { this.ell(cx, cy, r, r, c); }
    line(x0, y0, x1, y1, c, t = 1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), o = (t - 1) / 2;
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        if (t === 1) this.px(x, y, c); else if (t < 4) this.rect(Math.round(x - o), Math.round(y - o), t, t, c);
        else this.disc(x, y, o, c);
      }
    }
    poly(p, c) {
      const ys = p.map(q => q[1]);
      for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
        const xs = [];
        for (let i = 0; i < p.length; i++) {
          const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
          if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.px(x, y, c);
      }
    }
    map(rows, x, y, pal) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) this.px(x + i, y + j, pal[r[i]]); }); }
    outline(c) {
      const w = this.w, s = pool('contorno', w, this.h).d; s.set(this.d);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!s[i] && ((x && s[i - 1]) || (x < w - 1 && s[i + 1]) || (y && s[i - w]) || (y < this.h - 1 && s[i + w]))) this.d[i] = c;
      }
      return this;
    }
    /* desenha src com a âncora (ax, ay) em (px, py); sx achata/espelha, rot gira */
    blit(src, px, py, ax = 0, ay = 0, sx = 1, rot = 0) {
      px = Math.round(px); py = Math.round(py);
      if (sx === 1 && !rot) {
        for (let y = 0; y < src.h; y++) {
          const Y = py - ay + y; if (Y < 0 || Y >= this.h) continue;
          for (let x = 0; x < src.w; x++) {
            const v = src.d[y * src.w + x], X = px - ax + x;
            if (v && X >= 0 && X < this.w) this.d[Y * this.w + X] = v;
          }
        }
        return;
      }
      const R = Math.max(src.w, src.h) + 4, co = Math.cos(rot), si = Math.sin(rot);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const u = Math.round((x * co + y * si) / sx + ax), v = Math.round(-x * si + y * co + ay);
        if (u >= 0 && v >= 0 && u < src.w && v < src.h) { const c = src.d[v * src.w + u]; if (c) this.px(px + x, py + y, c); }
      }
    }
  }

  /* buffers reaproveitados: nada é alocado durante a animação */
  const bufs = new Map();
  function pool(name, w, h) {
    const k = name + w + 'x' + h; let b = bufs.get(k);
    if (!b) bufs.set(k, b = new Buf(w, h));
    return b.clear();
  }

  /* ---------- fonte 5x7 (colunas em hex), com acentos ---------- */
  const F = {};
  ('A7E1111117E B7F49494936 C3E41414122 D7F4141221C E7F49494941 F7F09090901 G3E4149497A H7F0808087F I00417F4100 J2040413F01 ' +
   'K7F08142241 L7F40404040 M7F020C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S4649494931 T01017F0101 ' +
   'U3F4040403F V1F2040201F W3F4038403F X6314081463 Y0708700807 Z6151494543 03E5149453E 100427F4000 24261514946 32141454B31 ' +
   '41814127F10 52745454539 63C4A494930 70171090503 83649494936 9064949291E !00005F0000 .0060600000 ,0050300000 :0036360000 ' +
   '-0808080808 /2010080402 ?0201510906').split(' ').forEach(g => { F[g[0]] = g.slice(1).match(/../g).map(v => parseInt(v, 16)); });
  const MARK = { '\u0301': [[3, -3], [2, -2]], '\u0300': [[1, -3], [2, -2]], '\u0302': [[2, -3], [1, -2], [3, -2]],
    '\u0303': [[1, -3], [2, -3], [3, -2], [4, -3], [0, -2]], '\u0327': [[2, 7], [3, 8], [2, 9]] };
  const glyphs = s => String(s).toUpperCase().normalize('NFD');
  const textW = (s, k = 1) => [...glyphs(s)].filter(c => !MARK[c]).length * 6 * k - k;
  function text(b, s, x, y, c, k = 1, shadow = 0) {
    if (shadow) text(b, s, x + k, y + k, shadow, k);
    let cx = x;
    for (const ch of glyphs(s)) {
      if (MARK[ch]) { MARK[ch].forEach(([i, j]) => b.rect(cx - 6 * k + i * k, y + j * k, k, k, c)); continue; }
      const g = F[ch];
      if (g) g.forEach((col, i) => { for (let j = 0; j < 7; j++) if (col >> j & 1) b.rect(cx + i * k, y + j * k, k, k, c); });
      cx += 6 * k;
    }
  }

  /* ---------- texturas: estampa da roupa e cachos ---------- */
  const PRINT = ['.##.....#...', '####..#..#..', '####...##...', '.##.........', '......#.#.#.', '#..#.......#', '.##.#.##..##', '......##.#..', '#.#.#.....#.'];
  const print = (x, y) => PRINT[((y % 9) + 9) % 9][((x % 12) + 12) % 12] === '#' ? C.blue : C.white;
  const CURL = ['.ll..d.', 'l..l..d', '.d.l.dd', 'dd..ll.', '.dl..l.', 'd..l.d.'];
  const hair = (x, y) => {
    const v = CURL[((y % 6) + 6) % 6][(((x + (Math.floor(y / 6) & 1) * 3) % 7) + 7) % 7];
    return v === 'l' ? C.hairL : v === 'd' ? C.hairD : C.hair;
  };
  /* sol em espiral, igual ao da estampa */
  function sun(b, cx, cy, r, c, rays, a0 = 0) {
    for (let a = 0; a < 15; a += .06) { const q = r * a / 15; b.px(cx + Math.cos(a) * q, cy + Math.sin(a) * q, c); }
    for (let i = 0; i < rays; i++) {
      const a = a0 + i / rays * Math.PI * 2;
      b.line(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2), cx + Math.cos(a) * (r * 1.55 + 1), cy + Math.sin(a) * (r * 1.55 + 1), c);
    }
  }

  /* ---------- retrato 64x64 ---------- */
  function portrait(b, X, Y, smile, blink) {
    const id = 'retrato' + (smile ? 1 : 0) + (blink ? 1 : 0);
    let p = faces.get(id);
    if (!p) faces.set(id, p = drawFace(smile, blink));
    b.rect(X - 2, Y - 2, 68, 68, C.white); b.rect(X - 1, Y - 1, 66, 66, C.ink);
    b.blit(p, X, Y);
  }
  const faces = new Map();
  function drawFace(smile, blink) {
    const p = new Buf(64, 64).clear(hex('2f3d6b'));
    // luzinhas ao fundo
    for (let x = 0; x < 64; x++) p.px(x, 7 + Math.sin(x / 10) * 3, C.ink);
    [[6, 11], [55, 7], [60, 9]].forEach(([x, y]) => { p.disc(x, y, 2, C.gold); p.rect(x, y - 1, 1, 2, C.white); });
    // cabelo
    [[32, 20, 16, 15], [19, 27, 9, 12], [45, 27, 9, 12], [15, 39, 9, 10], [49, 39, 9, 10], [16, 48, 7, 7], [48, 48, 7, 7]]
      .forEach(e => p.ell(e[0], e[1], e[2], e[3], hair));
    // pescoço, ombros, blusa
    p.rect(27, 40, 11, 12, C.skinD);
    p.ell(32, 59, 25, 9, C.skin); p.rect(29, 46, 7, 8, C.skin);
    p.line(22, 53, 29, 54, C.skinD); p.line(35, 54, 42, 53, C.skinD);
    p.rect(12, 60, 41, 4, print); p.rect(13, 60, 39, 1, C.white);
    p.ell(7, 62, 7, 5, print); p.ell(57, 62, 7, 5, print);
    // tatuagem no ombro
    [[50, 54], [49, 55], [51, 55], [50, 56], [52, 53], [48, 53]].forEach(q => p.px(q[0], q[1], C.hairD));
    // cachos sobre os ombros
    [[13, 47, 5, 8], [51, 45, 5, 7]].forEach(e => p.ell(e[0], e[1], e[2], e[3], hair));
    // rosto
    p.ell(32, 27, 12, 13, C.skin); p.ell(32, 33, 10, 9, C.skin);
    p.ell(32, 18, 6, 2, C.skinL); p.rect(28, 42, 9, 1, C.skinD); p.rect(26, 41, 2, 1, C.skinD); p.rect(37, 41, 2, 1, C.skinD);
    p.ell(24, 33, 2, 1, C.blush); p.ell(40, 33, 2, 1, C.blush);
    // risca do cabelo e mechas emoldurando
    [[23, 16], [20, 22], [19, 29], [41, 16], [44, 22], [45, 29]].forEach(([x, y]) => p.disc(x, y, 3, hair));
    p.ell(26, 13, 6, 3, hair); p.ell(38, 13, 6, 3, hair); p.line(32, 6, 32, 14, C.hairD);
    // sobrancelhas arqueadas
    [[23, 22], [24, 21], [25, 20], [26, 20], [27, 20], [28, 21], [29, 21]].forEach(([x, y]) => { p.px(x, y, C.hairD); p.px(64 - x, y, C.hairD); });
    // olhos (espelhados)
    [1, -1].forEach(m => {
      const q = (x, y, c) => p.px(32 + m * x, y, c);
      if (blink) { for (let x = 4; x < 10; x++) q(x, 27, C.ink); return; }
      for (let x = 4; x < 10; x++) { q(x, 24, C.ink); for (let y = 25; y < 29; y++) q(x, y, C.white); }
      q(10, 24, C.ink); q(11, 23, C.ink); q(4, 25, C.skin); q(4, 28, C.skin); q(9, 28, C.skin);
      for (let y = 25; y < 29; y++) for (let x = 5; x < 9; x++) q(x, y, C.hair);
      q(6, 26, C.ink); q(7, 26, C.ink); q(6, 27, C.ink); q(7, 27, C.ink);
      for (let x = 5; x < 9; x++) q(x, 29, C.skinD);
      p.px(32 + m * 6 + (m > 0 ? 1 : 0), 25, C.white);
    });
    // nariz e boca
    p.rect(30, 32, 1, 1, C.skinD); p.rect(34, 32, 1, 1, C.skinD); p.rect(31, 33, 3, 1, C.skinD); p.rect(32, 27, 1, 4, C.skinL);
    if (smile) {
      p.map(['l.........l', 'llwwwwwwwll', '.lwwwwwwwl.', '..llllllll'.slice(0, 9) + '..', '...lllll...'], 27, 35, { l: C.lip, w: C.white });
      p.px(25, 35, C.skinD); p.px(39, 35, C.skinD);
    } else p.map(['l.ll.ll.l', '.lllllll.', '..lllll..'], 28, 36, { l: C.lip });
    return p;
  }

  /* ---------- cabeça de frente (24px) ---------- */
  function headFront(b, x, y, o) {
    [[0, -2, 11, 10], [-9, 5, 5, 7], [9, 5, 5, 7], [-9, 12, 5, 5], [9, 12, 5, 5]].forEach(e => b.ell(x + e[0], y + e[1], e[2], e[3], hair));
    b.rect(x - 9, y + 5, 19, 8, hair); b.rect(x - 2, y + 7, 5, 4, C.skinD);
    b.ell(x, y + 1, 7, 7, C.skin);
    if (!o.helmet) {
      b.ell(x - 4, y - 6, 4, 2, hair); b.ell(x + 4, y - 6, 4, 2, hair);
      b.rect(x - 7, y - 5, 2, 6, hair); b.rect(x + 6, y - 5, 2, 6, hair);
    }
    b.rect(x - 5, y - 2, 3, 1, C.hairD); b.rect(x + 3, y - 2, 3, 1, C.hairD);
    if (o.blink) { b.rect(x - 5, y + 1, 3, 1, C.ink); b.rect(x + 3, y + 1, 3, 1, C.ink); }
    else [-4, 3].forEach(i => { b.rect(x + i, y, 2, 3, C.ink); b.px(x + i, y, C.white); });
    b.rect(x - 6, y + 3, 2, 1, C.blush); b.rect(x + 5, y + 3, 2, 1, C.blush);
    b.rect(x - 2, y + 4, 5, 1, C.white); b.rect(x - 1, y + 5, 3, 1, C.lip); b.px(x - 3, y + 3, C.lip); b.px(x + 3, y + 3, C.lip);
    if (o.helmet) helmetFront(b, x, y - 1);
  }
  /* ---------- capacete: preto, roxo, rosa e branco, viseira fumê ---------- */
  const HP = { k: hex('17131f'), p: hex('7d5ce6'), d: hex('4a3a86'), m: hex('ff2462'), w: hex('d3dbd8'), v: hex('39374a'), V: hex('8785a0') };
  const H_SIDE = ['.......kkkkkkkk..........', '....kkkpppmmmwwkk........', '..kkpppppkkkmmmwwkk......', '.kkpppkkkkkkkkmmkwwk.....',
    'kkpppkdkdkdkpppmmkkkk....', '.kpppkkdkdkkppppkkmmkk...', '.kmpppkkkkkpppvvvmmmmk...', 'kkmmppppppppvvvvvvvvmmk..', 'kmkmmpppppppvvvvvvvvvvvk.',
    'kmkkmmppppppvVvvvvvvvvvk.', 'kmkkkmmpppppvVvvvvvvvvvv.', 'kmkkkkmmppkkvvVvvvvvvvvv.', 'kmpkmkkmmpkkkvvvvvvvvvvv.', 'kkppkmkmkmkmmkvvvvwvvvvv.',
    'kkpppkmkmkpppmmkvvvvvvvv.', 'kpppppkmkkkpppmmmkvvvvvv.', 'kkppppppkkkkpppkmmwwvvvv.', '.kkmmkpppppkkppkkmmwwwvk.', '..kkmmkppppppkwkkkmmwwwk.',
    '....kkkkkppppppkwkkkwwkk.', '.......kkkkkpppkddwkwwk..', '...........kkkkkkddkkkk..', '...............kkkkkk....'];
  const mirror = a => a.map(l => l + [...l.slice(0, -1)].reverse().join('').replace(/V/g, 'v'));
  const H_TOP = ['........kkkk', '......kkppkw', '....kkpppmkw', '...kpppmmkkw', '..kpppmmkkww', '..kppmmkkkww', '.kppmmkkkkkk', '.kpmmkkkkkkk'];
  const H_FRONT = mirror(H_TOP.concat(['kkpmkvvvvvvv', 'kppkvvvvvvvv', 'kppkvVvvvvvv', 'kpmkvVvvvvvv', 'kpmkvvVvvvvv', 'kppkvvvvvvvv', 'kkppkvvvvvvv',
    '.kpppkkvvvvv', '.kppmmwkkkkk', '..kppmmwwwkk', '..kkppmmwwkd', '...kkkpmmwkd', '.....kkkkkkk']));
  const H_BACK = mirror(H_TOP.concat(['kkpmmkkkkkkk', 'kpppmmkkkkkk', 'kppppmmkkkkk', 'kpppppmmkkkk', 'kkppppppmmkk', 'kmkkppppppmm', 'kmmkkppppppp',
    '.kmmkkkppppp', '.kkmmkkkkkkk', '..kkkkkkkkkk', '..kkkkkkkkkk']));
  const helmetFront = (b, x, y) => b.map(H_FRONT, x - 11, y - 12, HP);

  /* ---------- personagem em pé: 80x84, pés em (40, 78) ---------- */
  function standing(o) {
    const b = pool('empe', 80, 84), x = 40, y = 32, t = o.t;
    const step = o.walk ? Math.round(Math.sin(t * 16) * 2) : 0;
    // pernas
    b.rect(x - 6, y + 27, 5, 15 - Math.max(0, step), C.jean); b.rect(x + 2, y + 27, 5, 15 - Math.max(0, -step), C.jean);
    b.rect(x - 6, y + 27, 1, 14, C.jeanD); b.rect(x + 2, y + 27, 1, 14, C.jeanD);
    b.rect(x - 7, y + 27, 15, 4, C.jean); b.rect(x - 7, y + 26, 15, 1, C.jeanD);
    [[-8, Math.max(0, step)], [2, Math.max(0, -step)]].forEach(([i, u]) => {
      b.rect(x + i, y + 42 - u, 7, 3, C.white); b.rect(x + i, y + 45 - u, 7, 1, C.blue);
    });
    headFront(b, x, y - 3, o);
    // ombros e blusa ciganinha
    b.rect(x - 8, y + 8, 17, 5, C.skin); b.rect(x - 2, y + 6, 5, 3, C.skin);
    b.rect(x - 6, y + 12, 13, 14, print); b.rect(x - 7, y + 12, 15, 1, C.white); b.rect(x - 5, y + 19, 11, 1, C.cream);
    b.px(x + 8, y + 9, C.hairD); b.px(x + 7, y + 10, C.hairD); // tatuagem
    // braços: [cotovelo, mão]
    const wave = Math.round(Math.sin(t * 9) * 3);
    const L = o.arms === 'up' ? [[-15, 9], [-15, -4]] : [[-12, 19], [-9, 25]];
    const R = o.arms === 'up' ? [[15, 9], [16, -4]] : o.arms === 'wave' ? [[15, 11], [17 + wave, 0]] : o.arms === 'helmet' ? [[14, 9], [12, -2]] : [[12, 19], [9, 25]];
    [[L, -9], [R, 9]].forEach(([a, s]) => {
      b.line(x + a[0][0], y + a[0][1], x + a[1][0], y + a[1][1], C.skin, 3);
      b.disc(x + s, y + 14, 4, print); b.line(x + s, y + 14, x + a[0][0], y + a[0][1], print, 7);
      b.disc(x + a[1][0], y + a[1][1], 1.5, C.skinL);
    });
    b.rect(x + R[1][0] - 1, y + R[1][1] + 3, 3, 1, C.gold); // pulseira
    if (o.arms === 'helmet') helmetFront(b, x, y - 4 - o.lift);
    if (o.cnh) {
      const cx = x + 10, cy = y - 18;
      b.rect(cx, cy, 21, 14, C.green); b.rect(cx + 1, cy + 1, 19, 12, hex('d7f0cf'));
      b.rect(cx + 1, cy + 1, 19, 2, C.green); b.rect(cx + 3, cy + 5, 6, 7, C.hair); b.rect(cx + 5, cy + 6, 2, 4, C.skin);
      b.rect(cx + 11, cy + 5, 7, 1, C.greenD); b.rect(cx + 11, cy + 8, 7, 1, C.greenD); b.rect(cx + 11, cy + 11, 4, 1, C.greenD);
    }
    return b.outline(C.ink);
  }

  /* ---------- moto de lado + piloto: 100x92, chão em (50, 86) ---------- */
  function wheel(b, x, y, a) {
    b.disc(x, y, 10, C.black); b.disc(x, y, 8, C.silver); b.disc(x, y, 7, C.road);
    for (let i = 0; i < 9; i++) { const q = a + i * Math.PI * 2 / 9; b.line(x, y, x + Math.cos(q) * 7, y + Math.sin(q) * 7, C.greyL); }
    b.disc(x, y, 2, C.silver); b.px(x, y, C.black);
  }
  function bikeSide(o) {
    const b = pool('lado', 100, 92), X = 9, Y = 17, t = o.t;
    const l = (a, c, d, e, col, th) => b.line(X + a, Y + c, X + d, Y + e, col, th);
    const pg = (p, col) => b.poly(p.map(q => [q[0] + X, q[1] + Y]), col);
    wheel(b, X + 20, Y + 58, o.a); wheel(b, X + 62, Y + 58, o.a);
    // para-lamas
    for (let q = -2.95; q < -.75; q += .04) b.rect(X + 62 + Math.cos(q) * 12, Y + 58 + Math.sin(q) * 12, 2, 2, C.red);
    for (let q = -2.9; q < -1; q += .04) b.rect(X + 20 + Math.cos(q) * 12, Y + 58 + Math.sin(q) * 12, 2, 2, C.black);
    // balança, amortecedor, garfo
    l(20, 58, 38, 54, C.grey, 2); l(21, 57, 25, 46, C.black, 3); l(21, 56, 24, 48, C.silver, 1); l(62, 58, 55, 38, C.greyL, 3);
    // motor deitado da Pop: cárter atrás, cilindro apontando para a frente
    b.rect(X + 31, Y + 49, 11, 9, C.grey); b.disc(X + 36, Y + 54, 4, C.greyL); b.disc(X + 36, Y + 54, 2, C.grey);
    b.rect(X + 42, Y + 50, 8, 6, C.grey); for (let i = 0; i < 4; i++) b.rect(X + 42 + i * 2, Y + 50, 1, 6, C.silver);
    // escapamento baixo com protetor
    l(47, 56, 42, 60, C.silver, 2); l(42, 60, 30, 60, C.silver, 2); l(30, 60, 11, 58, C.black, 4); l(27, 59, 15, 58, C.silver, 1);
    // carenagem: lateral sob o banco, túnel baixo e escudo frontal
    pg([[8, 38], [22, 38], [37, 41], [39, 48], [30, 50], [20, 47], [11, 43]], C.red);
    pg([[35, 42], [44, 45], [50, 40], [51, 47], [45, 51], [35, 50]], C.red);
    pg([[51, 32], [56, 33], [58, 42], [53, 53], [47, 53], [49, 43]], C.red); l(56, 34, 57, 41, C.redL, 1); l(52, 36, 50, 50, C.redD, 1);
    l(36, 49, 46, 50, C.redD, 1); l(12, 43, 20, 46, C.redD, 1);
    const POP = ['###.###.###', '#.#.#.#.#.#', '###.#.#.###', '#...#.#.#..', '#...###.#..'];
    b.map(o.flip ? POP.map(q => [...q].reverse().join('')) : POP, X + 13, Y + 39, { '#': C.white });
    // banco reto e comprido, alça, lanterna
    pg([[12, 34], [25, 34], [38, 37], [38, 42], [24, 39], [12, 38]], C.black); l(14, 34, 25, 34, C.grey, 1);
    l(6, 35, 13, 37, C.greyL, 2); b.rect(X + 6, Y + 39, 3, 4, C.yellow);
    // guidão carenado com farol, retrovisor
    pg([[50, 28], [57, 28], [61, 32], [59, 37], [52, 36]], C.red); b.rect(X + 58, Y + 29, 4, 7, hex('fff2a8')); b.rect(X + 57, Y + 29, 1, 7, C.silver);
    l(52, 30, 47, 30, C.black, 2); l(53, 28, 54, 22, C.grey, 1); b.rect(X + 52, Y + 20, 5, 3, C.black);
    if (o.rider) {
      const f = i => Math.round(Math.sin(t * 13 + i) * o.wind);
      // cachos ao vento
      [[30, 10, 6], [27, 15, 6], [24, 20, 5], [21, 24, 4], [30, 19, 5]].forEach(([x, y, r], i) => b.disc(X + x - o.wind * i * .6, Y + y + f(i), r, hair));
      // perna
      l(30, 38, 43, 42, C.jean, 8); l(43, 42, 39, 54, C.jean, 6); l(31, 41, 42, 45, C.jeanD, 1);
      b.rect(X + 36, Y + 55, 9, 3, C.white); b.rect(X + 36, Y + 58, 9, 1, C.blue);
      // tronco, ombro, manga, braço
      l(31, 35, 35, 25, print, 10); l(35, 21, 38, 21, C.skin, 6); b.px(X + 36, Y + 20, C.hairD); b.px(X + 35, Y + 21, C.hairD);
      l(42, 31, 48, 30, C.skin, 3); l(37, 25, 41, 30, print, 8); b.rect(X + 45, Y + 29, 1, 3, C.gold); b.rect(X + 48, Y + 29, 3, 3, C.skinL);
      b.map(H_SIDE, X + 28, Y - 4, HP);
    }
    return b.outline(C.ink);
  }

  /* ---------- moto + piloto de costas: 60x92, chão em (30, 86) ---------- */
  function bikeBack(o) {
    const b = pool('costas', 60, 92), x = 30, sway = Math.round(Math.sin(o.t * 11));
    b.rect(x - 3, 64, 7, 22, C.black); for (let i = 0; i < 6; i++) b.rect(x - 3 + (i & 1) * 4, 68 + (i * 3 + Math.floor(o.a * 6)) % 17, 3, 1, C.grey);
    b.rect(x - 14, 45, 29, 2, C.black); b.line(x - 13, 45, x - 16, 38, C.grey); b.line(x + 14, 45, x + 17, 38, C.grey);
    b.rect(x - 19, 35, 5, 4, C.black); b.rect(x + 15, 35, 5, 4, C.black);
    b.rect(x + 5, 73, 4, 6, C.silver);
    // pernas
    b.line(x - 6, 57, x - 10, 64, C.jean, 7); b.line(x + 7, 57, x + 11, 64, C.jean, 7);
    b.rect(x - 13, 67, 5, 9, C.jean); b.rect(x + 9, 67, 5, 9, C.jean); b.rect(x - 14, 76, 6, 3, C.white); b.rect(x + 9, 76, 6, 3, C.white);
    b.ell(x, 60, 7, 5, C.black); b.rect(x - 5, 62, 11, 6, C.red); b.rect(x - 3, 63, 7, 3, C.yellow);
    b.rect(x - 4, 70, 9, 6, C.white); b.rect(x - 2, 72, 5, 2, C.navy);
    // tronco e braços
    b.rect(x - 7, 37, 15, 20, print); b.rect(x - 8, 34, 17, 4, C.skin);
    b.line(x - 11, 42, x - 13, 45, C.skin, 3); b.line(x + 12, 42, x + 14, 45, C.skin, 3);
    b.disc(x - 9, 39, 4, print); b.disc(x + 10, 39, 4, print);
    // cabelo e capacete
    [[0, 30, 9], [-5, 36, 6], [6, 36, 6], [0, 41, 6]].forEach(([i, y, r], k) => b.disc(x + i + (k > 0 ? sway : 0), y, r, hair));
    b.map(H_BACK, x - 11, 11, HP);
    return b.outline(C.ink);
  }

  function examiner(t, thumb) {
    const b = pool('examinador', 50, 70), x = 25;
    b.rect(x - 6, 46, 5, 15, C.black); b.rect(x + 2, 46, 5, 15, C.black); b.rect(x - 7, 61, 6, 3, C.hairD); b.rect(x + 2, 61, 6, 3, C.hairD);
    b.rect(x - 7, 26, 15, 21, hex('8fb8d8')); b.rect(x - 7, 27, 5, 18, C.yellow); b.rect(x + 3, 27, 5, 18, C.yellow); b.rect(x - 7, 38, 15, 2, C.white);
    b.rect(x - 2, 22, 5, 5, hex('8a5638')); b.disc(x, 16, 8, hex('a86c48')); b.rect(x - 9, 8, 18, 4, C.navy); b.ell(x, 8, 8, 4, C.navy); b.rect(x - 13, 12, 13, 2, C.navy);
    b.rect(x - 5, 15, 2, 3, C.ink); b.rect(x + 1, 15, 2, 3, C.ink); b.rect(x - 4, 20, 6, 1, thumb ? C.white : C.ink);
    b.line(x + 9, 29, x + 9, 38, hex('8fb8d8'), 4); b.line(x + 8, 39, x, 39, hex('a86c48'), 3);
    if (thumb) { b.line(x - 9, 29, x - 14, 31, hex('8fb8d8'), 4); b.line(x - 14, 31, x - 15, 23, hex('a86c48'), 3); b.rect(x - 17, 19, 4, 4, hex('a86c48')); b.rect(x - 15, 16, 2, 4, hex('a86c48')); }
    else b.line(x - 9, 29, x - 6, 39, hex('8fb8d8'), 4);
    b.rect(x - 5, 32, 10, 12, C.hairL); b.rect(x - 4, 34, 8, 9, C.white); for (let i = 0; i < 3; i++) b.rect(x - 3, 36 + i * 2, 5, 1, C.grey);
    return b.outline(C.ink);
  }

  /* ---------- percurso ---------- */
  const LANE = 140, CONES = [300, 372, 444, 516, 588], PLANK = [712, 872], BUMPS = [932, 1016];
  const E = { x: 1190, y: 138, a: 108, b: 25, t0: 19.4, t1: 26.6 };
  const KEYS = [[6.4, 170], [7.4, 220], [12.1, 640], [12.9, 700], [15.3, 880], [16, 925], [17.5, 1020], [19.4, 1190], [26.6, 1190], [28.9, 1410]];
  const HOP0 = 5.5, HOP1 = 6, OFF0 = 29.7, OFF1 = 30.3;
  const STAGES = [['CONES', 12], ['PRANCHA', 15.3], ['SONORIZADOR', 17.5], ['OITO', 26.6]];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const plankH = x => 5 * smooth(Math.min(x - PLANK[0], PLANK[1] - x) / 11);
  const bumpH = x => x > BUMPS[0] && x < BUMPS[1] ? 2 * Math.max(0, Math.sin((x - BUMPS[0]) / 12 * Math.PI * 2)) : 0;
  const ground = x => plankH(x) + bumpH(x);

  /* interpolação cúbica monotônica: a velocidade muda sem trancos */
  const V8 = E.a * Math.PI * 2 / (E.t1 - E.t0);
  const SLOPE = KEYS.map(([t, x], i) => {
    if (i === 0 || i === KEYS.length - 1) return 0;
    if (t === E.t0 || t === E.t1) return V8;
    const a = (x - KEYS[i - 1][1]) / (t - KEYS[i - 1][0]), b = (KEYS[i + 1][1] - x) / (KEYS[i + 1][0] - t);
    return 2 * a * b / (a + b);
  });
  function roadX(t) {
    const n = KEYS.length - 1;
    if (t <= KEYS[0][0]) return KEYS[0][1];
    if (t >= KEYS[n][0]) return KEYS[n][1];
    let i = 0; while (t >= KEYS[i + 1][0]) i++;
    const [t0, x0] = KEYS[i], [t1, x1] = KEYS[i + 1], d = t1 - t0, u = (t - t0) / d, v = 1 - u;
    return x0 * (1 + 2 * u) * v * v + SLOPE[i] * d * u * v * v + x1 * u * u * (3 - 2 * u) - SLOPE[i + 1] * d * u * u * v;
  }
  function ride(t) {
    const moving = t > KEYS[0][0] && t < KEYS[KEYS.length - 1][0];
    if (t >= E.t0 && t < E.t1) {
      const u = (t - E.t0) / (E.t1 - E.t0) * Math.PI * 2, ease = smooth(Math.min(u, Math.PI * 2 - u) / .5);
      return { x: E.x + E.a * Math.sin(u), y: E.y + E.b * Math.sin(2 * u) * ease, h: Math.atan2(4 * E.b * Math.cos(2 * u), E.a * Math.cos(u)), dist: u * 90, rot: 0, z: 0, moving };
    }
    const x = roadX(t);
    let y = LANE + (E.y - LANE) * smooth((x - 1040) / 100);
    if (x > 264 && x < 624) y = LANE + 17 * Math.sin(Math.PI * (x - 264) / 72) * smooth(Math.min(x - 264, 624 - x) / 32);
    const zr = ground(x - 21), zf = ground(x + 21);
    let rot = -Math.atan2(zf - zr, 42);
    if (t > 6.4 && t < 7.1) rot -= .16 * Math.sin((t - 6.4) / .7 * Math.PI); // arrancada
    return { x, y, h: 0, dist: x, rot, z: (zr + zf) / 2, moving };
  }
  function camera(t, x) {
    if (t < E.t0) return clamp(x - 130, 20, E.x - 160);
    if (t < E.t1) return E.x - 160;
    return Math.max(E.x - 160, x - 160);
  }

  /* ---------- cenário (pré-desenhado uma vez) ---------- */
  let sky, city, yard, coneSpr;
  const lights = [];
  function build() {
    const cols = ['2b2a5e', '47336f', '743f82', 'a84c83', 'd9627a', 'f08a66', 'fbb768'].map(hex);
    sky = new Buf(W, 100);
    for (let y = 0; y < 100; y++) for (let x = 0; x < W; x++) {
      const v = y / 100 * 6.6, i = Math.floor(v), f = v - i, dith = [[.1, .6], [.85, .35]][y & 1][x & 1];
      sky.d[y * W + x] = cols[Math.min(6, i + (f > dith ? 1 : 0))];
    }
    sky.disc(246, 52, 20, hex('ffd877')); sun(sky, 246, 52, 15, C.orange, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; sky.line(246 + Math.cos(a) * 23, 52 + Math.sin(a) * 23, 246 + Math.cos(a) * (i & 1 ? 26 : 30), 52 + Math.sin(a) * (i & 1 ? 26 : 30), hex('ffd877')); }

    city = new Buf(640, 100);
    for (let x = 0, s = 7; x < 640;) {
      s = (s * 73 + 41) % 211; const w = 14 + s % 19, h = 14 + (s * 7) % 30;
      city.rect(x, 88 - h, w, h + 12, s & 1 ? hex('57336f') : hex('4a2d66'));
      for (let j = 0; j < h - 5; j += 5) for (let i = 3; i < w - 3; i += 4) if ((s + i * 5 + j * 3) % 7 < 2) city.rect(x + i, 91 - h + j, 2, 2, hex('ffcf70'));
      x += w + (s % 3) * 4;
    }

    yard = new Buf(1600, H);
    const wall = 72, base = 96;
    // palmeiras
    for (let k = 0; k < 9; k++) {
      const x = 60 + k * 185, top = 34 + (k * 5) % 12;
      for (let y = top; y < wall; y++) yard.rect(x + Math.round(Math.sin(y / 14) * 2), y, 3, 1, y % 4 ? hex('5b3350') : hex('43264a'));
      const tx = x + Math.round(Math.sin(top / 14) * 2) + 1;
      [[-17, 6], [-13, -4], [-5, -9], [7, -9], [14, -3], [17, 7], [-9, 11], [10, 12]].forEach(([dx, dy]) => {
        for (let i = 0; i <= 12; i++) { const u = i / 12; yard.rect(tx + dx * u, top + dy * u + 5 * u * u, 2, 2 + (i % 2 && i < 11 ? 2 : 0), i % 3 ? C.greenD : C.green); }
      });
    }
    // muro
    yard.rect(0, wall, 1600, base - wall, hex('ead2b8')); yard.rect(0, wall, 1600, 3, hex('fff0d8')); yard.rect(0, base - 8, 1600, 8, C.blue); yard.rect(0, base - 9, 1600, 1, C.white);
    for (let x = 0; x < 1600; x += 64) yard.rect(x, wall + 3, 1, base - wall - 12, hex('cdae98'));
    // calçada, grama
    yard.rect(0, base, 1600, 4, hex('b9a9b0')); for (let x = 0; x < 1600; x += 12) yard.rect(x, base, 1, 4, C.grey);
    yard.rect(0, base + 4, 1600, 1, C.ink);
    // asfalto
    yard.rect(0, base + 5, 1600, H - base - 5, C.road);
    for (let i = 0; i < 2600; i++) { const x = (i * 7919) % 1600, y = base + 6 + (i * 104729) % (H - base - 6); yard.px(x, y, i & 1 ? C.roadD : C.roadL); }
    yard.rect(0, 172, 1600, 2, C.yellow);
    // letreiros
    const sign = (x, s, bg, fg) => { const w = textW(s) + 10; yard.rect(x, wall - 4, w, 15, C.ink); yard.rect(x + 1, wall - 3, w - 2, 13, bg); text(yard, s, x + 5, wall, fg); };
    sign(196, 'PÁTIO DE PROVAS', C.white, C.blue); sign(410, 'DEVAGAR NOS CONES', C.yellow, C.ink); sign(756, 'OLHAR PRA FRENTE!', C.yellow, C.ink);
    sign(1140, 'MANTENHA O 8', C.yellow, C.ink); sign(1384, 'CHEGADA', C.red, C.white);
    // largada
    for (let y = 112; y < 168; y++) yard.rect(222, y, 5, 1, C.white);
    text(yard, 'INÍCIO', 232, 156, C.white);
    // corredor dos cones
    for (let x = 262; x < 632; x += 12) { yard.rect(x, 112, 7, 1, C.white); yard.rect(x, 168, 7, 1, C.white); }
    // prancha
    yard.rect(PLANK[0], LANE + 1, PLANK[1] - PLANK[0], 5, C.ink);
    yard.poly([[PLANK[0], LANE + 1], [PLANK[0] + 9, LANE - 6], [PLANK[1] - 9, LANE - 6], [PLANK[1], LANE + 1]], hex('d99550'));
    yard.rect(PLANK[0] + 1, LANE + 1, PLANK[1] - PLANK[0] - 2, 3, hex('9a5a34'));
    for (let x = PLANK[0] + 24; x < PLANK[1] - 12; x += 22) yard.rect(x, LANE - 5, 1, 6, hex('b87440'));
    // sonorizadores
    for (let x = BUMPS[0]; x < BUMPS[1]; x += 12) { yard.poly([[x + 6, 118], [x + 11, 118], [x + 5, 164], [x, 164]], C.yellow); yard.line(x + 11, 119, x + 5, 164, C.gold); }
    // oito
    [[C.white, 17, 9], [C.roadL, 15, 7]].forEach(([c, rx, ry]) => {
      for (let u = 0; u < 6.29; u += .012) yard.ell(E.x + E.a * Math.sin(u), E.y + E.b * Math.sin(2 * u), rx, ry, c);
    });
    for (let u = 0; u < 6.28; u += .2) yard.rect(E.x + E.a * Math.sin(u) - 1, E.y + E.b * Math.sin(2 * u), 3, 1, C.yellow);
    // faixa de chegada
    for (let y = 112; y < 168; y += 4) for (let i = 0; i < 3; i++) yard.rect(1448 + i * 4, y, 4, 4, (y / 4 + i) & 1 ? C.white : C.ink);
  }

  /* varal: quatro fases de pisca-pisca, já prontas */
  function buildLights() {
    for (let f = 0; f < 4; f++) {
      const b = new Buf(1600, 34);
      for (let w = 0; w < 1600; w++) {
        const s = (w % 92) / 92, y = 4 + Math.round(32 * s * (1 - s));
        if (w % 92 === 0) b.rect(w, 0, 2, 34, C.ink);
        b.px(w, y, C.ink);
        if (w % 23 === 12) { const on = (Math.floor(w / 23) + f) % 4; b.rect(w - 1, y + 1, 3, 3, on ? C.yellow : C.gold); if (on) b.px(w, y + 2, C.white); }
      }
      lights.push(b);
    }
    coneSpr = new Buf(20, 24); cone(coneSpr, 10, 19);
  }

  function cone(b, x, y) {
    b.rect(x - 8, y - 1, 16, 4, C.ink); b.rect(x - 7, y - 1, 14, 3, C.orange);
    for (let j = 0; j < 18; j++) { const w = 1 + Math.floor(j / 3.4); b.rect(x - w - 1, y - 18 + j, w * 2 + 2, 1, C.ink); b.rect(x - w, y - 18 + j, w * 2, 1, (j > 5 && j < 9) || (j > 12 && j < 15) ? C.white : C.orange); }
  }
  /* peças pequenas desenhadas uma vez e guardadas */
  const bits = new Map();
  function shadow(out, x, y, rx, ry) {
    const id = 'sombra' + rx + '_' + ry; let b = bits.get(id);
    if (!b) {
      bits.set(id, b = new Buf(rx * 2 + 1, ry * 2 + 1));
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if (i * i / rx / (rx + .5) + j * j / ry / (ry + 1) < .95) b.px(rx + i, ry + j, C.ink);
    }
    out.put(id, b, x - rx, y - ry);
  }
  function puff(out, x, y, rad, light) {
    const id = 'fumaca' + rad + light; let b = bits.get(id);
    if (!b) { bits.set(id, b = new Buf(9, 9)); b.disc(4, 4, rad, light ? C.silver : C.greyL); }
    out.put(id, b, x - 4, y - 4);
  }

  function panel(b, x, y, w, h) {
    b.rect(x + 1, y, w - 2, h, C.white); b.rect(x, y + 1, w, h - 2, C.white); b.rect(x + 2, y + 2, w - 4, h - 4, C.navy);
  }

  /* ---------- um quadro da animação ----------
   * "out.put(id, buffer, x, y, muda)" recebe posições fracionadas: o desenho
   * continua em pixels grandes, mas o movimento usa os pixels reais da tela. */
  function render(out, t, nome) {
    if (!sky) { build(); buildLights(); }
    t = ((t % DUR) + DUR) % DUR;
    const r = ride(t), cam = camera(t, r.x), blink = t % 2.7 < .12;
    out.put('ceu', sky, 0, 0);
    const cx = (cam * .18) % 640; out.put('cidade', city, -cx, 0); if (cx > 320) out.put('cidade', city, 640 - cx, 0);
    const fase = Math.floor(t * 3) % 4; out.put('luzes' + fase, lights[fase], -cam, 42);
    out.put('patio', yard, -cam, 0);

    // objetos ordenados por profundidade
    const items = [];
    CONES.forEach(x => { if (Math.abs(x - cam - 160) < 180) items.push([LANE, () => out.put('cone', coneSpr, x - cam - 10, LANE - 19)]); });
    const riding = t >= HOP1 && t < OFF0;
    items.push([r.y + .1, () => {
      const sx = r.x - cam, sy = r.y, c = Math.cos(r.h), back = Math.abs(c) < .36 && r.h < 0;
      const o = { t, a: r.dist / 10, rider: riding, wind: r.moving ? 2 : 0, blink, flip: c < 0 };
      const idle = riding && !r.moving ? Math.floor(t * 14) & 1 : 0;
      const k = clamp(.62 + (Math.abs(c) - .36) * 1.15, .62, 1);
      shadow(out, sx, sy + 1, back ? 12 : Math.round(34 * k), 3);
      if (back) out.put('costas', bikeBack(o), sx - 30, sy - 85, true);
      else {
        const side = bikeSide(o), y = sy + 1 - r.z - idle;
        if (k === 1 && c > 0 && Math.abs(r.rot) < .004) out.put('lado', side, sx - 50, y - 86, true);
        else { const g = pool('girado', 124, 112); g.blit(side, 62, 100, 50, 86, c < 0 ? -k : k, r.rot); out.put('girado', g, sx - 62, y - 100, true); }
      }
      if (riding && t < 8.2) for (let i = 0; i < 6; i++) {
        const q = (t * 1.6 + i / 6) % 1, px = (t < 6.4 ? 170 : Math.min(r.x, 185 + i * 8)) - 42 - q * 34 - cam;
        puff(out, px, sy - 8 - q * 14, Math.round(1 + (1 - q) * 2.5), i & 1);
      }
    }]);
    // ela em pé, antes e depois
    if (t < HOP1) items.push([LANE + 4, () => {
      const u = clamp((t - HOP0) / (HOP1 - HOP0), 0, 1), x = 112 + 52 * u - cam, y = LANE + 4 - Math.sin(u * Math.PI) * 26 - 18 * u;
      const put = t > 3.8 && t < 4.9, lift = put ? Math.round(16 * (1 - clamp((t - 4.1) / .7, 0, 1))) : 0;
      shadow(out, x, LANE + 4, 11, 2);
      out.put('empe', standing({ t, blink, helmet: t >= 4.9, lift, arms: put ? 'helmet' : t < 3.4 ? 'wave' : u ? 'up' : '' }), x - 40, y - 78, true);
    }]);
    if (t >= OFF0) items.push([LANE + 8, () => {
      const u = clamp((t - OFF0) / (OFF1 - OFF0), 0, 1), done = t > OFF1 + .3;
      const jump = done ? Math.abs(Math.sin((t - OFF1 - .3) * 5)) * 9 : Math.sin(u * Math.PI) * 24 + 18 * (1 - u);
      const x = 1404 - 72 * u - cam;
      shadow(out, x, LANE + 8, 11, 2);
      out.put('empe', standing({ t, blink, helmet: !done, arms: done || u < 1 ? 'up' : '', cnh: done }), x - 40, LANE + 8 - jump - 78, true);
    }]);
    if (cam > 1150) items.push([128, () => { shadow(out, 1500 - cam, 128, 10, 2); out.put('examinador', examiner(t, t > OFF1), 1475 - cam, 65, true); }]);
    items.sort((p, q) => p[0] - q[0]).forEach(i => i[1]());

    // textos e painéis, numa camada própria
    const b = pool('painel', W, H);
    // painel com as etapas
    if (t >= HOP1 && t < OFF1 + .3) {
      b.rect(0, 0, W, 17, C.navy); b.rect(0, 17, W, 1, C.white);
      let x = 9;
      STAGES.forEach(([s, end], i) => {
        const ok = t > end, cur = !ok && (i === 0 || t > STAGES[i - 1][1]);
        b.rect(x, 4, 9, 9, ok ? C.green : cur ? C.yellow : C.grey); b.rect(x + 1, 5, 7, 7, ok ? C.green : C.navy);
        if (ok) { b.line(x + 2, 8, x + 3, 10, C.white); b.line(x + 3, 10, x + 7, 6, C.white); } else if (cur && Math.floor(t * 4) & 1) b.rect(x + 3, 7, 3, 3, C.yellow);
        text(b, s, x + 13, 5, ok || cur ? C.white : C.greyL);
        x += 13 + textW(s) + 21;
        const dt = t - end;
        if (dt > 0 && dt < 1) text(b, 'BOA!', clamp(r.x - cam - 22, 4, W - 50), Math.round(r.y - 92 - dt * 10), C.yellow, 2, C.ink);
      });
    }
    // falas
    if (t < HOP1 - .4) {
      panel(b, 66, 14, 248, 46); portrait(b, 6, 6, t < 3.6, blink);
      const say = s => s.slice(0, Math.max(0, Math.floor((t - .7) * 22)));
      text(b, nome, 82, 23, C.yellow); text(b, say('HOJE TEM PROVA DE MOTO!'), 82, 37, C.white);
      const s2 = 'CAPACETE E BORA!'; text(b, s2.slice(0, Math.max(0, Math.floor((t - 2.6) * 22))), 82, 49, C.white);
    }
    if (t > 6 && t < 6.9) { const s = t < 6.4 ? 'PREPARA...' : 'VAI!'; text(b, s, Math.round((W - textW(s, 3)) / 2), 28, t < 6.4 ? C.white : C.yellow, 3, C.ink); }
    if (t > OFF1 + .3) {
      const q = t - OFF1 - .3;
      for (let i = 0; i < 70; i++) {
        const y = ((i * 53) % 190) + q * (34 + i % 5 * 7) - 190, yy = y < 0 ? y : y % 190;
        if (yy > 0) b.rect((i * 97) % W + Math.sin(q * 3 + i) * 6, yy, 2, (Math.floor(q * 8) + i) & 1 ? 3 : 1, [C.yellow, C.red, C.blue, C.green, C.white][i % 5]);
      }
      panel(b, 66, 12, 248, 48); portrait(b, 6, 6, true, blink);
      text(b, 'APROVADA!', 82, 21, Math.floor(q * 6) & 1 ? C.yellow : C.white, 3, C.redD);
      text(b, 'A CNH É MINHA!', 82, 48, C.white);
    }
    // cortina entre uma volta e outra
    const w = t < .5 ? 1 - t / .5 : t > DUR - .5 ? 1 - (DUR - t) / .5 : 0;
    if (w > 0) for (let y = 0; y < H; y += 10) for (let x = 0; x < W; x += 10) if (((x + y) / 10 % 9) / 9 < w * 1.1) b.rect(x, y, 10, 10, C.ink);
    out.put('painel', b, 0, 0, true);
  }

  /* ---------- componente para a página ---------- */
  if (typeof HTMLElement !== 'undefined' && root.customElements && !customElements.get('prova-moto')) {
    customElements.define('prova-moto', class extends HTMLElement {
      connectedCallback() {
        if (this.shadowRoot) { this.start(); return; }
        const s = this.attachShadow({ mode: 'open' });
        s.innerHTML = `<style>
          :host{display:block;position:relative;aspect-ratio:16/9;background:#1d1530;overflow:hidden}
          canvas{width:100%;height:100%;display:block}
          button{position:absolute;right:8px;bottom:8px;width:36px;height:36px;padding:0;border:2px solid #fff8ec;background:#1b1a44;color:#fff8ec;cursor:pointer;display:grid;place-items:center}
          button:hover{background:#2568d8} button:focus-visible{outline:3px solid #ffcb3d;outline-offset:2px}
          svg{width:16px;height:16px;fill:currentColor;shape-rendering:crispEdges}
        </style><canvas width="${W}" height="${H}" role="img" aria-label="Animação 8-bit: a candidata faz a prova prática de moto, passa pelos cones, prancha, sonorizador e oito, e é aprovada."></canvas><button type="button"></button>`;
        this.canvas = s.querySelector('canvas'); this.ctx = this.canvas.getContext('2d', { alpha: false }); this.tex = new Map();
        this.btn = s.querySelector('button');
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.t = calm ? 9.2 : 0; this.paused = calm; this.visible = true; this.cost = 0;
        this.btn.onclick = () => { this.paused = !this.paused; this.label(); this.run(); };
        this.label(); this.start();
      }
      label() {
        this.btn.setAttribute('aria-label', this.paused ? 'Reproduzir animação' : 'Pausar animação');
        this.btn.innerHTML = this.paused ? '<svg viewBox="0 0 8 8"><path d="M1 0h2v1h2v1h2v1h1v2H7v1H5v1H3v1H1z"/></svg>' : '<svg viewBox="0 0 8 8"><path d="M1 0h2v8H1zM5 0h2v8H5z"/></svg>';
      }
      /* tela em múltiplo inteiro de 320x180, conforme a densidade do aparelho */
      fit() {
        const k = clamp(Math.ceil((this.clientWidth || W) * (devicePixelRatio || 1) / W - .05), 1, 4);
        if (k !== this.k) { this.k = k; this.canvas.width = W * k; this.canvas.height = H * k; this.ctx.imageSmoothingEnabled = false; }
      }
      put(id, buf, x, y, muda) {
        let e = this.tex.get(id);
        if (!e) {
          const c = document.createElement('canvas'); c.width = buf.w; c.height = buf.h;
          const ctx = c.getContext('2d'), img = ctx.createImageData(buf.w, buf.h);
          this.tex.set(id, e = { c, ctx, img, px: new Uint32Array(img.data.buffer), novo: true });
        }
        if (muda || e.novo) { e.px.set(buf.d); e.ctx.putImageData(e.img, 0, 0); e.novo = false; }
        const k = this.k, X = Math.round(x * k), Y = Math.round(y * k);
        // só a parte visível dos cenários compridos
        const sx = Math.max(0, Math.floor(-X / k)), sw = Math.min(buf.w - sx, W + 2);
        if (sw > 0) this.ctx.drawImage(e.c, sx, 0, sw, buf.h, X + sx * k, Y, sw * k, buf.h * k);
      }
      draw() { render(this, this.t, this.getAttribute('nome') || 'Ikaelly'); }
      start() {
        this.io = new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; this.run(); }); this.io.observe(this);
        this.ro = new ResizeObserver(() => { this.fit(); this.draw(); }); this.ro.observe(this);
        this.fit(); this.draw(); this.run();
      }
      /* o laço só existe enquanto a animação está tocando e na tela */
      run() {
        cancelAnimationFrame(this.raf);
        if (this.paused || !this.visible) return;
        let last = 0;
        const loop = now => {
          this.raf = requestAnimationFrame(loop);
          if (!last) { last = now; return; }
          // 60 quadros por segundo; cai para 30 estáveis se o aparelho não acompanhar
          if (now - last < (this.cost > 11 ? 30 : 10)) return;
          this.t = (this.t + Math.min(.4, (now - last) / 1000)) % DUR; last = now;
          const a = performance.now(); this.draw(); this.cost += (performance.now() - a - this.cost) * .05;
        };
        this.raf = requestAnimationFrame(loop);
      }
      disconnectedCallback() { cancelAnimationFrame(this.raf); this.io.disconnect(); this.ro.disconnect(); }
    });
  }
  if (typeof module !== 'undefined') module.exports = { render, ride, camera, Buf, W, H, DUR };
})(typeof window !== 'undefined' ? window : globalThis);
