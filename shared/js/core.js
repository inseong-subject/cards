/* 인성 과목선택 가이드 — 계산 규칙 (화면·서버와 상관없는 순수 계산)
 * 브라우저(window.Core)와 Node 시험(require) 둘 다에서 돈다.
 * 규칙은 프로토타입(prototype/src/app.html)에서 검증한 것을 그대로 옮기고, 학기 단위로 넓혔다.
 *  - 선택은 '학기|과목' 열쇠로 저장한다(같은 과목이 두 학기에 열릴 수 있음).
 *  - 선수 과목은 앞 학기에 들어야 한다(학교 지정 과목이면 언제나 충족).
 *  - 이미 들은(또는 고른) 과목은 다른 학기에서 다시 고를 수 없다.
 *  - 변경 회차: openFrom 앞 학기는 잠긴다(이수내역이 있으면 그 과목, 없으면 지정 과목만 안다).
 */
(function (root) {
  'use strict';

  const SEMS = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'];
  const semName = k => `${k[0]}학년 ${k[2]}학기`;
  // 이 프로그램이 다루는 학년도: 과목 선택은 다음 학년도 것을 고르므로 9월 1일부터는 다음 해, 1~8월은 올해(학년도는 3월에 시작)
  const schoolYear = (d = new Date()) => d.getFullYear() + (d.getMonth() >= 8 ? 1 : 0);
  const semIdx = k => SEMS.indexOf(k);
  function semKey(v) {
    const s = String(v == null ? '' : v).trim();
    let m = s.match(/^([123])\s*-\s*([12])$/) || s.match(/([123])\s*학년\s*([12])\s*학기/);
    return m ? `${m[1]}-${m[2]}` : null;
  }
  const BASIC = ['국어', '수학', '영어'];            // 기초 교과(2022 개정: 국·수·영 합 81학점 이하)
  const DEFAULT_STD = { subjectTotal: 174, activity: 18, basicMax: 81 };
  const W = { core: 2, rec: 1, nof: 2 };            // 핵심·추천 2점, 권장 1점, 택n은 필요한 개수까지 개당 2점
  const list = s => String(s == null ? '' : s).split('/').map(x => x.trim()).filter(Boolean);
  const num = v => { const n = Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };

  /* ───── CSV(엑셀에서 저장한 것 포함) → 줄 객체 ───── */
  function parseCSV(text) {
    const s = String(text).replace(/^﻿/, '');
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) {
        if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && s[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.map(r => r.map(c => c.trim())).filter(r => r.some(Boolean));
  }
  function toObjects(rows) {
    if (!rows.length) return [];
    const head = rows[0];
    return rows.slice(1).map(r => { const o = {}; head.forEach((h, i) => { if (h) o[h] = r[i] == null ? '' : r[i]; }); return o; });
  }

  /* ───── 자료 → 계산용 모델 ───── */
  // d = { plan:[편성표 줄], courses:[과목 줄], majors:[표준학과 줄], rules:[권장과목 줄], settings:{} }
  function buildModel(d, opt = {}) {
    const year = String(opt.year || '');
    const planRows = (d.plan || []).filter(r => !year || !r['입학년도'] || String(r['입학년도']) === year);
    const C = {}, PRE = {}, NEXT = {}, offer = {}, fixedAt = {}, problems = [];
    const info = (n, g, t) => (C[n] = C[n] || { n, g: g || '', t: t || '', ic: 'book', d: '', k: [], a: '', tip: '', src: '' });
    (d.courses || []).forEach(r => {
      const n = (r['과목'] || '').trim(); if (!n) return;
      C[n] = { n, g: r['교과'] || '', t: r['유형'] || '', ic: r['아이콘'] || 'book', d: r['한줄소개'] || '', k: list(r['배우는것']), a: r['키우는능력'] || '', tip: r['선생님한마디'] || '', src: r['출처'] || '' };
      if (r['선수과목']) PRE[n] = list(r['선수과목']);
    });
    const stages = SEMS.map(key => ({ key, name: semName(key), grade: +key[0], fixed: [], blocks: [] }));
    const st = Object.fromEntries(stages.map(s => [s.key, s]));
    planRows.forEach((r, i) => {
      const key = semKey(r['학기']), n = (r['과목'] || '').trim();
      if (!key || !n) { problems.push(`편성표 ${i + 2}번째 줄: 학기나 과목이 비어 있음`); return; }
      const c = info(n, r['교과'], r['유형']);
      if (!c.g && r['교과']) c.g = r['교과'];
      if (r['선수과목']) PRE[n] = list(r['선수과목']);
      const s = st[key], blk = (r['블록'] || '').trim(), cr = num(r['학점']);
      if (!blk || blk === '지정') {
        s.fixed.push({ c: n, cr });
        if (!(n in fixedAt)) fixedAt[n] = key;
      } else {
        let b = s.blocks.find(x => x.id === blk);
        if (!b) s.blocks.push(b = { id: blk, sem: key, pick: Math.max(1, num(r['택']) || 1), cr, items: [] });
        b.items.push(n);
        if (cr && cr !== b.cr) problems.push(`${s.name} 블록 ${blk}: 과목마다 학점이 다름(${n} ${cr}학점)`);
        (offer[n] = offer[n] || []).push({ sem: key, b });
      }
    });
    stages.forEach(s => {
      s.planned = s.fixed.reduce((a, x) => a + x.cr, 0) + s.blocks.reduce((a, b) => a + b.pick * b.cr, 0);
      s.slots = s.blocks.reduce((a, b) => a + b.pick, 0);
    });
    Object.entries(PRE).forEach(([c, ps]) => ps.forEach(p => (NEXT[p] = NEXT[p] || []).push(c)));

    // 학과·권장과목 규칙
    const majors = [], byId = {};
    (d.majors || []).forEach(r => {
      const id = (r['학과ID'] || '').trim(); if (!id) return;
      const m = { id, n: r['학과명'] || id, f: r['계열'] || '기타', ic: r['아이콘'] || 'school', d: r['한줄소개'] || '', s: list(r['대학에서배우는것']), j: list(r['졸업후']), fit: r['이런학생'] || '', src: r['출처'] || '', rules: [] };
      // 학과 정보(노선도 옆 칸): 주요교과목 '과목:설명/…', 관련직업·관련자격 '/', 진출분야 '기업:…|연구:…|공공:…'
      m.cs = list(r['주요교과목']).map(x => { const i = x.indexOf(':'); return i < 0 ? { n: x, d: '' } : { n: x.slice(0, i).trim(), d: x.slice(i + 1).trim() }; }).filter(x => x.n);
      m.jobs = list(r['관련직업']); m.certs = list(r['관련자격']);
      m.paths = {}; String(r['진출분야'] || '').split('|').forEach(x => { const i = x.indexOf(':'); if (i > 0 && x.slice(i + 1).trim()) m.paths[x.slice(0, i).trim()] = x.slice(i + 1).trim(); });
      majors.push(m); byId[id] = m;
    });
    (d.rules || []).forEach(r => {
      const id = (r['학과ID'] || '').trim(); if (!id) return;
      let m = byId[id];
      if (!m) { m = byId[id] = { id, n: r['학과명'] || id, f: '기타', ic: 'school', d: '', s: [], j: [], fit: '', src: '', cs: [], jobs: [], certs: [], paths: {}, rules: [] }; majors.push(m); }
      const u = r['기준대학'] || '', y = String(r['연도'] || ''), kind = (r['구분'] || '').trim();
      let rule = m.rules.find(x => x.u === u && x.y === y);
      if (!rule) m.rules.push(rule = { u, y, ex: true, core: [], rec: [], nof: [], src: r['출처'] || '' });
      const mt = kind.match(/^택\s*(\d+)/);
      if (mt) { const from = list(r['과목']); rule.nof.push({ n: +mt[1], from, label: `${from.join('·')} 중 ${mt[1]}과목 이상` }); rule.ex = false; }
      else if (kind === '권장') { rule.rec.push(...list(r['과목'])); rule.ex = false; }
      else if (kind === '핵심') { rule.core.push(...list(r['과목'])); rule.ex = false; }
      else if (kind === '추천') rule.core.push(...list(r['과목']));
      // 없음: 대학이 권장과목을 따로 정하지 않았거나(예: 중앙대 인문계열) 발표 자료를 아직 못 찾은 학과(2026-12-10).
      // 과목 칸은 학생에게 보여 줄 안내 글. 고를 스킬 조건이 없으므로 어떤 스킬로도 전직할 수 있고, 엔딩(열린 길)에는 넣지 않는다.
      else if (kind === '없음') { rule.free = true; rule.note = String(r['과목'] || '').trim(); rule.ex = false; }
    });
    // 기준 이름에 '예시'가 있으면 공식 기준이 아님. 공식 기준을 앞에, 예시를 뒤에
    majors.forEach(m => { m.rules.forEach(r => { if (/예시/.test(r.u)) r.ex = true; }); m.rules.sort((a, b) => a.ex - b.ex); });
    const std = Object.assign({}, DEFAULT_STD, opt.std || {});
    // 직업설명 탭: 직업명 → 한 줄 설명(학과 소개의 '졸업 후 하는 일', 2026-12-07)
    const jobDesc = {}; (d.jobs || []).forEach(r => { const n = String(r['직업명'] || '').trim(), t = String(r['한줄설명'] || '').trim(); if (n && t) jobDesc[n] = t; });
    return { year, stages, st, C, PRE, NEXT, offer, fixedAt, majors: majors.filter(m => m.rules.length), allMajors: majors, byId, std, problems, jobDesc };
  }

  /* ───── 학생 상태 ───── */
  // picks: ['2-1|화학', ...]  taken: { '2-1': ['문학','화학',...] } (잠긴 학기에서 실제로 들은 과목)  openFrom: 처음 고르는 학기
  function makeState(M, o = {}) {
    const S = { openFrom: o.openFrom || '2-1', picks: new Set(), taken: {} };
    Object.entries(o.taken || {}).forEach(([k, v]) => { const key = semKey(k); if (key) S.taken[key] = Array.isArray(v) ? v.slice() : list(v); });
    for (const k of o.picks || []) {
      const [sem, c] = String(k).split('|');
      if (isOpen(S, sem) && blockOf(M, sem, c)) S.picks.add(`${sem}|${c}`);
    }
    prune(M, S);
    return S;
  }
  const isOpen = (S, sem) => semIdx(sem) >= semIdx(S.openFrom);
  const blockOf = (M, sem, c) => (M.st[sem] ? M.st[sem].blocks.find(b => b.items.includes(c)) : null) || null;
  const picksIn = (S, sem) => [...S.picks].filter(k => k.startsWith(sem + '|')).map(k => k.slice(4));
  const picksOfBlock = (S, b) => b.items.filter(c => S.picks.has(`${b.sem}|${c}`));

  // 학기마다 '가진' 과목: 열린 학기 = 지정 + 고른 것, 잠긴 학기 = 이수내역(없으면 지정만)
  function semCourses(M, S, sem) {
    const s = M.st[sem];
    if (!isOpen(S, sem)) {
      // 이수내역이 있으면 지정 과목 + 기록에 있는 나머지(기록에 지정 과목이 빠져 있어도 들은 것으로 봄)
      if (S.taken[sem]) { const fx = s.fixed.map(x => x.c); return { fixed: fx, chosen: S.taken[sem].filter(c => !fx.includes(c)), record: true }; }
      return { fixed: s.fixed.map(x => x.c), chosen: [], record: false };
    }
    return { fixed: s.fixed.map(x => x.c), chosen: picksIn(S, sem), record: false };
  }
  function hadMap(M, S) {            // 과목 → 처음 가진 학기
    const out = new Map();
    for (const sem of SEMS) { const sc = semCourses(M, S, sem); [...sc.fixed, ...sc.chosen].forEach(c => { if (!out.has(c)) out.set(c, sem); }); }
    return out;
  }
  const has = (M, S, c, H) => (H || hadMap(M, S)).has(c);
  // 선수 과목: 학교 지정이면 늘 충족, 아니면 앞 학기에 가졌어야 함
  // 학교 지정 과목은 늘 가진 것으로 본다.
  const fixedHas = (M, S, p) => !!M.fixedAt[p];
  const preHas = (M, S, p, sem, H) => fixedHas(M, S, p) || (H.has(p) && semIdx(H.get(p)) < semIdx(sem));
  function preOk(M, S, c, sem, H) {
    const ps = M.PRE[c]; if (!ps || !ps.length) return true;
    H = H || hadMap(M, S);
    return ps.every(p => preHas(M, S, p, sem, H));
  }
  function missingPre(M, S, c, sem, H) { H = H || hadMap(M, S); return (M.PRE[c] || []).filter(p => !preHas(M, S, p, sem, H)); }

  // 고를 수 있나? → { ok, why: 'closed'|'full'|'pre'|'dup'|'none', need:[...] }
  function canPick(M, S, sem, c) {
    const b = blockOf(M, sem, c);
    if (!b) return { ok: false, why: 'none' };
    if (!isOpen(S, sem)) return { ok: false, why: 'closed' };
    const key = `${sem}|${c}`;
    if (S.picks.has(key)) return { ok: true, on: true };
    const H = hadMap(M, S);
    if (H.has(c)) return { ok: false, why: 'dup', at: H.get(c) };
    if (!preOk(M, S, c, sem, H)) return { ok: false, why: 'pre', need: missingPre(M, S, c, sem, H) };
    if (picksOfBlock(S, b).length >= b.pick) return { ok: false, why: 'full', b };
    return { ok: true, on: false, b };
  }
  // 선수 과목이 빠진 과목을 계속 걸러 냄(빠진 과목 목록 돌려줌)
  function prune(M, S) {
    const gone = [];
    for (let again = true; again;) {
      again = false;
      const H = hadMap(M, S);
      for (const k of [...S.picks]) {
        const [sem, c] = k.split('|');
        if (!preOk(M, S, c, sem, H)) { S.picks.delete(k); gone.push(c); again = true; break; }
      }
    }
    return gone;
  }
  // 끼우기/빼기 → { ok, on, gone:[빼면서 함께 빠진 과목], unlocked:[새로 열린 과목], why }
  function toggle(M, S, sem, c) {
    const key = `${sem}|${c}`;
    if (S.picks.has(key)) {
      if (!isOpen(S, sem)) return { ok: false, why: 'closed' };
      S.picks.delete(key);
      return { ok: true, on: false, gone: prune(M, S) };
    }
    const r = canPick(M, S, sem, c);
    if (!r.ok) return r;
    S.picks.add(key);
    const unlocked = (M.NEXT[c] || []).filter(x => M.offer[x] && M.offer[x].some(o => semIdx(o.sem) > semIdx(sem) && isOpen(S, o.sem)));
    return { ok: true, on: true, gone: [], unlocked };
  }

  /* ───── 학과 맞춤 ───── */
  const offered = (M, c) => !!(M.offer[c] || M.fixedAt[c]);
  // 지난(잠긴) 학기에만 열려 이제는 못 고르는 과목
  const lateOnly = (M, S, c) => !M.fixedAt[c] && !!M.offer[c] && M.offer[c].every(o => !isOpen(S, o.sem));
  function fit(M, S, m, ri, H) {
    H = H || hadMap(M, S);
    const r = m.rules[ri] || m.rules[0];
    if (r.free) return { r, ri: m.rules.indexOf(r), pts: 0, tot: 0, pct: 0, core: [], rec: [], nof: [], fixedOk: [], off: [], missing: 0, missCore: [], ch: 0, rh: 0, free: true };
    let pts = 0, tot = 0;
    const core = [], rec = [], nof = [], fixedOk = [], off = [];
    const item = (c, w, arr) => {
      if (M.fixedAt[c] && H.has(c)) { fixedOk.push(c); return; }
      const h = H.has(c), o = !offered(M, c), late = !h && lateOnly(M, S, c);
      if (o) off.push(c);
      tot += w; if (h) pts += w;
      arr.push({ c, h, off: o, late });
    };
    r.core.forEach(c => item(c, W.core, core));
    r.rec.forEach(c => item(c, W.rec, rec));
    r.nof.forEach(g => {
      const got = g.from.filter(c => H.has(c)).length;
      tot += W.nof * g.n; pts += W.nof * Math.min(g.n, got);
      nof.push(Object.assign({}, g, { got, short: Math.max(0, g.n - got) }));
    });
    // 부족한 것: 핵심(추천) 중 안 가진 것(우리 학교 미개설 제외) + 택n 모자란 개수.
    // 핵심이 모두 학교 지정 과목이라 고를 핵심이 없으면 권장 과목을 기준으로 삼는다(아무것도 안 골랐는데 열리지 않게).
    const missCore = (core.length || nof.length ? core : rec).filter(x => !x.h && !x.off);
    const missing = missCore.length + nof.reduce((a, g) => a + g.short, 0);
    return { r, ri: m.rules.indexOf(r), pts, tot, pct: tot ? Math.round(pts / tot * 100) : 0, core, rec, nof, fixedOk, off, missing, missCore,
      ch: core.filter(x => x.h).length, rh: rec.filter(x => x.h).length };
  }
  // 학과마다 가장 유리한 기준: 게이지는 점수 → %, 엔딩은 부족한 것 적은 순 → 점수
  function best(M, S, m, H, by = 'pts') {
    H = H || hadMap(M, S);
    let b = null;
    const fs = m.rules.map((_, i) => fit(M, S, m, i, H));
    const pool = by === 'miss' && fs.some(f => f.tot) ? fs.filter(f => f.tot) : fs;   // 고를 것이 없는 기준(모두 지정)은 엔딩에서 빼기
    pool.forEach(f => {
      if (!b) { b = f; return; }
      const better = by === 'miss'
        ? (f.missing < b.missing || (f.missing === b.missing && (f.pts > b.pts || (f.pts === b.pts && f.pct > b.pct))))
        : (f.pts > b.pts || (f.pts === b.pts && f.pct > b.pct));
      if (better) b = f;
    });
    return b;
  }
  function ranking(M, S) {
    const H = hadMap(M, S);
    return M.majors.map(m => ({ m, f: best(M, S, m, H) })).sort((a, b) => b.f.pts - a.f.pts || b.f.pct - a.f.pct || a.f.missing - b.f.missing);
  }
  // 엔딩: 열린 길(부족 0) · 한두 과목만 더하면 열리는 길(부족 1~2)
  function ending(M, S) {
    const H = hadMap(M, S), open = [], near = [];
    M.majors.forEach(m => {
      const f = best(M, S, m, H, 'miss');
      if (!f.tot) return;                                   // 모두 지정 과목이라 고를 것이 없는 기준은 빼고
      const need = [...f.missCore.map(x => x.c)];
      f.nof.forEach(g => { if (g.short) need.push(`${g.from.filter(c => !H.has(c) && offered(M, c)).slice(0, 3).join('·')} 중 ${g.short}과목`); });
      if (f.missing === 0) open.push({ m, f });
      else if (f.missing <= 2 && !f.missCore.some(x => x.late)) near.push({ m, f, need });
    });
    open.sort((a, b) => b.f.pts - a.f.pts);
    near.sort((a, b) => a.f.missing - b.f.missing || b.f.pts - a.f.pts);
    const fields = [];
    open.forEach(x => { let g = fields.find(y => y.f === x.m.f); if (!g) fields.push(g = { f: x.m.f, list: [] }); g.list.push(x); });
    return { open, near, fields };
  }

  /* ───── 경로 자동 장착(목표 학과) ───── */
  // 우선순위: 핵심 0(추천이면 1) → 권장 2 → 택n 후보 3, 선수 과목은 같은 순위로 함께.
  // 열린 학기만 채우고, 블록마다 정원만큼, 남는 칸은 원래 고른 과목을 그대로 둔다.
  function routePicks(M, S, m, ri) {
    const r = m.rules[ri] || m.rules[0], pri = new Map();
    const base = new Set(S.picks), H0 = new Map();
    for (const sem of SEMS) if (!isOpen(S, sem)) { const sc = semCourses(M, S, sem); [...sc.fixed, ...sc.chosen].forEach(c => H0.set(c, sem)); }
    const fixedAny = c => fixedHas(M, S, c);
    const add = (c, p) => {
      if (fixedAny(c) || H0.has(c) || !M.offer[c]) return;
      if (!pri.has(c) || pri.get(c) > p) pri.set(c, p);
      (M.PRE[c] || []).forEach(x => add(x, p));
    };
    r.core.forEach(c => add(c, r.ex ? 1 : 0));
    r.rec.forEach(c => add(c, 2));
    r.nof.forEach(g => {
      let need = g.n - g.from.filter(c => pri.has(c) || H0.has(c) || fixedAny(c)).length;
      for (const c of g.from) { if (need <= 0) break; if (!pri.has(c) && M.offer[c]) { add(c, 3); need--; } }
    });
    const T = { openFrom: S.openFrom, picks: new Set(), taken: S.taken };
    const dropped = [];
    for (const sem of SEMS) {
      if (!isOpen(S, sem)) continue;
      for (const b of M.st[sem].blocks) {
        const H = hadMap(M, T);
        const want = b.items.filter(c => pri.has(c)).sort((x, y) => pri.get(x) - pri.get(y));
        const picks = [];
        want.forEach(c => {
          if (H.has(c)) return;
          if (picks.length < b.pick && preOk(M, T, c, sem, H)) picks.push(c);
          else if (!offerLater(M, S, c, sem)) dropped.push({ c, p: pri.get(c), b });
        });
        b.items.forEach(c => { if (picks.length < b.pick && base.has(`${sem}|${c}`) && !picks.includes(c) && !H.has(c) && preOk(M, T, c, sem, H)) picks.push(c); });
        picks.forEach(c => T.picks.add(`${sem}|${c}`));
      }
    }
    return { picks: T.picks, dropped };
  }
  const offerLater = (M, S, c, sem) => (M.offer[c] || []).some(o => semIdx(o.sem) > semIdx(sem) && isOpen(S, o.sem));
  // 블록 정원보다 필요한 과목이 많을 때 알림
  function routeWarnings(M, S, m, ri) {
    const f = fit(M, S, m, ri), out = [];
    const coreSet = new Set(f.core.map(x => x.c)), recSet = new Set(f.rec.map(x => x.c));
    M.stages.forEach(s => { if (!isOpen(S, s.key)) return; s.blocks.forEach(b => {
      const core = b.items.filter(c => coreSet.has(c)), all = b.items.filter(c => coreSet.has(c) || recSet.has(c));
      if (core.length > b.pick) out.push({ kind: 'core', s, b, n: core.length });
      else if (all.length > b.pick) out.push({ kind: 'rec', s, b, n: all.length });
    }); });
    return out;
  }

  /* ───── 이수학점 ───── */
  function creditOf(M, sem, c) {
    const s = M.st[sem];
    const fx = s && s.fixed.find(x => x.c === c); if (fx) return fx.cr;
    const b = s && s.blocks.find(x => x.items.includes(c)); if (b) return b.cr;
    for (const t of M.stages) { const f2 = t.fixed.find(x => x.c === c); if (f2) return f2.cr; const b2 = t.blocks.find(x => x.items.includes(c)); if (b2) return b2.cr; }
    return 0;
  }
  // 학기·학년·교과별 학점. got = 지금 장착(또는 들은) 학점, planned = 편성표대로 다 채웠을 때 학점
  function credits(M, S) {
    const sems = {}, grades = { 1: { got: 0, planned: 0 }, 2: { got: 0, planned: 0 }, 3: { got: 0, planned: 0 } }, byGroup = {};
    const byType = {};   // 과목 유형(공통·일반·진로·융합)별 학점(2026-12-08 선생님: 고를 때·제출서에서 보이게)
    let basic = 0, basicPlannedMax = 0;
    const addT = (t, cr) => { byType[t || '기타'] = (byType[t || '기타'] || 0) + cr; };
    const addG = (c, cr) => { const x = M.C[c] || {}, g = x.g; byGroup[g || '기타'] = (byGroup[g || '기타'] || 0) + cr; if (BASIC.includes(g)) basic += cr; addT(x.t, cr); };
    for (const s of M.stages) {
      const sc = semCourses(M, S, s.key);
      let got = 0, assumed = 0, empty = 0;
      const rows = [];
      if (sc.record) {
        s.fixed.forEach(x => { got += x.cr; addG(x.c, x.cr); rows.push({ c: x.c, cr: x.cr, kind: 'fixed' }); });
        sc.chosen.forEach(c => { const cr = creditOf(M, s.key, c); got += cr; addG(c, cr); rows.push({ c, cr, kind: 'record' }); });
      } else {
        s.fixed.forEach(x => { got += x.cr; addG(x.c, x.cr); rows.push({ c: x.c, cr: x.cr, kind: 'fixed' }); });
        if (!isOpen(S, s.key)) {               // 잠긴 학기, 기록 없음: 블록은 정원만큼 들었다고 본다(과목은 모름)
          s.blocks.forEach(b => {
            assumed += b.pick * b.cr; byGroup['(선택, 기록 없음)'] = (byGroup['(선택, 기록 없음)'] || 0) + b.pick * b.cr;
            const ts = new Set(b.items.map(c => (M.C[c] || {}).t)); addT(ts.size === 1 ? [...ts][0] : '기록 없음', b.pick * b.cr);   // 블록 과목이 모두 같은 유형이면 그 유형(1학년 교양 블록 = 일반)
          });
          got += assumed;
        } else {
          s.blocks.forEach(b => {
            const p = picksOfBlock(S, b);
            p.forEach(c => { got += b.cr; addG(c, b.cr); rows.push({ c, cr: b.cr, kind: 'pick', b: b.id }); });
            empty += b.pick - p.length;
          });
        }
      }
      sems[s.key] = { key: s.key, name: s.name, got, planned: s.planned, empty, assumed, rows, open: isOpen(S, s.key), record: sc.record };
      grades[s.grade].got += got; grades[s.grade].planned += s.planned;
    }
    // 기초 교과가 가장 많아질 때(빈 칸을 모두 국·수·영으로 채우면)
    for (const s of M.stages) {
      if (!isOpen(S, s.key)) continue;
      s.blocks.forEach(b => {
        const p = picksOfBlock(S, b), free = b.pick - p.length;
        const basicFree = b.items.filter(c => !p.includes(c) && BASIC.includes((M.C[c] || {}).g)).length;
        basicPlannedMax += Math.min(free, basicFree) * b.cr;
      });
    }
    const got = SEMS.reduce((a, k) => a + sems[k].got, 0), planned = SEMS.reduce((a, k) => a + sems[k].planned, 0);
    return { sems, grades, byGroup, byType, total: { got, planned }, basic: { got: basic, max: M.std.basicMax, over: basic > M.std.basicMax, canReach: basic + basicPlannedMax }, std: M.std };
  }

  /* ───── 진행 상태 ───── */
  function stageState(M, S, sem) {
    const s = M.st[sem];
    if (!isOpen(S, sem)) return 'locked';
    if (!s.blocks.length) return 'fixed';
    const f = s.blocks.reduce((a, b) => a + picksOfBlock(S, b).length, 0);
    return f >= s.slots ? 'done' : f ? 'part' : 'none';
  }
  const emptySlots = (M, S) => M.stages.filter(s => isOpen(S, s.key)).reduce((a, s) => a + s.blocks.reduce((x, b) => x + b.pick - picksOfBlock(S, b).length, 0), 0);
  // 시트에 저장할 모양: { '2-1': ['화학',...], ... }
  function toSems(M, S) { const o = {}; SEMS.forEach(k => { o[k] = isOpen(S, k) ? picksIn(S, k) : (S.taken[k] || []).slice(); }); return o; }
  function fromSems(o) { const picks = []; Object.entries(o || {}).forEach(([k, v]) => { const key = semKey(k); if (key) (Array.isArray(v) ? v : list(v)).forEach(c => picks.push(`${key}|${c}`)); }); return picks; }
  // 공동 교육과정: { '2-1': [{ n: 과목, cr: 학점 }] } — 학기마다 3과목, 과목 이름 30자, 학점 1~6
  // 시트에는 사람이 읽는 글로 둔다: '2학년 1학기 인공지능 기초(3) / 3학년 1학기 심리학(2)'
  function cleanJoint(v) {
    if (typeof v === 'string') return parseJoint(v);
    const o = {};
    Object.entries(v && typeof v === 'object' ? v : {}).forEach(([k, arr]) => {
      const key = semKey(k); if (!key || !Array.isArray(arr)) return;
      const L = arr.map(x => ({ n: String((x && x.n) || '').replace(/[()/\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30), cr: Math.min(6, Math.max(1, Math.round(+(x && x.cr) || 0))) })).filter(x => x.n).slice(0, 3);
      if (L.length) o[key] = (o[key] || []).concat(L).slice(0, 3);
    });
    return o;
  }
  function jointText(v) { const o = cleanJoint(v); return SEMS.filter(k => o[k]).flatMap(k => o[k].map(x => `${semName(k)} ${x.n}(${x.cr})`)).join(' / '); }
  function parseJoint(t) {
    const o = {};
    String(t || '').split('/').map(x => x.trim()).filter(Boolean).forEach(x => {
      const m = x.match(/^([123])학년\s*([12])학기\s+(.+?)\s*\((\d)\)$/); if (!m) return;
      const k = `${m[1]}-${m[2]}`; (o[k] = o[k] || []).push({ n: m[3], cr: +m[4] });
    });
    return cleanJoint(o);
  }
  const jointCredits = v => Object.values(cleanJoint(v)).reduce((a, L) => a + L.reduce((b, x) => b + x.cr, 0), 0);
  // 두 제출본 비교(변경 회차): 학기마다 빠진 과목·새 과목
  function diffSems(a, b) {
    const out = {};
    SEMS.forEach(k => {
      const A = new Set(Array.isArray(a && a[k]) ? a[k] : list(a && a[k])), B = new Set(Array.isArray(b && b[k]) ? b[k] : list(b && b[k]));
      const minus = [...A].filter(c => !B.has(c)), plus = [...B].filter(c => !A.has(c));
      if (minus.length || plus.length) out[k] = { minus, plus };
    });
    return out;
  }

  /* ───── 편성표 검사(관리자 자료 올리기) ───── */
  function checkPlan(M, courseNames) {
    const warn = [...M.problems];
    const known = courseNames ? new Set(courseNames) : null;
    const cr = credits(M, makeState(M, { openFrom: '1-1' }));
    M.stages.forEach(s => {
      if (!s.fixed.length && !s.blocks.length) warn.push(`${s.name}: 과목이 하나도 없음`);
      else if (!s.fixed.concat(s.blocks.flatMap(b => b.items.map(c => ({ c })))).some(x => ((M.C[x.c] || {}).g) === '체육')) warn.push(`${s.name}: 체육 과목이 없음(체육은 학기마다 편성)`);
      s.blocks.forEach(b => { if (b.items.length < b.pick) warn.push(`${s.name} 블록 ${b.id}: 과목 수(${b.items.length})가 고를 수(${b.pick})보다 적음`); if (!b.cr) warn.push(`${s.name} 블록 ${b.id}: 학점이 비어 있음`); });
      s.fixed.forEach(x => { if (!x.cr) warn.push(`${s.name} ${x.c}: 학점이 비어 있음`); });
    });
    Object.entries(M.PRE).forEach(([c, ps]) => ps.forEach(p => { if (!offered(M, p) && (M.offer[c] || M.fixedAt[c])) warn.push(`${c}의 선수 과목 '${p}'이(가) 편성표에 없음`); }));
    if (known) Object.keys(M.offer).concat(Object.keys(M.fixedAt)).forEach(c => { if (!known.has(c)) warn.push(`'${c}': 과목 탭에 없는 이름(띄어쓰기 확인, 과목 카드가 비어 보임)`); });
    const total = M.stages.reduce((a, s) => a + s.planned, 0);
    if (total !== M.std.subjectTotal) warn.push(`교과 학점 합계 ${total} — 기준 ${M.std.subjectTotal}학점과 다름`);
    // 기초 교과 최대(국·수·영을 모두 골랐을 때)
    const maxBasic = M.stages.reduce((a, s) => a + s.fixed.filter(x => BASIC.includes((M.C[x.c] || {}).g)).reduce((x, y) => x + y.cr, 0)
      + s.blocks.reduce((x, b) => x + Math.min(b.pick, b.items.filter(c => BASIC.includes((M.C[c] || {}).g)).length) * b.cr, 0), 0);
    if (maxBasic > M.std.basicMax) warn.push(`국어·수학·영어를 최대로 고르면 ${maxBasic}학점 — 기준 ${M.std.basicMax}학점을 넘을 수 있음(학생 화면에서 경고)`);
    return { warn, total, sems: cr.sems };
  }

  // 자료 출처 모음(2026-12-10 선생님: 공식 출처를 게임에 — 링크 없이 모음 화면만).
  // 시트의 출처 칸에서 그대로 모으므로 시트를 고치면 화면도 따라 바뀐다.
  //  · 권장과목 출처: '<기관> 「<문서 이름>」(<발표>) <모집단위> · 원문 확인 <날짜>' 꼴이면 문서별로 묶는다
  //  · 학과 출처: '대학 공식 학과정보(어디가) · <대학 모집단위>/… · 확인 <날짜>' → 대학별 학과 수
  function sources(M) {
    const DOC = /^(\S+) 「(.+?)」\(([^)]*)\)/, AD = /^대학 공식 학과정보\(어디가\) · (.+) · 확인 (\d{4}-\d{2}-\d{2})$/;
    const docs = new Map(), none = [], ruleOther = new Map();
    M.majors.forEach(m => m.rules.forEach(r => {
      const d = DOC.exec(String(r.src || '').trim());
      if (d) {
        const k = d[1] + '|' + d[2];
        if (!docs.has(k)) docs.set(k, { org: d[1], title: d[2], pub: d[3], majors: [] });
        const e = docs.get(k); if (!e.majors.includes(m.n)) e.majors.push(m.n);
      } else if (r.free && !r.y) { if (!none.includes(m.n)) none.push(m.n); }
      else if (r.src) { const t = String(r.src).trim(); ruleOther.set(t, (ruleOther.get(t) || []).concat(m.n)); }
    }));
    const unis = new Map(), majorOther = []; let adN = 0, adDate = '';
    (M.allMajors || M.majors).forEach(m => {
      const a = AD.exec(String(m.src || '').trim());
      if (!a) { if (m.src) majorOther.push(m.n); return; }
      adN++; if (a[2] > adDate) adDate = a[2];
      new Set(a[1].split('/').map(u => u.trim().split(/\s+/)[0]).filter(Boolean)).forEach(u => unis.set(u, (unis.get(u) || 0) + 1));
    });
    const cs = new Map(); Object.values(M.C).forEach(c => { const t = String(c.src || '').trim() || '출처 없음'; cs.set(t, (cs.get(t) || 0) + 1); });
    return {
      docs: [...docs.values()].sort((x, y) => y.majors.length - x.majors.length || x.org.localeCompare(y.org, 'ko')),
      none, ruleOther: [...ruleOther.entries()].map(([src, majors]) => ({ src, majors: [...new Set(majors)] })),
      adiga: { n: adN, date: adDate, unis: [...unis.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'ko')) }, majorOther,
      courses: [...cs.entries()].sort((x, y) => y[1] - x[1]), year: M.year, jobs: Object.keys(M.jobDesc || {}).length
    };
  }

  // 우편함(2026-12-10): 패치노트 줄 [{d:날짜, t:바뀐 것, m:반영한 우편}] → 날짜별 묶음(새 날짜가 위, 같은 날은 시트 순서)
  const mailNos = s => [...new Set((String(s == null ? '' : s).match(/\d+/g) || []).map(Number))].sort((a, b) => a - b);
  function noteGroups(list) {
    const key = d => { const m = String(d).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };   // 날짜 꼴이 아니면 맨 아래로
    const g = new Map();
    (list || []).forEach(n => {
      const t = String(n && n.t || '').trim(); if (!t) return;
      const d = String(n.d || '').trim() || '날짜 없음';
      if (!g.has(d)) g.set(d, []);
      g.get(d).push({ t, m: mailNos(n.m), raw: String(n.m == null ? '' : n.m).trim() });
    });
    return [...g.entries()].map(([d, items]) => ({ d, k: key(d), items })).sort((a, b) => (b.k > a.k) - (b.k < a.k)).map(({ d, items }) => ({ d, items }));
  }
  // 편지에 함께 보내는 기기 한 줄: '휴대폰 390×844 · Android · 삼성 인터넷'(이름·주소 같은 것은 없음)
  function deviceText(ua, w, h, touch) {
    ua = String(ua || '');
    const os = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iOS' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? '크롬북' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : '';
    const br = /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /Whale/.test(ua) ? '웨일' : /NAVER|KAKAOTALK/.test(ua) ? (/KAKAOTALK/.test(ua) ? '카카오톡 안' : '네이버 앱') : /Edg\//.test(ua) ? '엣지' : /Firefox|FxiOS/.test(ua) ? '파이어폭스' : /CriOS|Chrome\//.test(ua) ? '크롬' : /Safari\//.test(ua) ? '사파리' : '';
    const kind = touch ? (Math.min(w, h) < 600 ? '휴대폰' : '태블릿') : '컴퓨터';
    return [`${kind} ${w}×${h}`, os, br].filter(Boolean).join(' · ');
  }

  const Core = { SEMS, semName, schoolYear, semIdx, semKey, BASIC, parseCSV, toObjects, buildModel, makeState, isOpen, blockOf, picksIn, picksOfBlock, semCourses, hadMap, has, preOk, canPick, toggle, prune,
    fit, best, ranking, ending, routePicks, routeWarnings, credits, creditOf, stageState, emptySlots, toSems, fromSems, diffSems, checkPlan, offered, list, cleanJoint, jointText, parseJoint, jointCredits, sources, noteGroups, mailNos, deviceText };
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
  else root.Core = Core;
})(typeof window !== 'undefined' ? window : globalThis);
