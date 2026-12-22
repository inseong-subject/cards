/* 카드 게임용 사본(tools/자료_가져오기.py): 이 기기 저장 이름만 iq- → ic- 로 바꿈. 나머지는 지금 게임 app/js/api.js 그대로 */
/* 서버(앱스 스크립트 데이터 창구)와 주고받는 코드는 이 파일에만 둔다.
 * - 진짜 모드: config.js의 CONFIG.api 주소로 POST(Content-Type text/plain → 미리 묻기 요청 없음, 구글 계정 쿠키도 안 감)
 * - 체험 모드: 주소가 비었거나 주소 끝에 ?demo — 이 기기 안에서만 도는 가짜 서버(가짜 학생 '체험학생'만, 저장은 이 브라우저에만)
 * 응답: { ok:true, ... } / { ok:false, error:'쉬운 말 설명', code:'...' } */
(function () {
  'use strict';
  const CFG = window.CONFIG || {};
  const DEMO = !CFG.api || /[?&]demo\b/.test(location.search);
  // 우편함(편지 넣기·패치노트 읽기)은 따로 있는 우편함 창구로 보낸다(선생님 개인 계정, 2026-12-10). 체험판도 이 주소만은 그대로 쓴다
  const MAIL = CFG.mail || '';
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };

  class ApiError extends Error { constructor(msg, code, extra) { super(msg); this.code = code || ''; Object.assign(this, extra || {}); } }

  async function post(action, payload, tries = 3, keep = false, url = CFG.api) {
    let lastErr;
    for (let i = 0; i < tries; i++) {
      try {
        // keep: 화면을 닫는 순간의 저장도 끝까지 가게(keepalive)
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ a: action }, payload || {})), keepalive: keep });
        if (!r.ok) throw new ApiError('서버 응답이 이상해요(' + r.status + ')', 'http');
        let j; try { j = await r.json(); } catch (e) { throw new ApiError('서버가 잠시 바빠요. 조금 뒤에 다시 해 주세요.', 'http'); }   // 구글 오류 화면이 대신 온 경우
        if (!j.ok) throw new ApiError(j.error || '알 수 없는 오류', j.code, j);
        return j;
      } catch (e) {
        lastErr = e;
        if (e instanceof ApiError && e.code !== 'http') throw e;     // 서버가 거절한 것은 다시 보내지 않음
        if (i < tries - 1) await new Promise(r => setTimeout(r, 800 * (i + 1) + Math.random() * 600));   // 한 반이 한꺼번에 다시 보내지 않게 조금씩 어긋나게
      }
    }
    throw lastErr instanceof ApiError ? lastErr : new ApiError('인터넷 연결을 확인해 주세요', 'net');
  }

  /* ───── 체험 모드 가짜 서버 ───── */
  const Demo = (() => {
    let seed = null;
    const getSeed = async () => seed || (seed = await (await fetch('data/seed.json', { cache: 'no-cache' })).json());
    const settings = () => Object.assign({ 학년도: 2026, 회차: '1차 선택', 고정학기: '', 교과기준: 174, 기초상한: 81, 창체: 18 }, LS.get('ic-demo-settings', {}));
    const pad = n => String(n).padStart(2, '0');
    // 가짜 명렬: 1학년 1·2반 12명씩 + 2학년 1반 6명(변경 회차 체험). 이름은 모두 '체험학생'
    function roster() {
      const out = [];
      for (const cls of [1, 2]) for (let n = 1; n <= 12; n++) out.push({ 학번: `1${pad(cls)}${pad(n)}`, 학년: 1, 반: cls, 번호: n, 이름: `체험학생 ${cls}-${pad(n)}`, 입학년도: 2026, 코드: '123456' });
      for (let n = 1; n <= 6; n++) out.push({ 학번: `201${pad(n)}`, 학년: 2, 반: 1, 번호: n, 이름: `체험학생 2-1-${pad(n)}`, 입학년도: 2025, 코드: '123456' });
      return out;
    }
    const store = () => LS.get('ic-demo', { prog: {}, subs: {} });
    const save = s => LS.set('ic-demo', s);
    // 가짜 반 학생들의 제출(처음 한 번 만듦)
    async function fakeSubs() {
      const s = store(); if (s.fake >= 4) return s;   // 2: 전직 학과가 든 가짜 제출(2026-12-05), 3·4: 빈 칸 없이 다 채운 제출(담임 확인서 체험, 2026-12-07)로 한 번 다시 만듦
      const sd = await getSeed(), M = Core.buildModel(sd, { year: 2026 });
      roster().forEach((r, i) => {
        if (r.번호 % 4 === 0 || r.학번 === '10101' || r.학번 === '20101') return;
        const m = M.majors[(r.반 * 7 + r.번호 * 5) % M.majors.length];
        const T = Core.makeState(M, {});
        T.picks = Core.routePicks(M, T, m, 0).picks;
        // 남은 칸은 블록 안에서 학생마다 다른 순서로 채움(실제 낸 제출처럼 빈 칸 없이). 국·수·영은 뒤로 미뤄 기준(81학점)을 넘지 않게
        M.stages.forEach(st => { if (Core.isOpen(T, st.key)) st.blocks.forEach(b => { const n = b.items.length; const order = b.items.map((_, j) => b.items[(j + r.번호 * 3) % n]).sort((x, y) => Core.BASIC.includes((M.C[x] || {}).g) - Core.BASIC.includes((M.C[y] || {}).g)); for (let j = 0; j < n && Core.picksOfBlock(T, b).length < b.pick; j++) { const c = order[j]; if (Core.canPick(M, T, st.key, c).ok) T.picks.add(`${st.key}|${c}`); } }); });
        const day = `2026-12-0${(r.번호 % 3) + 1}T${pad(9 + r.번호 % 8)}:${pad((r.번호 * 13) % 60)}:00`;
        s.subs[r.학번] = [{ 회차: '1차 선택', at: day, sems: Core.toSems(M, T), top: m.n, char: Object.assign({ c: m.f, l: r.번호 % 4, g: 1 }, r.번호 % 3 ? { j: m.id } : {}), joint: r.번호 % 5 === 1 ? '3학년 1학기 인공지능 기초(3)' : '' }];
      });
      s.fake = 4; save(s); return s;
    }
    const tokens = { student: null, staff: null };
    async function call(a, p) {
      await new Promise(r => setTimeout(r, 250));
      const st = settings();
      if (a === 'boot') { const d = await getSeed(); return { ok: true, ver: 'demo-1', data: d, settings: st, demo: true }; }
      if (a === 'login') {
        const r = roster().find(x => x.학번 === p.id);
        if (!r) throw new ApiError('그 학번은 명렬표에 없다', 'nouser');
        if (p.code !== r.코드) throw new ApiError('코드가 틀렸다', 'badcode', { left: 4 });
        tokens.student = r.학번;
        const s = await fakeSubs();
        const change = r.학년 === 2;                        // 2학년 체험학생 = 2학년 2학기부터 다시 고르는 회차
        const round = change ? '2학년 2학기 변경' : st.회차;
        // 체험 모드는 점검용이라 들어올 때마다 처음부터(캐릭터 만들기 → 정문 → 2층): 이 학생이 체험하며 남긴 저장을 지우고
        // 지난 제출(가짜 반 친구 것 포함)은 학생 화면에 넘기지 않는다. 제출 기록은 교사 화면 체험용으로 그대로 둔다.
        // 2학년 변경 체험의 '지난번에 낸 것'(prev)은 그 회차가 시작하는 모습이라 그대로 넘긴다.
        delete s.prog[r.학번]; save(s); LS.del(`ic-prog-${r.학번}-${round || ''}`);
        const taken = change ? { '2-1': ['문학', '대수', '영어Ⅰ', '스포츠 생활1', '물리학', '화학', '생명과학', '사회와 문화', '정보', '논리와 사고', '인간과 철학'] } : {};
        return { ok: true, token: 'demo', me: { 학번: r.학번, 이름: r.이름, 학년: r.학년, 반: r.반, 번호: r.번호, 입학년도: change ? 2026 : r.입학년도 },
          progress: null, last: null,
          prev: change ? { 회차: '1차 선택', sems: { '2-1': taken['2-1'].slice(4), '2-2': ['물질과 에너지', '세포와 물질대사', '기하', '역학과 에너지', '데이터 과학', '인간과 심리', '논술'], '3-1': ['화학 반응의 세계', '생물의 유전', '미적분Ⅱ', '전자기와 양자', '경제', '심화 영어'] } } : null,
          taken, round, openFrom: change ? '2-2' : '2-1', settings: st };
      }
      if (a === 'save' || a === 'submit') {
        const id = tokens.student; if (!id) throw new ApiError('다시 들어와 주세요', 'token');
        const s = store(), at = new Date().toISOString();
        // 서버처럼 공동 교육과정은 글(학기 과목(학점) / …)로 둔다
        if (a === 'save') { (s.prog[id] = s.prog[id] || {})[p.progress.round] = Object.assign({}, p.progress, { at, joint: Core.jointText(p.progress.joint) }); }
        else (s.subs[id] = s.subs[id] || []).push({ 회차: p.round, at, sems: p.sems, top: p.top || '', char: p.char || null, joint: Core.jointText(p.joint) });
        save(s); return { ok: true, at };
      }
      if (a === 'staffLogin') {
        const role = { '0000': { role: 'class', grade: 1, cls: 1 }, '9999': { role: 'grade', grade: 1 }, '1234': { role: 'admin' } }[p.code];
        if (!role) throw new ApiError('교사 코드가 맞지 않아요. 체험용: 담임 0000 · 학년부 9999 · 관리자 1234', 'badcode');
        tokens.staff = role; return Object.assign({ ok: true, token: 'demo-staff' }, role);
      }
      const staff = tokens.staff; if (!staff) throw new ApiError('다시 들어와 주세요', 'token');
      if (a === 'classView') {
        const s = await fakeSubs();
        const list = roster().filter(r => r.학년 === +p.grade && (!p.cls || r.반 === +p.cls) && (staff.role !== 'class' || (r.학년 === staff.grade && r.반 === staff.cls)));
        return { ok: true, settings: st, students: list.map(r => {
          const subs = s.subs[r.학번] || [], round = r.학년 === 2 ? '2학년 2학기 변경' : st.회차;
          const cur = subs.filter(x => x.회차 === round).pop() || null, prev = subs.filter(x => x.회차 !== round).pop() || null;
          const prog = (s.prog[r.학번] || {})[round];
          return { 학번: r.학번, 반: r.반, 번호: r.번호, 이름: r.이름, 입학년도: r.입학년도, round, sub: cur, prev, progress: prog ? { stage: prog.stage, at: prog.at } : null };
        }) };
      }
      if (a === 'codes') return { ok: true, list: roster().filter(r => r.학년 === +p.grade && r.반 === +p.cls).map(r => ({ 학번: r.학번, 이름: r.이름, 코드: r.코드 })) };
      if (staff.role !== 'admin') throw new ApiError('관리자만 할 수 있어요', 'role');
      if (a === 'adminGet') return { ok: true, settings: st, log: LS.get('ic-demo-log', []), counts: { 명렬: roster().length }, staffCodes: [{ role: 'class', grade: 1, cls: 1, code: '0000' }, { role: 'grade', grade: 1, code: '9999' }], demo: true };
      if (a === 'adminSettings') { LS.set('ic-demo-settings', p.settings); return { ok: true }; }
      if (a === 'adminImport') {
        const log = LS.get('ic-demo-log', []);
        log.unshift({ id: Date.now(), at: new Date().toISOString(), kind: p.kind, file: p.fileName, n: p.rows.length, summary: '체험 모드: 시트에 저장하지 않고 기록만 남김' });
        LS.set('ic-demo-log', log.slice(0, 30));
        return { ok: true, summary: `체험 모드라 실제 시트에는 저장하지 않았어요(${p.rows.length}줄 확인).` };
      }
      if (a === 'adminUndo') return { ok: true, summary: '체험 모드: 되돌릴 것이 없어요' };
      if (a === 'adminStaffCodes' || a === 'adminResetCode' || a === 'adminTakenFromSubs') return { ok: true, list: [], summary: '체험 모드에서는 만들지 않아요' };
      throw new ApiError('모르는 요청: ' + a, 'action');
    }
    return { call };
  })();

  const call = (a, p, keep) => DEMO ? Demo.call(a, p) : post(a, p, keep ? 1 : 3, keep);

  // 과목·학과 자료: 버전이 같으면 기기에 둔 것을 쓴다
  async function boot() {
    const cached = LS.get('ic-data', null);
    const r = await call('boot', { have: cached && !DEMO ? cached.ver : '' });
    if (r.same && cached) return Object.assign({}, r, { data: cached.data });
    if (!DEMO) LS.set('ic-data', { ver: r.ver, data: r.data });
    return r;
  }

  let token = '';
  const API = {
    DEMO, ApiError, LS,
    boot,
    async login(id, code) { const r = await call('login', { id, code }); token = r.token; return r; },
    save: (progress, keep) => call('save', { token, progress }, keep),
    submit: body => call('submit', Object.assign({ token }, body)),
    staffLogin: async code => { const r = await call('staffLogin', { code }); API.staffToken = r.token; return r; },
    staff: (a, p) => call(a, Object.assign({ token: API.staffToken }, p || {})),
    staffToken: '',
    MAILBOX: !!MAIL,
    // 편지는 한 번만 보낸다(응답이 끊겨도 다시 보내면 두 통이 될 수 있어서)
    mail: body => MAIL ? post('mail', body, 1, false, MAIL) : Promise.reject(new ApiError('우편함 주소가 없어요', 'nomail')),
    notes: () => MAIL ? post('notes', {}, 2, false, MAIL) : Promise.resolve({ notes: [] }),
    logout() { token = ''; API.staffToken = ''; },
  };
  window.API = API;
})();
