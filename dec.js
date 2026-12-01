// 돈셈 홈 「12월 환급 늘리기」: 12월 배너를 누르면 뜨는 창. 내 연봉으로 12월 31일 전에 하면 더 돌려받는 일 3가지를 큰 순서로 보여 줘요
// 계산은 연말정산 계산기와 같은 yearEndTax (2026년 귀속, 지방소득세 포함). 저장: 이 기기에만 (localStorage donsem:dec)
// 2027년 1월 1일(한국 시간)부터는 저절로 안 열려요
(() => {
  const bn = document.getElementById('hm-dec');
  if (!bn || typeof yearEndTax !== 'function' || (typeof Y27 !== 'undefined' && Y27)) return;
  const KEY = 'donsem:dec';
  const rd = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let S; try { S = JSON.parse(rd(KEY)) || {}; } catch (e) { S = {}; }
  if (!S.done || typeof S.done !== 'object') S.done = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장이 막혀도 화면은 보여 줘요 */ } };
  // 처음엔 연말정산 계산기 → 연봉 계산기에 넣었던 값을 가져와요
  const last = p => { try { return new URLSearchParams(rd('donsem:last:' + p) || ''); } catch (e) { return new URLSearchParams(); } };
  if (!S.pay) {
    const ye = last('/year-end-tax/'), sa = last('/salary/');
    if (+ye.get('ys_pay')) { S.pay = +ye.get('ys_pay'); S.pension = +ye.get('ys_pension') || 0; S.card = (+ye.get('ys_credit') || 0) + (+ye.get('ys_debit') || 0) || 0; S.home = +ye.get('ys_home') || 0; }
    else if (+sa.get('m_amt')) { const a = +sa.get('m_amt') * (sa.get('m_mode') === 'month' ? 12 : 1); S.pay = Math.max(0, a - (+sa.get('m_free') || 0) * 12); }
  }
  const DEF_PAY = 4e7;
  const man = n => { n = Math.round(n / 1e4); const e = Math.floor(n / 1e4), m = n % 1e4; return e ? `${e}억${m ? ' ' + m.toLocaleString('ko-KR') + '만' : ''} 원` : `${m.toLocaleString('ko-KR')}만 원`; };
  const chip = n => n >= 1e8 ? man(n).replace(' 원', '') : (n / 1e4).toLocaleString('ko-KR') + '만';
  const D = () => { const n = Date.now(), end = Date.UTC(2026, 11, 31, 15), d = Math.floor((end - n) / 864e5); return d > 0 ? `D-${d} · 12월 31일까지` : '오늘 마감 · 12월 31일'; };

  function calc() {
    const pay = S.pay || DEF_PAY, pension = Math.min(9e6, S.pension || 0), card = S.card != null && S.card !== '' ? S.card : Math.round(pay * 0.375 / 1e6) * 1e6, home = S.home || 0;
    const base = { pay, fam: 1, kids: 0, young: 0, wed: false, credit: card, debit: 0, pension, rent: 0, med: 0, ins: 0, market: 0, transit: 0, sub: 0, edu: 0, give: 0, home };
    const taxOf = x => { const r = yearEndTax({ ...base, ...x }); return r.tax + floor10(r.tax * 0.1); }, t0 = taxOf({});
    const room = 9e6 - pension, opts = [1e6, 3e6, 6e6].filter(a => a <= room);
    if (room > 0 && !opts.includes(room) && opts.length < 3) opts.push(room);
    const irpAmt = opts.includes(S.irp) ? S.irp : opts.includes(3e6) ? 3e6 : opts[opts.length - 1];
    const acts = [];
    // 할 일마다 「이것 하나만 했을 때」 더 돌려받는 돈
    if (irpAmt) acts.push({ k: 'irp', x: { pension: pension + irpAmt }, h: '연금저축·IRP 넣기', p: '넣은 돈은 노후 자금으로 그대로 남아요', s: `${chip(irpAmt)} 원 넣으면`, opts });
    if (home < 1e5) acts.push({ k: 'home', x: { home: 1e5 }, h: `고향사랑기부 ${man(1e5 - home)}`, p: `답례품 ${man((1e5 - home) * 0.3)}어치도 받아요`, s: '' });
    const th = pay * 0.25, sw = Math.min(1e6, card);
    if (card > th && sw > 0) acts.push({ k: 'card', x: { credit: card - sw, debit: sw }, h: '남은 12월은 체크카드로', p: '카드를 이미 총급여의 25% 넘게 써서 체크카드·현금영수증이 유리해요', s: `${chip(sw)} 원 바꾸면` });
    acts.forEach(a => { a.g = Math.max(0, t0 - taxOf(a.x)); });
    if (acts.find(a => a.k === 'home')) acts.find(a => a.k === 'home').s = (a => a.g >= 1e5 - home ? '내 부담 0원' : `내 부담 ${won(1e5 - home - a.g)}`)(acts.find(a => a.k === 'home'));
    const good = acts.filter(a => a.g > 0).sort((a, b) => b.g - a.g);
    const joint = list => Math.max(0, t0 - taxOf(Object.assign({}, ...list.map(a => a.x))));
    const all = joint(good), doneG = joint(good.filter(a => S.done[a.k]));
    return { pay, pension, card, good, all, doneG, nDone: good.filter(a => S.done[a.k]).length, tax0: t0, under: card <= th, th };
  }

  let sh, dim, editing = false;
  function draw() {
    const r = calc();
    const pills = editing
      ? `<div class="dc-ed"><label>연봉(총급여)<span><input id="dc-pay" inputmode="numeric" value="${r.pay.toLocaleString('ko-KR')}">원</span></label>
         <label>올해 연금저축·IRP에 넣은 돈<span><input id="dc-pen" inputmode="numeric" value="${r.pension.toLocaleString('ko-KR')}">원</span></label>
         <label>올해 카드 쓴 돈 (신용+체크)<span><input id="dc-card" inputmode="numeric" value="${r.card.toLocaleString('ko-KR')}">원</span></label>
         <button type="button" class="dc-ok" data-a="ok">다시 계산</button></div>`
      : `<button type="button" class="dc-in" data-a="edit"><span class="ed">연봉 <b>${man(r.pay)}</b> ✎</span><span>올해 연금저축 <b>${r.pension ? man(r.pension) : '0원'}</b></span><span>카드 쓴 돈 <b>약 ${man(r.card)}</b></span></button>`;
    const left = r.all - r.doneG, pct = r.all ? Math.round(r.doneG / r.all * 100) : 0;
    const tot = r.good.length
      ? `<div class="dc-tot"><small>셈이가 찾은 ${r.good.length}가지를 다 하면</small><div>최대 <em>+${won(r.all)}</em></div><div class="dc-bar"><i style="width:${pct}%"></i></div>
         <p>${r.nDone ? (left > 0 ? `${r.nDone}개 했어요 · 남은 ${r.good.length - r.nDone}개 하면 +${won(left)} 더` : '다 했어요! 올해 환급 준비 끝 🎉') : '했으면 「했어요」를 눌러 주세요'}</p>${r.good.reduce((a, x) => a + x.g, 0) > r.all + 10 ? `<p>낼 세금(${won(r.tax0)})까지만 돌려받을 수 있어서, 아래 금액을 그냥 더한 것보다 적어요.</p>` : ''}</div>`
      : `<div class="dc-tot"><small>지금 숫자로는</small><div style="font-size:20px">더 돌려받을 게 없어요</div><p>낼 세금(${won(r.tax0)})이 이미 0원에 가깝거나 공제 한도를 다 채웠어요.</p></div>`;
    const cards = r.good.map((a, i) => `<div class="dc-c${S.done[a.k] ? ' done' : ''}"><span class="dc-n">${S.done[a.k] ? '✓' : i + 1}</span><div><h3>${a.h}</h3><p>${a.p}</p></div><div class="dc-g">+${won(a.g)}${a.s ? `<small>${a.s}</small>` : ''}</div>
      <div class="dc-ch">${a.opts && a.opts.length > 1 ? a.opts.map(v => `<button type="button" data-irp="${v}" class="${v === (S.irp && a.opts.includes(S.irp) ? S.irp : a.opts.includes(3e6) ? 3e6 : a.opts[a.opts.length - 1]) ? 'on' : ''}">${chip(v)}</button>`).join('') : ''}<button type="button" class="ok" data-done="${a.k}">${S.done[a.k] ? '했어요 ✓' : '했어요'}</button></div></div>`).join('');
    const under = r.under ? `<p class="dc-tip">카드는 아직 총급여의 25%(${man(r.th)})를 안 넘었어요. 넘기 전까지는 신용·체크 공제가 같아서 혜택 좋은 카드를 쓰면 돼요.</p>` : '';
    sh.innerHTML = `<div class="dc-gr"></div>
      <div class="dc-top"><img src="/img/semi/clock.png" alt="" width="46" height="46"><div><span class="dc-d">${D()}</span><h2 id="dc-h">12월에 하면 환급이 늘어요</h2></div><button type="button" class="dc-x" data-a="close" aria-label="닫기">×</button></div>
      ${pills}${tot}${cards}${under}
      <a class="dc-l" href="/year-end-recover/"><span>지난 5년 놓친 공제도 있나요?</span><b>되찾기 ›</b></a>
      <div class="dc-btn"><button type="button" data-a="share">친구에게 보내기</button><button type="button" class="p" data-a="remind">${S.remind ? '12월 28일 알림 받는 중 ✓' : '12월 28일에 다시 알려 줘'}</button></div>
      <p class="dc-note">1인 가구·다른 공제 없음 가정, 지방소득세 포함. ${S.pay ? '' : '연봉을 안 넣어서 4,000만 원으로 계산했어요. '}내 숫자는 이 기기에만 저장해요. <a href="/year-end-tax/">자세히 계산하기 ›</a></p>`;
  }
  const num = id => +String((document.getElementById(id) || {}).value || '').replace(/[^0-9]/g, '');
  function open() {
    if (!sh) {
      dim = document.createElement('div'); dim.className = 'dc-dim';
      sh = document.createElement('div'); sh.className = 'dc-sh'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-labelledby', 'dc-h');
      dim.addEventListener('click', close);
      sh.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.a === 'close') close();
        else if (b.dataset.a === 'edit') { editing = true; draw(); const i = document.getElementById('dc-pay'); if (i) i.focus(); }
        else if (b.dataset.a === 'ok') { const p = num('dc-pay'); if (p > 0) S.pay = Math.min(p, 1e10); S.pension = Math.min(num('dc-pen'), 9e6); S.card = Math.min(num('dc-card'), 1e10); editing = false; save(); draw(); }
        else if (b.dataset.irp) { S.irp = +b.dataset.irp; save(); draw(); }
        else if (b.dataset.done) { S.done[b.dataset.done] = !S.done[b.dataset.done]; save(); draw(); }
        else if (b.dataset.a === 'remind') { S.remind = !S.remind; save(); draw(); if (S.remind && typeof toast === 'function') toast('12월 28일에 알림함(종)에 남은 할 일을 띄워 드릴게요'); }
        else if (b.dataset.a === 'share') {
          const url = 'https://doncalculator.com/?dec=1', text = '12월 31일 전에 하면 연말정산 환급이 늘어나는 것, 내 연봉으로 얼마인지 바로 보여 줘요';
          if (navigator.share) navigator.share({ title: '12월에 하면 환급이 늘어요', text, url }).catch(() => {});
          else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { if (typeof toast === 'function') toast('링크를 복사했어요'); });
        }
      });
      sh.addEventListener('input', e => { if (e.target.inputMode === 'numeric') { const v = e.target.value.replace(/[^0-9]/g, ''); e.target.value = v ? (+v).toLocaleString('ko-KR') : ''; } });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && sh && sh.isConnected) close(); });
    }
    editing = false; draw();
    document.body.append(dim, sh); document.documentElement.classList.add('dc-lock');
    void sh.offsetWidth; dim.classList.add('on'); sh.classList.add('on');
  }
  function close() { if (!sh) return; sh.classList.remove('on'); dim.classList.remove('on'); document.documentElement.classList.remove('dc-lock'); setTimeout(() => { sh.remove(); dim.remove(); }, 220); }
  bn.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(); });
  if (/[?&]dec=1\b/.test(location.search)) open();
  window.donsemDecCalc = (o) => { const keep = S; S = Object.assign({ done: {} }, o); const r = calc(); S = keep; return r; }; // 검증용
})();
