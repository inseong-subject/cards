/* 카드 조합 게임(인성 과목선택 가이드의 두 번째 방식)
 * 로그인(모자, 지금 게임과 같음) → 1층 현관(교장선생님, 모습 고르기) → 카드 테이블(1~3학년 블록 카드 · 영역별 학점 · 조합판)
 * → 마무리(열린 길 · 모자가 가까운 두 계열을 짚음 · 학생이 학과를 고름) → 제출서(지금 게임과 같은 제출서를 담임 선생님께 내기)
 * 계산은 지금 게임의 Core(shared/js/core.js), 서버와 주고받기·체험 모드는 api.js(shared/js/api.js), 그림은 pixel.js·sprites.js.
 * 화면은 시안(docs/시안/카드게임_시안.html, 2026-12-22 셋째 판)을 그대로 옮기고 로그인·저장·제출을 붙였다. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // 받침이 있으면 a, 없으면 b(조사만 돌려줌). 로마 숫자: Ⅰ(일)은 받침 있음, Ⅱ(이)는 없음
  const batchim = w => { const s = String(w).trim(), ch = s.slice(-1), c = ch.charCodeAt(0); if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 !== 0; if (ch === 'Ⅰ') return true; return /[136780LMNR]$/i.test(s); };
  const jo = (w, a, b) => batchim(w) ? a : b;
  const fmtTime = iso => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return String(iso); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const YEAR = Core.schoolYear();
  $$('[data-yr]').forEach(e => { e.textContent = `${YEAR}학년도`; });
  document.title = `인성 과목선택 가이드 · 카드 게임 · ${YEAR}학년도`;

  const FIELDS = ['인문', '사회', '자연', '공학', '의약', '교육'];
  const FIELD = { 인문: '인문계열', 사회: '사회·경상계열', 자연: '자연계열', 공학: '공학계열', 의약: '의약계열', 교육: '교육계열', '': '아직 안 정함' };
  const GROUP_COL = { 국어: '#e06d6d', 수학: '#4d8fe0', 영어: '#8a6be0', 사회: '#e0a33a', 과학: '#3fae6a', 정보: '#2fb3b3', '제2외국어·한문': '#c46aa8', 교양: '#9c9370', 예술: '#e07ab8', 체육: '#6a7a8f' };
  const FLAG = { 인문: '#d7b4ff', 사회: '#ffd27a', 자연: '#8fcdf6', 공학: '#7be0a1', 의약: '#ff9ec7', 교육: '#ffb48a' };
  const fcol = f => `var(--f-${f})`;
  const blk = (k, bid) => `${bid} 블록`;

  /* ───────── 공통: 알림·두루마리 ───────── */
  let toastT = 0;
  function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms); }
  let popT = 0;
  function pop(title, line, off) { const p = $('#pop'); p.className = 'cpop pxbox' + (off ? ' off' : ''); p.innerHTML = `<b>${esc(title)}</b><span>${esc(line)}</span>`; p.hidden = false; clearTimeout(popT); popT = setTimeout(() => { p.hidden = true; }, off ? 1700 : 2300); }
  let sheetBack = null, lockY = null;
  // 창이 열려 있는 동안 뒤 화면을 그 자리에 고정한다(휴대폰에서 창 안만 스크롤되게)
  function lockPage() {
    if (lockY !== null) return; lockY = scrollY;
    Object.assign(document.body.style, { position: 'fixed', top: `-${lockY}px`, left: '0', right: '0', width: '100%' });
  }
  function unlockPage() {
    if (lockY === null) return; const y = lockY; lockY = null;
    Object.assign(document.body.style, { position: '', top: '', left: '', right: '', width: '' });
    scrollTo(0, y);
  }
  function openSheet(html) {
    const was = !$('#sheet').hidden;
    $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; $('.sheet').scrollTop = 0; if (!was) { sheetBack = document.activeElement; lockPage(); }
    $('#sheetBody').onclick = null;
    setTimeout(() => { const f = $('#sheetBody').querySelector('button,a'); (f || $('#sheetClose')).focus({ preventScroll: true }); }, 30);
  }
  function closeSheet() { if ($('#sheet').hidden) return; $('#sheet').hidden = true; unlockPage(); if (sheetBack && sheetBack.focus && sheetBack.isConnected) sheetBack.focus({ preventScroll: true }); }
  $('#sheetClose').onclick = closeSheet;
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  /* ───────── 상태 ───────── */
  let BOOT = null, M = null, S = null, ME = null;
  const G = { char: null, target: null, ri: 0, stage: '2-1', joint: {}, dirty: false, saving: false, savedAt: '', subBusy: false, grade: 0 };
  let USE = {}, CAN = [], TOTAL = {};
  const NAME = () => (ME && ME.me.이름) || '';
  const LOOK = () => (G.char ? +G.char.l || 0 : 0);
  const chosenM = () => { const j = G.char && G.char.j; return j && M && M.byId[j] ? M.byId[j] : null; };
  const capeOf = () => { const m = chosenM(); return m && Sprites.CLASSES[m.f] ? m.f : null; };
  const whereOf = c => (M.offer[c] || []).map(o => `${Core.semName(o.sem)} ${blk(o.sem, o.b.id)}`).join(', ');

  // 모델을 만든 뒤 한 번: 카드마다 그 과목을 쓰는 학과(카드 아래 색 점), 계열마다 열릴 수 있는 학과 수
  function prepModel() {
    USE = {};
    M.majors.forEach(m => m.rules.forEach(r => {
      if (r.free) return;
      const add = (c, kind) => { (USE[c] = USE[c] || []).push({ m, kind, u: r.u }); };
      r.core.forEach(c => add(c, '핵심')); r.rec.forEach(c => add(c, '권장')); r.nof.forEach(g => g.from.forEach(c => add(c, `택${g.n}`)));
    }));
    CAN = M.majors.filter(m => m.rules.some(r => !r.free));           // 대학 기준이 '없음'뿐인 학과는 빼고
    TOTAL = Object.fromEntries(FIELDS.map(f => [f, CAN.filter(m => m.f === f).length]));
    BASE = null;
  }
  const pipsOf = c => FIELDS.filter(f => (USE[c] || []).some(x => x.m.f === f && x.kind !== '권장'));

  /* 모자가 계열 짚기(선생님 2026-12-22: 마무리에서 모자가 짚어 주기)
   * 카드 아래 색 점을 그냥 세면 교육 계열 점이 33장에 찍혀 있어, 아무렇게나 골라도 열에 일곱이 '교육'으로 짚힌다(시험 결과).
   * 그래서 계열마다 '그 계열 학과들이 바라는 과목과 고른 카드가 얼마나 겹치는지'(학과별 맞춤 정도의 평균)를 재고,
   * 아무렇게나 고른 학생 120명의 값과 견준다(쉽게 채워지는 계열이 늘 이기지 않게). 학생 화면에 이 숫자는 보이지 않는다.
   * 가까운 두 계열을 짚으면 교육 계열을 뺀 모든 학과에서 그 학과의 계열이 들어간다(70개 학과 시험) → 모자는 두 계열을 함께 짚는다.
   * 교육 계열은 과목이 같은 학과(화학과↔화학교육과)와 겹쳐 카드로 가려지지 않는다 → 모자가 따로 한마디. */
  const fieldFit = St => { const H = Core.hadMap(M, St); return Object.fromEntries(FIELDS.map(f => { const a = CAN.filter(m => m.f === f).map(m => Core.best(M, St, m, H, 'pts').pct); return [f, a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0]; })); };
  function randomFill(St, R) {
    for (const k of Core.SEMS) { if (!Core.isOpen(St, k)) continue; for (const b of M.st[k].blocks) { let g = 0; while (Core.picksOfBlock(St, b).length < b.pick && g++ < 50) { const ok = b.items.filter(c => !St.picks.has(k + '|' + c) && Core.canPick(M, St, k, c).ok); if (!ok.length) break; Core.toggle(M, St, k, ok[Math.floor(R() * ok.length)]); } } }
  }
  let BASE = null;
  function baseLine() {
    if (BASE && BASE.from === S.openFrom) return BASE.v;
    let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;          // 늘 같은 결과가 나오게 정해진 난수
    const vs = Array.from({ length: 120 }, () => { const St = Core.makeState(M, { openFrom: S.openFrom, taken: S.taken }); randomFill(St, R); return fieldFit(St); });
    const v = Object.fromEntries(FIELDS.map(f => { const a = vs.map(x => x[f]), mu = a.reduce((x, y) => x + y, 0) / a.length; return [f, [mu, Math.sqrt(a.reduce((x, y) => x + (y - mu) ** 2, 0) / a.length) || 1]]; }));
    BASE = { from: S.openFrom, v }; return v;
  }
  const pointFields = St => { const Bl = baseLine(), o = fieldFit(St); return FIELDS.map(f => ({ f, z: (o[f] - Bl[f][0]) / Bl[f][1] })).sort((a, b) => b.z - a.z).map(x => x.f); };

  /* ───────── 모자 화면(로그인) — 지금 게임 app.js와 같은 흐름 ───────── */
  const scene = Pixel.Scene($('#scene'));
  const sayEl = $('#say'), moreEl = $('#more'), whoEl = $('#who'), formEl = $('#form'), inEl = $('#inp'), labEl = $('#flabel'), choicesEl = $('#choices');
  const ABORT = Symbol('abort');
  let GEN = 0, waiter = null, formWaiter = null, choiceWaiter = null, skip = false, typeTO = 0;
  const setMode = m => scene.setMode(m);
  const wait = (ms, g) => new Promise((res, rej) => setTimeout(() => g === GEN ? res() : rej(ABORT), ms));
  function type(text, g) {
    return new Promise((res, rej) => {
      clearTimeout(typeTO); const cs = [...text]; let i = 0;
      sayEl.textContent = ''; moreEl.hidden = true; scene.typing = true; skip = false;
      const step = () => {
        if (g !== GEN) { scene.typing = false; rej(ABORT); return; }
        if (skip) { sayEl.textContent = text; i = cs.length; } else sayEl.textContent += cs[i++];
        if (i >= cs.length) { scene.typing = false; res(); return; }
        typeTO = setTimeout(step, /[,.!?…]/.test(cs[i - 1]) ? 150 : 32);
      };
      step();
    });
  }
  const advance = () => new Promise((res, rej) => { moreEl.hidden = false; waiter = { res: () => { moreEl.hidden = true; res(); }, rej }; });
  async function line(text, { g, mode, wait: w = true } = {}) { if (mode) setMode(mode); await type(text, g); if (w) await advance(g); }
  function poke() { if (scene.typing) { skip = true; return; } if (waiter) { const w = waiter; waiter = null; w.res(); } }
  function ask(label, { max, secret, ph }) {
    return new Promise((res, rej) => {
      labEl.textContent = label; inEl.value = ''; inEl.maxLength = max; inEl.type = secret ? 'password' : 'text'; inEl.placeholder = ph || '';
      formEl.hidden = false; moreEl.hidden = true; setTimeout(() => inEl.focus({ preventScroll: true }), 30);
      formWaiter = { res, rej };
    });
  }
  function choose(opts) {
    return new Promise((res, rej) => {
      choicesEl.innerHTML = ''; moreEl.hidden = true;
      opts.forEach((t, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pxbtn' + (i ? ' alt' : ''); b.textContent = t;
        b.onclick = e => { e.stopPropagation(); choicesEl.innerHTML = ''; choiceWaiter = null; res(i); };
        choicesEl.appendChild(b);
      });
      choiceWaiter = { rej };
      const f = choicesEl.querySelector('button'); if (f) f.focus({ preventScroll: true });
      const l = choicesEl.lastElementChild; if (l && l.getBoundingClientRect().bottom > innerHeight) l.scrollIntoView({ block: 'end' });
    });
  }
  function abort() {
    GEN++; clearTimeout(typeTO); scene.typing = false;
    for (const w of [waiter, formWaiter, choiceWaiter]) if (w) w.rej(ABORT);
    waiter = formWaiter = choiceWaiter = null;
    formEl.hidden = true; choicesEl.innerHTML = ''; moreEl.hidden = true; scene.hat.shake = 0;
  }
  // 생각 못 한 문제가 생겨도 멈춘 화면으로 두지 않고, 돌아갈 단추를 준다
  function begin(fn) {
    abort(); const g = GEN;
    fn(g).catch(e => {
      if (e === ABORT) return;
      console.error(e); formEl.hidden = true; moreEl.hidden = true; scene.typing = false;
      sayEl.textContent = '앗, 문제가 생겼습니다: ' + (e.message || e);
      choose([ME && M && S ? '카드로' : '처음으로 ↺']).then(() => { if (ME && M && S) enterGame('#/cards'); else { ME = null; begin(g2 => loginFlow(g2, { fast: true })); } }).catch(() => {});
    });
  }
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (document.activeElement === inEl) inEl.scrollIntoView({ block: 'center' }); });
  formEl.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); if (!formWaiter) return; const w = formWaiter; formWaiter = null; formEl.hidden = true; w.res(inEl.value.trim()); });
  inEl.addEventListener('input', () => { inEl.value = inEl.value.replace(/\D/g, '').slice(0, inEl.maxLength); });
  $('#dlg').addEventListener('click', e => { if (e.target.closest('button,input,form')) return; poke(); });
  $('#scene').addEventListener('click', () => { const b = choicesEl.querySelector('button'); if (scene.hat.mode === 'sleep' && b) b.click(); else poke(); });
  document.addEventListener('keydown', e => {
    if ($('#hatScreen').hidden || !$('#sheet').hidden || e.target.closest('input,button,select,textarea,a')) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const b = choicesEl.querySelector('button'); if (scene.hat.mode === 'sleep' && b) b.click(); else poke(); }
  });

  /* 모자 화면 크기 맞춤: 장면은 기기 화소 정수배, 제목은 글자 점 정수배(지금 게임과 같음) */
  const SIDE = matchMedia('(orientation: landscape) and (max-height: 860px) and (min-width: 640px)');
  const COARSE = matchMedia('(pointer: coarse)');
  let fitW = 0;
  function fitHat() {
    const stageEl = $('#hatScreen'); if (stageEl.hidden) return;
    if (COARSE.matches && document.activeElement === inEl && innerWidth === fitW) return;
    fitW = innerWidth;
    const dpr = devicePixelRatio || 1, st = getComputedStyle(stageEl), n = v => parseFloat(v) || 0;
    const h1 = $('#title'), cr = $('#crest'), headEl = $('.hhead'), wrapEl = $('.scene-wrap'), dlgBox = $('#dlg'), cv = $('#scene');
    Pixel.crisp(stageEl, h1);
    h1.style.fontSize = h1.style.letterSpacing = '';
    let m = Math.max(1, Math.round(n(getComputedStyle(h1).fontSize) * dpr / 15)), tight = false;
    const setH1 = () => {
      const fp = m / dpr, k = Math.max(1, Math.round(15 * m * 1.5 / 31));
      h1.style.fontSize = 15 * fp + 'px'; h1.style.letterSpacing = tight ? '0px' : fp + 'px'; h1.style.setProperty('--fp', fp + 'px');
      cr.style.width = (33 * k / dpr) + 'px'; cr.style.height = (31 * k / dpr) + 'px';
    };
    setH1();
    const room = headEl.clientWidth, gapB = n(getComputedStyle($('.brand')).columnGap);
    while ((m > 1 || !tight) && cr.offsetWidth + gapB + h1.offsetWidth > room) { if (!tight) tight = true; else { tight = false; m--; } setH1(); }
    const sub = $('.sub'), subLH = n(getComputedStyle(sub).fontSize) * 1.6;
    if (sub.offsetHeight > subLH) sub.style.letterSpacing = '0px';
    const vh = innerHeight, padTop = n(st.paddingTop);
    let aw, ah;
    if (SIDE.matches) { const col2 = dlgBox.offsetWidth + 16; aw = document.documentElement.clientWidth - n(st.paddingLeft) - n(st.paddingRight) - n(st.columnGap) - col2 - 16; ah = vh - padTop - 32; }
    else { aw = wrapEl.clientWidth - 16; ah = vh - padTop - headEl.offsetHeight - n(st.rowGap) * 2 - n(getComputedStyle(dlgBox).minHeight) - 64; }
    ah = Math.max(ah, 140);
    const s = Math.max(1, Math.floor(Math.min(aw, ah * scene.W / scene.H) * dpr / scene.W));
    const cw = scene.W * s / dpr, ch = scene.H * s / dpr;
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    stageEl.style.setProperty('--sceneW', cw + 'px');
    stageEl.style.setProperty('--col1', (cw + 16) + 'px');
  }
  addEventListener('resize', () => { fitHat(); });
  SIDE.addEventListener('change', fitHat);
  if (document.fonts) document.fonts.ready.then(fitHat);

  function showScreen(which) {
    $('#hatScreen').hidden = which !== 'hat'; $('#game').hidden = which !== 'game';
    if (which === 'hat') { fitHat(); requestAnimationFrame(fitHat); }
  }

  /* ───────── 로그인 ───────── */
  async function loginFlow(g, { fast = false } = {}) {
    showScreen('hat'); scene.clear();
    $('#hatFoot').innerHTML = `<span>${API.DEMO ? '체험 모드(들어올 때마다 처음부터 · 학교 시트에 닿지 않음) — 학번 <b>10101</b> · 코드 <b>123456</b> (2학년 2학기 변경 체험: <b>20101</b>)' : '학번과 비밀 코드로 들어옵니다'}</span>`;
    setMode('sleep');
    if (!BOOT) {
      whoEl.hidden = true; sayEl.textContent = '( 자료를 불러오는 중… )';
      try { BOOT = await API.boot(); } catch (e) { sayEl.textContent = '자료를 불러오지 못했습니다. 인터넷 연결을 확인해 주십시오. (' + e.message + ')'; await choose(['다시 시도 ↺']); return begin(g2 => loginFlow(g2, { fast })); }
    }
    if (!fast) {
      whoEl.hidden = true;
      sayEl.textContent = '( 운동장 책 더미 위에서 낡은 모자 하나가 드르렁 코를 골고 있다… )';
      await choose(['▶ 모자 깨우기']);
    }
    whoEl.hidden = false;
    setMode('wake'); await wait(650, g); setMode('idle');
    if (!fast) {
      await line('…으음, 누구야? 한창 잘 자고 있었는데.', { g });
      await line('아, 과목 고르러 왔구나! 난 길잡이 모자. 이번엔 카드로 해 볼 거야. 고른 카드로 어떤 학과에 갈 수 있는지 바로바로 보여 줄게.', { g });
    }
    await line('먼저 학번 다섯 자리를 적어 줘.', { g, wait: false });
    let id;
    for (;;) {
      id = await ask('학번 5자리', { max: 5, ph: '10101' });
      if (/^[123]\d{4}$/.test(id) && +id.slice(1, 3) >= 1 && +id.slice(3) >= 1) break;
      await line('음, 그건 학번이 아닌데? 학번은 1·2·3으로 시작하는 다섯 자리 숫자야. 다시 적어 줘.', { g, mode: 'puzzled', wait: false });
    }
    const gr = +id[0], cl = +id.slice(1, 3), no = +id.slice(3);
    await line(`흠, ${gr}학년 ${cl}반 ${no}번이구나.`, { g, mode: 'think', wait: false });
    await wait(700, g);
    await line('이제 담임 선생님께 받은 비밀 코드 여섯 자리를 적어 줘. 옆 사람한테는 보여 주지 말고.', { g, mode: 'idle', wait: false });
    let r;
    for (;;) {
      const code = await ask('비밀 코드 6자리', { max: 6, secret: true, ph: '••••••' });
      setMode('think'); sayEl.textContent = '( 모자가 코드를 곰곰이 살핀다… )';
      try { [r] = await Promise.all([API.login(id, code), wait(900, g)]); break; }
      catch (e) {
        if (e === ABORT) throw e;
        if (e.code === 'nouser') { await line('어? 그 학번은 명단에 없어. 학번을 잘못 적었는지 다시 확인해 줘.', { g, mode: 'puzzled', wait: false }); await choose(['학번 다시 넣기']); return begin(g2 => loginFlow(g2, { fast: true })); }
        if (e.code === 'locked') { await line(`코드를 너무 많이 틀려서 잠깐 잠갔어. ${e.minutes || 1}분 뒤에 다시 적어 보거나, 담임 선생님께 비밀 코드를 다시 여쭤봐.`, { g, mode: 'puzzled', wait: false }); await choose(['처음으로']); return begin(g2 => loginFlow(g2, { fast: true })); }
        if (e.code === 'badcode') { await line(`그 코드 아닌데? 비밀 코드 여섯 자리를 다시 확인해 줘.${e.left != null ? ` (남은 기회 ${e.left}번)` : ''}`, { g, mode: 'puzzled', wait: false }); continue; }
        await line('인터넷이 잠깐 끊긴 것 같아. 조금 있다가 코드를 다시 적어 줘. (' + e.message + ')', { g, mode: 'puzzled', wait: false });
      }
    }
    let resumed;
    try { resumed = setupStudent(r); }
    catch (e) {                                 // 예: 그 입학년도 편성표가 아직 없음
      ME = null; M = S = null; API.logout();
      await line(`흠… ${e.message}`, { g, mode: 'puzzled', wait: false });
      await choose(['처음으로 ↺']); return begin(g2 => loginFlow(g2, { fast: true }));
    }
    setMode('happy'); scene.burst(14);
    await line(`맞았어! 어서 와, ${r.me.이름}.`, { g });
    if (ME.change) {
      await line(`이번은 '${ME.round}' 회차야. ${Core.semName(prevSem(ME.openFrom))}까지는 실제로 들은 과목이라 카드를 잠가 뒀어.`, { g, mode: 'idle' });
      await line(`${Core.semName(ME.openFrom)}부터 다시 고르면 돼. 지난번에 낸 과목을 미리 골라 뒀으니까, 바꾸고 싶은 카드만 바꿔.`, { g });
    }
    if (resumed) {
      await line('또 왔네. 지난번에 고르던 카드가 탁자 위에 그대로 있어. 이어서 할래?', { g, mode: 'idle', wait: false });
      const keepNote = ME.last ? ' 전에 낸 제출서는 새로 내기 전까지 그대로 남아 있어.' : '';
      for (;;) {
        const c = await choose(['이어서 하기 ▶', '처음부터 다시 하기']);
        if (c === 0) return enterGame('#/hall');
        await line(`처음부터 하면 고른 카드와 고른 학과를 전부 지우고 1층 현관에서 다시 시작해. 진짜 처음부터 할래?${keepNote}`, { g, mode: 'puzzled', wait: false });
        if (await choose(['응, 처음부터', '아니, 돌아가기']) === 0) { resetAll(); await line('다 비웠어. 1층 현관으로 가자.', { g, mode: 'idle' }); return enterGame('#/hall'); }
        await line('그래, 그럼 어떻게 할래?', { g, mode: 'idle', wait: false });
      }
    }
    await line('규칙은 간단해. 1학년부터 3학년까지 과목이 학년·블록별로 카드로 펼쳐져 있어. 블록마다 정해진 장수만큼 카드를 골라. 한 학년씩이야. 앞 학년 빈 칸을 다 채워야 다음 학년 카드가 열려.', { g, mode: 'idle' });
    await line('카드를 고를 때마다 갈 수 있는 학과랑 영역별 학점을 바로 다시 세어 줄게. 어떤 카드는 앞 학기에 다른 카드를 먼저 골라야 열려.', { g });
    await line('빈 칸을 다 채우면 네 카드랑 가까운 계열을 짚어 주고, 갈 수 있는 학과를 전부 보여 줄게. 하나로 정해 주진 않아. 고르는 건 너야. 준비됐어?', { g, wait: false });
    await choose(['카드 게임 시작 ▶']);
    setMode('happy'); scene.burst(10);
    enterGame('#/hall');
  }
  const prevSem = k => Core.SEMS[Math.max(0, Core.semIdx(k) - 1)];
  // 처음부터: 고른 카드·고른 학과를 모두 지우고 현관부터(모습은 그대로)
  function resetAll() {
    S.picks = new Set(); Core.prune(M, S);
    G.target = null; G.ri = 0;
    G.char = G.char ? { c: '', l: +G.char.l || 0, g: 0 } : null;
    markDirty();
  }

  // 로그인 결과로 모델·상태 만들기. 이어하기면 true(지금 게임 app.js setupStudent와 같은 규칙)
  function setupStudent(r) {
    const st = r.settings || {};
    ME = Object.assign({}, r, { change: (r.openFrom || '2-1') !== '2-1' });
    M = Core.buildModel(BOOT.data, { year: r.me.입학년도, std: { subjectTotal: +st.교과기준 || 174, basicMax: +st.기초상한 || 81, activity: +st.창체 || 18 } });
    if (!M.stages.some(s => s.fixed.length || s.blocks.length)) throw new Error(`${r.me.입학년도} 입학생 편성표가 아직 없습니다. 담임 선생님께 알려 주십시오.`);
    prepModel();
    const local = API.LS.get(localKey(), null);
    // 이 기기에만 남은 선택(저장하지 못한 것)이 서버 것보다 새것이면 그것을 쓴다(시각으로 비교: 기기는 세계 표준시, 서버는 한국 시각)
    const when = p => (p && Date.parse(p.at)) || 0;
    let prog = r.progress, fromLocal = false;
    if (local && (!prog || when(local) > when(prog))) { prog = local; fromLocal = true; }
    let picks;
    if (prog && prog.sems) picks = Core.fromSems(prog.sems);
    else if (r.last && r.last.sems) picks = Core.fromSems(r.last.sems);
    else if (r.prev && r.prev.sems) picks = Core.fromSems(r.prev.sems);
    else picks = [];
    S = Core.makeState(M, { openFrom: r.openFrom || '2-1', taken: r.taken || {}, picks });
    const lost = picks.filter(k => Core.isOpen(S, k.slice(0, 3)) && !S.picks.has(k)).map(k => k.slice(4));
    if (lost.length) setTimeout(() => toast(`편성표가 바뀌어 빠진 과목: ${lost.join(', ')}`, 5000), 1200);
    G.target = prog && prog.target ? prog.target.id : null; G.ri = prog && prog.target ? prog.target.ri || 0 : 0;
    G.stage = prog && prog.stage && Core.semKey(prog.stage) ? prog.stage : (r.openFrom || '2-1');
    G.dirty = false; G.savedAt = prog ? prog.at : '';
    const src = prog || r.last || r.prev || {};
    G.char = src.char && typeof src.char === 'object' ? Object.assign({ c: Sprites.CLASSES[src.char.c] ? src.char.c : '', l: +src.char.l || 0, g: +src.char.g || 0 }, src.char.j && M.byId[src.char.j] ? { j: String(src.char.j) } : {}) : null;
    G.grade = 0;                            // 카드 테이블에서 보던 학년(이 접속에서만)
    G.joint = Core.cleanJoint(src.joint);   // 공동 교육과정: 카드 게임에서는 적지 않지만, 지금 게임에서 적은 것은 그대로 지킨다
    $('#meName').innerHTML = `<span class="mn-c">${r.me.학년}학년 ${r.me.반}반 ${r.me.번호}번 </span><b>${esc(r.me.이름)}</b>`;
    drawMe();
    setSave(prog ? `저장됨 ${fmtTime(prog.at)}` : '');
    if (fromLocal) { G.dirty = true; setSave('이 기기에 둔 것 · 곧 저장'); clearTimeout(saveTO); saveTO = setTimeout(saveNow, 2000); }
    return !!(prog && prog.sems && Object.values(prog.sems).some(v => v && v.length) && S.picks.size);
  }
  const localKey = () => `ic-prog-${ME.me.학번}-${ME.round || ''}`;
  function enterGame(hash) { showScreen('game'); if (location.hash === hash) route(); else location.hash = hash; }

  /* ───────── 저장(이어하기): 지금 게임과 같은 모양으로 저장 ───────── */
  let saveTO = 0;
  function setSave(t, err) { const el = $('#saveState'); el.textContent = t; el.classList.toggle('err', !!err); }
  function progress() { return { round: ME.round || '', stage: G.stage, target: G.target ? { id: G.target, ri: G.ri } : null, sems: Core.toSems(M, S), char: G.char, joint: G.joint || {}, ver: BOOT.ver, mode: 'cards' }; }
  function markDirty() {
    if (!ME) return;
    G.dirty = true; API.LS.set(localKey(), Object.assign(progress(), { at: new Date().toISOString() }));
    setSave('바뀜 · 곧 저장');
    clearTimeout(saveTO); saveTO = setTimeout(saveNow, 4000);
  }
  async function saveNow(keep) {
    clearTimeout(saveTO);
    if (!G.dirty || !ME) return;
    if (G.saving) { saveTO = setTimeout(saveNow, 1500); return; }
    G.saving = true; G.dirty = false; setSave('저장 중…');
    try { const r = await API.save(progress(), keep); G.savedAt = r.at; setSave(`저장됨 ${fmtTime(r.at)}`); }
    catch (e) { G.dirty = true; setSave(e.code === 'token' ? '다시 들어와야 저장됩니다' : '저장 못 함 · 이 기기에 보관', true); if (e.code !== 'token') saveTO = setTimeout(saveNow, 15000); }
    finally { G.saving = false; }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });
  addEventListener('pagehide', () => saveNow(true));
  $('#logout').onclick = () => {
    openSheet(`<h2 id="sheetTitle">${Pixel.iconHTML('arrow-left', '#24407a', 'x2')} 나갈까요?</h2>
      <p>고른 카드는 저장해 두었다가 다시 들어오면 그대로 이어집니다.${API.DEMO ? ' (체험 모드는 다시 들어오면 처음부터입니다.)' : ''}</p>
      <div class="acts"><button class="pxbtn" type="button" data-ok>나가기</button><button class="pxbtn plain" type="button" data-no>계속하기</button></div>`);
    $('#sheetBody').onclick = async e => {
      if (e.target.closest('[data-no]')) return closeSheet();
      if (!e.target.closest('[data-ok]')) return;
      closeSheet(); await saveNow(); stopScenes(); ME = null; M = S = null; API.logout(); location.hash = '#/'; begin(g => loginFlow(g, { fast: true }));
    };
  };

  /* ───────── 도트 장면(1층 현관 · 마무리 · 제출서) ───────── */
  const drawSprite = (cv, spr) => { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(spr, 0, 0); };
  function drawMe() { const m = chosenM(); drawSprite($('#meCv'), Sprites.student({ look: LOOK(), cls: m ? m.f : '', dir: 'front', pose: 'idle', f: 0, cape: capeOf() })); }
  const W = 240, H = 112;
  function fitCanvas(cv) {
    const dpr = devicePixelRatio || 1, vw = document.documentElement.clientWidth, avail = Math.min(vw <= 420 ? vw - 30 : cv.parentElement.parentElement.clientWidth - 40, 900);
    const k = Math.max(1, Math.floor(avail * dpr / W)) / dpr;
    cv.width = W; cv.height = H; cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  }
  let BG = null;
  function background() {
    if (BG) return BG;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    R(0, 0, W, 66, '#e3d4ae'); R(0, 0, W, 4, '#8a6a48'); R(0, 4, W, 1, '#6b4f34');
    for (let x = 0; x < W; x += 24) R(x, 5, 1, 44, '#d6c59c');                       // 벽 판
    R(0, 49, W, 17, '#a8835a'); R(0, 49, W, 2, '#7a5a3a'); for (let x = 0; x < W; x += 12) R(x, 51, 1, 15, '#8d6a46');   // 아래 판자
    R(8, 12, 34, 54, '#3a2f4a'); R(11, 15, 13, 26, '#9fd3f0'); R(26, 15, 13, 26, '#9fd3f0'); R(11, 15, 13, 3, '#d7efff'); R(26, 15, 13, 3, '#d7efff'); R(24, 15, 2, 51, '#2a2236');   // 정문 유리문
    R(206, 8, 30, 58, '#4a3a2a'); for (let i = 0; i < 6; i++) R(208, 12 + i * 9, 26, 7, i % 2 ? '#5d4834' : '#67503a');   // 안쪽 계단
    const crest = Pixel.drawCrest(document.createElement('canvas')); g.drawImage(crest, 103, 10);                     // 교표
    for (let y = 66; y < H; y += 8) for (let x = 0; x < W; x += 8) R(x, y, 8, 8, ((x + y) / 8) % 2 ? '#c7b48c' : '#b29d72');   // 바닥 타일
    R(0, 66, W, 1, '#8d7a55');
    // 카드 탁자
    R(150, 80, 50, 6, '#7a4a2c'); R(150, 86, 50, 2, '#57331e'); R(154, 88, 4, 16, '#57331e'); R(192, 88, 4, 16, '#57331e');
    [[156, 72], [163, 71], [170, 70], [177, 71], [184, 72]].forEach(([x, y], i) => { R(x - 1, y - 1, 8, 11, '#1a1230'); R(x, y, 6, 9, i === 2 ? '#ffe08a' : '#fdf8ea'); R(x + 1, y + 1, 4, 2, ['#e06d6d', '#4d8fe0', '#f0b429', '#3fae6a', '#8a6be0'][i]); });
    BG = c; return c;
  }
  const SCENES = new Set();
  function stopScenes() { SCENES.forEach(A => { A.alive = false; }); SCENES.clear(); }
  function sceneOn(cv, opt) {
    fitCanvas(cv);
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const A = Object.assign({ stu: { x: 14, to: 14, pose: 'idle', dir: 'side', cls: '' }, pr: { x: 116, pose: 'idle' }, hat: { face: 'idle', x: 162, y: 44 }, alive: true, cv }, opt);
    SCENES.add(A);
    let last = 0;
    (function loop(now) {
      if (!A.alive) return; requestAnimationFrame(loop);
      if (now - last < 60) return; const dt = Math.min(120, now - last); last = now;
      const s = A.stu; if (Math.abs(s.to - s.x) > .5) { s.x += Math.sign(s.to - s.x) * Math.min(Math.abs(s.to - s.x), dt * .045); s.walk = true; } else { s.x = s.to; s.walk = false; }
      g.clearRect(0, 0, W, H); g.drawImage(background(), 0, 0);
      const f = Math.floor(now / 140) % 4, bob = Math.floor(now / 400) % 2;
      Sprites.draw(g, Sprites.hatMini(A.hat.face), A.hat.x, A.hat.y - bob, 1);
      (A.flags || []).forEach((fl, i) => { const fx = A.hat.x + 24 + i * 9, fy = 48 + i * 6, wv = (f + i) % 2; g.fillStyle = '#3a2410'; g.fillRect(fx, fy, 2, 80 - fy); g.fillStyle = '#1a1230'; g.fillRect(fx + 2, fy + wv, 13, 9); g.fillStyle = FLAG[fl] || '#fff'; g.fillRect(fx + 2, fy + 1 + wv, 11, 7); g.fillStyle = '#ffffff66'; g.fillRect(fx + 2, fy + 1 + wv, 11, 2); });
      if (!A.pr.hidden) Sprites.draw(g, Sprites.principal(A.pr.pose, f % 2), A.pr.x, 66, 1);
      Sprites.draw(g, Sprites.student({ look: LOOK(), cls: s.cls, dir: s.walk ? 'side' : s.dir, pose: s.walk ? 'walk' : s.pose, f: s.walk ? f : 0, cape: s.cape }), Math.round(s.x), 70, 1, s.flip);
    })(0);
    return A;
  }
  addEventListener('resize', () => SCENES.forEach(A => { if (A.cv.isConnected && A.cv.offsetParent) fitCanvas(A.cv); }));

  /* ───── 대화(한 글자씩). act=true면 다 나온 뒤 기다리지 않음.
   * 돌려주는 값: 이 대사가 아직 그 칸의 마지막 대사인지(새 대사가 오거나 화면을 떠나면 false → 부른 쪽은 거기서 멈춤) ───── */
  async function talk(box, who, text, act) {
    if (box._stop) { const s = box._stop; box._stop = null; s(); }          // 앞 대사가 누르기를 기다리던 것을 풂
    const W_ = box.querySelector('.who'), P = box.querySelector('p'), mk = box.querySelector('.more');
    const tk = box._tk = (box._tk || 0) + 1;
    W_.textContent = who; W_.hidden = !who; P.textContent = ''; if (mk) mk.hidden = true;
    let skp = false; const onClick = e => { if (!e.target.closest('button')) skp = true; }; box.addEventListener('click', onClick);
    const cs = [...text];
    for (let i = 1; i <= cs.length; i++) { if (box._tk !== tk) break; if (skp) { P.textContent = text; break; } P.textContent = cs.slice(0, i).join(''); await sleep(/[,.!?…]/.test(cs[i - 1]) ? 110 : 28); }
    box.removeEventListener('click', onClick);
    if (box._tk !== tk) return false;
    if (act) return true;
    if (mk) mk.hidden = false;
    await new Promise(r => {
      const done = () => { box.removeEventListener('click', go); if (box._stop === done) box._stop = null; if (mk) mk.hidden = true; r(); };
      const go = e => { if (e.target.closest('button')) return; done(); };
      box.addEventListener('click', go); box._stop = done;
    });
    return box._tk === tk;
  }
  // 화면을 떠날 때: 기다리던 대사를 풀고, 나오던 대사는 멈춤
  const hush = box => { box._tk = (box._tk || 0) + 1; if (box._stop) { const s = box._stop; box._stop = null; s(); } };

  /* ───────── 화면 바꾸기(주소 끝 #/hall · #/cards · #/end · #/paper) ───────── */
  function show(which) {
    ['hall', 'table', 'fin', 'paper'].forEach(id => { $('#' + id).hidden = id !== which; });
    $('#combo').classList.remove('open');
  }
  function route() {
    const h = location.hash || '#/';
    if (!ME) { if (!$('#hatScreen').hidden && GEN > 0 && h === '#/') return; return begin(g => loginFlow(g)); }
    const tab = h.split('/')[1] || '';
    if (!$('#hatScreen').hidden) abort();
    showScreen('game'); closeSheet(); stopScenes(); ['#hdlg', '#fdlg', '#pdlg'].forEach(s => hush($(s)));
    if (tab === 'hall') return hall();
    if (!G.char || !G.char.g) { location.replace('#/hall'); return; }            // 교장선생님을 지나야 카드 게임
    if ((tab === 'end' || tab === 'paper') && Core.emptySlots(M, S)) {           // 빈 칸을 다 채워야 마무리·제출서(지금 게임의 옥상 문과 같은 규칙)
      toast(`빈 칸이 ${Core.emptySlots(M, S)}개 남았습니다. 다 채우면 마무리로 넘어갑니다.`, 3200); location.replace('#/cards'); return;
    }
    if (tab === 'end') return finale();
    if (tab === 'paper') return paperView();
    if (tab !== 'cards') { location.replace('#/cards'); return; }
    startTable();
  }
  addEventListener('hashchange', () => route());

  /* ───────── 1층 현관: 교장선생님 인사 · 모습 고르기 → 카드 게임 ───────── */
  async function hall() {
    show('hall'); scrollTo(0, 0);
    const back = !!(G.char && G.char.g), nm = NAME();
    if (!G.char) G.char = { c: '', l: 0, g: 0 };
    const A = sceneOn($('#hallCv'), { stu: { x: 18, to: back ? 92 : 70, pose: 'idle', dir: 'side', cls: chosenM() ? chosenM().f : '', cape: capeOf() }, pr: { x: 116, pose: 'wave' } });
    const box = $('#hdlg'), acts = $('#hacts'); acts.innerHTML = '';
    const alive = () => A.alive && !$('#hall').hidden;
    $('#skip').hidden = false;
    await sleep(700); if (!alive()) return;
    if (back) {
      if (!(await talk(box, '교장선생님', `${nm} 학생, 다시 왔네요! 반가워요. 고르던 카드는 탁자 위에 그대로 있어요.`, true)) || !alive()) return;
      A.stu.to = 132; A.pr.pose = 'idle';
      acts.innerHTML = '<button class="pxbtn" type="button" id="deal">카드 펼치기 ▶</button>'; $('#deal').onclick = goCards; $('#deal').focus({ preventScroll: true });
      return;
    }
    if (!(await talk(box, '교장선생님', `어서 와요, ${nm} 학생! 광주인성고등학교에 온 걸 환영해요.`)) || !alive()) return;
    // 모습 고르기(지금 게임의 캐릭터 만들기에서 모습만. 계열은 카드를 다 고른 뒤 마무리에서 정한다)
    A.pr.pose = 'idle';
    if (!(await talk(box, '교장선생님', '들어가기 전에 모습부터 골라요. 아래에서 머리 모양과 바지 색을 고르면 돼요.', true)) || !alive()) return;
    $('#skip').hidden = true;
    const l0 = LOOK();
    await new Promise(res => {
      const paint = () => {
        const l = LOOK(), pz = l >= 4 ? 4 : 0;
        $$('#hacts [data-look]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.look === l % 4); drawSprite(b.querySelector('canvas'), Sprites.student({ look: +b.dataset.look + pz, cls: '', dir: 'front', pose: 'idle', f: 0 })); });
        $$('#hacts [data-pants]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pants * 4 === pz));
        drawMe();
      };
      acts.innerHTML = `<div class="looks" role="group" aria-label="머리 모양">${Sprites.LOOKS.map((l, i) => `<button type="button" class="lk" data-look="${i}" aria-pressed="false"><canvas width="16" height="24" aria-hidden="true"></canvas><small>${esc(l.name)}</small></button>`).join('')}</div>
        <div class="looks" role="group" aria-label="교복 바지 색">${Sprites.PANTS.map((p, i) => `<button type="button" class="lk" data-pants="${i}" aria-pressed="false"><i style="background:${p.c}" aria-hidden="true"></i><small>${esc(p.name)}</small></button>`).join('')}</div>
        <p class="lk-cap">광주인성고 교복: 갈색 마이 · 흰 와이셔츠 · 곤색 조끼</p>
        <button class="pxbtn" type="button" data-lookok>이 모습으로 ▶</button>`;
      G.char.l = l0; paint();
      acts.onclick = e => {
        const lb = e.target.closest('[data-look]'), pb = e.target.closest('[data-pants]');
        if (lb) { G.char.l = +lb.dataset.look + (LOOK() >= 4 ? 4 : 0); paint(); return; }
        if (pb) { G.char.l = LOOK() % 4 + +pb.dataset.pants * 4; paint(); return; }
        if (e.target.closest('[data-lookok]')) { acts.onclick = null; acts.innerHTML = ''; res(); }
      };
      A._lookDone = res;
    });
    if (!alive()) return;
    markDirty();
    $('#skip').hidden = false;
    A.stu.dir = 'front'; A.stu.pose = 'bow';
    if (!(await talk(box, nm, '안녕하세요!')) || !alive()) return;
    A.stu.pose = 'idle'; A.pr.pose = 'bow'; await sleep(900); if (!alive()) return; A.pr.pose = 'idle';
    await talk(box, '교장선생님', ME.change
      ? `여기서부터는 층을 오르내리지 않아요. ${Core.semName(prevSem(ME.openFrom))}까지는 이미 들은 과목이라 카드가 정해져 있어요. ${Core.semName(ME.openFrom)}부터 블록마다 정해진 장수만큼 고르면 돼요.`
      : '여기서부터는 층을 오르내리지 않아요. 1학년부터 3학년까지 과목이 블록별로 펼쳐져 있어요. 1학년 카드는 이미 가졌으니, 2·3학년 블록마다 정해진 장수만큼 고르면 돼요.'); if (!alive()) return;
    A.pr.pose = 'bow'; A.stu.dir = 'side'; A.stu.to = 132; await sleep(1100); if (!alive()) return; A.pr.pose = 'idle';
    A.hat.face = 'idle';
    if (!(await talk(box, '길잡이 모자', '왔어? 카드 하나 고를 때마다 영역별 학점이랑 갈 수 있는 학과를 바로 다시 세어 줄게. 마음이 바뀌면 그 카드를 다시 눌러서 빼면 그만이야.')) || !alive()) return;
    A.hat.face = 'happy';
    if (!(await talk(box, '길잡이 모자', '블록이 꽉 찼을 때 다른 카드를 누르면, 뺄 카드만 하나 더 누르면 바로 바뀌어. 빈 칸을 다 채우면 마지막에 계열이랑 학과를 같이 고르자.', true)) || !alive()) return;
    acts.innerHTML = '<button class="pxbtn" type="button" id="deal">카드 펼치기 ▶</button>';
    $('#deal').onclick = goCards; $('#deal').focus({ preventScroll: true });
  }
  function goCards() { if (!G.char) G.char = { c: '', l: 0, g: 0 }; if (!G.char.g) { G.char = Object.assign({}, G.char, { g: 1 }); markDirty(); } location.hash = '#/cards'; }
  $('#skip').onclick = goCards;

  /* ───────── 카드 테이블 ───────── */
  let GR = 1, swap = null, hints = new Set(), hintT = 0, prevOpen = null, comboF = '', nearAll = false;
  function startTable() {
    show('table'); scrollTo(0, 0);
    swap = null; hints.clear(); prevOpen = null;
    GR = startGrade();
    renderDeck(true); refresh();
  }
  // 학년은 한 번에 하나만 보인다. 앞 학년 빈 칸을 다 채워야 다음 학년 카드가 열린다(선생님 2026-12-22: 스크롤로 학년을 넘기지 않게)
  const gradeSems = g => Core.SEMS.filter(k => +k[0] === g && M.st[k] && Core.isOpen(S, k));
  const gradeEmpty = (g, cr) => gradeSems(g).reduce((a, k) => a + cr.sems[k].empty, 0);
  function gradeLock(g, cr) { for (let h = 1; h < g; h++) if (gradeEmpty(h, cr)) return h; return 0; }   // 막고 있는 앞 학년(없으면 0)
  function startGrade() {
    const cr = Core.credits(M, S);
    if (G.grade && !gradeLock(G.grade, cr)) return G.grade;                    // 같은 접속에서 보던 학년
    if (![...S.picks].some(k => Core.isOpen(S, k.split('|')[0]))) return 1;     // 처음: 1학년(이미 가진 카드)부터
    return [1, 2, 3].find(g => gradeEmpty(g, cr)) || [1, 2, 3].find(g => gradeSems(g).length) || 1;
  }
  function showGrade(g, quiet) {
    const cr = Core.credits(M, S), lk = gradeLock(g, cr);
    if (lk) { toast(`${lk}학년 빈 칸 ${gradeEmpty(lk, cr)}개를 먼저 채우면 ${g}학년 카드가 열립니다.`, 3200); return false; }
    const moved = g !== GR;
    GR = G.grade = g; swap = null;
    $$('.kgr').forEach(el => { el.hidden = +el.dataset.g !== g; });
    if (moved) {                                                               // 새 학년 카드를 다시 펼치는 움직임
      const cs = $$(`.kgr[data-g="${g}"] .card`);
      cs.forEach((el, i) => { el.style.setProperty('--i', Math.min(i, 40)); el.classList.remove('deal'); void el.offsetWidth; el.classList.add('deal'); });
      setTimeout(() => cs.forEach(el => el.classList.remove('deal')), 1600);
    }
    refresh();
    if (!quiet) scrollTo(0, 0);
    return true;
  }
  const stickH = () => $('.thead').offsetHeight;
  new ResizeObserver(() => { const h = stickH(); if (h) $('#table').style.setProperty('--stick', h + 'px'); }).observe($('.thead'));
  $$('.ytab[data-g]').forEach(b => b.onclick = () => showGrade(+b.dataset.g));
  const LEGEND = () => '<p class="legend">카드 아래 색 점 = 그 과목을 핵심으로 쓰는 계열: ' + FIELDS.map(f => `<span><i style="background:${fcol(f)}"></i>${f}</span>`).join('') + '</p><button class="kph" type="button" data-area>학기별 학점표 보기</button>';

  /* ───── 영역별 학점 ─────
   * 유형별 = 지금 게임의 이수 학점 표와 같은 칸(국·수·영 합 / 공통 · 일반 · 진로 · 융합 / 전체)
   * 교과별 = 담임 확인서 표와 같은 교과(군). 1학년 교양처럼 기록이 없는 칸은 블록 과목이 모두 같은 교과이면 그 교과로 셈 */
  const TYPES = ['공통', '일반', '진로', '융합'], GROUPS = ['국어', '수학', '영어', '사회', '과학', '체육', '예술', '정보', '제2외국어·한문', '교양'];
  function areaOf(cr) {
    const g = {}, t = {}, put = (o, n, k, v) => { (o[n] = o[n] || {})[k] = (o[n][k] || 0) + v; };
    Core.SEMS.forEach(k => {
      const sm = cr.sems[k]; if (!sm) return;
      sm.rows.forEach(r => { const x = M.C[r.c] || {}; put(g, x.g || '기타', k, r.cr); put(t, x.t || '기타', k, r.cr); });
      if (sm.assumed) M.st[k].blocks.forEach(b => {
        const one = key => { const v = new Set(b.items.map(c => (M.C[c] || {})[key])); return v.size === 1 ? [...v][0] : '기타'; };
        put(g, one('g'), k, b.pick * b.cr); put(t, one('t'), k, b.pick * b.cr);
      });
    });
    return { g, t };
  }
  const sumO = o => Object.values(o || {}).reduce((a, v) => a + v, 0);
  function areaVals(cr) {
    const A = areaOf(cr);
    return {
      t: [['국·수·영', cr.basic.got, `/${cr.basic.max} 이하`, cr.basic.over], ...TYPES.map(t => [t, sumO(A.t[t])]), ['전체', cr.total.got, `/${cr.total.planned}`]],
      g: GROUPS.map(g => [g, sumO(A.g[g])]), A,
    };
  }
  // before: 바꾸기 전 값 → 달라진 칸에 +3 · −3
  function areaHTML(cr, before) {
    const V = areaVals(cr);
    const cell = (x, i, k) => {
      const d = before ? x[1] - before[k][i][1] : 0;
      return `<span class="kac${x[3] ? ' bad' : ''}${d ? ' chg' : ''}"${k === 'g' ? ` style="--c:${GROUP_COL[x[0]]}"` : ''}><small>${esc(x[0]).replace('제2외국어·', '제2외국어·<wbr>')}</small><b class="${x[1] ? '' : 'z'}">${x[1]}</b>${x[2] ? `<i>${x[2]}</i>` : ''}${d ? `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}</span>`;
    };
    return `<div class="kar kar-t"><span class="kcap">유형별</span>${V.t.map((x, i) => cell(x, i, 't')).join('')}</div><div class="kar kar-g" data-area><span class="kcap">교과별</span>${V.g.map((x, i) => cell(x, i, 'g')).join('')}</div><button class="ktb" type="button" data-area>학기별 표</button>`;
  }
  // 두루마리: 교과·유형 × 학기 학점표
  function areaSheet() {
    const cr = Core.credits(M, S), { A } = areaVals(cr), K = Core.SEMS;
    const row = (n, o, col) => `<tr${col ? ` style="--c:${col}"` : ''}><th scope="row">${esc(n).replace('제2외국어·', '제2외국어·<wbr>')}</th>${K.map(k => `<td class="${o && o[k] ? '' : 'z'}">${o && o[k] || '–'}</td>`).join('')}<td class="s">${sumO(o) || '–'}</td></tr>`;
    const head = `<thead><tr><th scope="col" style="width:7.4em"></th>${K.map(k => `<th scope="col">${k}</th>`).join('')}<th scope="col">합</th></tr></thead>`;
    const tot = `<tr class="tt"><th scope="row">학기 합</th>${K.map(k => `<td>${cr.sems[k].got}<br><small>/${cr.sems[k].planned}</small></td>`).join('')}<td class="s">${cr.total.got}<br><small>/${cr.total.planned}</small></td></tr>`;
    openSheet(`<h2 id="sheetTitle">${Pixel.iconHTML('list-check', '#24407a', 'x2')} 영역별 이수 학점</h2>
      <h3>교과별</h3><table class="kt">${head}<tbody>${GROUPS.map(g => row(g, A.g[g], GROUP_COL[g])).join('')}${tot}</tbody></table>
      <h3>유형별</h3><table class="kt">${head}<tbody>${TYPES.map(t => row(t, A.t[t])).join('')}${tot}</tbody></table>
      <p class="${cr.basic.over ? 'bad' : ''}">국어·수학·영어 합 ${cr.basic.got}학점 (${cr.basic.max}학점 이하여야 합니다)</p>
      <p>교과 이수 학점 ${cr.total.got} / ${cr.total.planned}학점</p>
      <p class="src">1-1은 1학년 1학기입니다. 학교 지정 과목과 지금 고른 카드를 더한 값입니다. 1학년 교양(H·I 블록)은 어느 쪽을 들었어도 2학점으로 셉니다. 창의적 체험활동은 넣지 않았습니다.</p>`);
  }
  document.addEventListener('click', e => { if (ME && e.target.closest('[data-area]')) areaSheet(); });
  function areaToggle(on) {
    const h = $('.thead'); h.classList.toggle('open', on);
    $('#areaTg').innerHTML = `교과별<small>학점 ${h.classList.contains('open') ? '▲' : '▼'}</small>`; $('#areaTg').setAttribute('aria-expanded', h.classList.contains('open'));
  }
  $('#areaTg').onclick = () => areaToggle(); areaToggle(false);

  const miniHTML = (sem, c, cr) => { const x = M.C[c] || {}; return `<button class="kmini" type="button" data-sem="${sem}" data-c="${esc(c)}" style="--c:${GROUP_COL[x.g] || '#8a8fa3'}"><span>${esc(c)}</span><small>${cr}학점</small></button>`; };
  function cardHTML(sem, b, c, i) {
    const x = M.C[c] || { n: c, g: '', t: '', ic: 'book' };
    const col = GROUP_COL[x.g] || '#8a8fa3';
    return `<div class="card deal" style="--c:${col};--i:${i}" data-k="${esc(sem + '|' + c)}" data-sem="${sem}" data-c="${esc(c)}">
      <button class="pick" type="button"><span class="band">${esc(x.g)}</span><span class="ic">${Pixel.iconHTML(x.ic || 'book', '#fdf8ea')}</span>
        <span class="nm">${esc(c)}</span><span class="cm">${esc(x.g)} · ${esc(x.t || '선택')} · ${b.cr}학점</span>
        <span class="pips">${pipsOf(c).map(f => `<i style="background:${fcol(f)}" title="${f}"></i>`).join('')}</span><span class="why"></span></button>
      <button class="q" type="button" aria-label="${esc(c)} 설명"><span>?</span></button></div>`;
  }
  function renderDeck(deal) {
    let i = 0;
    const semHTML = k => {
      const s = M.st[k], open = Core.isOpen(S, k), fx = s.fixed.reduce((a, x) => a + x.cr, 0), sc = Core.semCourses(M, S, k);
      const fixed = s.fixed.length ? `<div class="room held"><div class="room-h"><b>학교 지정</b><span class="rs">${s.fixed.length}장 · ${fx}학점 · 이미 가진 카드</span></div><div class="kminis">${s.fixed.map(x => miniHTML(k, x.c, x.cr)).join('')}</div></div>` : '';
      let blocks;
      if (open) blocks = s.blocks.map(b => `<div class="room" data-room="${k}|${esc(b.id)}"><div class="room-h"><b>${blk(k, b.id)}</b><span class="rs">${b.items.length}장 중 ${b.pick}장 · 장마다 ${b.cr}학점</span><span class="slots"></span><span class="rc"></span></div>
          <div class="swapbar" hidden></div><div class="cards">${b.items.map(c => cardHTML(k, b, c, Math.min(i++, 48))).join('')}</div></div>`).join('');
      else if (sc.record) blocks = sc.chosen.length ? `<div class="room held"><div class="room-h"><b>들은 선택 과목</b><span class="rs">${sc.chosen.length}장 · 이수 기록 · 이미 가진 카드</span></div><div class="kminis">${sc.chosen.map(c => miniHTML(k, c, Core.creditOf(M, k, c))).join('')}</div></div>` : '';
      else blocks = s.blocks.map(b => { const kyo = b.items.every(c => (M.C[c] || {}).g === '교양'); return `<div class="room held"><div class="room-h"><b>${blk(k, b.id)}</b><span class="rs">${b.items.length}장 중 ${b.pick}장 · ${b.pick * b.cr}학점 · 이미 고른 ${kyo ? '교양' : '과목'}</span></div><div class="kminis">${b.items.map(c => miniHTML(k, c, b.cr)).join('')}</div></div>`; }).join('');
      return `<section class="sem"><h3>${s.name}<small data-semcr="${k}"></small></h3>${fixed}${blocks}</section>`;
    };
    $('#deck').innerHTML = LEGEND() + [1, 2, 3].map(g => {
      const ks = Core.SEMS.filter(k => +k[0] === g && M.st[k]), open = ks.some(k => Core.isOpen(S, k));
      i = 0;
      return `<section class="kgr" data-g="${g}"${g === GR ? '' : ' hidden'}><h2>${g}학년<small data-gcr="${g}"></small></h2>${open ? '' : '<p class="kn">이미 가진 카드입니다. 바꾸지 않고 학점과 학과 조합에 바로 셉니다.</p>'}<div class="ksems${open ? '' : ' two'}">${ks.map(semHTML).join('')}</div><div class="gnext" data-gnext="${g}"></div></section>`;
    }).join('');
    if (!deal) $$('.card.deal').forEach(e => e.classList.remove('deal'));
    else setTimeout(() => $$('.card.deal').forEach(e => e.classList.remove('deal')), 2600);
  }

  // 화면 고치기: 카드 상태·블록 칸·학년 탭·영역별 학점·조합판
  function refresh(before) {
    $$('.card').forEach(el => {
      const { sem, c } = el.dataset, k = sem + '|' + c, on = S.picks.has(k);
      const r = on ? { ok: true } : Core.canPick(M, S, sem, c);
      el.classList.toggle('on', on);
      el.classList.toggle('lock', !on && r.why === 'pre');
      el.classList.toggle('dup', !on && r.why === 'dup');
      el.classList.toggle('full', !on && r.why === 'full');
      el.classList.toggle('swapping', !!swap && on && swap.sem === sem && swap.b.items.includes(c));
      el.classList.toggle('incoming', !!swap && swap.sem === sem && swap.c === c);
      el.classList.toggle('hint', hints.has(c) && !on);
      el.querySelector('.why').textContent = on ? '' : r.why === 'pre' ? `${r.need.join('·')} 먼저` : r.why === 'dup' ? `${Core.semName(r.at)}에 들음` : '';
      el.querySelector('.pick').setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.room[data-room]').forEach(el => {
      const [k, bid] = el.dataset.room.split('|'), b = M.st[k].blocks.find(x => x.id === bid), n = Core.picksOfBlock(S, b).length;
      el.classList.toggle('full', n >= b.pick);
      el.querySelector('.slots').innerHTML = Array.from({ length: b.pick }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('');
      el.querySelector('.rc').textContent = `${n * b.cr}/${b.pick * b.cr}학점`;
      const sb = el.querySelector('.swapbar');
      if (swap && swap.sem === k && swap.b.id === bid) { sb.hidden = false; sb.innerHTML = `<span>${blk(k, bid)}이 가득 찼습니다. 흔들리는 카드 중 뺄 카드를 누르면 <b>${esc(swap.c)}</b>${jo(swap.c, '과', '와')} 바뀝니다.</span><button class="pxbtn plain sm" type="button" data-cancel>그만두기</button>`; }
      else sb.hidden = true;
    });
    const cr = Core.credits(M, S), empty = Core.emptySlots(M, S);
    $$('.ytab[data-g]').forEach(b => {
      const g = +b.dataset.g, ks = gradeSems(g), e = gradeEmpty(g, cr), lk = gradeLock(g, cr);
      b.innerHTML = `${g}학년 <small>${lk ? `${Pixel.iconHTML('lock', '#c9c4e8', 'sm')}${lk}학년 먼저` : !ks.length ? `${cr.grades[g].got}학점` : e ? `빈 칸 ${e}` : '다 채움 ★'}</small>`;
      b.setAttribute('aria-current', g === GR ? 'true' : 'false'); b.classList.toggle('locked', !!lk); b.setAttribute('aria-disabled', lk ? 'true' : 'false');
    });
    $$('[data-gnext]').forEach(el => {
      const g = +el.dataset.gnext, e = gradeEmpty(g, cr), held = !gradeSems(g).length, nx = g + 1;
      el.innerHTML = g < 3
        ? (held ? `<p>${g}학년은 학교가 정한 과목이라 이미 가진 카드입니다.</p><button class="pxbtn green" type="button" data-next="${nx}">${nx}학년 카드 고르기 ▶</button>`
          : e ? `<p>${g}학년 빈 칸이 ${e}개 남았습니다. 다 채우면 ${nx}학년 카드가 열립니다.</p><button class="pxbtn plain" type="button" data-gap>빈 칸으로 가기</button>`
          : `<p>${g}학년 카드를 다 골랐습니다.</p><button class="pxbtn green" type="button" data-next="${nx}">${nx}학년 카드 고르기 ▶</button>`)
        : (e ? `<p>빈 칸이 ${e}개 남았습니다. 다 채우면 마무리(계열·학과 고르기)로 넘어갑니다.</p><button class="pxbtn plain" type="button" data-gap>빈 칸으로 가기</button>`
          : `<p>카드를 다 골랐습니다.</p><button class="pxbtn green" type="button" data-done>카드 확정하고 학과 고르기 ▶</button>`);
    });
    $$('[data-gcr]').forEach(e => { const x = cr.grades[e.dataset.gcr]; e.textContent = `${x.got}/${x.planned}학점`; });
    $$('[data-semcr]').forEach(e => { const x = cr.sems[e.dataset.semcr]; e.textContent = `${x.got}/${x.planned}학점${x.open ? (x.empty ? ` · 빈 칸 ${x.empty}` : ' · 다 채움 ★') : ''}`; });
    $('#area').innerHTML = areaHTML(cr, before);
    renderCombo(empty, cr);
  }

  /* ───── 조합판 ───── */
  function renderCombo(empty, cr) {
    const E = Core.ending(M, S), ids = new Set(E.open.map(x => x.m.id));
    const fresh = prevOpen ? E.open.filter(x => !prevOpen.has(x.m.id)).map(x => x.m.id) : [];
    const byF = Object.fromEntries(FIELDS.map(f => [f, E.open.filter(x => x.m.f === f)]));
    const near1 = E.near.filter(x => x.f.missing === 1), near2 = E.near.filter(x => x.f.missing === 2);
    const fOk = x => !comboF || x.m.f === comboF;
    const mBtn = (x, isNew) => `<button class="mb${isNew ? ' new' : ''}" type="button" data-major="${x.m.id}" style="--c:${fcol(x.m.f)}">${esc(x.m.n)}${isNew ? '<span class="nw">새로</span>' : ''}</button>`;
    const nearLi = x => `<li>${mBtn(x)}<span class="need">+ ${x.need.map(n => `<em>${esc(n)}</em>`).join(', ')}</span></li>`;
    const lim = nearAll ? 99 : 5;
    const n1 = near1.filter(fOk), n2 = near2.filter(fOk);
    $('#comboSum').innerHTML = `<span class="cs-t">조합판</span><span>열린 학과 <b>${E.open.length}</b></span><span>한두 장 더 <b>${E.near.length}</b></span><span>${empty ? `빈 칸 ${empty}` : '<b>마무리 가능</b>'}</span><span class="arr">${$('#combo').classList.contains('open') ? '▼' : '▲'}</span>`;
    $('#comboIn').innerHTML = `<h2>${Pixel.iconHTML('puzzle', '#ffe08a')} 조합판</h2>
      <p class="lead">카드를 고를 때마다 대학 권장과목 기준으로 바로 다시 셉니다. 숫자는 학과 수입니다.</p>
      <button class="pxbtn ${empty ? 'plain' : 'green'} done-go" type="button" data-done>${empty ? `빈 칸 ${empty}개 채우러 가기` : '카드 확정하고 학과 고르기'}</button>
      <p class="done-note">${empty ? '빈 칸을 다 채우면 마무리(계열·학과 고르기)로 넘어갑니다.' : '이제 열린 길 중에서 계열과 학과를 고릅니다.'}</p>
      ${cr.basic.over ? `<p class="done-note" style="color:#ffb0a0">국어·수학·영어 ${cr.basic.got}학점: 기준(${cr.basic.max}학점 이하)을 넘습니다.</p>` : ''}
      <h3>계열별 열린 학과</h3>
      <div class="flds">${FIELDS.map(f => `<button class="fld" type="button" data-f="${f}" aria-pressed="${comboF === f}"><span class="tag f-${f}">${f}</span>
        <span class="dots" style="--c:${fcol(f)}">${Array.from({ length: TOTAL[f] }, (_, i) => `<i class="${i < byF[f].length ? 'f' : ''}${i < byF[f].length && byF[f].slice(i, i + 1).some(x => fresh.includes(x.m.id)) ? ' nw' : ''}"></i>`).join('')}</span>
        <b class="${byF[f].length ? '' : 'z'}">${byF[f].length}</b></button>`).join('')}</div>
      <h3>${Pixel.iconHTML('sparkles', '#f0b429', 'sm')} 열린 학과${comboF ? ` · ${comboF}` : ''}</h3>
      ${E.open.filter(fOk).length ? `<div class="ml">${E.open.filter(fOk).map(x => mBtn(x, fresh.includes(x.m.id))).join('')}</div>` : `<p class="empty-msg">${S.picks.size ? '아직 없습니다. 아래 \'한 장만 더\'를 보십시오.' : '카드를 고르면 여기에 학과가 열립니다.'}</p>`}
      <h3>${Pixel.iconHTML('target', '#f0b429', 'sm')} 한 장만 더</h3>
      ${n1.length ? `<ul class="near">${n1.slice(0, lim).map(nearLi).join('')}</ul>` : '<p class="empty-msg">없음</p>'}
      <h3>${Pixel.iconHTML('route', '#f0b429', 'sm')} 두 장만 더</h3>
      ${n2.length ? `<ul class="near">${n2.slice(0, lim).map(nearLi).join('')}</ul>` : '<p class="empty-msg">없음</p>'}
      ${(n1.length > lim || n2.length > lim || nearAll) ? `<button class="morebtn" type="button" data-more>${nearAll ? '줄여 보기' : '모두 보기'}</button>` : ''}
      <p class="fine">학과 이름을 누르면 그 학과의 조합(대학 기준)이 나옵니다. 부족한 카드는 테이블에서 빛납니다. 대학 권장과목은 지원 자격이 아니라 평가 참고입니다.</p>`;
    prevOpen = ids;
    return fresh;
  }

  /* ───── 카드 누르기 ───── */
  function act(fn) {
    const cr0 = Core.credits(M, S), eB = gradeEmpty(GR, cr0);
    const before = new Set(Core.ending(M, S).open.map(x => x.m.id)), crB = areaVals(cr0), picksB = [...S.picks].sort().join();
    const res = fn();
    const after = Core.ending(M, S).open;
    const opened = after.filter(x => !before.has(x.m.id)).map(x => x.m.n), closed = [...before].filter(id => !after.some(x => x.m.id === id)).map(id => M.byId[id].n);
    hints.clear();
    refresh(crB);
    if ([...S.picks].sort().join() !== picksB) markDirty();
    if (eB && !gradeEmpty(GR, Core.credits(M, S))) toast(GR < 3 ? `${GR}학년 카드를 다 골랐습니다. ${GR + 1}학년 카드가 열렸습니다(위 ${GR + 1}학년 탭 · 맨 아래 단추).` : (Core.emptySlots(M, S) ? '3학년 카드를 다 골랐습니다.' : '빈 칸을 다 채웠습니다. 이제 학과를 고를 수 있습니다(맨 아래 단추 · 조합판).'), 4200);
    if (opened.length) pop('조합 완성!', `새로 열림: ${opened.slice(0, 4).join(' · ')}${opened.length > 4 ? ` 외 ${opened.length - 4}` : ''}`);
    else if (closed.length) pop('조합이 풀림', `닫힘: ${closed.slice(0, 4).join(' · ')}${closed.length > 4 ? ` 외 ${closed.length - 4}` : ''}`, true);
    return res;
  }
  function tap(sem, c) {
    const key = sem + '|' + c;
    if (swap) {
      const s = swap;
      if (s.sem === sem && s.b.items.includes(c) && S.picks.has(key)) {           // 뺄 카드를 눌렀다 → 바꾸기
        swap = null;
        act(() => {
          const keep = new Set(S.picks);
          const r1 = Core.toggle(M, S, sem, c), r2 = Core.toggle(M, S, sem, s.c);
          if (!r2.ok) { S.picks = keep; toast(`${s.c} 카드는 지금 고를 수 없습니다.`); return; }
          toast(`${c} → ${s.c}${r1.gone && r1.gone.length ? ` · ${c}${jo(c, '을', '를')} 빼서 ${r1.gone.join('·')}도 함께 빠졌습니다` : ''}`, r1.gone && r1.gone.length ? 4200 : 2000);
        });
        return;
      }
      swap = null; refresh();
      if (s.c === c) return;
    }
    const r = Core.canPick(M, S, sem, c);
    if (r.ok) {
      act(() => {
        const t = Core.toggle(M, S, sem, c);
        if (t.gone && t.gone.length) toast(`${c}${jo(c, '을', '를')} 빼서 ${t.gone.join('·')}도 함께 빠졌습니다(선수 과목).`, 4200);
        else if (t.unlocked && t.unlocked.length) toast(`${t.unlocked.join('·')} 카드가 열렸습니다(뒤 학기).`);
      });
    } else if (r.why === 'full') { swap = { sem, c, b: r.b }; refresh(); toast('가득 찬 블록: 흔들리는 카드 중 뺄 카드를 누르십시오.', 3200); }
    else if (r.why === 'pre') { hints = new Set(r.need); refresh(); toast(`${r.need.join('·')} 카드를 먼저 고르면 열립니다(${r.need.map(whereOf).join(', ')}).`, 4200); }
    else if (r.why === 'dup') toast(`${Core.semName(r.at)}에 이미 듣는 과목입니다.`);
  }
  $('#deck').addEventListener('click', e => {
    if (e.target.closest('[data-cancel]')) { swap = null; refresh(); return; }
    const nx = e.target.closest('[data-next]'); if (nx) return showGrade(+nx.dataset.next);
    if (e.target.closest('[data-gap]')) return goGap();
    if (e.target.closest('[data-done]')) { saveNow(); location.hash = '#/end'; return; }
    const mini = e.target.closest('.kmini'); if (mini) return courseSheet(mini.dataset.sem, mini.dataset.c);
    const card = e.target.closest('.card'); if (!card) return;
    if (e.target.closest('.q')) return courseSheet(card.dataset.sem, card.dataset.c);
    tap(card.dataset.sem, card.dataset.c);
  });

  // 조합판 누르기
  $('#combo').addEventListener('click', e => {
    if (e.target.closest('#comboSum')) { $('#combo').classList.toggle('open'); $('#comboSum').setAttribute('aria-expanded', $('#combo').classList.contains('open')); refresh(); return; }
    const mj = e.target.closest('[data-major]'); if (mj) return majorSheet(mj.dataset.major);
    const fl = e.target.closest('[data-f]'); if (fl) { comboF = comboF === fl.dataset.f ? '' : fl.dataset.f; refresh(); return; }
    if (e.target.closest('[data-more]')) { nearAll = !nearAll; refresh(); return; }
    if (e.target.closest('[data-done]')) { if (Core.emptySlots(M, S)) goGap(); else { saveNow(); location.hash = '#/end'; } }
  });
  function goGap() {
    const k = Core.SEMS.find(q => Core.isOpen(S, q) && M.st[q].blocks.some(b => Core.picksOfBlock(S, b).length < b.pick));
    if (!k) return;
    const b = M.st[k].blocks.find(x => Core.picksOfBlock(S, x).length < x.pick);
    $('#combo').classList.remove('open');
    if (+k[0] !== GR) showGrade(+k[0], true);
    const el = document.querySelector(`.room[data-room="${k}|${b.id}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast(`${Core.semName(k)} ${blk(k, b.id)}에 빈 칸이 ${b.pick - Core.picksOfBlock(S, b).length}개 있습니다.`);
  }
  function showHints(list) {
    hints = new Set(list.filter(c => M.offer[c]));
    closeSheet(); $('#combo').classList.remove('open');
    if ($('#table').hidden) { location.hash = '#/cards'; setTimeout(() => showHints(list), 300); return; }
    const cr = Core.credits(M, S);
    const offers = [...hints].flatMap(c => M.offer[c].map(o => ({ c, sem: o.sem }))).filter(o => Core.isOpen(S, o.sem)).sort((a, b) => Core.semIdx(a.sem) - Core.semIdx(b.sem));
    const first = offers.find(o => !gradeLock(+o.sem[0], cr));
    if (!first && offers.length) { const g = +offers[0].sem[0], lk = gradeLock(g, cr); toast(`${offers.map(o => o.c).filter((c, i, a) => a.indexOf(c) === i).join('·')} 카드는 ${g}학년에 있습니다. ${lk}학년 빈 칸을 먼저 채우면 열립니다.`, 4200); }
    if (first && +first.sem[0] !== GR) showGrade(+first.sem[0], true);
    refresh();
    const el = first && document.querySelector(`.card[data-sem="${first.sem}"].hint`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    clearTimeout(hintT); hintT = setTimeout(() => { hints.clear(); if (!$('#table').hidden) refresh(); }, 6000);
  }

  /* ───── 두루마리: 카드 설명 ───── */
  function courseSheet(sem, c) {
    const x = M.C[c] || { n: c, g: '', t: '', k: [] }, b = Core.blockOf(M, sem, c), on = S.picks.has(sem + '|' + c), held = !b || !Core.isOpen(S, sem);
    const use = (USE[c] || []).filter(u => u.kind !== '권장');
    const byF = FIELDS.map(f => [f, [...new Map(use.filter(u => u.m.f === f).map(u => [u.m.id, u.m])).values()]]).filter(([, l]) => l.length);
    openSheet(`<h2 id="sheetTitle">${Pixel.iconHTML(x.ic || 'book', '#24407a', 'x2')} ${esc(c)}</h2>
      <p><span class="chip">${esc(x.g)}</span> <span class="chip">${esc(x.t || '선택')}</span> <span class="chip">${Core.creditOf(M, sem, c)}학점</span> <span class="chip">${Core.semName(sem)} · ${b ? blk(sem, b.id) : '학교 지정'}</span></p>
      ${x.d ? `<p>${esc(x.d)}</p>` : ''}
      ${x.k && x.k.length ? `<h3>배우는 것</h3><ul class="ul">${x.k.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${x.a ? `<h3>키우는 능력</h3><p>${esc(x.a)}</p>` : ''}
      ${M.PRE[c] ? `<h3>먼저 들을 과목</h3><p>${M.PRE[c].map(p => `${esc(p)} — ${esc(whereOf(p) || '학교 지정')}`).join('<br>')}</p>` : ''}
      <h3>이 카드를 핵심으로 쓰는 학과</h3>
      ${byF.length ? byF.map(([f, l]) => `<p class="chipl"><span class="tag f-${f}">${f}</span>${l.map(m => `<button class="mb" type="button" data-major="${m.id}" style="--c:${fcol(f)}">${esc(m.n)}</button>`).join('')}</p>`).join('') : `<p class="src">${(x.t || '') === '공통' ? '모든 학생이 배우는 공통 과목입니다.' : '대학 기준에 핵심으로 나오는 학과가 없습니다.'}</p>`}
      <p class="src">${esc(x.src || '')}</p>
      ${held ? '<p class="src">이미 가진 카드입니다.</p>' : `<div class="acts"><button class="pxbtn" type="button" data-toggle>${on ? '이 카드 빼기' : '이 카드 고르기'}</button></div>`}`);
    $('#sheetBody').onclick = e => {
      const mj = e.target.closest('[data-major]'); if (mj) return majorSheet(mj.dataset.major);
      if (e.target.closest('[data-toggle]')) { closeSheet(); tap(sem, c); }
    };
  }

  /* ───── 두루마리: 학과 조합 ───── */
  function majorSheet(id, ri) {
    const m = M.byId[id], H = Core.hadMap(M, S);
    const bestF = Core.best(M, S, m, H, 'miss'), f = ri == null ? bestF : Core.fit(M, S, m, ri, H), r = f.r;
    const row = (it, label) => `<li><span class="ck ${it.h ? 'ok' : 'no'}">${it.h ? '✔' : '□'}</span>${esc(it.c)} <small>${label} · ${it.off ? '우리 학교 미개설' : it.late ? '지난 학기에만 열림' : esc(whereOf(it.c))}</small></li>`;
    const miss = [...f.missCore.map(x => x.c)];
    f.nof.forEach(g => { if (g.short) miss.push(...g.from.filter(c => !H.has(c) && M.offer[c])); });
    const onTable = !$('#table').hidden;
    openSheet(`<h2 id="sheetTitle">${Pixel.iconHTML(m.ic || 'school', '#24407a', 'x2')} ${esc(m.n)} <span class="tag f-${m.f}">${esc(m.f)}</span></h2>
      ${m.d ? `<p>${esc(m.d)}</p>` : ''}
      ${m.rules.length > 1 ? `<div class="rules">${m.rules.map((x, i) => `<button class="pxbtn ${i === f.ri ? '' : 'plain'}" type="button" data-ri="${i}">${esc(x.u)}${x.y ? ` ${esc(x.y)}` : ''}</button>`).join('')}</div>` : ''}
      <h3>${esc(r.u)}${r.y ? ` ${esc(r.y)}` : ''} 기준 조합 ${f.free ? '' : f.missing ? `<span class="chip">${f.missing}장 더 필요</span>` : '<span class="chip" style="background:#bff5d8">조합 완성</span>'}</h3>
      ${f.free ? `<p>${esc(r.note || '대학이 권장과목을 따로 정하지 않았습니다.')}</p>` : `<ul class="rq">${f.core.map(it => row(it, '핵심')).join('')}${f.rec.map(it => row(it, '권장')).join('')}
        ${f.nof.map(g => `<li><span class="ck ${g.short ? 'no' : 'ok'}">${g.short ? '□' : '✔'}</span>${esc(g.label)} <small>${g.got}장 가짐</small></li>`).join('')}</ul>`}
      ${f.fixedOk.length ? `<p class="src">학교 지정 과목으로 이미 충족: ${f.fixedOk.map(esc).join(' · ')}</p>` : ''}
      <p class="src">핵심과 택n을 모두 채우면 조합 완성입니다(핵심이 없으면 권장 기준). 대학 권장과목은 지원 자격이 아니라 평가 참고입니다.</p>
      ${r.src ? `<p class="src">출처: ${esc(r.src)}</p>` : ''}
      <div class="acts">${miss.length ? `<button class="pxbtn" type="button" data-hint>${onTable ? '부족한 카드 빛내기' : '카드로 가서 부족한 카드 빛내기'}</button>` : ''}<button class="pxbtn plain" type="button" data-close>닫기</button></div>`);
    $('#sheetBody').onclick = e => {
      const b = e.target.closest('[data-ri]'); if (b) return majorSheet(id, +b.dataset.ri);
      if (e.target.closest('[data-hint]')) return showHints(miss);
      if (e.target.closest('[data-close]')) closeSheet();
    };
  }

  /* ───────── 마무리: 열린 길 → 모자가 계열을 짚음 → 학생이 학과 고르기 ───────── */
  let FIN = null, POINT = null;
  async function finale() {
    show('fin'); scrollTo(0, 0);
    const E = Core.ending(M, S), n = E.open.length, cm = chosenM();
    POINT = pointFields(S);
    const P = POINT, A = FIN = sceneOn($('#finCv'), { stu: { x: 128, to: 128, pose: 'idle', dir: 'front', cls: cm ? cm.f : '', cape: capeOf() }, pr: { x: 96, pose: 'idle' }, hat: { face: 'announce', x: 160, y: 46 } });
    $('#finBig').innerHTML = `<b>열린 길 ${n}갈래</b><small>같은 카드, 여러 갈래 · 하나로 정해 주지 않습니다</small>`;
    renderFinBox(E);
    const box = $('#fdlg'), live = () => FIN === A && A.alive;
    if (!n) { await talk(box, '길잡이 모자', '열린 길이 아직 없어. 카드로 돌아가서 조합판의 \'한 장만 더\'부터 보자. 그래도 제출서는 낼 수 있어.', true); return; }
    if (!(await talk(box, '길잡이 모자', `열린 길 ${n}갈래! 네 카드로 조합이 완성된 학과가 ${n}개야.`)) || !live()) return;
    A.hat.face = 'think';
    const none = P.slice(0, 2).filter(f => !E.open.some(x => x.m.f === f));
    if (!(await talk(box, '길잡이 모자', `네 카드랑 계열마다 학과들이 바라는 과목을 맞대 봤어. ${P[0]}·${P[1]} 쪽이랑 가장 많이 겹쳐. 이 두 계열부터 펼쳐 둘게.${none.length ? ` ${none.join('·')} 쪽은 아직 열린 학과가 없어서, 한 장만 더 있으면 열리는 학과를 같이 적어 뒀어.` : ''}`)) || !live()) return;
    A.hat.face = 'announce'; A.flags = P.slice(0, 2);
    $('#finBig small').textContent = `모자가 짚은 계열: ${P[0]} · ${P[1]} · 하나로 정해 주지 않습니다`;
    if (!P.slice(0, 2).includes('교육') && E.open.some(x => x.m.f === '교육')) {
      if (!(await talk(box, '길잡이 모자', '아, 선생님이 되는 길(교육 계열)은 과목이 같은 학과랑 겹쳐서 카드로는 안 갈라져. 교육 계열 학과도 열려 있으니까 아래에서 펼쳐 봐.')) || !live()) return;
    }
    await sleep(400); if (!live()) return; A.pr.pose = 'wave';
    if (cm) await talk(box, '교장선생님', `지난번에 고른 학과는 ${cm.n}${jo(cm.n, '이에요', '예요')}. 그대로 가도 되고, 다른 학과를 골라도 돼요. 다 정했으면 '제출서 확인하기'를 눌러요.`, true);
    else await talk(box, '교장선생님', `모자가 짚은 건 시작점일 뿐이에요. 어느 계열, 어느 학과로 갈지는 ${NAME()} 학생이 정해요. 마음에 드는 학과를 눌러 봐요.`, true);
  }
  function renderFinBox(E) {
    const P = POINT || FIELDS, wasOpen = new Set($$('#finBox details[open]').map(d => d.dataset.f)), cm = chosenM();
    const byF = Object.fromEntries(FIELDS.map(f => [f, E.open.filter(x => x.m.f === f)]));
    const mb = x => `<button class="mb" type="button" data-pick="${x.m.id}" aria-pressed="${!!cm && cm.id === x.m.id}" style="--c:${fcol(x.m.f)}">${esc(x.m.n)}</button>`;
    const list = f => byF[f].length ? `<div class="ml">${byF[f].map(mb).join('')}</div>` : '<p class="empty-msg">아직 열린 학과가 없습니다.</p>';
    const near = f => { const l = E.near.filter(x => x.m.f === f && x.f.missing === 1).slice(0, 4); return l.length ? `<p class="fin-near">한 장만 더 있으면: ${l.map(x => `${esc(x.m.n)}(<em>${x.need.map(esc).join(', ')}</em>)`).join(' · ')}</p>` : ''; };
    const big = f => `<div class="fin-pt" style="--c:${fcol(f)}"><h4><span class="rk">모자가 짚은 계열</span><span class="tag f-${f}">${f}</span>열린 학과 ${byF[f].length}개</h4>${list(f)}${near(f)}</div>`;
    const rest = P.slice(2), cmOpen = cm && E.open.some(x => x.m.id === cm.id), cmFit = cm && !cmOpen ? Core.best(M, S, cm, null, 'miss') : null;
    const canGo = !!cm || !E.open.length;
    $('#finBox').innerHTML = `<h3>${Pixel.iconHTML('flag', '#ffe08a', 'sm')} 모자가 짚은 계열부터</h3>
      <p class="src">고른 카드가 계열마다 학과들이 바라는 과목과 얼마나 겹치는지 견주어 짚었습니다. 학과는 학생이 고릅니다.</p>
      ${big(P[0])}${big(P[1])}
      <h3>다른 계열도 보기</h3>
      ${rest.includes('교육') ? '<p class="src">교육 계열(예: 화학교육과)은 과목이 같은 학과(예: 화학과)와 겹쳐 카드만으로는 가려지지 않습니다. 선생님이 되는 길이 궁금하면 교육 계열을 펼쳐 보십시오.</p>' : ''}
      ${rest.map(f => `<details class="fin-more" data-f="${f}"${wasOpen.has(f) || (cm && cm.f === f) ? ' open' : ''}><summary><span class="tag f-${f}">${f}</span>열린 학과 ${byF[f].length}개</summary>${list(f)}</details>`).join('')}
      <h3>영역별 이수 학점</h3><div class="karea">${areaHTML(Core.credits(M, S))}</div>
      ${cm ? `<div class="pickd"><canvas class="px" id="pickCv" width="16" height="24" aria-hidden="true"></canvas><p>고른 계열 <b>${esc(FIELD[cm.f] || cm.f)}</b> · 고른 학과 <b>${esc(cm.n)}</b><br><small>${cmOpen ? '‘제출서 확인하기’를 누르면 담임 선생님께 낼 제출서가 나옵니다.' : `지금 카드로는 ${esc(cm.n)} 조합이 ${cmFit && cmFit.missing ? `${cmFit.missing}장` : '조금'} 모자랍니다. 다른 학과를 고르거나 카드로 돌아가 바꿀 수 있습니다.`}</small></p></div>` : ''}
      <div class="acts" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px">
        <button class="pxbtn plain" type="button" data-back>카드로 돌아가 바꾸기</button>
        <button class="pxbtn" type="button" ${canGo ? '' : 'disabled'} data-submit>제출서 확인하기</button></div>
      ${canGo ? '' : '<p class="src">학과를 하나 고르면 제출서로 넘어갑니다.</p>'}
      <p class="src">대학 권장과목은 지원 자격이 아니라 평가 참고입니다. 마음이 바뀌면 카드로 돌아가 바꾼 뒤 다시 고르면 됩니다.</p>`;
    if (cm) drawSprite($('#pickCv'), Sprites.student({ look: LOOK(), cls: cm.f, dir: 'front', pose: 'cheer', f: 0, cape: capeOf() }));
  }
  $('#finBox').addEventListener('click', e => {
    const p = e.target.closest('[data-pick]');
    if (p) {
      const m = M.byId[p.dataset.pick];
      G.char = Object.assign({}, G.char || { l: 0, g: 1 }, { c: m.f, j: m.id }); G.target = m.id; G.ri = 0; markDirty(); drawMe();
      if (FIN) { FIN.stu.cls = m.f; FIN.stu.cape = capeOf(); FIN.stu.pose = 'cheer'; FIN.hat.face = 'happy'; }
      renderFinBox(Core.ending(M, S));
      const same = POINT && POINT.slice(0, 2).includes(m.f);
      talk($('#fdlg'), '길잡이 모자', `${m.f} 계열 ${m.n}! ${same ? '내가 짚은 쪽이네.' : '내가 짚은 쪽은 아니지만, 네가 고른 길이 먼저야.'} 오, 망토 잘 어울리는데? 다른 학과가 끌리면 그 학과를 다시 누르면 돼. 다 정했으면 '제출서 확인하기'.`, true);
      return;
    }
    if (e.target.closest('[data-back]')) { location.hash = '#/cards'; return; }
    if (e.target.closest('[data-submit]')) { saveNow(); location.hash = '#/paper'; }
  });

  /* ───────── 제출서: 지금 게임(app.js '제출')과 같은 제출서 · 같은 내용으로 냄 ───────── */
  const CR_T = ['공통', '일반', '진로', '융합'];
  const fixedOnly = k => { const s = M.st[k]; return s && !s.blocks.length ? s.fixed.map(x => x.c) : []; };
  const jointTotal = () => Core.jointCredits(G.joint);
  function subInfo() {
    const e = Core.ending(M, S), cr = Core.credits(M, S), empty = Core.emptySlots(M, S), sems = Core.toSems(M, S), last = ME.last;
    const lastJ = (last && last.char && last.char.j) || '', nowJ = (G.char && G.char.j) || '';
    const same = !!(last && last.sems && !Object.keys(Core.diffSems(last.sems, sems)).length && lastJ === nowJ);
    return { e, cr, empty, sems, last, same };
  }
  function subPaper(I) {
    const cm = chosenM(), my = cm ? cm.f : '', cr = I.cr;
    const rows = Core.SEMS.filter(k => +k[0] >= 2).map(k => {
      const c = cr.sems[k], list = I.sems[k] || [], rec = !Core.isOpen(S, k);
      const body = list.map(x => `<span class="sp-c">${esc(x)}</span>`).join('') || `<span class="sp-n">${fixedOnly(k).length ? '학교 지정 과목' : '-'}</span>`;
      return `<tr${c.empty ? ' class="emp"' : ''}><th>${esc(Core.semName(k))}</th><td>${body}${rec ? '<span class="sp-n">들은 과목</span>' : ''}${c.empty ? `<span class="sp-e">빈 칸 ${c.empty}</span>` : ''}</td><td class="n">${c.got}<small>/${c.planned}</small></td></tr>`;
    }).join('');
    return `<div class="sp-body"><h2>${Pixel.iconHTML('clipboard-check', '#5c2a0c', 'x2')} 선택과목 제출서 <small>${YEAR}학년도${ME.round ? ' · ' + esc(ME.round) : ''}</small></h2>
      <dl class="sp-me"><div><dt>학번</dt><dd>${esc(ME.me.학번 || '')}</dd></div><div><dt>이름</dt><dd>${esc(ME.me.이름 || '')}</dd></div><div><dt>계열</dt><dd>${esc(FIELD[my] || '-')}</dd></div>
        <div class="sp-job"><dt>희망 학과</dt><dd>${cm ? `${Pixel.iconHTML('crown', '#b87d12', 'sm')} <b>${esc(cm.n)}</b>` : '아직 고르지 않음'}</dd></div></dl>
      <table class="sp-t"><thead><tr><th>학기</th><th>고른 과목</th><th class="n">학점</th></tr></thead><tbody>${rows}</tbody></table>
      ${jointTotal() ? `<p class="sp-j">공동 교육과정 +${jointTotal()}학점</p>` : ''}
      <ul class="sp-chk"><li class="${I.empty ? 'bad' : 'ok'}">${I.empty ? `빈 칸 ${I.empty}개` : '빈 칸 없음'}</li><li class="${cr.basic.over ? 'bad' : 'ok'}">국어·수학·영어 <b>${cr.basic.got}학점</b> <small>(${cr.basic.max}학점 이하)</small></li><li>교과 이수학점 <b>${cr.total.got}/${cr.total.planned}</b></li></ul>
      <ul class="sp-chk sp-ty" aria-label="과목 유형별 학점">${CR_T.map(t => `<li>${t} <b>${cr.byType[t] || 0}학점</b></li>`).join('')}</ul>
      <div class="sp-sign"><p>위와 같이 선택과목을 담임 선생님께 냅니다.</p><span class="sp-who">이름 <b>${esc(ME.me.이름 || '')}</b>
        <span class="stamp" id="subStamp"${I.same ? '' : ' hidden'}><b>제출 완료</b><small>${I.same ? esc(fmtTime(I.last.at)) : ''}</small></span></span></div></div>`;
  }
  function subActs(I, done) {
    const cards = cls => `<button class="pxbtn${cls}" type="button" data-sub="cards">카드로 돌아가 바꾸기</button>`, major = `<button class="pxbtn plain" type="button" data-sub="end">학과 다시 고르기</button>`;
    if (done || I.same) return cards('') + major;
    return `<button class="pxbtn sp-go" type="button" data-sub="go">${Pixel.iconHTML('send', '#1a1230')} ${I.last ? '이대로 다시 낼게요' : '이대로 낼게요'}</button>${cards(' plain')}${major}`;
  }
  let PAP = null;
  async function paperView() {
    show('paper'); scrollTo(0, 0);
    const I = subInfo(), cr = I.cr, nm = NAME(), cm = chosenM(), n = I.e.open.length;
    const A = PAP = sceneOn($('#papCv'), { stu: { x: 128, to: 128, pose: 'idle', dir: 'front', cls: cm ? cm.f : '', cape: capeOf() }, pr: { x: 96, pose: 'wave' }, hat: { face: 'idle', x: 160, y: 46 } });
    $('#subPaper').innerHTML = subPaper(I) + `<div class="acts" id="subActs">${subActs(I)}</div>`;
    const box = $('#pdlg'), live = () => PAP === A && A.alive;
    const cmFit = cm && Core.best(M, S, cm, null, 'miss'), short = !!(cmFit && cmFit.tot && cmFit.missing);
    const L = [['교장선생님', `${nm} 학생, 담임 선생님께 낼 제출서예요. 내기 전에 같이 살펴봐요.`, () => { A.pr.pose = 'wave'; }]];
    if (cm) L.push(['길잡이 모자', `희망 학과 칸에 ${cm.n}, 확인했어.${short ? ` 근데 지금 카드로는 ${cm.n} 조합이 ${cmFit.missing}장 모자라. '카드로 돌아가 바꾸기'로 카드를 바꾸거나, '학과 다시 고르기'로 다른 학과를 골라도 돼.` : ''}`, () => { A.pr.pose = 'idle'; A.hat.face = short ? 'think' : 'happy'; }]);
    else L.push(['길잡이 모자', n ? '희망 학과 칸이 비어 있네. \'학과 다시 고르기\'에서 끌리는 학과를 골라 봐.' : '아직 갈 수 있는 학과는 없지만 제출은 할 수 있어. 카드를 바꾸면 열리는 학과가 생길 수도 있어.', () => { A.pr.pose = 'idle'; A.hat.face = 'think'; }]);
    if (cr.basic.over) L.push(['교장선생님', `잠깐만요! 국어·수학·영어가 ${cr.basic.got}학점이라 기준(${cr.basic.max}학점 이하)을 넘어요. 담임 선생님과 상의해서 국·수·영 카드 하나를 다른 교과 카드로 바꿔요.`, () => { A.pr.pose = 'wave'; A.hat.face = 'think'; }]);
    if (I.same) L.push(['교장선생님', `이 제출서는 ${fmtTime(I.last.at)}에 이미 받아 두었어요. 카드를 바꾸면 다시 낼 수 있어요.`, () => { A.pr.pose = 'wave'; A.hat.face = 'happy'; }]);
    else L.push(['길잡이 모자', `${I.last ? '지난번에 낸 거랑 달라진 게 있네. 다시 내면 마지막에 낸 것만 남아. ' : ''}다 확인했으면 제출서 아래 '${I.last ? '이대로 다시 낼게요' : '이대로 낼게요'}'를 눌러. 내고 나서도 몇 번이든 다시 낼 수 있어.`, () => { A.pr.pose = 'idle'; A.hat.face = 'happy'; }]);
    for (let i = 0; i < L.length; i++) { const [w, t, f] = L[i]; if (f) f(); if (!(await talk(box, w, t, i === L.length - 1)) || !live()) return; }
  }
  $('#subPaper').addEventListener('click', e => {
    const b = e.target.closest('[data-sub]'); if (!b || G.subBusy) return;
    if (b.dataset.sub === 'cards') location.hash = '#/cards';
    else if (b.dataset.sub === 'end') location.hash = '#/end';
    else if (b.dataset.sub === 'go') askSubmit();
  });
  function askSubmit() {
    const I = subInfo();
    if (!I.empty && !I.cr.basic.over) return doSubmit();
    openSheet(`<h2 id="sheetTitle">${Pixel.iconHTML('alert-triangle', '#24407a')} 그래도 낼까요?</h2>
      <p>${I.empty ? `빈 칸이 ${I.empty}개 남았습니다. 담임 선생님이 보시면 빈 칸이 보입니다.` : ''}${I.cr.basic.over ? ` 국어·수학·영어가 ${I.cr.basic.got}학점으로 기준(${I.cr.basic.max}학점 이하)을 넘습니다.` : ''}</p>
      <div class="acts"><button class="pxbtn" type="button" data-ok>그래도 낼게요</button><button class="pxbtn plain" type="button" data-no>돌아가서 고칠게요</button></div>`);
    $('#sheetBody').onclick = e => { if (e.target.closest('[data-no]')) { closeSheet(); location.hash = '#/cards'; } else if (e.target.closest('[data-ok]')) { closeSheet(); doSubmit(); } };
  }
  async function doSubmit() {
    if (G.subBusy || !PAP) return;
    const A = PAP, acts = $('#subActs'), I = subInfo(), e = I.e, cr = I.cr, box = $('#pdlg');
    G.subBusy = true; acts.classList.add('busy');
    A.pr.pose = 'idle'; A.hat.face = 'think';
    talk(box, '교장선생님', '( 교장선생님이 제출서를 받아 든다… )', true);
    try {
      await saveNow();
      // 지금 게임과 같은 내용으로 낸다(담임 확인서·학년 집계가 같은 칸을 읽음)
      const body = { round: ME.round || '', sems: I.sems, top: e.open.slice(0, 5).map(x => x.m.n).join('/'), openN: e.open.length, empty: I.empty, basic: cr.basic.got, char: G.char, joint: G.joint || {}, ver: BOOT.ver };
      const r = await API.submit(body);
      ME.last = { 회차: ME.round, at: r.at, sems: body.sems, char: Object.assign({}, G.char) };
      if (PAP !== A || !acts.isConnected) return;
      const stp = $('#subStamp'); stp.querySelector('small').textContent = fmtTime(r.at); stp.hidden = false; stp.classList.remove('go'); void stp.offsetWidth; stp.classList.add('go');
      const pp = $('#subPaper'); pp.classList.remove('thud'); void pp.offsetWidth; pp.classList.add('thud');
      A.stu.pose = 'cheer'; A.pr.pose = 'wave'; A.hat.face = 'announce';
      acts.innerHTML = subActs(I, true); G.subBusy = false; acts.classList.remove('busy');   // 단추는 바로 쓸 수 있게(대사를 넘기기 전에도)
      let diffTxt = '';
      if (ME.prev && ME.prev.sems) { const d = Core.diffSems(ME.prev.sems, body.sems), parts = Object.entries(d).map(([k, v]) => `${Core.semName(k)}: ${v.minus.map(x => '−' + x).concat(v.plus.map(x => '+' + x)).join(' ')}`); if (parts.length) diffTxt = ' 지난 회차와 바뀐 과목 — ' + parts.join(' / '); }
      if (!(await talk(box, '교장선생님', `잘 받았어요! ${fmtTime(r.at)}에 낸 제출서로 담임 선생님께 전할게요.${diffTxt}`))) return;
      A.stu.pose = 'idle'; A.pr.pose = 'idle'; A.hat.face = 'happy';
      await talk(box, '길잡이 모자', '끝! 수고했어. 마음이 바뀌면 카드를 바꾸고 다시 내면 돼. 마지막에 낸 것만 남아.', true);
    } catch (err) {
      if (acts.isConnected) { A.pr.pose = 'idle'; A.hat.face = 'think'; talk(box, '교장선생님', err.code === 'token' ? '오래 있어서 다시 들어와야 해요. 고른 것은 이 기기에 남아 있어요.' : `제출이 안 됐어요(${err.message}). 잠시 뒤 다시 해 봐요.`, true); }
    } finally { G.subBusy = false; acts.classList.remove('busy'); }
  }

  /* ───────── 시작 ───────── */
  Pixel.favicon();
  ['#crest', '#crest2'].forEach(s => Pixel.drawCrest($(s)));
  Pixel.autoCrisp();
  Pixel.crisp(document.body);
  // 점검용(체험 모드에서만): 정해진 학과 쪽으로 카드를 채움(지금 게임의 체험 자료 만들기와 같은 방식)
  if (API.DEMO) window.CardsDev = {
    state: () => ({ M, S, G, ME }),
    fillTo(names) {
      S = Core.makeState(M, { openFrom: S.openFrom, taken: S.taken });
      const ms = names.map(n => M.majors.find(x => x.n === n)).filter(Boolean), fld = ms.length ? ms[0].f : '';
      const fieldW = c => (USE[c] || []).filter(x => x.m.f === fld).reduce((a, x) => a + (x.kind === '핵심' ? 2 : 1), 0);
      ms.forEach(m => { const f = Core.best(M, S, m, null, 'miss'); S.picks = Core.routePicks(M, S, m, f.ri).picks; });
      for (const k of Core.SEMS) { if (!Core.isOpen(S, k)) continue; for (const b of M.st[k].blocks) { let g = 0; while (Core.picksOfBlock(S, b).length < b.pick && g++ < 50) { const ok = b.items.filter(c => !S.picks.has(k + '|' + c) && Core.canPick(M, S, k, c).ok); if (!ok.length) break; Core.toggle(M, S, k, ok.slice().sort((x, y) => fieldW(y) - fieldW(x))[0]); } } }
      markDirty(); route();
    },
  };
  location.hash = '#/'; begin(g => loginFlow(g));
})();
