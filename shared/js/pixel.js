/* 도트 그림: 교표, 길잡이 모자, 학교 장면, 도트 아이콘, 도트 글자 맞춤(crisp)
 * 모두 코드로 그린다(그림 파일 없음). 시안 docs/시안/로그인_모자_시안.html 에서 옮김. */
(function () {
  'use strict';
  // 기기의 '움직임 줄이기' 설정과 상관없이 모든 움직임·효과를 똑같이 보여 준다(선생님, 2026-12-08: 줄이지 않게 고정)
  const RM = false;
  const RGB = new Map();
  const rgb = h => { if (!RGB.has(h)) { const n = parseInt(h.slice(1), 16); RGB.set(h, [(n >> 16) & 255, (n >> 8) & 255, n & 255]); } return RGB.get(h); };
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return (n ^ (n >>> 15)) >>> 0; };
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

  /* ───── 교표(광주인성고) 33×31칸 ───── */
  const CREST = [
    '.................................', '................b................', '................b................', '................b................',
    '................b................', '...............bbb...............', '...............bbb...............', '...............bbb...............',
    '............nnnbbbnnn............', '..........nnnnbcbcbnnnn..........', '.........nnnnnbcbcbnnnnn.........', '........nnnnwwkkkkkwwnnnn........',
    '.......nnnnwwbkwwwkbwwnnnn.......', '......nnnnwkkkkwwwkkkkwnnnn......', '......nnnwkwwwwwwwwwwwkwnnn......', '.....nnnwwkwwwwwwwwwwwkwwnnn.....',
    '.....nnnwwwkkkwwwwwkkkwwwnnn.....', '.....nnnwwwwbkwwwwwkbwwwwnnn.....', '.....nnnwwwwbkwkkkwkbwwwwnnn.....', '.....nnnwwwwbkwwwwwkbwwwwnnn.....',
    '.....nnnwwwbckwkkkwkcbwwwnnn.....', '.....nnnwwbcckwwwwwkccbwwnnn.....', '.....nnnwbckkkwwwwwkkkcbwnnn.....', '.....nnnbckwwwwwwwwwwwkcbnnn.....',
    '......nbcbkwwkkkkkkkwwkbcbn......', '......bcbbkwwkwwwwwkwwkbbcb......', '.....bbbcckwwkwkkkwkwwkccbbb.....', '....bbbccckwwkwwwwwkwwkcccbbb....',
    '...bbbcbbbkwwkkkkkkkwwkbbbcbbb...', '..bbbbb...kkkknnnnnkkkk...bbbbb..', '.bbb........nnnnnnnnn........bbb.',
  ];
  const CPAL = { n: '#2a1c78', w: '#ffffff', c: '#c4eaf8', b: '#2f8cc6', k: '#22185e' };
  function drawCrest(c) {
    c.width = 33; c.height = 31;
    const x = c.getContext('2d'), img = x.createImageData(33, 31);
    CREST.forEach((r, y) => [...r].forEach((ch, i) => { if (ch !== '.') img.data.set([...rgb(CPAL[ch]), 255], (y * 33 + i) * 4); }));
    x.putImageData(img, 0, 0);
    return c;
  }
  function favicon() {
    const c = drawCrest(document.createElement('canvas'));
    const f = document.createElement('canvas'); f.width = f.height = 66;
    const fx = f.getContext('2d'); fx.imageSmoothingEnabled = false; fx.drawImage(c, 0, 2, 66, 62);
    const l = document.createElement('link'); l.rel = 'icon'; l.href = f.toDataURL(); document.head.append(l);
  }

  /* ───── 모자 48×48칸 ───── */
  const HW = 48, HH = 48;
  const PAL = { K: '#1a1230', N: '#4a3d86', L: '#62559f', H: '#8378c2', D: '#30275f', B: '#56499e', b: '#2a2160', w: '#ece8f6', v: '#b3abcf', A: '#e0505a',
    G: '#f0b429', Y: '#ffe08a', g: '#b87d12', S: '#fffbea', E: '#1a1230', W: '#ffffff', M: '#5c1f3d', T: '#e0607a', R: '#f39ab0', C: '#8fd3ff',
    o: '#2a1c78', u: '#2f8cc6', c: '#c4eaf8' };
  const CHARM = ['....u....', '...ucu...', '..oWoWo..', '.oWoooWo.', '.oWWWWWo.', '.oWoooWo.', '.ucoWocu.', 'ucuoooucu', 'uu.....uu'];
  const EYES = {
    lid: ['....', 'KKKK', 'EWEE', 'EEEE', '.EE.'], wide: ['.EE.', 'EWEE', 'EEEE', 'EEEE', '.EE.'], squint: ['....', '....', 'KKKK', '.EE.', '....'],
    closed: ['....', '....', '....', 'KKKK', '....'], smug: ['....', '....', '.KK.', 'K..K', '....'], up: ['.EE.', 'EWEE', '.EE.', '....', '....'],
    // 심술궂게 흘겨보는 눈: 눈꺼풀이 안쪽(코 쪽)으로 비스듬히 내려와 눈을 반쯤 덮는다
    glare: { l: ['....', 'KK..', 'EKKK', 'EWEE', '.EE.'], r: ['....', '..KK', 'KKKE', 'EWEE', '.EE.'] },
  };
  const BROWS = {
    grumpy: { l: [17, 17, 18, 18, 19] }, skeptic: { l: [18, 18, 18, 19, 19], r: [16, 15, 15, 15, 16] }, raised: { l: [16, 15, 15, 15, 16] },
    angry: { l: [16, 17, 17, 18, 19] }, relax: { l: [18, 18, 18, 18, 18] }, think: { l: [18, 18, 19, 19, 19], r: [15, 15, 16, 16, 17] },
    // 심술 눈썹: 덥수룩하고 안쪽 끝이 눈 위로 푹 내려온 V자(왼쪽 그림, 오른쪽은 거울로 뒤집음). w 흰 털, v 그늘
    scowl: { px: ['ww.....', 'wwww...', '.wwwww.', '..vwwww', '....vww', '......v'], lx: 14, rx: 28, y: 15 },
  };
  const MOUTH = {
    frown: ['.KKK.', 'K...K'], smirk: ['....K', 'KKKK.'], talk: ['KKKKK', 'KMTMK', '.KKK.'], grin: ['KKKKKKK', 'KWWWWWK', '.KKKKK.'],
    big: ['KKKKKKK', 'KMMMMMK', 'KMMTTMK', '.KMMMK.', '..KKK..'], grit: ['KKKKK', 'KWKWK', 'KKKKK'], hmm: ['KKK'], o: ['.K.', 'KMK', '.K.'],
    sneer: ['.......K', '..KKKKK.', '.K.W....', 'K.......'], scowl: ['..KKK..', '.K...K.', 'K.....K'], smirkgrin: ['......K', 'KKKKKKK', 'KWWWWWK', '.KKKKK.'],
  };
  const ANGER = ['.A.A.', 'AA.AA', '.....', 'AA.AA', '.A.A.'];
  const STAR = ['..S..', '.SSS.', 'SSSSS', '.SSS.', '.S.S.'];
  const HAT = new Map();
  function makeHat(o) {
    const key = JSON.stringify(o);
    if (HAT.has(key)) return HAT.get(key);
    const g = new Array(HW * HH).fill('.');
    const set = (x, y, c) => { if (x >= 0 && x < HW && y >= 0 && y < HH) g[y * HW + x] = c; };
    const get = (x, y) => (x >= 0 && x < HW && y >= 0 && y < HH) ? g[y * HW + x] : '.';
    const bcx = 24, bcy = 39.5, brx = 21.5, bry = 4.6;
    const inBrim = (x, y) => { const dx = (x + .5 - bcx) / brx, dy = (y + .5 - bcy) / bry; return dx * dx + dy * dy <= 1; };
    for (let y = 33; y < 46; y++) for (let x = 0; x < HW; x++) if (inBrim(x, y)) set(x, y, 'B');
    const P0 = { x: 24, y: 40 }, P1 = { x: 22, y: 3 }, P2 = { x: o.tipX, y: o.tipY };
    const at = t => { const u = 1 - t; return { x: u * u * P0.x + 2 * u * t * P1.x + t * t * P2.x, y: u * u * P0.y + 2 * u * t * P1.y + t * t * P2.y, r: 15 * u + 1.2 }; };
    const cone = new Uint8Array(HW * HH);
    for (let i = 0; i <= 160; i++) {
      const p = at(i / 160);
      for (let y = Math.floor(p.y - p.r); y <= Math.ceil(p.y + p.r); y++) for (let x = Math.floor(p.x - p.r); x <= Math.ceil(p.x + p.r); x++) {
        if (y < 0 || y > 37 || x < 0 || x >= HW) continue;
        const dx = x + .5 - p.x, dy = y + .5 - p.y;
        if (dx * dx + dy * dy <= p.r * p.r) cone[y * HW + x] = 1;
      }
    }
    for (let y = 0; y <= 37; y++) {
      let l = -1, r = -1;
      for (let x = 0; x < HW; x++) if (cone[y * HW + x]) { if (l < 0) l = x; r = x; }
      if (l < 0) continue;
      const w = r - l + 1;
      for (let x = l; x <= r; x++) {
        if (!cone[y * HW + x]) continue;
        const u = (x - l) / Math.max(1, w - 1);
        set(x, y, u < .07 && w > 6 ? 'H' : u < .2 ? 'L' : u > .78 ? 'D' : 'N');
      }
    }
    for (let i = 0; i < 7; i++) {
      const t = .56 + i * .022, p = at(t), u = 1 - t;
      const dxt = 2 * u * (P1.x - P0.x) + 2 * t * (P2.x - P1.x), dyt = 2 * u * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
      const len = Math.hypot(dxt, dyt) || 1, nx = -dyt / len, ny = dxt / len;
      const x = Math.round(p.x + nx * p.r * .35), y = Math.round(p.y + ny * p.r * .35);
      if (get(x, y) !== '.') set(x, y, 'D');
    }
    for (let y = 31; y <= 35; y++) for (let x = 0; x < HW; x++) if (cone[y * HW + x]) set(x, y, y === 31 ? 'Y' : y === 35 ? 'g' : 'G');
    STAR.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'S') set(22 + i, 31 + j, 'S'); }));
    for (let x = 0; x < HW; x++) if (cone[37 * HW + x]) set(x, 38, 'K');
    for (let y = 39; y < 46; y++) for (let x = 0; x < HW; x++) if (inBrim(x, y)) set(x, y, y >= 43 ? 'b' : 'B');
    for (let x = 0; x < HW; x++) if (get(x, 39) === 'B' && !cone[37 * HW + x]) set(x, 39, 'H');
    [[13, 27], [14, 28], [14, 29], [36, 26], [35, 27], [35, 28]].forEach(([x, y]) => { if (get(x, y) !== '.') set(x, y, 'D'); });
    if (o.wr) [[22, 13], [23, 12], [24, 12], [25, 13], [26, 13], [27, 12]].forEach(([x, y]) => { if (get(x, y) !== '.') set(x, y, 'D'); });
    const eye = (ox, oy, pat) => pat.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') set(ox + i, oy + j, c); }));
    const ey = EYES[o.eyes];
    eye(17, 20, ey.l || ey); eye(28, 20, ey.r || ey);
    for (let y = 17; y <= 28; y++) for (let x = 25; x <= 35; x++) {
      const d = Math.hypot(x + .5 - 30, y + .5 - 22.5);
      if (d >= 3.1 && d < 4.1) set(x, y, x + y > 53 ? 'g' : 'G');
    }
    [[33, 26, 'Y'], [33, 27, 'g'], [34, 28, 'Y'], [34, 29, 'g'], [34, 30, 'Y']].forEach(([x, y, c]) => set(x, y, c));
    const br = BROWS[o.brows];
    if (br.px) { eye(br.lx, br.y, br.px); eye(br.rx, br.y, br.px.map(r => [...r].reverse().join(''))); }
    else {
      const bl = br.l, brr = br.r || br.l.slice().reverse();
      bl.forEach((y, i) => { set(16 + i, y, 'w'); set(16 + i, y + 1, 'v'); });
      brr.forEach((y, i) => { set(27 + i, y, 'w'); set(27 + i, y + 1, 'v'); });
    }
    if (o.fur) [[23, 17], [23, 18], [23, 19], [25, 17], [25, 18], [25, 19]].forEach(([x, y]) => { if (get(x, y) !== '.') set(x, y, 'D'); }); // 미간 주름
    const mp = MOUTH[o.mouth], mx = 24 - Math.floor(mp[0].length / 2) + (o.mdx || 0);
    mp.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') set(mx + i, 26 + j, c); }));
    if (o.anger) ANGER.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') set(35 + i, 11 + j, c); }));
    const tx = Math.round(o.tipX), ty = Math.round(o.tipY), sw = o.sw || 0;
    set(tx, ty + 1, 'G');
    CHARM.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') set(tx - 4 + i + sw, ty + 2 + j, c); }));
    const out = g.slice();
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
      if (g[y * HW + x] !== '.') continue;
      if (get(x - 1, y) !== '.' || get(x + 1, y) !== '.' || get(x, y - 1) !== '.' || get(x, y + 1) !== '.') out[y * HW + x] = 'K';
    }
    const c = document.createElement('canvas'); c.width = HW; c.height = HH;
    const cx = c.getContext('2d'), img = cx.createImageData(HW, HH);
    out.forEach((ch, i) => { if (ch === '.') return; const [r, gg, b] = rgb(PAL[ch]); img.data.set([r, gg, b, 255], i * 4); });
    cx.putImageData(img, 0, 0);
    HAT.set(key, c);
    return c;
  }
  const FACE = {
    idle: { tipX: 41, tipY: 12, eyes: 'glare', brows: 'scowl', mouth: 'sneer', mdx: 0, anger: false, wr: true, fur: true },
    happy: { tipX: 41, tipY: 9, eyes: 'smug', brows: 'skeptic', mouth: 'smirkgrin', mdx: 0, anger: false, wr: false },
    think: { tipX: 42, tipY: 11, eyes: 'up', brows: 'think', mouth: 'hmm', mdx: 2, anger: false, wr: true, fur: true },
    puzzled: { tipX: 42, tipY: 13, eyes: 'squint', brows: 'scowl', mouth: 'grit', mdx: 0, anger: true, wr: true, fur: true },
    announce: { tipX: 40, tipY: 7, eyes: 'wide', brows: 'raised', mouth: 'big', mdx: 0, anger: false, wr: false },
  };
  // 작은 모자 얼굴(월드맵 등): 투명 배경 캔버스
  function hatCanvas(face = 'idle') { const c = document.createElement('canvas'); c.width = HW; c.height = HH; c.getContext('2d').drawImage(makeHat(FACE[face] || FACE.idle), 0, 0); c.className = 'hatmini'; return c; }

  /* ───── 장면 160×100: 하늘 + 광주인성고 본관 + 잔디 운동장 + 책 더미 위 모자 ───── */
  const W = 160, H = 100, HX = 56, HY = 34;
  function painter() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x2 = c.getContext('2d'), img = x2.createImageData(W, H), d = img.data;
    const put = (x, y, h) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H || !h) return; const [r, g, b] = rgb(h); const i = (y * W + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; };
    const rect = (x0, y0, x1, y1, h) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, h); };
    return { put, rect, done: () => { x2.putImageData(img, 0, 0); return c; } };
  }
  function makeSky() {
    const { put, done } = painter();
    const SKY = ['#3d8fe0', '#55a3eb', '#71b9f2', '#8fcdf6', '#b3e0fa'];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.min(4, y / 11); let i = Math.floor(v); if (v - i > BAYER[y & 3][x & 3] / 16) i++; put(x, y, SKY[Math.min(4, i)]); }
    return done();
  }
  function makeCloud(w, h, blobs) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x2 = c.getContext('2d'), img = x2.createImageData(w, h);
    const inC = (x, y) => y <= h - 2 && blobs.some(([cx, cy, r]) => (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let col = null;
      if (inC(x, y)) col = y >= h - 4 ? '#d6ebf9' : '#ffffff'; else if (inC(x, y - 1)) col = '#a9d2ef';
      if (col) img.data.set([...rgb(col), 255], (y * w + x) * 4);
    }
    x2.putImageData(img, 0, 0); return c;
  }
  function makeFG() {
    const { put, rect, done } = painter();
    const brick = (x, y) => { const hh = hash(x * 7 + y * 131); return hh % 6 === 0 ? '#6a3125' : hh % 13 === 0 ? '#8d4636' : '#7b3a2c'; };
    const PIL = [4, 12, 21, 30, 40, 49, 59, 64, 75, 80, 91, 102, 115, 128, 141, 154];
    const topY = x => x <= 13 ? 23 : (x >= 59 && x <= 81) ? 22 : x >= 141 ? 21 : 25;
    const BASE = 47;
    for (let x = 3; x <= 156; x++) {
      const t = topY(x);
      for (let y = t; y <= BASE; y++) {
        if (y === t) put(x, y, x % 2 === 0 ? '#efede4' : null);
        else if (y === t + 1) put(x, y, '#efede4');
        else if (y === t + 2) put(x, y, '#bdb6a8');
        else put(x, y, x === 3 || x === 156 ? '#4a2219' : brick(x, y));
      }
    }
    const floors = [0, 1, 2, 3, 4].map(f => BASE - 3 - 4 * f);
    for (let i = 0; i < PIL.length - 1; i++) {
      const p = PIL[i], q = PIL[i + 1], n = q - p - 2;
      const ww = n >= 11 ? 3 : 2, k = Math.max(1, Math.floor((n + 1) / (ww + 1))), tot = k * (ww + 1) - 1;
      const x0 = p + 2 + Math.floor((n - tot) / 2);
      const rows = floors.slice();
      if (topY(p + 2) <= 21) rows.push(BASE - 3 - 4 * 5);
      for (const r of rows) for (let j = 0; j < k; j++) { const wx = x0 + j * (ww + 1); rect(wx, r + 1, wx + ww - 1, r + 1, '#e4edf3'); rect(wx, r + 2, wx + ww - 1, r + 2, '#5f87a9'); }
    }
    for (const p of PIL) {
      const t = Math.min(topY(p), topY(p + 1));
      for (let y = t - 1; y <= BASE; y++) { put(p, y, '#5b2a20'); put(p + 1, y, '#4a2219'); }
      put(p, t + 1, '#e2dfd4'); put(p + 1, t + 1, '#cfcac0');
      put(p, t - 3, '#f4f2ea'); put(p + 1, t - 3, '#f4f2ea');
      rect(p - 1, t - 2, p + 1, t - 2, '#f4f2ea'); put(p + 2, t - 2, '#cfcac0');
    }
    rect(71, 11, 71, 21, '#8a8f98'); rect(70, 14, 72, 14, '#8a8f98'); rect(70, 17, 72, 17, '#8a8f98'); put(71, 10, '#d9534a');
    rect(56, 44, 71, 44, '#626b78'); rect(55, 45, 72, 45, '#3d4450');
    rect(61, 46, 67, 47, '#a3a19a'); rect(63, 46, 65, 47, '#3a3330'); put(57, 46, '#6b4a2e'); put(57, 47, '#6b4a2e'); put(70, 46, '#6b4a2e'); put(70, 47, '#6b4a2e');
    const tree = (cx, cy, r) => {
      const blobs = [[cx, cy, r], [cx - r * .6, cy + 1, r * .7], [cx + r * .6, cy + 1, r * .7], [cx, cy - r * .45, r * .75]];
      const inT = (x, y) => blobs.some(([bx, by, br]) => (x + .5 - bx) ** 2 + (y + .5 - by) ** 2 <= br * br);
      for (let y = Math.floor(cy) + 2; y <= 51; y++) put(cx, y, '#6b4a2e');
      for (let y = Math.floor(cy - r * 1.3); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r * 1.4); x <= cx + r * 1.4; x++) {
        if (!inT(x, y)) continue;
        const sh = (x - cx) * .6 + (y - cy);
        let c = sh < -r * .55 ? '#9be06e' : sh > r * .45 ? '#4f9e3c' : '#6cc04a';
        if (hash(x * 31 + y * 17) % 7 === 0) c = '#5aae42';
        if (!inT(x, y + 1)) c = '#3f8434';
        put(x, y, c);
      }
    };
    [[4, 42, 5], [16, 43, 5], [28, 42, 6], [40, 43, 5], [50, 41, 6], [78, 41, 6], [91, 42, 5], [104, 41, 6], [118, 42, 5], [131, 43, 5], [148, 42, 6]].forEach(a => tree(...a));
    for (let x = 0; x < W; x++) { rect(x, 48, x, 50, hash(x * 5) % 4 ? '#3f8a3a' : '#57a845'); if (hash(x * 9) % 5 === 0) put(x, 47, '#4f9e3c'); }
    ['#d4d7dc', '#a7acb4', '#d4d7dc', '#a7acb4', '#c2c6cc', '#8f949c'].forEach((c, j) => rect(0, 51 + j, W - 1, 51 + j, c));
    for (let y = 50; y <= 56; y++) for (let x = 54; x <= 72; x++) put(x, y, y === 50 ? '#8d4636' : brick(x, y));
    for (let y = 57; y < H; y++) for (let x = 0; x < W; x++) {
      const band = y < 66 ? 0 : y < 80 ? 1 : 2, light = (((x + (y >> 1)) >> 4) & 1) === 1;
      const L = [['#8fd462', '#99da6c'], ['#7cc753', '#86cd5c'], ['#6ab845', '#73be4d']][band];
      let c = y === 57 ? '#62ad44' : L[light ? 1 : 0];
      const hh = hash(x * 13 + y * 101);
      if (hh % 19 === 0) c = '#5aa440'; else if (hh % 41 === 0) c = '#a6e07a';
      put(x, y, c);
    }
    rect(135, 47, 150, 47, '#ffffff'); rect(135, 47, 135, 58, '#ffffff'); rect(150, 47, 150, 58, '#d8dde2');
    for (let y = 48; y <= 57; y++) for (let x = 136; x <= 149; x++) if ((x + y) % 2 === 0) put(x, y, '#eef1f3');
    rect(134, 59, 151, 59, '#62ad44');
    rect(16, 59, 17, 90, '#8a5a3b'); rect(17, 59, 17, 90, '#6b4430'); rect(13, 91, 20, 91, '#5aa440');
    const board = (x0, x1, y0, dir, col, gem) => {
      rect(x0, y0, x1, y0 + 4, '#2a1a12'); rect(x0 + 1, y0 + 1, x1 - 1, y0 + 3, col);
      const tip = dir < 0 ? x0 : x1;
      put(tip + dir, y0 + 1, '#2a1a12'); put(tip + dir, y0 + 2, col); put(tip + dir, y0 + 3, '#2a1a12');
      put(tip + 2 * dir, y0 + 2, '#2a1a12'); put(tip, y0 + 2, col);
      for (let x = x0 + 3; x < x1 - 2; x += 2) if (hash(x * 3 + y0) % 4) put(x, y0 + 2, '#f2d2a0');
      put(dir < 0 ? x1 - 2 : x0 + 2, y0 + 2, gem);
    };
    board(3, 16, 61, -1, '#d89a5a', '#3f8fe0'); board(17, 31, 68, 1, '#c98446', '#2f9e5f'); board(4, 16, 75, -1, '#e0a868', '#e0507a');
    const book = (x0, x1, y0, y1, cover, light, band) => {
      rect(x0, y0, x1, y1, '#1a1230'); rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, cover); rect(x0 + 1, y0 + 1, x1 - 5, y0 + 1, light);
      for (let y = y0 + 1; y < y1; y++) rect(x1 - 4, y, x1 - 1, y, (y - y0) & 1 ? '#efe3c2' : '#d3c49e');
      if (band) rect(x0 + 4, y0 + 1, x0 + 5, y1 - 1, band);
    };
    rect(51, 94, 109, 94, '#57a23f');
    book(53, 107, 88, 93, '#a8413a', '#c85b4f', '#f0c04a'); book(59, 101, 83, 87, '#2f7d73', '#3f9c8f', null); book(55, 105, 79, 82, '#c99a2e', '#e2b84a', '#7a4f36');
    return done();
  }

  // 장면 하나(로그인·엔딩이 같이 씀). 화면에 보일 때만 그린다.
  function Scene(cv) {
    const ctx = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const SKYBG = makeSky(), FG = makeFG();
    const CLOUDS = [
      { s: makeCloud(30, 12, [[8, 8, 5], [15, 6, 6], [22, 8, 5], [12, 9, 4], [19, 9, 4]]), x0: 6, y: 3, v: 1 },
      { s: makeCloud(22, 10, [[6, 6, 4], [12, 5, 5], [17, 7, 4]]), x0: 70, y: 11, v: .6 },
      { s: makeCloud(40, 14, [[8, 9, 6], [17, 7, 7], [27, 8, 6], [34, 10, 4], [13, 10, 5], [24, 10, 5]]), x0: 120, y: 1, v: .8 },
    ];
    const BIRDS = [{ x0: 20, y: 9, v: 1, ph: 0 }, { x0: 90, y: 16, v: .8, ph: 1.7 }, { x0: 130, y: 6, v: 1.1, ph: 3.1 }];
    const BIRD = [[[0, 0], [1, 1], [2, 1], [3, 1], [4, 0]], [[0, 2], [1, 1], [2, 1], [3, 1], [4, 2]]];
    const MOTES = Array.from({ length: 5 }, (_, i) => ({ x: HX - 4 + (hash(i * 17) % 56), y: HY + 6 + (hash(i * 23) % 36) }));
    const hat = { mode: 'sleep', since: 0, shake: 0, bang: 0 };
    const S = { hat, typing: false, glow: false };
    let F = 0;
    const zs = [], sparks = [], confs = [];
    S.setMode = m => { hat.mode = m; hat.since = performance.now(); if (m === 'wake') hat.bang = hat.since + 1300; };
    S.burst = n => { for (let i = 0; i < n; i++) sparks.push({ x: HX - 2 + Math.random() * 52, y: HY + 3 + Math.random() * 38, b: F + Math.floor(Math.random() * 10), life: 8 }); };
    S.confetti = n => { const cols = ['#f0b429', '#ff6a8a', '#7be0a1', '#6fb7ff', '#ffffff', '#c3a6ff']; for (let i = 0; i < n; i++) confs.push({ x: Math.random() * W, y: -Math.random() * 40, vx: (Math.random() - .5) * .8, vy: .4 + Math.random(), c: cols[i % cols.length] }); };
    S.clear = () => { confs.length = 0; sparks.length = 0; S.glow = false; hat.shake = 0; };
    function pose(now) {
      const m = hat.mode, dt = now - hat.since, tick = k => Math.floor(now / k);
      const o = { tipX: 41, tipY: 12, eyes: 'glare', brows: 'scowl', mouth: tick(4200) % 3 === 2 ? 'scowl' : 'sneer', mdx: 0, anger: false, wr: true, fur: true };
      let dx = 0, dy = 0;
      const sway = RM ? 0 : [0, 1, 1, 0, -1, -1][tick(300) % 6];
      switch (m) {
        case 'sleep': Object.assign(o, { tipX: 42, tipY: 15 + tick(1100) % 2, eyes: 'closed', brows: 'relax', mouth: tick(1100) % 2 ? 'o' : 'hmm', wr: false, fur: false }); break;
        case 'wake': Object.assign(o, { tipY: 7, eyes: 'wide', brows: 'raised', mouth: 'o', wr: false, fur: false }); dy = -Math.round(6 * Math.sin(Math.PI * Math.min(1, dt / 450))); break;
        case 'think': Object.assign(o, { eyes: 'up', brows: 'think', mouth: 'hmm', mdx: 2, tipY: 11, tipX: 41 + [0, 1, 2, 1, 0, -1][tick(160) % 6] });
          if (hat.shake) dx = tick(70) % 2 ? hat.shake : -hat.shake; break;
        case 'happy': Object.assign(o, { eyes: 'smug', brows: 'skeptic', mouth: 'smirkgrin', tipY: 9 + tick(300) % 2, tipX: 41 + sway, wr: false, fur: false });
          if (dt < 500) dy = -Math.round(7 * Math.sin(Math.PI * dt / 500)); break;
        case 'puzzled': Object.assign(o, { eyes: 'squint', brows: 'scowl', mouth: 'grit', anger: true, tipX: 42, tipY: 13 });
          if (dt < 900) dx = tick(90) % 2 ? 1 : -1; break;
        case 'announce': Object.assign(o, { eyes: 'wide', brows: 'raised', mouth: 'big', tipY: 7 + tick(220) % 2, tipX: 40 + sway, wr: false, fur: false });
          if (dt < 700) dy = -Math.round(10 * Math.sin(Math.PI * dt / 700));
          else { const p = ((dt - 700) % 900) / 900; if (p < .35) dy = -Math.round(3 * Math.sin(Math.PI * p / .35)); }
          break;
        default: o.tipX = 41 + sway; o.tipY = 12 + tick(900) % 2;
      }
      if (m === 'idle' && now % 3800 < 160) o.eyes = 'closed';
      if (S.typing && !['sleep', 'think', 'wake'].includes(m)) {
        const open = tick(110) % 2 === 0;
        if (m === 'happy') o.mouth = open ? 'talk' : 'smirkgrin';
        else if (m === 'announce') o.mouth = open ? 'big' : 'talk';
        else if (m === 'puzzled') o.mouth = open ? 'talk' : 'grit';
        else { o.mouth = open ? 'talk' : 'scowl'; o.mdx = 0; if (open && m === 'idle') dy -= 1; }
      }
      o.sw = RM || m === 'sleep' ? 0 : hat.shake || m === 'puzzled' ? (tick(90) % 2 ? 1 : -1) : [0, 1, 0, -1][tick(420) % 4];
      if (RM) { dx = 0; dy = 0; }
      return { o, dx, dy };
    }
    const px = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    function bubble(x, y, w, h) {
      px(x + 1, y, '#1a1230', w - 2); px(x + 1, y + h - 1, '#1a1230', w - 2); px(x, y + 1, '#1a1230', 1, h - 2); px(x + w - 1, y + 1, '#1a1230', 1, h - 2);
      px(x + 1, y + 1, '#ffffff', w - 2, h - 2); px(x - 2, y + h, '#ffffff', 2, 2); px(x - 5, y + h + 3, '#ffffff');
    }
    const ZG = ['ZZZZ', '..Z.', '.Z..', 'ZZZZ'];
    function render(now) {
      F++;
      ctx.drawImage(SKYBG, 0, 0);
      for (const c of CLOUDS) { const span = W + c.s.width; const x = ((c.x0 + (RM ? 0 : now * c.v / 700)) % span + span) % span - c.s.width; ctx.drawImage(c.s, Math.round(x), c.y); }
      if (!RM) BIRDS.forEach(bd => { const x = ((bd.x0 + now * bd.v / 160) % (W + 20)) - 10, y = bd.y + Math.round(Math.sin(now / 700 + bd.ph) * 2); BIRD[Math.floor(now / 200 + bd.ph) % 2].forEach(([dx, dy]) => px(x + dx, y + dy, '#2c3a5a')); });
      ctx.drawImage(FG, 0, 0);
      MOTES.forEach((m, i) => {
        const v = Math.sin(now / 650 + i * 2.4); if (v < .2 || RM) return;
        const y = m.y - Math.floor((now / 220 + i * 9) % 8);
        px(m.x, y, '#fff6c2'); if (v > .75) { px(m.x - 1, y, '#f0b429'); px(m.x + 1, y, '#f0b429'); px(m.x, y - 1, '#f0b429'); px(m.x, y + 1, '#f0b429'); }
      });
      const p = pose(now);
      ctx.drawImage(makeHat(p.o), HX + p.dx, HY + p.dy);
      if (now < hat.bang) { bubble(HX + 46, HY - 1, 9, 11); px(HX + 50, HY + 1, '#1a1230', 1, 4); px(HX + 50, HY + 6, '#1a1230'); }
      if (hat.mode === 'think') { bubble(HX + 46, HY + 1, 15, 9); const n = 1 + Math.floor(now / 320) % 3; for (let i = 0; i < n; i++) px(HX + 49 + i * 3, HY + 5, '#1a1230'); }
      if (hat.mode === 'sleep' && !RM && F % 22 === 0) zs.push({ x: HX + 41, y: HY + 9, b: F });
      for (let i = zs.length - 1; i >= 0; i--) {
        const z = zs[i], a = F - z.b; if (a > 36 || hat.mode !== 'sleep') { zs.splice(i, 1); continue; }
        const col = a < 14 ? '#ffffff' : a < 26 ? '#e4e0ff' : '#c9c3f5', zx = z.x + Math.floor(a / 6), zy = z.y - Math.floor(a / 3);
        ZG.forEach((row, j) => [...row].forEach((ch, k) => { if (ch === 'Z') px(zx + k + 1, zy + j + 1, '#2b2264'); }));
        ZG.forEach((row, j) => [...row].forEach((ch, k) => { if (ch === 'Z') px(zx + k, zy + j, col); }));
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i], a = F - s.b; if (a < 0) continue; if (a > s.life) { sparks.splice(i, 1); continue; }
        const r = a < 3 ? a : s.life - a < 3 ? s.life - a : 2;
        px(s.x, s.y, '#ffffff');
        for (let k = 1; k <= r; k++) { const c = k === r ? '#f0b429' : '#ffe08a'; px(s.x - k, s.y, c); px(s.x + k, s.y, c); px(s.x, s.y - k, c); px(s.x, s.y + k, c); }
      }
      if (S.glow && !RM && F % 5 === 0) { const [bx, by] = [[12, 63], [22, 70], [12, 77]][F / 5 % 3]; sparks.push({ x: bx + (F % 3) - 1, y: by, b: F, life: 8 }); }
      for (let i = confs.length - 1; i >= 0; i--) {
        const c = confs[i]; c.x += c.vx; c.y += c.vy; c.vy = Math.min(c.vy + .04, 1.6);
        if (c.y > H) { confs.splice(i, 1); continue; }
        if ((F + i) % 4 < 2) px(c.x, c.y, c.c, 1, 2); else px(c.x, c.y, c.c, 2, 1);
      }
    }
    let last = 0;
    (function loop(now) { requestAnimationFrame(loop); if (now - last < 66 || !cv.offsetParent) return; last = now; render(now); })(0);
    S.W = W; S.H = H;
    return S;
  }

  /* ───── 도트 아이콘: Tabler 아이콘(24칸)을 24×24 격자로 그려 점으로 만든다 ───── */
  const MASK = new Map(), URL_ = new Map(), WAIT = new Map();
  function maskOf(name) {
    if (MASK.has(name)) return Promise.resolve(MASK.get(name));
    if (WAIT.has(name)) return WAIT.get(name);
    const inner = (window.ICONS || {})[name] || (window.ICONS || {}).book || '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
    const p = new Promise(res => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 24;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
        const a = x.getImageData(0, 0, 24, 24).data, m = new Uint8Array(576);
        for (let i = 0; i < 576; i++) m[i] = a[i * 4 + 3] >= 100 ? 1 : 0;
        MASK.set(name, m); res(m);
      };
      img.onerror = () => { const m = new Uint8Array(576); MASK.set(name, m); res(m); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    WAIT.set(name, p);
    return p;
  }
  function paint(m, color) {
    const c = document.createElement('canvas'); c.width = c.height = 24;
    const x = c.getContext('2d'), img = x.createImageData(24, 24), [r, g, b] = rgb(color);
    for (let i = 0; i < 576; i++) if (m[i]) img.data.set([r, g, b, 255], i * 4);
    x.putImageData(img, 0, 0); return c.toDataURL();
  }
  // HTML 조각: 이미 만든 아이콘이면 바로, 아니면 그려지는 대로 채움(hydrate)
  function iconHTML(name, color = '#1a1230', cls = '') {
    const k = name + color;
    if (URL_.has(k)) return `<img class="pi ${cls}" src="${URL_.get(k)}" alt="" aria-hidden="true">`;
    return `<img class="pi ${cls}" data-ic="${name}" data-col="${color}" alt="" aria-hidden="true">`;
  }
  function hydrate(root = document) {
    const els = [...root.querySelectorAll('img.pi[data-ic]')];
    if (root.matches && root.matches('img.pi[data-ic]')) els.push(root);
    els.forEach(el => {
      const name = el.dataset.ic, color = el.dataset.col, k = name + color;
      el.removeAttribute('data-ic');
      maskOf(name).then(m => { if (!URL_.has(k)) URL_.set(k, paint(m, color)); el.src = URL_.get(k); });
    });
  }
  function preload(names, colors) { return Promise.all(names.map(n => maskOf(n).then(m => colors.forEach(c => { const k = n + c; if (!URL_.has(k)) URL_.set(k, paint(m, c)); })))); }

  /* ───── 도트 글자 또렷하게(격자 정수배) ───── */
  const GRID = { Galmuri14: 15, Galmuri11: 12, Galmuri9: 10, Galmuri7: 8 };
  function crisp(root, skip) {
    const dpr = devicePixelRatio || 1;
    const els = [root, ...root.querySelectorAll('*')].filter(e => e !== skip && !/^(SCRIPT|STYLE|CANVAS|BR|IMG|svg|path)$/.test(e.tagName) && !e.closest('[data-nocrisp]'));
    els.forEach(e => { e.style.fontSize = ''; e.style.letterSpacing = ''; });
    const plan = els.map(e => {
      const cs = getComputedStyle(e), g = GRID[cs.fontFamily.split(',')[0].replace(/["' ]/g, '')];
      if (!g) return null;
      const px = parseFloat(cs.fontSize), snap = g * Math.max(1, Math.round(px * dpr / g)) / dpr;
      const size = Math.abs(snap - px) <= px * .15 ? snap : px, fp = size / g, ls = parseFloat(cs.letterSpacing) || 0;
      return [e, size !== px && size, fp, size !== px && ls && Math.sign(ls) * Math.max(1, Math.round(Math.abs(ls) / fp)) * fp];
    });
    plan.forEach(p => { if (!p) return; const [e, size, fp, ls] = p; if (size) e.style.fontSize = size + 'px'; if (ls) e.style.letterSpacing = ls + 'px'; e.style.setProperty('--fp', fp + 'px'); });
  }
  let crispOn = false;
  function autoCrisp() {
    if (crispOn) return; crispOn = true;
    new MutationObserver(ms => {
      const seen = new Set();
      ms.forEach(m => m.addedNodes.forEach(nd => { if (nd.nodeType === 1 && !seen.has(nd)) { seen.add(nd); crisp(nd); hydrate(nd); } }));
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.Pixel = { RM, drawCrest, favicon, makeHat, hatCanvas, FACE, Scene, iconHTML, hydrate, preload, crisp, autoCrisp, W, H };
})();
