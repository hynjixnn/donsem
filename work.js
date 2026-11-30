// 돈셈 근무 캘린더: 알바·교대 근무일을 달력에 찍고, 주휴수당까지 넣은 이번 달 예상 급여를 계산해요
// 저장: 이 기기에만 (localStorage donsem:work). 계산 규칙은 돈셈 주휴수당 계산기와 같아요
//  - 주휴수당: 그 주(월~일) 근무시간이 15시간 이상이면 (주 근무시간 ÷ 40 × 8, 최대 8시간) × 시급, 그 주 일요일이 있는 달에 넣어요
//  - 3.3%: 소득세 3% + 지방소득세(소득세의 10%), 각각 10원 아래 버림
//  - 4대보험: 연봉 실수령액 계산기(takeHome)와 같은 규칙
(() => {
  const box = document.getElementById('work-box');
  if (!box) return;
  const KEY = 'donsem:work';
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const floor10 = n => Math.floor(n / 10) * 10;
  const MINW = typeof MIN_WAGE_2026 !== 'undefined' ? MIN_WAGE_2026 : 10320;
  const def = { mode: 'week', days: [1, 3, 5], hours: 6, wage: MINW, cycle: '주주야야비비', start: iso(new Date()), tax: '33', ex: {} };
  let S; try { S = Object.assign({}, def, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { S = { ...def }; }
  if (!S.ex || typeof S.ex !== 'object') S.ex = {};
  let ym = iso(new Date()).slice(0, 7), editing = !localStorage.getItem(KEY);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 못 해도 화면은 보여 줘요 */ } };

  // 그날 근무 시간 (예외로 바꾼 날이 먼저)
  const hoursOf = d => {
    const k = iso(d);
    if (k in S.ex) return S.ex[k] ? S.hours : 0;
    if (S.mode === 'week') return S.days.includes(d.getDay()) ? S.hours : 0;
    if (S.mode === 'cycle') {
      const pat = [...String(S.cycle || '').replace(/\s/g, '')]; if (!pat.length) return 0;
      const st = new Date(S.start + 'T00:00:00'), i = Math.round((new Date(k + 'T00:00:00') - st) / 864e5);
      const c = pat[((i % pat.length) + pat.length) % pat.length];
      return /[비휴오off]/i.test(c) ? 0 : S.hours;
    }
    return 0; // 날짜 직접: 예외(누른 날)만 근무
  };
  function calc(y, m) {
    const last = new Date(y, m + 1, 0).getDate(), days = [], weeks = {};
    for (let d = 1; d <= last; d++) {
      const dt = new Date(y, m, d), h = hoursOf(dt); days.push({ d, dt, h });
      // 주휴수당은 그 주(월~일) 전체 근무시간으로 정하고, 그 주 일요일이 있는 달에 넣어요 (두 달에 걸친 주도 한 번만 세요)
      if (dt.getDay() === 0) { let wh = 0; for (let k = 0; k < 7; k++) wh += hoursOf(new Date(y, m, d - k)); weeks[iso(new Date(y, m, d - 6))] = wh; }
    }
    const hours = days.reduce((a, x) => a + x.h, 0), workDays = days.filter(x => x.h).length, base = Math.round(hours * S.wage);
    const okWeeks = Object.values(weeks).filter(h => h >= 15), juhyu = Math.round(okWeeks.reduce((a, h) => a + Math.min(h, 40) / 40 * 8, 0) * S.wage);
    const short = Object.entries(weeks).filter(([, h]) => h > 0 && h < 15).map(([k]) => k);
    const gross = base + juhyu;
    let cut = 0, cutLabel = '';
    if (S.tax === '33') { const it = floor10(gross * 0.03), lt = floor10(it * 0.1); cut = it + lt; cutLabel = '3.3% (소득세+지방세)'; }
    else if (S.tax === 'ins' && typeof takeHome === 'function') { const r = takeHome(gross, 0, 1, 0); cut = gross - r.net; cutLabel = '4대보험·세금'; }
    return { days, hours, workDays, base, juhyu, okWeeks: okWeeks.length, short, gross, cut, cutLabel, net: gross - cut };
  }
  const W = ['월', '화', '수', '목', '금', '토', '일'];
  function draw() {
    const [y, m] = ym.split('-').map(Number), r = calc(y, m - 1), today = iso(new Date());
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const cells = Array.from({ length: lead }, () => '<i class="wk-d off"></i>').join('') + r.days.map(x => {
      const k = iso(x.dt);
      return `<button type="button" class="wk-d${x.h ? ' w' : ''}${k === today ? ' t' : ''}" data-k="${k}" aria-label="${m}월 ${x.d}일 ${x.h ? x.h + '시간 근무' : '쉬는 날'}">${x.d}${x.h ? `<small>${+x.h.toFixed(1)}h</small>` : ''}</button>`;
    }).join('');
    const setup = editing ? `<div class="wk-set">
      <div class="wk-mode">${[['week', '요일 고정'], ['cycle', '순환 근무'], ['dates', '날짜 직접']].map(([v, t]) => `<button type="button" data-mode="${v}" class="${S.mode === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${S.mode === 'week' ? `<label>근무하는 요일</label><div class="wk-days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" data-day="${d}" class="${S.days.includes(d) ? 'on' : ''}">${'일월화수목금토'[d]}</button>`).join('')}</div>` : ''}
      ${S.mode === 'cycle' ? `<label>순환 순서 <small>(주·야=근무, 비·휴=쉬는 날)</small></label><div class="field"><input id="wk-cyc" value="${String(S.cycle).replace(/"/g, '')}" maxlength="20" placeholder="주주야야비비"></div><label>순환 시작일</label><div class="field"><input id="wk-st" type="date" value="${S.start}"></div>` : ''}
      ${S.mode === 'dates' ? '<p class="wk-hint">아래 달력에서 일하는 날을 눌러 주세요.</p>' : ''}
      <div class="wk-two"><div><label>하루 근무 시간</label><div class="field"><input id="wk-h" inputmode="decimal" value="${S.hours}"><span>시간</span></div></div>
      <div><label>시급</label><div class="field"><input id="wk-w" inputmode="numeric" value="${S.wage.toLocaleString('ko-KR')}"><span>원</span></div></div></div>
      <label>떼는 돈</label><div class="wk-mode">${[['33', '3.3% (알바·프리)'], ['ins', '4대보험'], ['none', '안 뗌']].map(([v, t]) => `<button type="button" data-tax="${v}" class="${S.tax === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      <button type="button" class="btn fill wide" id="wk-ok">저장하고 달력 보기</button></div>`
      : `<p class="wk-sub">시급 ${won(S.wage)} · ${S.mode === 'week' ? S.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => '일월화수목금토'[d]).join('·') : S.mode === 'cycle' ? `순환 ${S.cycle}` : '날짜 직접'} ${S.hours}시간 <button type="button" class="link" id="wk-edit">바꾸기</button></p>`;
    box.innerHTML = setup + `<div class="wk-nav"><button type="button" data-mv="-1" aria-label="이전 달">‹</button><b>${y}년 ${m}월</b><button type="button" data-mv="1" aria-label="다음 달">›</button></div>
      <div class="wk-grid">${W.map(w => `<span class="wk-h">${w}</span>`).join('')}${cells}</div>
      <p class="wk-hint">날짜를 누르면 그날만 근무 ↔ 쉼으로 바꿔요.</p>
      <div class="wk-pay"><span>${m}월 예상 급여${r.cut ? ` (${S.tax === '33' ? '3.3%' : '4대보험'} 떼고)` : ''}</span><b>약 ${won(Math.round((r.cut ? r.net : r.gross) / 1000) * 1000)}</b>
      <table><tr><td>근무 ${r.workDays}일 · ${+r.hours.toFixed(1)}시간</td><td>${won(r.base)}</td></tr>
      <tr><td>주휴수당 (주 15시간 넘은 ${r.okWeeks}주)</td><td>+${won(r.juhyu)}</td></tr>
      ${r.cut ? `<tr><td>${r.cutLabel}</td><td>−${won(r.cut)}</td></tr>` : ''}</table></div>
      <p class="wk-note">${r.short.length ? `${r.short.map(k => `${+k.slice(5, 7)}/${+k.slice(8)}~`).join(', ')} 주는 근무가 15시간이 안 돼서 주휴수당이 없어요. 두 달에 걸친 주의 주휴수당은 그 주 일요일이 있는 달에 넣었어요. ` : ''}야간·연장·휴일 가산수당(5인 이상 사업장 50%)은 빼고 계산했어요. 주휴수당은 그 주에 정해진 날을 다 나왔을 때 받아요.</p>
      <a class="wk-link" href="/holiday-pay/">주휴수당 자세히 계산하기 ›</a>`;
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mode) { S.mode = b.dataset.mode; draw(); }
    else if (b.dataset.day) { const d = +b.dataset.day; S.days = S.days.includes(d) ? S.days.filter(x => x !== d) : [...S.days, d]; draw(); }
    else if (b.dataset.tax) { S.tax = b.dataset.tax; if (!editing) save(); draw(); }
    else if (b.dataset.mv) { const [y, m] = ym.split('-').map(Number), d = new Date(y, m - 1 + +b.dataset.mv, 1); ym = iso(d).slice(0, 7); draw(); }
    else if (b.dataset.k) { const k = b.dataset.k, on = hoursOf(new Date(k + 'T00:00:00')) > 0; const base = (() => { const t = S.ex[k]; delete S.ex[k]; const v = hoursOf(new Date(k + 'T00:00:00')) > 0; if (t !== undefined) S.ex[k] = t; return v; })();
      if (!on === base) delete S.ex[k]; else S.ex[k] = !on; save(); draw(); }
    else if (b.id === 'wk-edit') { editing = true; draw(); }
    else if (b.id === 'wk-ok') {
      const h = parseFloat(String(document.getElementById('wk-h').value).replace(/[^0-9.]/g, '')), w = +String(document.getElementById('wk-w').value).replace(/[^0-9]/g, '');
      S.hours = h > 0 && h <= 24 ? h : 6; S.wage = w > 0 ? Math.min(w, 1e6) : MINW;
      const cy = document.getElementById('wk-cyc'), st = document.getElementById('wk-st'); if (cy) S.cycle = cy.value.trim() || '주주야야비비'; if (st && st.value) S.start = st.value;
      editing = false; save(); draw();
    }
  });
  box.addEventListener('input', e => { if (e.target.id === 'wk-w') { const v = e.target.value.replace(/[^0-9]/g, ''); e.target.value = v ? (+v).toLocaleString('ko-KR') : ''; } });
  window.donsemWorkCalc = calc; // 검증용
  const start = () => typeof takeHome === 'function' || document.readyState === 'complete' ? draw() : setTimeout(start, 50);
  start();
})();
