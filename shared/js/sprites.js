/* 캐릭터 도트 그림(코드로 그림, 그림 파일 없음): 학생(머리 4가지 × 바지 2가지, 광주인성고 교복 + 계열 넥타이·소품), 교장선생님.
 * 크게 16×24칸, 작게(건물 지도 위) 8×12칸. 앞·옆·뒤 + 걷기 4장면, 인사, 만세. */
(function () {
  'use strict';
  const O = '#1a1230';
  const SKIN = { s: '#f6c9a0', S: '#e2a67c', c: '#f29a8a', m: '#b4554a' };
  const LOOKS = [
    { name: '짧은 머리', h: '#3a2a22', H: '#6a4e3c', st: 'short' },
    { name: '긴 머리', h: '#221b33', H: '#4a4066', st: 'long' },
    { name: '묶은 머리', h: '#5b3a22', H: '#8a5c38', st: 'tail' },
    { name: '곱슬머리', h: '#2d2220', H: '#5a463c', st: 'curly' },
  ];
  // 교복: 갈색 마이 + 흰 와이셔츠 + 곤색 조끼 + 남색/갈색 긴바지. look 0~3 = 머리, 4~7 = 같은 머리 + 갈색 바지
  const UNI = { a: '#7a4a2c', A: '#57331e', b: '#f4f2ea', v: '#26335a', btn: '#e8d9a0' };
  const PANTS = [{ name: '남색 바지', c: '#2a3352' }, { name: '갈색 바지', c: '#8a5f3c' }];
  const lookOf = n => { n = +n || 0; return { P: LOOKS[n % 4] || LOOKS[0], pants: PANTS[n >= 4 ? 1 : 0].c }; };
  // 계열 = 직업(클래스). 옷 색 a/A(그늘), b(덧댐), x(문양), p(바지), t(교복 넥타이 색), 들고 있는 것, 머리에 쓰는 것
  const CLASSES = {
    인문: { job: '현자', t: '#6a4fb3', a: '#6a4fb3', A: '#4b357f', b: '#f0c04a', x: '#f0c04a', p: '#33285a', item: 'book', head: 'cap', chest: 'emblem', ic: 'book' },
    사회: { job: '전략가', t: '#d9534a', a: '#2b3f7a', A: '#1c2a55', b: '#f4f2ea', x: '#d9534a', p: '#1c2a55', item: 'case', head: '', chest: 'tie', ic: 'scale' },
    자연: { job: '탐구자', t: '#3f8f4f', a: '#3f8f4f', A: '#2b6a39', b: '#e3cf92', x: '#b6ec8a', p: '#6b5a3a', item: 'flask', head: 'safari', chest: 'vest', ic: 'leaf' },
    공학: { job: '발명가', t: '#e07a2e', a: '#e07a2e', A: '#ad5718', b: '#8a8f98', x: '#ffd166', p: '#4a4f5a', item: 'wrench', head: 'goggles', chest: 'straps', ic: 'robot' },
    의약: { job: '치유사', t: '#2fa39a', a: '#f2f4f7', A: '#c3ccd8', b: '#2fa39a', x: '#2fa39a', p: '#2c5f6b', item: 'staff', head: '', chest: 'coat', ic: 'stethoscope' },
    교육: { job: '스승', t: '#d9a83a', a: '#d9a83a', A: '#a57a20', b: '#7a4f36', x: '#fdf8ea', p: '#4a3a2a', item: 'pointer', head: 'glasses', chest: 'emblem', ic: 'school' },
    '': { job: '견습생', t: '#a8413a', a: '#24407a', A: '#172d58', b: '#f4f2ea', x: '#f0b429', p: '#2a2f45', item: '', head: '', chest: 'tie', ic: 'compass' },
  };

  function grid(w, h) {
    const px = new Array(w * h).fill(null);
    const put = (x, y, c) => { if (c && x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; };
    const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
    const canvas = () => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d'), img = g.createImageData(w, h);
      px.forEach((c, i) => { if (!c) return; const n = parseInt(c.slice(1), 16); img.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], i * 4); });
      g.putImageData(img, 0, 0); return cv;
    };
    return { put, rect, canvas, w, h };
  }

  /* ───── 머리(16×24 공통) ───── */
  function head(g, P, hy, dir, eyes) {
    const { put, rect } = g, y = n => n + hy;
    if (dir === 'back') {
      rect(4, y(2), 11, y(2), O); put(3, y(3), O); put(12, y(3), O); rect(4, y(3), 11, y(3), P.h);
      for (let r = 4; r <= 9; r++) { put(2, y(r), O); put(13, y(r), O); rect(3, y(r), 12, y(r), P.h); }
      put(3, y(10), O); put(12, y(10), O); rect(4, y(10), 11, y(10), P.h); rect(4, y(11), 11, y(11), O);
      rect(5, y(4), 7, y(4), P.H); put(4, y(5), P.H);
      hair(g, P, hy, 'back'); return;
    }
    rect(4, y(2), 11, y(2), O); put(3, y(3), O); put(12, y(3), O); rect(4, y(3), 11, y(3), SKIN.s);
    for (let r = 4; r <= 9; r++) { put(2, y(r), O); put(13, y(r), O); rect(3, y(r), 12, y(r), SKIN.s); }
    put(3, y(10), O); put(12, y(10), O); rect(4, y(10), 11, y(10), SKIN.S); rect(4, y(11), 11, y(11), O);
    if (dir === 'side') {
      if (eyes === 'happy') { put(9, y(7), O); put(10, y(6), O); put(11, y(7), O); } else { put(10, y(6), O); put(10, y(7), O); }
      put(11, y(8), SKIN.c); put(12, y(9), SKIN.m); put(7, y(7), SKIN.S); put(7, y(8), SKIN.S);
    } else {
      if (eyes === 'happy') { [[4, 7], [5, 6], [6, 7], [9, 7], [10, 6], [11, 7]].forEach(([a, b]) => put(a, y(b), O)); }
      else { put(5, y(6), O); put(5, y(7), O); put(10, y(6), O); put(10, y(7), O); }
      put(4, y(8), SKIN.c); put(11, y(8), SKIN.c);
      if (eyes === 'cheer') { put(7, y(9), O); put(8, y(9), O); put(7, y(10), SKIN.m); put(8, y(10), SKIN.m); }
      else { put(7, y(9), SKIN.m); put(8, y(9), SKIN.m); }
    }
    hair(g, P, hy, dir);
  }
  function hair(g, P, hy, dir) {
    const { put, rect } = g, y = n => n + hy, h = P.h, H = P.H, st = P.st;
    if (dir === 'back') {
      if (st === 'long') for (let r = 10; r <= 14; r++) { put(2, y(r), O); rect(3, y(r), 12, y(r), h); put(13, y(r), O); }
      if (st === 'long') rect(3, y(15), 12, y(15), O);
      if (st === 'tail') { rect(7, y(11), 8, y(14), h); put(6, y(12), O); put(9, y(12), O); rect(7, y(15), 8, y(15), O); rect(7, y(10), 8, y(10), '#e0507a'); }
      if (st === 'curly') { put(1, y(5), O); put(14, y(5), O); put(2, y(5), h); put(13, y(5), h); rect(4, y(1), 11, y(1), O); }
      return;
    }
    // 정수리
    rect(4, y(1), 11, y(1), O); put(3, y(2), O); put(12, y(2), O); rect(4, y(2), 11, y(2), h);
    put(2, y(3), O); put(13, y(3), O); rect(3, y(3), 12, y(3), h); rect(5, y(2), 7, y(2), H);
    if (dir === 'side') {
      rect(3, y(4), 12, y(4), h); rect(3, y(5), 7, y(5), h); put(11, y(5), h);
      rect(3, y(6), 6, y(8), h); rect(3, y(9), 5, y(9), h); put(4, y(4), H);
      if (st === 'long') { for (let r = 10; r <= 14; r++) { put(2, y(r), O); rect(3, y(r), 6, y(r), h); put(7, y(r), O); } rect(3, y(15), 6, y(15), O); }
      if (st === 'tail') { rect(0, y(5), 2, y(8), h); put(0, y(4), O); rect(0, y(9), 2, y(9), O); put(2, y(5), '#e0507a'); }
      if (st === 'curly') { put(1, y(4), O); put(1, y(7), O); put(2, y(5), h); put(2, y(6), h); rect(4, y(0), 10, y(0), O); rect(4, y(1), 10, y(1), h); }
      return;
    }
    rect(3, y(4), 12, y(4), h); [3, 4, 7, 11, 12].forEach(x => put(x, y(5), h)); put(3, y(6), h); put(12, y(6), h);
    put(5, y(4), H); put(9, y(3), H);
    if (st === 'long') for (let r = 6; r <= 14; r++) { put(1, y(r), O); put(2, y(r), h); put(13, y(r), h); put(14, y(r), O); if (r > 9) { put(3, y(r), h); put(12, y(r), h); } }
    if (st === 'long') { rect(1, y(15), 3, y(15), O); rect(12, y(15), 14, y(15), O); }
    if (st === 'tail') { rect(14, y(4), 14, y(9), h); put(15, y(5), O); put(15, y(6), h); put(15, y(7), h); put(15, y(8), O); put(14, y(3), O); put(14, y(10), O); put(13, y(4), '#e0507a'); }
    if (st === 'curly') { [[1, 4], [1, 5], [1, 6], [14, 4], [14, 5], [14, 6]].forEach(([a, b]) => put(a, y(b), O)); [[2, 4], [2, 5], [2, 6], [13, 4], [13, 5], [13, 6]].forEach(([a, b]) => put(a, y(b), h)); put(4, y(0), O); put(7, y(0), O); put(10, y(0), O); put(6, y(5), h); put(9, y(5), h); }
  }
  // 모자·안경 등(앞·옆)
  function headwear(g, C, hy, dir) {
    const { put, rect } = g, y = n => n + hy;
    if (C.head === 'cap') { rect(2, y(0), 13, y(0), O); rect(3, y(1), 12, y(1), '#2a2160'); rect(1, y(1), 1, y(1), O); put(14, y(1), O); rect(4, y(2), 11, y(2), '#2a2160'); put(dir === 'side' ? 4 : 12, y(2), C.b); put(dir === 'side' ? 4 : 12, y(3), C.b); put(dir === 'side' ? 4 : 12, y(4), C.b); }
    if (C.head === 'safari') { rect(4, y(0), 11, y(0), O); rect(4, y(1), 11, y(2), '#c9a46a'); rect(5, y(1), 10, y(1), '#dcbd84'); rect(1, y(3), 14, y(3), O); rect(2, y(3), 13, y(3), '#b08a50'); rect(4, y(2), 11, y(2), '#6b4a2e'); }
    if (C.head === 'goggles') {
      if (dir === 'side') { rect(3, y(3), 12, y(3), '#4a4f5a'); rect(9, y(2), 11, y(4), O); put(10, y(3), '#7fd3f0'); }
      else { rect(2, y(3), 13, y(3), '#4a4f5a'); rect(3, y(2), 6, y(4), O); rect(9, y(2), 12, y(4), O); rect(4, y(3), 5, y(3), '#7fd3f0'); rect(10, y(3), 11, y(3), '#7fd3f0'); }
    }
    if (C.head === 'glasses') {
      if (dir === 'side') { rect(9, y(5), 11, y(5), O); put(11, y(6), O); put(11, y(7), O); rect(9, y(8), 11, y(8), O); }
      else {   // 안경알 안은 한 색 + 눈동자 점 하나(매끄럽게 다듬어도 X자로 번지지 않게)
        const F = '#7a5236';   // 갈색 안경테
        [[3, 6], [3, 7], [7, 6], [7, 7], [8, 6], [8, 7], [12, 6], [12, 7]].forEach(([a, b]) => put(a, y(b), F)); rect(3, y(5), 7, y(5), F); rect(8, y(5), 12, y(5), F); rect(4, y(8), 6, y(8), F); rect(9, y(8), 11, y(8), F);
        rect(4, y(6), 6, y(7), '#e6f2f8'); rect(9, y(6), 11, y(7), '#e6f2f8'); put(5, y(7), O); put(10, y(7), O);
      }
    }
  }

  /* ───── 몸 ───── */
  function body(g, C, f, dir, pose) {
    const { put, rect } = g, a = C.a, A = C.A, b = C.b, x = C.x, s = SKIN.s;
    const walk = pose === 'walk';
    if (dir === 'side') {
      put(4, 12, O); rect(5, 12, 10, 12, a); put(11, 12, O); put(9, 12, b);
      for (let r = 13; r <= 17; r++) { put(4, r, O); rect(5, r, 10, r, a); put(11, r, O); }
      rect(5, 18, 10, 18, A); put(4, 18, O); put(11, 18, O);
      if (C.chest === 'coat') { rect(9, 12, 10, 16, b); }
      if (C.chest === 'tie' || C.chest === 'uniform') { put(10, 13, x); put(10, 14, x); }
      if (C.chest === 'uniform') { put(10, 15, UNI.v); put(10, 16, UNI.v); }
      // 팔: 걸을 때 앞뒤로
      const sw = walk ? [0, 2, 0, -2][f] : 0;
      for (let r = 13; r <= 16; r++) rect(7, r, 8, r, A);
      const hx = 7 + sw;
      rect(hx, 17, hx + 1, 17, s); rect(hx, 18, hx + 1, 18, O); if (sw) { rect(7 + Math.sign(sw), 16, 8 + Math.sign(sw), 16, A); }
      // 다리
      if (!walk || f % 2 === 0) {
        rect(6, 19, 9, 21, C.p); put(5, 19, O); put(10, 19, O); put(5, 20, O); put(10, 20, O); put(5, 21, O); put(10, 21, O); put(7, 20, O);
        rect(5, 22, 11, 22, '#3a2a22'); put(4, 22, O); put(12, 22, O); rect(5, 23, 11, 23, O);
      } else {
        const back = f === 1 ? '#00000000' : null;
        const pf = f === 1 ? C.p : A, pb = f === 1 ? A : C.p;
        rect(8, 19, 9, 19, pf); rect(9, 20, 10, 20, pf); rect(10, 21, 11, 21, pf); rect(10, 22, 13, 22, '#3a2a22'); rect(10, 23, 13, 23, O); put(14, 22, O); put(12, 21, O);
        rect(6, 19, 7, 19, pb); rect(5, 20, 6, 20, pb); rect(4, 21, 5, 21, pb); rect(2, 22, 5, 22, '#3a2a22'); rect(2, 23, 5, 23, O); put(1, 22, O); put(3, 21, O);
        put(5, 19, O); put(10, 19, O); put(back ? 0 : 0, 0, null);
      }
      return;
    }
    // 앞·뒤
    put(3, 12, O); rect(4, 12, 11, 12, a); put(12, 12, O);
    if (dir === 'front') { put(6, 12, b); put(9, 12, b); put(7, 12, s); put(8, 12, s); }
    const up = pose === 'cheer';
    for (let r = 13; r <= 16; r++) {
      put(1, r, up ? null : O); if (!up) { rect(2, r, 3, r, a); rect(12, r, 13, r, a); put(3, r, A); put(12, r, A); }
      rect(4, r, 11, r, a); put(14, r, up ? null : O);
      if (up) { put(3, r, O); put(12, r, O); }
    }
    if (up) { // 만세: 팔을 위로
      for (let r = 7; r <= 12; r++) { put(0, r, O); rect(1, r, 2, r, a); put(3, r, r < 12 ? O : null); put(15, r, O); rect(13, r, 14, r, a); put(12, r, r < 12 ? O : null); }
      rect(1, 5, 2, 6, s); rect(13, 5, 14, 6, s); rect(1, 4, 2, 4, O); rect(13, 4, 14, 4, O);
    } else {
      put(1, 17, O); rect(2, 17, 3, 17, s); rect(12, 17, 13, 17, s); put(14, 17, O); rect(2, 18, 3, 18, O); rect(12, 18, 13, 18, O);
    }
    rect(4, 17, 11, 17, C.hem || b); put(3, 17, up ? O : null); put(12, 17, up ? O : null);
    put(3, 18, O); rect(4, 18, 11, 18, A); put(12, 18, O);
    if (dir === 'front') chest(g, C);
    if (dir === 'back') { const bg = C.chest === 'uniform' ? ['#2b3550', '#1d2438', '#4a5880'] : ['#7a4f36', '#5c3a26', '#9a6a4a']; rect(5, 13, 10, 17, bg[0]); rect(5, 13, 10, 13, bg[1]); rect(6, 15, 9, 15, bg[2]); put(4, 13, bg[1]); put(11, 13, bg[1]); }
    // 다리(걷기: 한쪽씩 들기)
    const lift = walk ? [0, 1, 0, 2][f] : 0;
    const leg = (x0, up1) => {
      const yb = 21 - up1; put(x0 - 1, 19, O); put(x0 + 2, 19, O);
      for (let r = 19; r <= yb; r++) { rect(x0, r, x0 + 1, r, C.p); put(x0 - 1, r, O); put(x0 + 2, r, O); }
      rect(x0 - 1, yb + 1, x0 + 2, yb + 1, '#3a2a22'); put(x0 - 1, yb + 1, O); put(x0 + 2, yb + 1, O); rect(x0 - 1, yb + 2, x0 + 2, yb + 2, O);
    };
    leg(5, lift === 1 ? 1 : 0); leg(9, lift === 2 ? 1 : 0);
  }
  function chest(g, C) {
    const { put, rect } = g;
    if (C.chest === 'uniform') {   // 마이 깃 사이로 흰 셔츠·넥타이·곤색 조끼, 왼가슴 학교 배지, 단추
      rect(6, 13, 9, 13, C.b); rect(7, 13, 8, 13, C.x); put(5, 13, C.A); put(10, 13, C.A);
      put(6, 14, C.A); rect(7, 14, 8, 14, C.x); put(9, 14, C.A);
      put(6, 15, UNI.v); rect(7, 15, 8, 15, C.x); put(9, 15, UNI.v); rect(7, 16, 8, 16, UNI.v); put(7, 16, C.x);
      put(10, 14, UNI.btn); put(6, 16, C.A); put(9, 16, C.A); put(9, 17, UNI.btn);
    }
    if (C.chest === 'emblem') { rect(7, 14, 8, 15, C.x); put(6, 13, C.b); put(9, 13, C.b); }
    if (C.chest === 'tie') { rect(6, 13, 9, 13, C.b); rect(7, 13, 8, 16, C.x); put(7, 13, C.b); put(6, 14, C.b); put(9, 14, C.b); }
    if (C.chest === 'vest') { rect(5, 13, 5, 16, C.b); rect(10, 13, 10, 16, C.b); put(7, 15, C.x); put(8, 14, C.x); }
    if (C.chest === 'straps') { rect(5, 12, 5, 15, C.b); rect(10, 12, 10, 15, C.b); rect(6, 15, 9, 16, C.A); put(7, 15, C.x); }
    if (C.chest === 'coat') { rect(7, 12, 8, 14, C.b); put(6, 13, C.A); put(9, 13, C.A); rect(6, 15, 6, 17, C.A); rect(10, 14, 10, 14, C.b); rect(9, 15, 11, 15, C.b); put(10, 16, C.b); put(5, 14, '#8a8f98'); put(5, 15, '#8a8f98'); put(5, 16, '#5d636d'); }
  }
  // 손에 든 것(앞모습 오른손 쪽)
  function item(g, C) {
    const { put, rect } = g, it = C.item;
    if (it === 'book') { rect(13, 14, 15, 18, O); rect(13, 15, 15, 17, '#a8413a'); put(13, 15, '#efe3c2'); put(13, 16, '#efe3c2'); put(13, 17, '#efe3c2'); put(15, 15, C.b); }
    if (it === 'case') { rect(12, 18, 15, 21, O); rect(13, 19, 14, 20, '#7a4f36'); put(15, 19, '#7a4f36'); put(15, 20, '#7a4f36'); rect(13, 17, 14, 17, O); put(14, 19, '#f0c04a'); }
    if (it === 'flask') { put(14, 12, O); put(14, 13, '#dff0fa'); rect(13, 14, 15, 14, O); rect(13, 15, 15, 16, '#9be06e'); put(13, 15, '#dff0fa'); rect(13, 17, 15, 17, O); put(12, 15, O); put(12, 16, O); put(15, 13, '#ffffff'); }
    if (it === 'wrench') { rect(14, 13, 14, 19, '#8a8f98'); put(15, 14, '#5d636d'); rect(13, 11, 15, 12, '#8a8f98'); put(14, 11, null); put(14, 10, O); put(13, 10, O); put(15, 10, O); rect(14, 20, 14, 20, O); }
    if (it === 'staff') { rect(14, 9, 14, 21, '#a0703c'); rect(13, 6, 15, 8, C.b); put(14, 5, C.b); put(14, 7, '#ffffff'); put(12, 7, O); put(16, 7, O); put(14, 22, O); }
    if (it === 'pointer') { rect(14, 9, 14, 18, '#7a4f36'); put(14, 8, '#fdf8ea'); put(14, 7, '#fdf8ea'); put(15, 12, O); }
  }

  /* ───── 전직 망토(옥상에서 학과로 전직하면, 2026-12-05): 전직한 학과 계열 색 + 금색 단, 가슴에 금 배지 ───── */
  const GOLD = { y: '#ffe08a', g: '#f0b429', d: '#b9821c' };
  const capeCol = k => { const C = CLASSES[k] || CLASSES['']; return { c: C.t, d: shade(C.t) }; };
  function shade(hex) { const n = parseInt(hex.slice(1), 16), f = v => Math.round(v * 0.68).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); }
  function capeBack(g, K, dir, f, walk) {   // 몸보다 먼저(뒤에) 그림. 아래로 갈수록 넓게 퍼짐
    const { put, rect } = g, sw = walk ? [0, 1, 0, 1][f] : 0;
    if (dir === 'side') {
      for (let r = 12; r <= 21; r++) { const x0 = 3 - Math.floor((r - 12) / 3) - (r > 16 ? sw : 0); rect(x0 + 1, r, 5, r, r % 4 === 1 ? K.d : K.c); put(x0, r, O); }
      rect(1 - sw, 22, 4, 22, GOLD.g); put(0 - sw, 22, O); rect(1 - sw, 23, 4, 23, O);
      return;
    }
    for (let r = 12; r <= 21; r++) { const w = Math.floor((r - 12) / 3.4); const a = 3 - w, b = 12 + w; rect(a + 1, r, b - 1, r, K.c); put(a + 1, r, K.d); put(b - 1, r, K.d); put(a, r, O); put(b, r, O); }
    rect(1, 22, 14, 22, GOLD.g); put(0, 22, O); put(15, 22, O); rect(1, 23, 14, 23, O);
    put(2, 10, K.d); put(2, 11, K.c); put(3, 11, K.c); put(13, 10, K.d); put(13, 11, K.c); put(12, 11, K.c);   // 세운 깃
  }
  function capeFront(g, K, dir, pose) {   // 몸 위에 그리는 것: 어깨를 덮는 망토·고정 장식·가슴 배지(앞), 등을 덮는 망토(뒤)
    const { put, rect } = g;
    if (dir === 'front') {
      if (pose !== 'cheer') { rect(2, 13, 3, 14, K.c); rect(12, 13, 13, 14, K.c); put(3, 14, K.d); put(12, 14, K.d); put(2, 15, K.d); put(13, 15, K.d); }
      put(4, 12, GOLD.g); put(11, 12, GOLD.g); put(4, 14, GOLD.y); put(5, 14, GOLD.g); put(4, 15, GOLD.g); put(5, 15, GOLD.d); }
    else if (dir === 'back') {
      for (let r = 12; r <= 21; r++) { const w = Math.floor((r - 12) / 3.4), a = 3 - w, b = 12 + w; rect(a + 1, r, b - 1, r, K.c); put(a, r, O); put(b, r, O); if (r > 13) put(7 + (r % 2), r, K.d); }
      rect(1, 22, 14, 22, GOLD.g); put(0, 22, O); put(15, 22, O); rect(1, 23, 14, 23, O); rect(4, 12, 11, 12, K.d);
    } else put(8, 12, GOLD.g);
  }

  /* ───── 학생 한 장면 ───── */
  const CACHE = new Map();
  // o: { look, cls, dir: front|side|back, pose: idle|walk|bow|cheer, f: 0~3, cape: 전직한 학과의 계열(없으면 망토 없음) }
  function student(o) {
    const cape = o.cape == null ? null : String(o.cape);
    const key = JSON.stringify([o.look, o.cls, o.dir, o.pose, o.f, cape]);
    if (CACHE.has(key)) return CACHE.get(key);
    const L = lookOf(o.look), P = L.P, C = CLASSES[o.cls] || CLASSES[''], dir = o.dir || 'front', pose = o.pose || 'idle', f = o.f || 0;
    const U = Object.assign({}, C, { a: UNI.a, A: UNI.A, b: UNI.b, x: C.t, p: L.pants, hem: UNI.a, chest: 'uniform' });
    const g = grid(16, 24), K = cape == null ? null : capeCol(cape);
    if (K && dir !== 'back') capeBack(g, K, dir, f, pose === 'walk');
    body(g, U, f, dir, pose);
    if (K) capeFront(g, K, dir, pose);
    const hy = pose === 'bow' ? 2 : 0;
    head(g, P, hy, dir, pose === 'bow' || pose === 'cheer' ? (pose === 'cheer' ? 'cheer' : 'happy') : '');
    if (dir !== 'back') headwear(g, C, hy, dir);
    if (dir === 'front' && pose !== 'cheer') item(g, C);
    const cv = g.canvas(); CACHE.set(key, cv); return cv;
  }

  /* ───── 교장선생님: 은발, 안경, 짙은 양복 ───── */
  function principal(pose = 'idle', f = 0) {
    const key = 'P' + pose + f; if (CACHE.has(key)) return CACHE.get(key);
    const g = grid(16, 24), { put, rect } = g;
    const suit = { a: '#3d4450', A: '#2a2f38', b: '#f4f2ea', x: '#a8413a', p: '#2a2f38', chest: 'tie' };
    body(g, suit, 0, 'front', 'idle');
    const hy = pose === 'bow' ? 1 : 0;
    head(g, { h: '#c9ccd3', H: '#eef0f3', st: 'short' }, hy, 'front', pose === 'bow' ? 'happy' : '');
    // 이마가 넓은 은발: 정수리 비우기
    const y = n => n + hy;
    rect(5, y(3), 10, y(3), SKIN.s); rect(4, y(4), 11, y(4), SKIN.s); put(5, y(5), SKIN.s); put(6, y(5), SKIN.s); put(9, y(5), SKIN.s); put(10, y(5), SKIN.s); put(7, y(5), SKIN.s);
    rect(5, y(2), 10, y(2), '#c9ccd3');
    // 안경
    const GL = '#5d636d'; [[3, 6], [7, 6], [8, 6], [12, 6], [3, 7], [7, 7], [12, 7], [8, 7]].forEach(([a, b]) => put(a, y(b), GL)); rect(4, y(5), 6, y(5), GL); rect(9, y(5), 11, y(5), GL); rect(4, y(8), 6, y(8), GL); rect(9, y(8), 11, y(8), GL);
    rect(4, y(6), 6, y(7), '#e6f2f8'); rect(9, y(6), 11, y(7), '#e6f2f8');   // 안경알 안은 한 색
    if (pose === 'bow') { rect(4, y(7), 6, y(7), O); rect(9, y(7), 11, y(7), O); } else { put(5, y(7), O); put(10, y(7), O); }   // 눈(인사할 땐 감은 눈)
    rect(4, y(4), 6, y(4), '#c9ccd3'); rect(9, y(4), 11, y(4), '#c9ccd3');   // 은색 눈썹
    put(4, y(8), '#e8a08f'); put(11, y(8), '#e8a08f');
    if (pose === 'wave') { // 오른손 흔들기
      const up = f % 2 ? 1 : 0;
      rect(12, 13, 14, 18, null);
      for (let r = 8 + up; r <= 13; r++) { put(12, r, O); rect(13, r, 14, r, suit.a); put(15, r, O); }
      rect(13, 6 + up, 14, 7 + up, SKIN.s); rect(13, 5 + up, 14, 5 + up, O); put(12, 6 + up, O); put(15, 6 + up, O);
      rect(12, 14, 13, 18, null); put(12, 14, O); put(12, 15, O); put(12, 16, O); put(12, 17, O); put(12, 18, O);
    }
    const cv = g.canvas(); CACHE.set(key, cv); return cv;
  }

  /* ───── 작은 길잡이 모자(옥상 장면용) 20×23: 큰 모자(48칸)를 줄이면 얼굴이 뭉개져서 따로 그림 ───── */
  function hatMini(face = 'idle') {
    const key = 'H' + face; if (CACHE.has(key)) return CACHE.get(key);
    const g = grid(20, 23), { put, rect } = g, N = '#4a3d86', L = '#62559f', D = '#30275f', B = '#56499e', Gd = '#f0b429', Yl = '#ffe08a', W = '#ffffff', S = '#fffbea';
    const y = n => n + 5;   // 얼굴·띠·챙은 아래로 5칸(위 5칸은 휘어진 끝)
    // 원뿔: 얼굴 부분은 넓고, 위로 가며 좁아지면서 끝이 오른쪽으로 휘어짐
    const span = r => { if (r >= 9) { const hw = 4.2 + (r - 9) * 0.25; return [Math.round(9.5 - hw), Math.round(9.5 + hw)]; } const t = (9 - r) / 9, cx = 9.5 + t * t * 7, hw = 4.2 * (1 - t) + 0.5; return [Math.round(cx - hw), Math.round(cx + hw)]; };
    for (let r = 1; r <= 18; r++) { const [a, b] = span(r); rect(a, r, b, r, N); put(a, r, O); put(b, r, O); if (b - a > 3) put(a + 1, r, L); }
    { const [a, b] = span(1); rect(a, 0, b, 0, O); }
    put(17, 1, Yl);   // 끝의 반짝이
    // 금색 띠
    rect(4, y(11), 15, y(12), Gd); rect(4, y(11), 15, y(11), Yl); put(3, y(11), O); put(16, y(11), O); put(3, y(12), O); put(16, y(12), O); put(9, y(12), S); put(10, y(12), S);
    // 챙(납작한 타원)
    rect(2, y(13), 17, y(13), O); rect(1, y(14), 18, y(15), B); put(0, y(14), O); put(19, y(14), O); put(0, y(15), O); put(19, y(15), O); rect(2, y(14), 17, y(14), L); rect(1, y(16), 18, y(16), O); rect(3, y(15), 16, y(15), D);
    // 얼굴: 흰 심술 눈썹 + 눈 + 입
    const eyes = { idle: 'lid', announce: 'wide', think: 'think', happy: 'closed' }[face] || 'lid';
    rect(6, y(5), 7, y(5), W); rect(12, y(5), 13, y(5), W); put(8, y(6), W); put(11, y(6), W);
    if (eyes === 'wide') { rect(6, y(7), 7, y(8), W); rect(12, y(7), 13, y(8), W); put(7, y(8), O); put(13, y(8), O); put(6, y(7), O); put(12, y(7), O); }
    else if (eyes === 'closed') { put(5, y(8), O); put(6, y(7), O); put(7, y(8), O); put(12, y(8), O); put(13, y(7), O); put(14, y(8), O); }
    else if (eyes === 'think') { rect(6, y(7), 7, y(7), O); rect(6, y(8), 7, y(8), W); put(7, y(8), O); rect(12, y(8), 13, y(8), O); }
    else { rect(6, y(7), 7, y(7), O); rect(6, y(8), 7, y(8), W); put(7, y(8), O); rect(12, y(7), 13, y(7), O); rect(12, y(8), 13, y(8), W); put(13, y(8), O); }
    if (face === 'announce') { rect(9, y(9), 10, y(9), O); rect(9, y(10), 10, y(10), '#5c1f3d'); }
    else if (face === 'happy') { put(8, y(9), O); rect(9, y(10), 10, y(10), O); put(11, y(9), O); }
    else if (face === 'think') { rect(9, y(10), 10, y(10), O); }
    else { put(8, y(10), O); rect(9, y(9), 10, y(9), O); put(11, y(10), O); }
    const cv = g.canvas(); CACHE.set(key, cv); return cv;
  }

  /* ───── 작은 학생(건물 지도 위) 8×12 ───── */
  function mini(o) {
    const cape = o.cape == null ? null : String(o.cape);
    const key = 'M' + JSON.stringify([o.look, o.cls, o.dir, o.f, cape]); if (CACHE.has(key)) return CACHE.get(key);
    const L = lookOf(o.look), P = L.P, C0 = CLASSES[o.cls] || CLASSES[''], g = grid(8, 12), { put, rect } = g, f = o.f || 0;
    const C = { a: UNI.a, x: C0.t, p: L.pants };
    rect(2, 0, 5, 0, O); rect(1, 1, 6, 1, P.h); put(0, 1, O); put(7, 1, O);
    for (let r = 2; r <= 4; r++) { put(0, r, O); rect(1, r, 6, r, o.dir === 'back' ? P.h : SKIN.s); put(7, r, O); }
    if (o.dir !== 'back') { rect(1, 2, 6, 2, P.h); put(2, 3, O); put(5, 3, O); }
    rect(1, 5, 6, 5, O);
    for (let r = 6; r <= 8; r++) { put(0, r, O); rect(1, r, 6, r, C.a); put(7, r, O); }
    if (o.dir === 'back') { rect(2, 6, 5, 8, '#2b3550'); } else { rect(3, 6, 4, 6, UNI.b); put(3, 7, C.x); put(4, 7, C.x); put(3, 8, UNI.v); put(4, 8, UNI.v); }
    const l = f % 2 ? 1 : 0;
    rect(1, 9, 2, 10 - l, C.p); rect(5, 9, 6, 10 - (f === 3 ? 1 : 0), C.p); rect(1, 11 - l, 2, 11 - l, O); rect(5, 11 - (f === 3 ? 1 : 0), 6, 11 - (f === 3 ? 1 : 0), O);
    put(0, 9, O); put(3, 9, O); put(4, 9, O); put(7, 9, O);
    if (cape != null) {   // 전직 망토: 양옆으로 늘어진 계열 색 + 금 단(뒤에서 보면 등을 덮음)
      const K = capeCol(cape);
      if (o.dir === 'back') { rect(1, 6, 6, 9, K.c); rect(1, 6, 6, 6, K.d); rect(1, 10, 6, 10, GOLD.g); put(0, 10, O); put(7, 10, O); }
      else { for (let r = 6; r <= 9; r++) { put(0, r, K.c); put(7, r, K.c); } put(0, 10, GOLD.g); put(7, 10, GOLD.g); put(1, 6, GOLD.g); put(6, 6, GOLD.g); }
    }
    const cv = g.canvas(); CACHE.set(key, cv); return cv;
  }

  // 캔버스에 크게 그리기(정수배)
  function draw(ctx, cv, x, y, k = 1, flip = false) {
    ctx.imageSmoothingEnabled = false;
    if (!flip) { ctx.drawImage(cv, Math.round(x), Math.round(y), cv.width * k, cv.height * k); return; }
    ctx.save(); ctx.translate(Math.round(x) + cv.width * k, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(cv, 0, 0, cv.width * k, cv.height * k); ctx.restore();
  }

  window.Sprites = { LOOKS, PANTS, CLASSES, student, principal, mini, hatMini, draw };
})();
