// 돈셈 가계부: 기록은 이 기기의 브라우저(localStorage)에만 저장해요. 서버로 보내지 않아요.
(() => {
  const KEY = 'donsem:budget';
  const CATS = {
    out: ['식비', '카페·간식', '교통', '자동차', '쇼핑', '미용', '생활', '주거·통신', '구독', '보험', '의료', '교육', '문화·여가', '여행', '반려동물', '경조사', '기타'],
    in: ['월급', '용돈', '부수입', '이자·배당', '예·적금', '지원금·환급', '중고판매', '기타'],
  };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const W = '일월화수목금토';

  // 분류별 예산: { 식비: 400000, ... } (지출 분류만, 0원은 빼요)
  const cleanCats = c => { const o = {}; if (c && typeof c === 'object') CATS.out.forEach(k => { const v = Math.round(Number(c[k])); if (v > 0) o[k] = v; }); return o; };
  const cleanPay = p => (p && p.day >= 1 && p.day <= 32 ? { day: Math.round(p.day), early: p.early !== false } : null);
  const cleanWeek = w => { const v = Math.round(Number(w)); return v > 0 ? Math.min(v, 1e9) : 0; }; // 일주일 생활비 (0이면 꺼짐)
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.entries)) return { entries: d.entries, budget: Number(d.budget) || 0, cats: cleanCats(d.cats), payday: cleanPay(d.payday), week: cleanWeek(d.week), pays: payList(d), payLast: typeof d.payLast === 'string' ? d.payLast : '' };
    } catch (e) { /* 저장된 게 없거나 망가진 경우 */ }
    return { entries: [], budget: 0, cats: {}, pays: [] };
  }
  function save() {
    try { if (window.donsemSubSync) window.donsemSubSync(data.entries); } catch (e) { /* 괜찮아요 */ } // 구독 기록은 고정지출과 맞춰요
    try { localStorage.setItem(KEY, JSON.stringify(data)); window.dispatchEvent(new Event('donsem:budget')); return true; }
    catch (e) { toast('이 브라우저에서는 저장할 수 없어요. 개인정보 보호 모드인지 확인해 주세요.'); return false; }
  }

  let data = load();
  const today = new Date();
  let month = iso(today).slice(0, 7); // 보고 있는 달 (YYYY-MM)
  let type = 'out', cat = CATS.out[0], editingBudget = false, editingCats = false, editingPay = false, editingWeek = false, editingPays = null;
  const bIco = (n, sz) => (window.donsemBrandIco && n ? window.donsemBrandIco(n, sz) : '');
  let dsPop = false, dsIn = false; // 휴대폰: 날짜를 누르면 그날 한 장이 아래에서 올라와요
  const phone = matchMedia('(max-width: 640px)');
  let view = 'cal', selDay = iso(today); // 내역을 달력으로 볼지 목록으로 볼지, 달력에서 고른 날
  try { const k = sessionStorage.getItem('donsem:selday'); if (k && /^\d{4}-\d{2}-\d{2}$/.test(k)) { selDay = k; month = k.slice(0, 7); } sessionStorage.removeItem('donsem:selday'); } catch (e) { /* 기본은 오늘 */ } // 달력에서 다른 날에 기록하고 돌아오면 그 날을 다시 보여 줘요
  // 달력/목록 고르기는 없앴어요: 늘 달력으로 보여요 (2026-11-11)

  // ── 기록하기 ──
  function drawCats() {
    $('b-cats').innerHTML = CATS[type].map(c => `<button type="button" class="${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${catIcon(c)}${esc(c)}</button>`).join('');
  }
  $('b-type').addEventListener('click', e => {
    const v = e.target.closest && e.target.closest('[data-v]') && e.target.closest('[data-v]').dataset.v;
    if (!v) return;
    type = v; cat = CATS[type][0];
    drawCats();
    $('b-save').textContent = type === 'out' ? '지출 기록하기' : '수입 기록하기';
  });
  $('b-cats').addEventListener('click', e => {
    const c = e.target.dataset && e.target.dataset.cat;
    if (!c) return;
    cat = c; drawCats();
  });
  $('b-date').value = iso(today);

  function addEntry() {
    const amt = num($('b-amt').value), date = $('b-date').value, err = $('b-err');
    if (!amt) { err.textContent = '금액을 넣어 주세요.'; $('b-amt').focus(); return; }
    if (amt > MAX_REC) { err.textContent = '1,000억 원보다 큰 금액은 넣을 수 없어요. 숫자를 다시 확인해 주세요.'; $('b-amt').focus(); return; }
    if (!date) { err.textContent = '날짜를 골라 주세요.'; return; }
    err.textContent = '';
    const before = budgetStreak(data.entries);
    data.entries.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, amt, cat, date, memo: $('b-memo').value.trim().slice(0, 40) });
    if (!save()) return;
    month = date.slice(0, 7); selDay = date; // 방금 기록한 날을 달력에서 보여 줘요
    $('b-amt').value = ''; $('b-memo').value = '';
    $('b-amt').dispatchEvent(new Event('input', { bubbles: true }));
    $('b-amt').focus();
    render();
    toast(streakCheer(before, data.entries) || `${cat} ${won(amt)}을 기록했어요.`);
    markDailyFull();
  }
  $('b-save').addEventListener('click', addEntry);
  ['b-amt', 'b-memo'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addEntry(); } }));
  $('b-amt').addEventListener('input', () => { $('b-err').textContent = ''; });

  // ── 달 넘기기 ──
  document.querySelectorAll('.month-nav [data-m]').forEach(b => b.addEventListener('click', () => {
    const [y, m] = month.split('-').map(Number);
    goMonth(iso(new Date(y, m - 1 + Number(b.dataset.m), 1)).slice(0, 7));
  }));
  function goMonth(ym, day) {
    dsPop = false; month = ym; selDay = day || (month === iso(today).slice(0, 7) ? iso(today) : null); editingBudget = false; editingWeek = false; editingPays = null; render();
  }

  // ── 그리기 ──
  function render() {
    const [y, m] = month.split('-').map(Number);
    $('b-month').textContent = `${y}년 ${m}월`;
    const list = data.entries.filter(e => e.date.startsWith(month));
    const sumIn = list.filter(e => e.type === 'in').reduce((s, e) => s + e.amt, 0);
    const sumOut = list.filter(e => e.type === 'out').reduce((s, e) => s + e.amt, 0), outAll = sumOut + fixedPaid(y, m); // 이미 지난 고정지출도 쓴 돈이에요
    setRoll($('b-in'), won(sumIn));
    setRoll($('b-out'), won(outAll));
    setRoll($('b-left'), (sumIn - outAll < 0 ? '-' : '') + won(Math.abs(sumIn - outAll)));
    $('b-left').classList.toggle('minus', sumIn - outAll < 0);
    drawBudget(outAll, y, m, list);
    drawWeek();
    drawPays(list, m);
    drawPayday();
    drawStreak();
    drawUpcoming();
    drawList(list); drawHits();
    const listAll = list.concat(lgFixed(y, m)); // 12-22 분석·결산도 가계부와 같은 금액으로 (이미 나간 고정지출까지)
    drawBreakdown(listAll, outAll);
    drawImp(list, outAll, y, m);
    drawCatBudget(list);
    drawTrend(y, m);
    drawWrap(listAll, y, m, outAll);
    drawRank();
    drawLedger();
    drawAnalAsset();
  }

  // ── 12-18 가계부 탭 (토스 소비 화면처럼): 월 · 연 보기, 초록 막대, 앱 아이콘 내역 ──
  let lgView = 'm', lgMore = false;
  const LG_COL = ['#3B3FEF', '#34B35A', '#FF9F0A', '#E5559E', '#8E8E93'];
  const lgYm = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  function lgFixed(y, m) { // 이 달에 이미 나간 고정지출 (기록처럼 보여요)
    const last = new Date(y, m, 0).getDate(), ym = lgYm(y, m), now = iso(today).slice(0, 7);
    const upTo = ym < now ? last : ym > now ? 0 : today.getDate(), fx = fixedByDay(y, m, last), r = [];
    for (let d = 1; d <= upTo; d++) (fx[d] || []).forEach(x => r.push({ id: '', date: `${ym}-${String(d).padStart(2, '0')}`, type: 'out', amt: Number(x.amt), cat: x.cat || '고정지출', memo: x.name, fx: true }));
    return r;
  }
  const lgOuts = (y, m) => data.entries.filter(e => e.type === 'out' && e.date.startsWith(lgYm(y, m))).concat(lgFixed(y, m));
  // 지난 석 달 한 달 평균 지출 (기록이 있는 달만, 월세 같은 고정지출도 넣어요): 비상금이 몇 달 치인지 셀 때 써요
  const spent3 = () => { const v = [1, 2, 3].map(k => new Date(today.getFullYear(), today.getMonth() - k, 1)).filter(d => lgHas(iso(d).slice(0, 7))).map(d => lgSum(lgOuts(d.getFullYear(), d.getMonth() + 1))); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const lgHas = ym => data.entries.some(e => e.type === 'out' && e.date.startsWith(ym)); // 그 달에 직접 적은 지출이 있나
  const lgSum = l => l.reduce((t, e) => t + (Number(e.amt) || 0), 0);
  const lgShort = v => v >= 1e8 ? `${Math.round(v / 1e7) / 10}억` : v >= 1e4 ? `${Math.round(v / 1e4)}만` : v > 0 ? `${Math.round(v / 1e3) || 1}천` : '0';
  const lgDiff = v => (v >= 1e4 ? `${Math.round(v / 1e4).toLocaleString('ko-KR')}만원` : won(v));
  const lgName = e => { const n = clean(e.memo); return bIco(n, 40) ? n : (n || e.cat); };
  const lgAva = e => { const n = clean(e.memo), b = bIco(n, 40); return `<span class="lg-ava${b ? ' br' : ''}">${b || catIcon(e.cat, 24) || '💸'}</span>`; };
  function lgBars(vals, labels, on, keys) {
    const mx = Math.max(...vals, 1), many = vals.length > 6;
    return `<div class="lg-ch${many ? ' many' : ''}">${vals.map((v, i) => `<button type="button" class="lg-b${i === on ? ' on' : ''}" data-lgm="${keys[i]}" aria-label="${labels[i]} ${won(v)}"><div class="lg-bw">${many ? '' : `<span>${lgShort(v)}</span>`}<i style="height:${v ? Math.max(3, Math.round(v / mx * (many ? 100 : 86))) : 1}%"></i></div><em>${labels[i]}</em></button>`).join('')}</div>`;
  }
  function drawLedger() {
    const box = $('lg-main'); if (!box) return;
    const [y, m] = month.split('-').map(Number), yr = lgView === 'y';
    $('lg-seg').querySelectorAll('button').forEach(b => b.classList.toggle('on', (b.dataset.lv === 'y') === yr));
    $('b-month').textContent = yr ? `${y}년 소비` : `${y !== today.getFullYear() ? `${y}년 ` : ''}${m}월 소비`;
    if (!yr) {
      const cur = lgOuts(y, m), tot = lgSum(cur), pd = new Date(y, m - 2, 1), prev = lgSum(lgOuts(pd.getFullYear(), pd.getMonth() + 1)), d = tot - prev;
      const sub = !prev ? '지난달 기록이 없어요' : d === 0 ? '지난달과 똑같이 썼어요' : `지난달보다 <em class="${d < 0 ? 'down' : 'up'}">${lgDiff(Math.abs(d))} ${d < 0 ? '덜' : '더'}</em> 썼어요`;
      const ks = [], vs = [], ls = [];
      for (let i = 5; i >= 0; i--) { const t = new Date(y, m - 1 - i, 1); ks.push(lgYm(t.getFullYear(), t.getMonth() + 1)); vs.push(lgSum(lgOuts(t.getFullYear(), t.getMonth() + 1))); ls.push(`${t.getMonth() + 1}월`); }
      box.innerHTML = `<p class="lg-big">${won(tot)} 썼어요</p><p class="lg-sub">${sub}</p>${lgBars(vs, ls, 5, ks)}`;
      const days = {}; cur.forEach(e => (days[e.date] = days[e.date] || []).push(e));
      const keys = Object.keys(days).sort().reverse(), td = iso(today), yd = iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));
      const show = lgMore ? keys : keys.slice(0, 5);
      $('lg-list').innerHTML = keys.length ? show.map(k => { const dt = new Date(k + 'T00:00:00'); return `<h3 class="lg-h">${k === td ? '오늘 ' : k === yd ? '어제 ' : ''}${dt.getMonth() + 1}월 ${dt.getDate()}일</h3>` +
        days[k].slice().reverse().map(e => `<button type="button" class="lg-r"${e.id ? ` data-lgrec="${esc(e.id)}"` : ' data-lgfx'}>${lgAva(e)}<span class="lg-n"><b>${esc(lgName(e))}</b><small>${esc(e.fx ? '고정지출' : e.cat)}</small></span><b class="lg-a">${won(e.amt)}</b></button>`).join(''); }).join('') +
        (keys.length > 5 && !lgMore ? `<button type="button" class="lg-more" data-lgmore>${m}월 내역 모두 보기</button>` : '')
        : '<p class="lg-empty">이 달에는 쓴 돈 기록이 없어요.</p>';
    } else {
      const ks = [], vs = [], ls = [], all = [];
      for (let k = 1; k <= 12; k++) { const l = lgOuts(y, k); all.push(...l); ks.push(lgYm(y, k)); vs.push(lgSum(l)); ls.push([1, 3, 6, 9, 12].includes(k) ? `${k}월` : ''); }
      const tot = lgSum(all), now = today.getFullYear(), n = y < now ? 12 : y > now ? 0 : today.getMonth() + 1;
      let prev = 0; for (let k = 1; k <= 12; k++) prev += lgSum(lgOuts(y - 1, k));
      const d = tot - prev, bits = [];
      if (n) bits.push(`한 달에 평균 <b>${lgDiff(Math.round(tot / n))}</b>`);
      if (prev) bits.push(d === 0 ? '작년과 똑같이 썼어요' : `작년보다 <em class="${d < 0 ? 'down' : 'up'}">${lgDiff(Math.abs(d))} ${d < 0 ? '덜' : '더'}</em> 썼어요`);
      box.innerHTML = `<p class="lg-big">${won(tot)} 썼어요</p><p class="lg-sub">${bits.join(' · ') || '올해 기록이 아직 없어요'}</p>${lgBars(vs, ls, m - 1, ks)}`;
      const cat = {}, app = {};
      all.forEach(e => { cat[e.cat] = (cat[e.cat] || 0) + e.amt; const nm = clean(e.memo); if (nm && bIco(nm, 40)) { const a = app[nm] = app[nm] || { e, s: 0, c: 0 }; a.s += e.amt; a.c++; } });
      const cs = Object.entries(cat).sort((a, b) => b[1] - a[1]).slice(0, 5), top = cs.length ? cs[0][1] : 1;
      const as = Object.entries(app).sort((a, b) => b[1].s - a[1].s).slice(0, 5);
      $('lg-list').innerHTML = !all.length ? `<p class="lg-empty">${y}년에는 쓴 돈 기록이 없어요.</p>` :
        `<h3 class="lg-h">가장 많이 쓴 곳</h3>${cs.map(([c, v], i) => `<div class="lg-ct"><span>${esc(c)}</span><i><b style="width:${Math.max(3, Math.round(v / top * 100))}%;background:${LG_COL[i]}"></b></i><strong>${won(v)}</strong></div>`).join('')}` +
        (as.length ? `<h3 class="lg-h">가장 많이 쓴 앱</h3>${as.map(([nm, a]) => `<div class="lg-r">${lgAva(a.e)}<span class="lg-n"><b>${esc(nm)}</b><small>${a.c}번</small></span><b class="lg-a">${won(a.s)}</b></div>`).join('')}` : '');
    }
  }
  (() => {
    const sec = $('budget'); if (!sec || !$('lg-main')) return;
    sec.addEventListener('click', e => {
      const nav = e.target.closest('.month-nav [data-m]');
      if (nav && lgView === 'y') { e.stopImmediatePropagation(); const [y, m] = month.split('-').map(Number); goMonth(lgYm(y + Number(nav.dataset.m), m)); return; }
      const sg = e.target.closest('[data-lv]'); if (sg) { lgView = sg.dataset.lv; lgMore = false; drawLedger(); return; }
      const b = e.target.closest('[data-lgm]'); if (b) { if (lgView === 'y') lgView = 'm'; lgMore = false; goMonth(b.dataset.lgm); return; }
      if (e.target.closest('[data-lgmore]')) { lgMore = true; drawLedger(); return; }
      const r = e.target.closest('[data-lgrec]'); if (r) { openRecEd(r.dataset.lgrec); return; }
      if (e.target.closest('[data-lgfx]')) { location.hash = '#fixed'; return; }
      if (e.target.closest('#lg-add')) { const f = document.querySelector('.fab-add'); if (f) f.click(); }
    }, true);
  })();

  // ── 12-18 분석 탭 맨 위: 토스 자산 분석처럼 (순자산 6달 막대 · 포트폴리오 비율 · 또래 비교 · 변동 요인 · 건강 점수) ──
  let anAge = (() => { try { return localStorage.getItem('donsem:age-grp') || ''; } catch (e) { return ''; } })();
  function drawAnalAsset() {
    const el = $('an-asset'); if (!el) return;
    let a = null; try { a = JSON.parse(localStorage.getItem('donsem:assets')); } catch (e) { a = null; }
    const items = a && Array.isArray(a.items) ? a.items : [];
    if (!items.length) { el.innerHTML = `<p class="lab">이번 달 순자산</p><div class="an-card an-empty"><b>자산을 적으면 분석해 드려요</b><p>통장·투자·대출 금액을 자산 탭에 적으면 순자산 흐름과 비율, 또래 비교를 보여 드려요.</p><a href="#assets" class="an-go">자산 적으러 가기 ›</a></div>`; return; }
    const sum = f => items.filter(f).reduce((s, x) => s + (Number(x.amt) || 0), 0), A = x => x.kind !== 'debt';
    const as = sum(A), de = sum(x => x.kind === 'debt'), net = as - de;
    const cash = sum(x => A(x) && ['현금·입출금', '예금·적금'].includes(x.cat)), inv = sum(x => A(x) && ['주식·펀드', '연금'].includes(x.cat)), real = sum(x => A(x) && ['보증금·부동산', '자동차'].includes(x.cat)), etc = as - cash - inv - real;
    const h = a.history && typeof a.history === 'object' ? { ...a.history } : {}, nowK = iso(today).slice(0, 7);
    h[nowK] = { a: as, d: de };
    const ks = Object.keys(h).sort(), netAt = k => { const p = ks.filter(x => x <= k).pop(); return p ? (h[p].a || 0) - (h[p].d || 0) : null; };
    const slots = []; for (let i = 5; i >= 0; i--) { const t = new Date(today.getFullYear(), today.getMonth() - i, 1), k = iso(t).slice(0, 7); slots.push({ k, m: t.getMonth() + 1, v: netAt(k) }); }
    const first = slots.find(x => x.v !== null), grow = first && first.k !== nowK ? net - first.v : null;
    const mx = Math.max(1, ...slots.map(x => Math.abs(x.v || 0)));
    const sh = v => v === null ? '' : (v < 0 ? '-' : '') + (Math.abs(v) >= 1e8 ? `${(Math.abs(v) / 1e8).toFixed(1).replace(/\.0$/, '')}억` : `${Math.round(Math.abs(v) / 1e4).toLocaleString('ko-KR')}만`);
    const bars = `<div class="an-nb">${slots.map((x, i) => `<div class="${i === 5 ? 'on' : ''}"><small>${sh(x.v)}</small><i style="height:${x.v ? Math.max(3, Math.round(Math.abs(x.v) / mx * 82)) : 1}%"></i><span>${x.m}월</span></div>`).join('')}</div>`;
    const segs = [['투자', inv, '#1FB57A'], ['부동산', real, '#4E8EF0'], ['예적금', cash, '#F5C342'], ['기타', etc, '#C9B3E6'], ['대출', de, '#F07A7A']].filter(x => x[1] > 0);
    const pct = v => as ? Math.round(v / as * 100) : 0;
    const port = as ? `<div class="an-card"><b class="an-t">자산 포트폴리오 비율</b><div class="an-bar">${segs.map(x => `<i style="flex:${x[1]};background:${x[2]}"></i>`).join('')}</div><div class="an-lgd">${segs.map(x => `<div><span><i style="background:${x[2]}"></i>${x[0]}</span><b>${x[0] === '대출' ? '-' : ''}${pct(x[1])}%</b></div>`).join('')}</div></div>` : '';
    // 또래 비교: 순위는 전체 가구 기준 (나이별 순위 통계는 없어서 나이별 평균과 견줘요)
    const top = typeof assetTop === 'function' ? assetTop(Math.max(0, net)) : null, AG = typeof NET_AGE === 'object' ? NET_AGE : null, ag = AG && AG[anAge];
    const avgDiff = ag ? net - ag[1] * 1e4 : 0;
    const peer = top === null ? '' : `<a class="an-card an-peer" href="/asset-rank/"><span class="an-e">${top <= 30 ? '🎉' : '📊'}</span><p>우리나라 가구 중 상위 <em>${typeof topText === 'function' ? topText(top) : Math.round(top) + '%'}</em> 자산이에요<small>${ag ? `${ag[0]} 가구 평균보다 ${typeof korean === 'function' && Math.abs(avgDiff) >= 1e4 ? korean(Math.abs(avgDiff)) : won(Math.abs(avgDiff))} ${avgDiff >= 0 ? '많아요' : '적어요'}` : '아래에서 나이를 고르면 또래 평균과 견줘 드려요'}</small></p><i>›</i></a>
      ${AG ? `<div class="an-age" role="group" aria-label="내 나이">${Object.entries(AG).map(([k, v]) => `<button type="button" data-anage="${k}"${k === anAge ? ' class="on"' : ''}>${v[0]}</button>`).join('')}</div>` : ''}`;
    const big = [['현금성 자산', cash], ['투자 자산', inv], ['기타', real + etc]], mxi = big.reduce((m, x, i) => (x[1] > big[m][1] ? i : m), 0);
    const comp = as ? `<div class="an-card"><b class="an-t">자산 구성 분석</b><div class="an-chips">${big.map((x, i) => `<span${i === mxi ? ' class="on"' : ''}>${x[0]} ${pct(x[1])}%</span>`).join('')}</div></div>` : '';
    // 이번 달 변동 요인
    const prevK = Object.keys(a.history || {}).filter(k => k < nowK).sort().pop(), p = prevK && a.history[prevK];
    const [y, m] = nowK.split('-').map(Number), mon = data.entries.filter(e => e.date.startsWith(nowK));
    const left = mon.filter(e => e.type === 'in').reduce((s, e) => s + e.amt, 0) - mon.filter(e => e.type === 'out').reduce((s, e) => s + e.amt, 0) - fixedPaid(y, m);
    const row = (t, v, good) => `<div class="an-fr"><span>${t}</span><b class="${v > 0 && good ? 'up' : ''}">${v > 0 ? '+' : v < 0 ? '-' : ''}${won(Math.abs(v))}${v > 0 && good ? ' ↑' : ''}</b></div>`;
    const fac = `<div class="an-card"><b class="an-t">이번 달 자산 변동 요인</b>${p ? row(`자산 변화 (${Number(prevK.slice(5))}월보다)`, as - (p.a || 0), true) + row('부채 변화', -(de - (p.d || 0)), true).replace('부채 변화</span>', '부채 줄어든 금액</span>') : '<p class="an-note">다음 달에 잔액을 고치면 지난달과 비교해 드려요.</p>'}${mon.length ? row('가계부 남은 돈 (수입 − 지출)', left, true) : ''}</div>`;
    // 자산 건강 점수 (비상금 40 · 부채 비율 30 · 투자 비율 30)
    const spent = spent3(), em = spent ? cash / spent : null;
    const dr = as ? de / as : 1, ir = as ? inv / as : 0;
    const sc = Math.round((em === null ? 20 : 40 * Math.min(em / 6, 1)) + 30 * (1 - Math.min(dr / 0.6, 1)) + 30 * Math.min(ir / 0.3, 1));
    const health = `<div class="an-card an-score"><div class="an-ring" style="--p:${sc}"></div><div><b>자산 건강 점수 ${sc}점 · ${sc >= 80 ? '좋아요' : sc >= 60 ? '괜찮아요' : '점검이 필요해요'}</b><small>${em === null ? '비상금 계산 전' : `비상금 ${em >= 24 ? '24개월+' : em.toFixed(1) + '개월'}`} · 부채 비율 ${Math.round(dr * 100)}% · 투자 ${Math.round(ir * 100)}%</small></div></div>`;
    el.innerHTML = `<p class="lab">이번 달 순자산</p><p class="an-big">${net < 0 ? '-' : ''}${won(Math.abs(net))}</p>${grow ? `<p class="an-sub">지난 ${6 - slots.indexOf(first)}개월간 <em class="${grow > 0 ? '' : 'dn'}">${grow > 0 ? '+' : '-'}${won(Math.abs(grow))}</em> ${grow > 0 ? '늘었어요' : '줄었어요'}</p>` : '<p class="an-sub">매달 자산 잔액을 고치면 흐름이 쌓여요</p>'}${bars}${port}${peer}${comp}${fac}${health}`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-anage]'); if (!b) return; anAge = b.dataset.anage === anAge ? '' : b.dataset.anage; try { localStorage.setItem('donsem:age-grp', anAge); } catch (err) { /* 괜찮아요 */ } drawAnalAsset(); });
  window.addEventListener('donsem:data', () => drawAnalAsset());
  // 내 자산 흐름 (뱅크샐러드 위젯처럼): 순자산 추이 · 자산 순위 · 투자 비율 · 비상금
  function drawRank() {
    const el = $('a-flow');
    let a = null;
    try { a = JSON.parse(localStorage.getItem('donsem:assets')); } catch (e) { a = null; }
    if (!el) return;
    if (!a || !Array.isArray(a.items) || !a.items.length) { el.innerHTML = ''; return; }
    const sum = f => a.items.filter(f).reduce((s, x) => s + (Number(x.amt) || 0), 0);
    const as = sum(x => x.kind !== 'debt'), de = sum(x => x.kind === 'debt'), net = as - de;
    // ① 순자산 추이 (뱅크샐러드처럼): 이번 달까지 12달 칸을 늘 보여 주고, 월별 막대(자산·부채) + 순자산 꺾은선
    //    잔액을 안 고친 달은 바로 전 기록이 그대로라고 보고 이어 그려요. 첫 기록 전 달은 비워 둬요
    const h = a.history && typeof a.history === 'object' ? a.history : {};
    const nowK = iso(today).slice(0, 7);
    if (!h[nowK]) h[nowK] = { a: as, d: de };
    const slots = []; let last = null;
    const first = Object.keys(h).sort()[0];
    const back = []; for (let i = 11; i >= 0; i--) back.push(iso(new Date(today.getFullYear(), today.getMonth() - i, 1)).slice(0, 7));
    Object.keys(h).sort().filter(k => k < back[0]).forEach(k => { last = h[k]; });
    back.forEach(k => { if (h[k]) last = h[k]; slots.push({ k, v: k >= first && last ? last : null }); });
    let chart = '<p class="fw-empty">한 달에 한 번 금액을 고치면 막대가 쌓여요</p>';
    if (slots.some(x => x.v)) {
      const top = Math.max(1, ...slots.filter(x => x.v).map(x => Math.max(x.v.a || 0, x.v.d || 0))), W = 320, H = 150, n = slots.length, bw = W / n;
      const y = v => H - 18 - Math.max(0, v) / top * (H - 34);
      const bars = slots.map((x, i) => x.v ? `<rect x="${(i * bw + bw * 0.2).toFixed(1)}" y="${y(x.v.a || 0).toFixed(1)}" width="${(bw * 0.6).toFixed(1)}" height="${(H - 18 - y(x.v.a || 0)).toFixed(1)}" rx="3" class="fw-a"/>${x.v.d ? `<rect x="${(i * bw + bw * 0.2).toFixed(1)}" y="${y(x.v.d).toFixed(1)}" width="${(bw * 0.6).toFixed(1)}" height="${(H - 18 - y(x.v.d)).toFixed(1)}" rx="3" class="fw-d"/>` : ''}` : `<rect x="${(i * bw + bw * 0.2).toFixed(1)}" y="${H - 21}" width="${(bw * 0.6).toFixed(1)}" height="3" rx="1.5" class="fw-none"/>`).join('');
      const pts = slots.map((x, i) => x.v ? [(i * bw + bw / 2).toFixed(1), y((x.v.a || 0) - (x.v.d || 0)).toFixed(1)] : null).filter(Boolean);
      const labels = slots.map((x, i) => { const mo = Number(x.k.slice(5)), cur = i === n - 1; return (cur || mo % 3 === 0) ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 3}"${cur ? ' class="fw-now"' : ''}>${mo}월</text>` : ''; }).join('');
      chart = `<svg class="fw-chart" viewBox="0 0 ${W} ${H}" aria-hidden="true">${bars}${pts.length > 1 ? `<polyline points="${pts.map(p => p.join(',')).join(' ')}" class="fw-line"/>` : ''}${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" class="fw-dot"/>`).join('')}${labels}</svg>
        <div class="fw-key"><span class="a">자산</span><span class="d">부채</span><span class="n">순자산</span></div>`;
    }
    // ② 순위
    const t = typeof assetTop === 'function' ? assetTop(Math.max(0, net)) : null, yPos = t === null ? 50 : Math.max(8, Math.min(92, t));
    // ③ 투자 자산 비율 (주식·펀드)
    const inv = sum(x => x.kind !== 'debt' && x.cat === '주식·펀드'), ir = as ? inv / as : 0;
    // ④ 비상금: 현금·예금이 최근 석 달 평균 지출의 몇 달 치인지
    const cash = sum(x => x.kind !== 'debt' && (x.cat === '현금·입출금' || x.cat === '예금·적금'));

    const spent = spent3();
    const months = spent ? cash / spent : null;
    const donut = (r, cls) => `<svg class="fw-donut" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="15.9" class="fw-ring"/>${r > 0.005 ? `<circle cx="21" cy="21" r="15.9" class="${cls}" stroke-dasharray="${(r * 100).toFixed(1)} ${(100 - r * 100).toFixed(1)}" stroke-dashoffset="25"/>` : ''}</svg>`;
    el.innerHTML = `<p class="fw-title">내 자산 흐름</p><div class="fw-grid">
      <div class="fw fw-wide"><span>순자산 추이</span>${chart}</div>
      <a class="fw" href="/asset-rank/"><span>내 자산 순위 ›</span><svg class="fw-pyr" viewBox="0 0 100 60" aria-hidden="true"><polygon points="50,2 98,58 2,58" class="ar-tri"/><polygon points="50,2 ${(50 + 48 * yPos / 100).toFixed(1)},${(2 + 56 * yPos / 100).toFixed(1)} ${(50 - 48 * yPos / 100).toFixed(1)},${(2 + 56 * yPos / 100).toFixed(1)}" class="ar-top"/><line x1="0" x2="100" y1="${(2 + 56 * yPos / 100).toFixed(1)}" y2="${(2 + 56 * yPos / 100).toFixed(1)}" class="ar-line"/></svg><b>${t === null ? '-' : `상위 ${topText(t)}`}</b><small>우리나라 가구 중</small></a>
      <div class="fw"><span>투자 자산 비율</span>${donut(ir, 'fw-inv')}<b>${(ir * 100).toFixed(1)}%</b><small>주식·펀드 ÷ 전체 자산</small></div>
      <div class="fw"><span>비상금</span><b class="fw-big">${months === null ? '-' : `${months >= 24 ? '24+' : months.toFixed(1)}개월`}</b><small>${months === null ? '가계부에 지출을 적으면 계산해요' : `현금·예금으로 버틸 수 있는 기간 (보통 3~6개월 권장)`}</small></div>
      <div class="fw"><span>부채 비율</span>${donut(as ? Math.min(1, de / as) : 0, 'fw-debt')}<b>${as ? (de / as * 100).toFixed(1) : 0}%</b><small>부채 ÷ 자산</small></div>
    </div>`;
  }


  // ── 월말 돈 결산 카드 (스포티파이 연말 결산처럼) ──
  const NICK = { '식비': '맛집 탐험가 🍚', '카페·간식': '카페 단골손님 ☕', '교통': '프로 이동러 🚌', '쇼핑': '쇼핑 요정 🛍️', '생활': '살림 고수 🧺', '주거·통신': '집이 최고 🏠', '구독': '구독 부자 📺',
    '의료': '건강 지킴이 💊', '문화·여가': '문화생활 러버 🍿', '경조사': '의리파 💌', '자동차': '드라이버 🚗', '미용': '꾸미기 장인 ✂️', '보험': '든든 대비파 🛡️', '교육': '배움 투자자 📚', '여행': '여행 중독자 ✈️', '반려동물': '집사 🐶', '기타': '자유로운 영혼 📦' };
  let wrapCache = null, wrapBtn = null;
  function wrapData(list, y, m, sumOut) {
    const outs = list.filter(e => e.type === 'out'), by = {}, cnt = {}, days = {};
    const free = outs.filter(e => !e.fx && !String(e.id).startsWith('fx-')); // 월세·구독 같은 고정지출은 빼고 '내가 고른 지출'로 별명을 정해요
    (free.length ? free : outs).forEach(e => { by[e.cat] = (by[e.cat] || 0) + e.amt; cnt[e.cat] = (cnt[e.cat] || 0) + 1; days[e.date] = (days[e.date] || 0) + e.amt; });
    const [topCat, topAmt] = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    const [bigDay, bigAmt] = Object.entries(days).sort((a, b) => b[1] - a[1])[0];
    const prevKey = iso(new Date(y, m - 2, 1)).slice(0, 7);
    const isNow = month === iso(today).slice(0, 7), daysIn = isNow ? today.getDate() : new Date(y, m, 0).getDate();
    // 진행 중인 달은 지난달의 같은 기간(1일~오늘 날짜)과 비교해요
    const pd = new Date(y, m - 2, 1), prev = lgHas(prevKey) ? lgSum(lgOuts(pd.getFullYear(), pd.getMonth() + 1).filter(e => !isNow || Number(e.date.slice(8)) <= daysIn)) : 0;
    let ns = 0;
    try {
      const st = JSON.parse(localStorage.getItem('donsem:nospend'));
      if (st && Array.isArray(st.days)) ns = st.days.filter(d => d.startsWith(month) && !data.entries.some(e => e.type === 'out' && e.date === d && !String(e.id).startsWith('fx-'))).length;
    } catch (e) { ns = 0; }
    return { topCat, topAmt, topCnt: cnt[topCat], bigDay, bigAmt, prev, isNow, daysIn, ns, avg: Math.round(sumOut / daysIn), sumOut, count: outs.length, nick: NICK[topCat] || '알뜰한 사람 🙂' };
  }
  function drawWrap(list, y, m, sumOut) {
    const box = $('b-wrap');
    if (!box) return;
    $('b-wrap-title').innerHTML = `${m}월 <em>돈 결산</em>`;
    wrapCache = null; clearTimeout(drawWrap.t); // 12-22 달을 빨리 넘기면 빈 달로 카드를 그리다 멈추던 것
    if (!sumOut) { box.innerHTML = '<p class="empty">지출을 기록하면 이번 달 결산 카드가 만들어져요.</p>'; if (wrapBtn) wrapBtn.hidden = true; return; }
    const w = wrapData(list, y, m, sumOut), [, bm, bd] = w.bigDay.split('-').map(Number);
    const change = w.prev ? Math.round((sumOut - w.prev) / w.prev * 100) : null;
    box.innerHTML = `<div class="wrap-card">
      <span class="wrap-cap">${y}년 ${m}월${w.isNow ? ` · 1일~${today.getDate()}일 (진행 중)` : ''}</span>
      <p class="wrap-nick">이번 달 나는<br><b>${esc(w.nick)}</b></p>
      <div class="wrap-total"><span>총 지출</span><b>${won(sumOut)}</b>${change === null ? '' : `<em class="${change > 0 ? 'up' : 'down'}">${w.isNow ? '지난달 같은 기간' : '지난달'}보다 ${change > 0 ? '▲' : '▼'} ${Math.abs(change)}%</em>`}</div>
      <div class="wrap-grid">
        <div><span>가장 많이 쓴 곳${list.some(e => e.fx || String(e.id).startsWith('fx-')) ? ' (고정지출 빼고)' : ''}</span><b>${catIcon(w.topCat, 22)}${esc(w.topCat)}</b><small>${won(w.topAmt)} · ${w.topCnt}번</small></div>
        <div><span>가장 많이 쓴 날</span><b>${bm}월 ${bd}일</b><small>${won(w.bigAmt)}</small></div>
        <div><span>하루 평균</span><b>${won(w.avg)}</b><small>지출 ${w.count}건</small></div>
        <div><span>무지출</span><b>${w.ns}일</b><small><a href="/no-spend/">챌린지 하러 가기 ›</a></small></div>
      </div>
    </div>`;
    if (!wrapBtn) {
      wrapBtn = storyButton('결산 카드 인스타 스토리에 올리기', () => wrapCache || (wrapCache = makeWrap()), '돈셈_월말결산.png', `${location.origin}/budget/`);
      wrapBtn.classList.add('wrap-story');
      box.after(wrapBtn);
    }
    wrapBtn.hidden = false;
    clearTimeout(drawWrap.t); drawWrap.t = setTimeout(() => { wrapCache = makeWrap(); }, 700); // 누르자마자 공유 창이 뜨게 미리 그려 둬요
  }
  function makeWrap() {
    const [y, m] = month.split('-').map(Number), list = data.entries.filter(e => e.date.startsWith(month)).concat(lgFixed(y, m));
    const sumOut = list.filter(e => e.type === 'out').reduce((a, e) => a + e.amt, 0), w = wrapData(list, y, m, sumOut);
    const icon = typeof CAT_ICONS !== 'undefined' && CAT_ICONS[w.topCat] ? catSrc(w.topCat) : '/icons/wrap.webp';
    return storyCard({ kicker: `돈셈 · ${m}월 돈 결산`, title: '이번 달 나는', img: icon, color: '#7d7aff',
      big: w.nick, sub: `총 지출 ${korean(sumOut) || won(sumOut)}${w.prev ? ` · ${w.isNow ? '지난달 같은 기간' : '지난달'}보다 ${sumOut > w.prev ? '▲' : '▼'} ${Math.abs(Math.round((sumOut - w.prev) / w.prev * 100))}%` : ''}`,
      draw: (c, top, { text, round, W }) => { // 많이 쓴 곳 TOP 3 막대 (고정지출 빼고)
        const by = {};
        list.filter(e => e.type === 'out' && !e.fx && !String(e.id).startsWith('fx-')).forEach(e => { by[e.cat] = (by[e.cat] || 0) + e.amt; });
        const r = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3);
        if (!r.length) return 0;
        round(90, top, W - 180, 80 + r.length * 110, 36, 'rgba(255,255,255,.85)');
        text('많이 쓴 곳 TOP 3', 140, top + 64, 34, 700, '#1d1d1f', 'left');
        r.forEach(([cat, amt], i) => {
          const yy = top + 120 + i * 110;
          text(`${i + 1}  ${cat}`, 140, yy + 12, 38, 600, '#1d1d1f', 'left');
          text(korean(amt) || won(amt), W - 140, yy + 12, 34, 600, '#6e6e73', 'right');
          round(140, yy + 34, (W - 280) * amt / r[0][1], 16, 8, '#7d7aff');
        });
        return 80 + r.length * 110;
      },
      boxes: [[`1위 ${w.topCat}`, `${w.topCnt}번`], ['무지출', `${w.ns}일`], ['하루 평균', korean(w.avg) || won(w.avg)]],
      foot: '너의 이번 달 결산은? 👀', link: `${location.origin}/budget/` });
  }

  // ── 연속 기록 ──
  function drawStreak() {
    const st = budgetStreak(data.entries), box = $('b-streak'), rs = restoreInfo(data.entries);
    let head, sub;
    if (st.current) {
      head = `<span class="streak-fire">🔥</span><b>${st.current}일 연속 기록 중</b>`;
      sub = !st.recordedToday ? `오늘 기록하면 ${st.current + 1}일째예요. 놓치지 마세요!`
        : st.next ? `'${st.next[2]}' 배지까지 ${st.next[0] - st.current}일 남았어요` : '모든 배지를 모았어요. 대단해요!';
    } else {
      head = `<span class="streak-fire">🌱</span><b>${data.entries.length ? '연속 기록을 다시 시작해요' : '오늘 첫 기록을 남겨 보세요'}</b>`;
      sub = '매일 한 번만 기록해도 3일이면 첫 배지를 받아요';
    }
    // 어제 하루만 비었고 복구권이 있으면, 끊기지 않게 채울 수 있어요
    const fix = rs.gap && rs.tickets ? `<button type="button" class="restore-btn" data-restore="${rs.gap}">🎟️ 복구권으로 어제 채우기 <small>${rs.tickets}장 있어요</small></button>`
      : rs.gap ? '<p class="restore-note">어제 하루 빠졌어요. 괜찮아요, 오늘부터 다시 하면 돼요. (기록한 날 7일마다 복구권 1장)</p>' : '';
    box.innerHTML = `<div class="streak-head">${head}<span class="streak-best">${rs.tickets ? `🎟️ ${rs.tickets} · ` : ''}${st.best ? `최고 ${st.best}일` : ''}</span></div><p class="streak-sub">${sub}</p>${fix}
      <div class="badges">${STREAK_BADGES.map(([n, icon, name]) => `<span class="badge-item${st.best >= n ? ' on' : ''}" title="${n}일 연속 기록"><i>${icon}</i><small>${name}</small></span>`).join('')}</div>`;
  }

  function drawBudget(used, y, m, list) {
    const box = $('b-budget');
    if (editingBudget) {
      box.innerHTML = `<label for="b-budget-in">한 달 예산</label>
        <div class="field"><input id="b-budget-in" inputmode="numeric" value="${data.budget ? data.budget.toLocaleString('ko-KR') : ''}" placeholder="1,500,000"><span>원</span></div>
        <div class="row-btns"><button type="button" class="btn fill" id="b-budget-ok">저장</button><button type="button" class="btn line" id="b-budget-cancel">취소</button></div>`;
      const inp = $('b-budget-in');
      inp.addEventListener('input', () => { const d = inp.value.replace(/[^0-9]/g, ''); inp.value = d ? Number(d).toLocaleString('ko-KR') : ''; });
      inp.focus();
      $('b-budget-ok').addEventListener('click', () => { data.budget = Math.min(num(inp.value), MAX_REC); editingBudget = false; save(); render(); });
      $('b-budget-cancel').addEventListener('click', () => { editingBudget = false; render(); });
      return;
    }
    if (!data.budget) {
      box.innerHTML = '<button type="button" class="btn line wide" id="b-budget-edit">이번 달 예산 정하기</button>';
    } else {
      const ratio = used / data.budget, left = data.budget - used;
      const isNow = month === iso(today).slice(0, 7);
      const daysLeft = new Date(y, m, 0).getDate() - today.getDate() + 1;
      let tip;
      if (left < 0) tip = `<p class="budget-tip">예산을 ${won(-left)} 넘었어요.</p>`;
      else if (isNow) {
        // ① 오늘 쓸 수 있는 돈: 오늘 이미 쓴 돈은 빼고, 남은 예산을 오늘 포함 남은 날로 나눠요
        const todayKey = iso(today), spentToday = list.filter(e => e.type === 'out' && e.date === todayKey).reduce((a, e) => a + e.amt, 0);
        const perDay = Math.floor((left + spentToday) / daysLeft), canToday = Math.max(0, perDay - spentToday);
        tip = `<div class="budget-today"><div><span>오늘 쓸 수 있는 돈</span><b>${won(canToday)}</b></div><em>남은 예산 ${won(left)}<br>÷ 남은 ${daysLeft}일${spentToday ? `<br>오늘 ${won(spentToday)} 썼어요` : ''}</em></div>`;
        tip += pace(list, used, y, m);
      } else tip = `<p class="budget-tip">예산에서 ${won(left)}이 남았어요.</p>`;
      box.innerHTML = `<div class="budget-head"><span>한 달 예산 ${won(data.budget)} 중 <b>${Math.round(ratio * 100)}%</b> 썼어요</span><button type="button" class="link" id="b-budget-edit">바꾸기</button></div>
        <div class="bar${left < 0 ? ' over' : ''}"><i style="width:${Math.min(100, ratio * 100)}%"></i></div>
        ${tip}`;
    }
    $('b-budget-edit').addEventListener('click', () => { editingBudget = true; render(); });
  }

  // ── 이번 주 생활비 (2026-12-08): 월~일 일주일에 쓸 돈을 정하면 남은 돈·하루 쓸 돈·요일별 쓴 돈을 보여요. 고정지출은 빼요 ──
  function drawWeek() {
    const box = $('b-week'); if (!box) return;
    box.hidden = month !== iso(today).slice(0, 7); if (box.hidden) return; // 이번 달을 볼 때만
    const edit = () => $('b-week-edit').addEventListener('click', () => { editingWeek = true; render(); });
    if (editingWeek) {
      box.innerHTML = `<label for="b-week-in">일주일 생활비</label>
        <div class="field"><input id="b-week-in" inputmode="numeric" value="${data.week ? data.week.toLocaleString('ko-KR') : ''}" placeholder="300,000"><span>원</span></div>
        <p class="budget-tip">월요일부터 일요일까지 쓸 돈이에요. 고정지출은 빼고 계산해요. 비워 두고 저장하면 꺼져요.</p>
        <div class="row-btns"><button type="button" class="btn fill" id="b-week-ok">저장</button><button type="button" class="btn line" id="b-week-cancel">취소</button></div>`;
      const inp = $('b-week-in');
      inp.addEventListener('input', () => { const d = inp.value.replace(/[^0-9]/g, ''); inp.value = d ? Number(d).toLocaleString('ko-KR') : ''; });
      inp.focus();
      $('b-week-ok').addEventListener('click', () => { data.week = cleanWeek(num(inp.value)); editingWeek = false; save(); render(); });
      $('b-week-cancel').addEventListener('click', () => { editingWeek = false; render(); });
      return;
    }
    if (!data.week) { box.innerHTML = '<button type="button" class="btn line wide" id="b-week-edit">주마다 쓸 생활비 정하기</button>'; edit(); return; }
    const dow = (today.getDay() + 6) % 7; // 월요일 = 0
    const keys = Array.from({ length: 7 }, (_, i) => iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - dow + i)));
    const per = keys.map(k => data.entries.filter(e => e.type === 'out' && e.date === k && !String(e.id).startsWith('fx-')).reduce((a, e) => a + e.amt, 0));
    const used = per.reduce((a, b) => a + b, 0), left = data.week - used, daysLeft = 7 - dow, avg = data.week / 7;
    const top = Math.max(avg, ...per) || 1, wd = '월화수목금토일';
    box.innerHTML = `<div class="budget-head"><span>이번 주 생활비 ${won(data.week)} 중 <b>${Math.round(used / data.week * 100)}%</b> 썼어요</span><button type="button" class="link" id="b-week-edit">바꾸기</button></div>
      <div class="bar${left < 0 ? ' over' : ''}"><i style="width:${Math.min(100, used / data.week * 100)}%"></i></div>
      <div class="budget-today"><div><span>${left < 0 ? '이번 주 넘게 쓴 돈' : '이번 주 남은 돈'}</span><b>${won(Math.abs(left))}</b></div><em>${left < 0 ? '생활비를 넘었어요' : `오늘 포함 남은 ${daysLeft}일<br>하루 ${won(Math.floor(left / daysLeft))}`}</em></div>
      <div class="wk-bars" style="--avg:${(avg / top).toFixed(3)}" role="img" aria-label="요일별 쓴 돈. ${per.map((v, i) => `${wd[i]}요일 ${won(v)}`).join(', ')}">${per.map((v, i) => `<div class="wk-b${i === dow ? ' today' : i > dow ? ' future' : ''}${v > avg ? ' over' : ''}"><i style="height:${i > dow ? 0 : Math.round(v / top * 100)}%"></i><small>${wd[i]}</small></div>`).join('')}</div>
      <p class="budget-tip">요일별 쓴 돈이에요. 점선은 하루 평균 ${won(Math.round(avg))}이에요.</p>`;
    edit();
  }

  // ── 결제수단별 한 달 한도 (2026-12-08): 카드·계좌마다 한 달 한도를 정하면 쓴 돈·남은 돈을 보여요. 기록에 결제수단을 고른 지출만 세요 ──
  const payName = id => { const p = data.pays.find(x => x.id === id); return p ? p.name : ''; };
  function drawPays(list, m) {
    const box = $('b-pays'); if (!box) return;
    if (editingPays) {
      box.innerHTML = `<label>결제수단별 한 달 한도</label>
        <div id="pl-rows">${editingPays.map((p, i) => `<div class="pl-ed" data-i="${i}"><div class="field memo"><input class="pl-n" maxlength="12" placeholder="예: 신용카드" value="${esc(p.name)}" aria-label="결제수단 이름" autocomplete="off"></div><div class="field"><input class="pl-l" inputmode="numeric" placeholder="한도" value="${p.limit ? p.limit.toLocaleString('ko-KR') : ''}" aria-label="한 달 한도" autocomplete="off"><span>원</span></div><button type="button" class="pl-del" data-pldel="${i}" aria-label="이 결제수단 지우기">×</button></div>`).join('')}</div>
        ${editingPays.length < 8 ? '<button type="button" class="link" id="pl-add">＋ 결제수단 추가</button>' : ''}
        <p class="budget-tip">지출을 적을 때 결제수단을 고르면 여기에 모여요. 한도를 비워 두면 쓴 돈만 보여 줘요.</p>
        <div class="row-btns"><button type="button" class="btn fill" id="pl-ok">저장</button><button type="button" class="btn line" id="pl-cancel">취소</button></div>`;
      const read = () => { box.querySelectorAll('.pl-ed').forEach(r => { const p = editingPays[Number(r.dataset.i)]; p.name = r.querySelector('.pl-n').value.trim().slice(0, 12); p.limit = Math.min(num(r.querySelector('.pl-l').value), MAX_REC); }); };
      box.querySelectorAll('.pl-l').forEach(inp => inp.addEventListener('input', () => { const d = inp.value.replace(/[^0-9]/g, ''); inp.value = d ? Number(d).toLocaleString('ko-KR') : ''; }));
      box.querySelectorAll('[data-pldel]').forEach(b => b.addEventListener('click', () => { read(); editingPays.splice(Number(b.dataset.pldel), 1); render(); }));
      if ($('pl-add')) $('pl-add').addEventListener('click', () => { read(); editingPays.push({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: '', limit: 0 }); render(); const ns = box.querySelectorAll('.pl-n'); if (ns.length) ns[ns.length - 1].focus(); });
      $('pl-ok').addEventListener('click', () => { read(); data.pays = editingPays.filter(p => p.name); editingPays = null; save(); render(); });
      $('pl-cancel').addEventListener('click', () => { editingPays = null; render(); });
      return;
    }
    const start = () => { editingPays = data.pays.length ? data.pays.map(p => ({ ...p })) : [{ id: 'p' + Date.now().toString(36), name: '', limit: 0 }]; render(); };
    if (!data.pays.length) { box.innerHTML = '<button type="button" class="btn line wide" id="b-pays-edit">카드·계좌별 한 달 한도 정하기</button>'; $('b-pays-edit').addEventListener('click', start); return; }
    box.innerHTML = `<div class="budget-head"><span>결제수단별 한 달 한도</span><button type="button" class="link" id="b-pays-edit">바꾸기</button></div>` +
      data.pays.map(p => {
        const used = list.filter(e => e.type === 'out' && e.pay === p.id).reduce((a, e) => a + e.amt, 0), left = p.limit - used, r = p.limit ? used / p.limit : 0;
        return `<div class="pl-row"><div class="pl-top"><span>💳 ${esc(p.name)}</span><b class="${p.limit && left < 0 ? 'over' : ''}">${!p.limit ? `${won(used)} 썼어요` : left < 0 ? `${won(-left)} 넘었어요` : `${won(left)} 남았어요`}</b></div>
          ${p.limit ? `<div class="bar${left < 0 ? ' over' : r >= 0.8 ? ' warn' : ''}"><i style="width:${Math.min(100, r * 100)}%"></i></div><div class="pl-sub"><span>${m}월 ${won(used)} 썼어요 (${Math.round(r * 100)}%)</span><span>한도 ${won(p.limit)}</span></div>` : ''}</div>`;
      }).join('') + '<p class="budget-tip">지출을 적을 때 고른 결제수단만 세요. 고정지출은 들어 있지 않아요.</p>';
    $('b-pays-edit').addEventListener('click', start);
  }

  // ── 충동구매 모아 보기 (2026-12-08): 지출을 고칠 때 「충동구매」를 켜 두면 달마다 건수·금액·분류를 모아요 ──
  function drawImp(list, sumOut, y, m) {
    const box = $('b-imp'); if (!box) return;
    const mine = list.filter(e => e.type === 'out' && e.imp), tot = mine.reduce((a, e) => a + e.amt, 0);
    const pm = iso(new Date(y, m - 2, 1)).slice(0, 7), prev = data.entries.filter(e => e.type === 'out' && e.imp && e.date.startsWith(pm)).reduce((a, e) => a + e.amt, 0);
    if (!mine.length) {
      box.innerHTML = `<p class="empty">달력에서 지출을 누르고 「충동구매」를 켜면, 달마다 얼마나 샀는지 모아 보여 드려요.</p>${prev ? `<p class="budget-tip">지난달 충동구매는 ${won(prev)}이었어요. 이번 달은 아직 없어요 👏</p>` : ''}`;
      return;
    }
    const by = {}; mine.forEach(e => { by[e.cat] = (by[e.cat] || 0) + e.amt; });
    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), diff = tot - prev;
    box.innerHTML = `<div class="budget-today"><div><span>${m}월 충동구매 ${mine.length}건</span><b>${won(tot)}</b></div><em>지출의 ${sumOut ? Math.round(tot / sumOut * 100) : 0}%${prev ? `<br>지난달보다 ${diff > 0 ? '+' : '−'}${won(Math.abs(diff))}` : ''}</em></div>` +
      rows.map(([c, a]) => `<div class="cat-row"><div class="cat-top"><span>${catIcon(c)}${esc(c)}</span><span><b class="w-out">${won(a)}</b></span></div><div class="bar"><i style="width:${a / rows[0][1] * 100}%"></i></div></div>`).join('') +
      `<p class="budget-tip">이만큼을 매달 아끼면 1년에 ${won(tot * 12)}이에요.</p>`;
  }

  // ① 이 속도면 이번 달 지출은? (고정지출은 한 번 나가는 돈이라 속도 계산에서 빼요)
  function pace(list, used, y, m) {
    const day = today.getDate(), last = new Date(y, m, 0).getDate();
    if (day < 3 || day >= last) return ''; // 초반 이틀은 너무 들쭉날쭉해서, 마지막 날은 의미가 없어서 안 보여요
    const recFx = list.filter(e => e.type === 'out' && String(e.id).startsWith('fx-')).reduce((a, e) => a + e.amt, 0);
    // 12-22 이미 나간 월세까지 하루 속도로 곱해 부풀던 것: 고정지출은 이번 달에 나갈 것까지 한 번만 더하고, 나머지만 속도로 늘려요
    const all = Object.values(fixedByDay(y, m, last)).flat().reduce((a, x) => a + Number(x.amt), 0), free = used - recFx - fixedPaid(y, m);
    const guess = Math.round(recFx + all + free / day * last), diff = guess - data.budget;
    const big = n => korean(Math.round(n / 1e4) * 1e4) || won(n);
    return `<p class="pace">지금 속도면 이번 달 지출 <b class="${diff > 0 ? 'over' : 'ok'}">약 ${big(guess)}</b> · ${Math.abs(diff) < 1e4 ? '예산과 비슷해요' : `예산보다 ${big(Math.abs(diff))} ${diff > 0 ? '많아요' : '적어요'}`}</p>`;
  }

  // 월급날 D-day와 다음 월급까지 하루 쓸 돈
  function drawPayday() {
    const box = $('b-payday');
    if (editingPay) {
      const p = data.payday || { day: 25, early: true };
      box.innerHTML = `<label for="b-pd-day">월급날</label>
        <div class="field"><select id="b-pd-day">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}"${p.day === i + 1 ? ' selected' : ''}>매달 ${i + 1}일</option>`).join('')}<option value="32"${p.day === 32 ? ' selected' : ''}>매달 말일</option></select></div>
        <label class="pd-check"><input type="checkbox" id="b-pd-early"${p.early !== false ? ' checked' : ''}> 주말·공휴일이면 그 전 평일에 미리 받아요</label>
        <div class="row-btns"><button type="button" class="btn fill" id="b-pd-ok">저장</button><button type="button" class="btn line" id="b-pd-cancel">취소</button></div>
        ${data.payday ? '<button type="button" class="link danger" id="b-pd-del">월급날 지우기</button>' : ''}`;
      $('b-pd-ok').addEventListener('click', () => { data.payday = cleanPay({ day: Number($('b-pd-day').value), early: $('b-pd-early').checked }); editingPay = false; save(); render(); toast('월급날을 저장했어요.'); });
      $('b-pd-cancel').addEventListener('click', () => { editingPay = false; render(); });
      if ($('b-pd-del')) $('b-pd-del').addEventListener('click', () => { data.payday = null; editingPay = false; save(); render(); });
      return;
    }
    const pi = paydayInfo(data);
    if (!pi) {
      box.innerHTML = '<button type="button" class="pd-set" id="b-pd-edit"><span aria-hidden="true">💰</span><span><b>월급날 정하기</b><small>월급날까지 며칠 남았는지, 하루에 얼마 쓸 수 있는지 알려 드려요</small></span><i aria-hidden="true">›</i></button>';
    } else {
      const right = pi.perDay != null
        ? `<div class="pd-r"><span>하루 쓸 수 있는 돈</span><b>${won(pi.perDay)}</b><em>${pi.left < 0 ? `${won(-pi.left)} 넘게 썼어요` : `${pi.how === 'income' ? '월급 받고 남은 돈' : '예산에서 남은 돈'} ${won(pi.left)} ÷ ${pi.days}일`}</em></div>`
        : pi.days ? '<div class="pd-r"><em>월급을 수입으로 기록하거나 한 달 예산을 정하면, 하루 쓸 돈을 알려 드려요</em></div>' : '<div class="pd-r"><b>🎉</b><em>오늘 들어온 월급을 수입으로 기록해 보세요</em></div>';
      box.innerHTML = `<div class="pd-card"><div class="pd-l"><span>월급날까지</span><b>${pi.days ? `D-${pi.days}` : 'D-DAY'}</b><em>${paydayLabel(pi.next)}</em></div>${right}</div><button type="button" class="link pd-edit" id="b-pd-edit">월급날 바꾸기</button>`;
    }
    $('b-pd-edit').addEventListener('click', () => { editingPay = true; render(); });
  }

  // ② 다가오는 결제: 고정지출(donsem:fixed)에서 앞으로 35일 안에 나갈 것
  const dayIn = (yy, mm, dd) => new Date(yy, mm, Math.min(dd, new Date(yy, mm + 1, 0).getDate()));
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  function nextPay(x) {
    let d;
    if (x.cycle === 'year') { d = dayIn(t0.getFullYear(), x.month - 1, x.day); if (d < t0) d = dayIn(t0.getFullYear() + 1, x.month - 1, x.day); }
    else { d = dayIn(t0.getFullYear(), t0.getMonth(), x.day); if (d < t0) d = dayIn(t0.getFullYear(), t0.getMonth() + 1, x.day); }
    return d;
  }
  function drawUpcoming() {
    const card = $('b-up-card');
    let items = [];
    try { const f = JSON.parse(localStorage.getItem('donsem:fixed')); items = f && Array.isArray(f.items) ? f.items : []; } catch (e) { items = []; }
    const soon = items.filter(x => x && Number(x.amt) > 0 && Number(x.day) > 0).map(x => ({ x, d: nextPay(x) }))
      .map(o => ({ ...o, n: Math.round((o.d - t0) / 864e5) })).filter(o => o.n <= 35).sort((a, b) => a.n - b.n).slice(0, 5);
    card.hidden = !soon.length;
    if (!soon.length) return;
    $('b-up').innerHTML = soon.map(({ x, d, n }) => `<li class="up-row${n <= 2 ? ' soon' : ''}"><span class="up-d"><b>${d.getDate()}</b>${W[d.getDay()]}</span>
      ${bIco(x.name, 34)}<span class="up-n">${esc(x.name || x.cat || '고정지출')}<small>${n === 0 ? '오늘' : n === 1 ? '내일' : `${n}일 뒤`}${x.cycle === 'year' ? ' · 1년에 한 번' : ''}</small></span><b class="up-a">${won(Number(x.amt))}</b></li>`).join('');
  }

  // ③ 분류별 예산
  function drawCatBudget(list) {
    const box = $('b-catbud'), by = {};
    list.filter(e => e.type === 'out').forEach(e => { by[e.cat] = (by[e.cat] || 0) + e.amt; });
    if (editingCats) {
      box.innerHTML = `<p class="sub small">쓰고 싶은 분류만 넣으세요. 비워 두면 그 분류는 예산 없이 기록만 해요.</p>
        <div class="cb-edit">${CATS.out.map(c => `<label class="cb-in"><span>${catIcon(c)}${esc(c)}</span><span class="field"><input inputmode="numeric" data-c="${esc(c)}" value="${data.cats[c] ? data.cats[c].toLocaleString('ko-KR') : ''}" placeholder="0" aria-label="${esc(c)} 예산"><i>원</i></span></label>`).join('')}</div>
        <div class="row-btns"><button type="button" class="btn fill" id="b-cb-ok">저장</button><button type="button" class="btn line" id="b-cb-cancel">취소</button></div>`;
      box.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => { const d = inp.value.replace(/[^0-9]/g, '').slice(0, 12); inp.value = d ? Number(d).toLocaleString('ko-KR') : ''; }));
      $('b-cb-ok').addEventListener('click', () => {
        const c = {}; box.querySelectorAll('input').forEach(inp => { c[inp.dataset.c] = Math.min(num(inp.value), MAX_REC); });
        data.cats = cleanCats(c); editingCats = false; save(); render(); toast('분류별 예산을 저장했어요.');
      });
      $('b-cb-cancel').addEventListener('click', () => { editingCats = false; render(); });
      return;
    }
    const keys = CATS.out.filter(c => data.cats[c]);
    if (!keys.length) {
      box.innerHTML = '<p class="sub small">식비 40만 원, 카페 8만 원처럼 분류마다 예산을 정하면, 얼마나 썼는지 막대로 보여 드려요.</p><button type="button" class="btn line wide" id="b-cb-edit">분류별 예산 정하기</button>';
    } else {
      const rows = keys.map(c => ({ c, b: data.cats[c], u: by[c] || 0 })).sort((a, b) => b.u / b.b - a.u / a.b);
      box.innerHTML = rows.map(({ c, b, u }) => {
        const r = u / b, cls = r > 1 ? 'over' : r >= .8 ? 'warn' : '';
        return `<div class="cat-row cb-row"><div class="cat-top"><span>${catIcon(c)}${esc(c)}</span>${r > 1 ? `<span class="cb-over">${won(u - b)} 넘었어요</span>` : `<span>${u.toLocaleString('ko-KR')} / ${won(b)}</span>`}</div><div class="bar ${cls}"><i style="width:${Math.min(100, r * 100)}%"></i></div></div>`;
      }).join('') + '<button type="button" class="link cb-edit-link" id="b-cb-edit">분류별 예산 바꾸기</button>';
    }
    $('b-cb-edit').addEventListener('click', () => { editingCats = true; render(); });
    drawCatRec(box);
  }
  // 셈이의 다음 달 예산 추천: 지난 3개월(이번 달 빼고) 분류별 평균을 보고, 줄이기 쉬운 분류만 10% 줄여서 추천해요
  const CUT_OK = ['식비', '카페·간식', '쇼핑', '생활', '문화·여가', '기타']; // 고정에 가까운 교통·주거·구독·의료·경조사는 그대로 둬요
  function catRec() {
    const t = new Date(), mons = [1, 2, 3].map(k => { const d = new Date(t.getFullYear(), t.getMonth() - k, 1); return iso(d).slice(0, 7); });
    const sum = {}, used = new Set();
    data.entries.forEach(e => { if (e.type !== 'out' || String(e.id || '').startsWith('fx-')) return; const ym = String(e.date).slice(0, 7); if (!mons.includes(ym)) return; used.add(ym); sum[e.cat] = (sum[e.cat] || 0) + e.amt; });
    let n = used.size, basis = 'past';
    if (!n) { // 지난달 기록이 없으면: 이번 달을 일주일 넘게 기록했을 때, 지금까지 쓴 속도로 한 달치를 어림해요
      const ym = iso(t).slice(0, 7), day = t.getDate(), dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
      const cur = data.entries.filter(e => e.type === 'out' && !String(e.id || '').startsWith('fx-') && String(e.date).slice(0, 7) === ym && e.date <= iso(t));
      if (day < 7 || !cur.length) return { few: day };
      cur.forEach(e => { sum[e.cat] = (sum[e.cat] || 0) + e.amt * dim / day; }); n = 1; basis = 'now';
    }
    const man = v => { const u = v >= 1e5 ? 1e4 : 1e3; return Math.round(v / u) * u; }; // 10만 원 넘으면 만 원, 작으면 천 원 단위
    const rows = CATS.out.filter(c => sum[c] / n >= 5e3).map(c => { const avg = sum[c] / n, cut = CUT_OK.includes(c) && avg >= 1e4; const rec = Math.max(cut ? man(avg * 0.9) : man(avg), 1e3); return { c, avg, rec, cut: cut && man(avg) - rec >= 1e3 }; });
    if (!rows.length) return null;
    return { n, basis, rows, save: rows.reduce((a, r) => a + (r.cut ? man(r.avg) - r.rec : 0), 0) };
  }
  function drawCatRec(box) {
    const r = catRec();
    if (r && 'few' in r) { const p = document.createElement('p'); p.className = 'cb-rec-wait'; p.innerHTML = `<img class="semi" src="/img/semi/happy.png" alt="" width="24" height="24">이번 달 기록이 일주일 넘게 쌓이면, 셈이가 다음 달 예산을 추천해 드려요. 지난달 기록이 있으면 바로 추천해요.`; box.append(p); return; }
    if (!r) return;
    const keep = r.rows.filter(x => !x.cut), cuts = r.rows.filter(x => x.cut).sort((a, b) => (b.avg - b.rec) - (a.avg - a.rec));
    const div = document.createElement('div'); div.className = 'cb-rec';
    div.innerHTML = `<h3><img class="semi" src="/img/semi/happy.png" alt="" width="30" height="30">셈이의 다음 달 예산 추천</h3><p>${r.basis === 'now' ? '이번 달 지금까지 쓴 속도로 한 달을 어림해서' : r.n === 1 ? '지난달 기록을 보고' : `지난 ${r.n}개월 평균을 보고`}, 무리 없이 줄일 수 있는 분류만 약 10%씩 줄였어요.</p>` +
      cuts.map(x => `<div class="cb-rec-row"><span>${catIcon(x.c)}${esc(x.c)}</span><span><s>${r.basis === 'now' ? '예상' : r.n === 1 ? '지난달' : '평균'} ${won(x.avg >= 1e5 ? Math.round(x.avg / 1e4) * 1e4 : Math.round(x.avg / 1e3) * 1e3)}</s><b>${won(x.rec)}</b></span></div>`).join('') +
      (keep.length ? `<div class="cb-rec-row"><span>${keep.slice(0, 3).map(x => esc(x.c)).join(' · ')}${keep.length > 3 ? ` 외 ${keep.length - 3}개` : ''}</span><span>그대로 ${won(keep.reduce((a, x) => a + x.rec, 0))}</span></div>` : '') +
      `<div class="cb-rec-sum">${r.save ? `이대로면 <b>한 달 ${won(r.save)}</b>, 1년이면 <b>${won(r.save * 12)}</b>을 아껴요.` : '크게 줄일 곳이 없어요. 지금처럼 쓰면 돼요 👍'}</div><button type="button" class="btn fill wide" id="b-cb-rec">이 예산으로 정하기</button>`;
    box.append(div);
    $('b-cb-rec').addEventListener('click', () => { const c = {}; r.rows.forEach(x => { c[x.c] = x.rec; }); data.cats = cleanCats({ ...data.cats, ...c }); save(); render(); toast('셈이가 추천한 분류별 예산으로 정했어요.'); });
  }

  // ④ 6개월 흐름: 보고 있는 달까지 6달 지출 막대 + 평균선
  function drawTrend(y, m) {
    const box = $('b-trend'), months = [];
    for (let i = 5; i >= 0; i--) { const d = new Date(y, m - 1 - i, 1); months.push({ k: iso(d).slice(0, 7), m: d.getMonth() + 1 }); }
    months.forEach((o, i) => { const [yy, mm] = o.k.split('-').map(Number); o.v = i === 5 || lgHas(o.k) ? lgSum(lgOuts(yy, mm)) : 0; }); // 가계부 탭과 같은 금액 (적은 게 없는 달은 비워 둬요)
    const cur = months[5], past = months.slice(0, 5).filter(o => o.v), max = Math.max(...months.map(o => o.v));
    if (!max) { box.innerHTML = '<p class="empty">지출을 기록하면 달마다 얼마나 썼는지 막대로 보여 드려요.</p>'; return; }
    const avg = past.length ? past.reduce((a, o) => a + o.v, 0) / past.length : 0;
    const isNow = cur.k === iso(today).slice(0, 7);
    let line;
    if (!avg) line = '기록이 두 달 넘게 쌓이면 평균과 비교해 드려요.';
    else {
      // 진행 중인 달은 지금 속도로 한 달을 채웠을 때와 비교해요
      let full = cur.v;
      if (isNow) { // 고정지출은 한 번 나가는 돈이라 그대로 두고, 나머지만 지금 속도로 한 달을 채워요
        const paid = lgOuts(y, m).filter(e => e.fx || String(e.id).startsWith('fx-')).reduce((a, e) => a + e.amt, 0), rest = Object.values(fixedByDay(y, m, 31)).flat().reduce((a, x) => a + Number(x.amt), 0) - fixedPaid(y, m);
        full = paid + rest + (cur.v - paid) / today.getDate() * new Date(y, m, 0).getDate();
      }
      const p = Math.round((full - avg) / avg * 100);
      line = Math.abs(p) < 3 ? `${isNow ? '이번 달은' : `${cur.m}월은`} 평균과 비슷하게 ${isNow ? '쓰고 있어요' : '썼어요'}`
        : `${isNow ? '이번 달은' : `${cur.m}월은`} 지난 ${past.length}달 평균보다 <b class="${p > 0 ? 'over' : 'ok'}">${Math.abs(p)}% ${p > 0 ? '많이' : '적게'}</b> ${isNow ? '쓰는 속도예요' : '썼어요'}`;
    }
    const top = Math.max(max, avg);
    box.innerHTML = `<p class="pace">${line}</p><div class="trend" role="img" aria-label="${months.map(o => `${o.m}월 ${won(o.v)}`).join(', ')}">
      ${avg ? `<span class="trend-avg" style="bottom:calc(26px + ${avg / top} * (100% - 52px))"></span>` : ''}
      ${months.map((o, i) => `<span class="trend-col${i === 5 ? ' now' : ''}"><small>${o.v ? short(o.v) : ''}</small><i style="height:calc(${o.v / top} * (100% - 52px))"></i><span>${o.m}월</span></span>`).join('')}</div>${avg ? `<p class="trend-key">지난 ${past.length}달 평균 ${won(Math.round(avg))}</p>` : ''}`;
  }

  // ── 달력 꾸미기: 테마 (12-10 스티커 없앰) (donsem:deco, 이 기기에만 저장) ──
  // 테마: 기본은 색이 없고, 나머지는 보이는 색 이름 그대로 (예전 이름 berry·mint·butter·night는 저장값이라 그대로 둬요)
  // 12-13 구글 캘린더 색(자주·토마토·아보카도·바질·공작·코발트·포도·코코아) 더함
  const THEMES = [['basic', '기본'], ['magenta', '자주'], ['berry', '연분홍'], ['tomato', '토마토'], ['peach', '연주황'], ['ivory', '아이보리'], ['butter', '노랑'], ['avocado', '아보카도'], ['sage', '연초록'], ['basil', '바질'], ['mint', '민트'], ['peacock', '공작'], ['sky', '연하늘'], ['cobalt', '코발트'], ['night', '남색'], ['lilac', '라벤더'], ['grape', '포도'], ['cocoa', '코코아'], ['gray', '회색']];
  const STICKERS = '🍎 🍓 🍰 ☕ 🧋 🍜 🍕 🍗 🛍️ 💄 👗 🎁 💸 💰 🐷 🧾 🚕 ✈️ 🎬 🎮 💖 ⭐ 🌸 🍀 😎 🥳 😭 💪'.split(' ');
  const ST_MAX = 3;
  function loadDeco() {
    try {
      const d = JSON.parse(localStorage.getItem('donsem:deco'));
      if (d && typeof d === 'object') return { th: THEMES.some(t => t[0] === d.th) ? d.th : 'basic', st: d.st && typeof d.st === 'object' ? d.st : {} };
    } catch (e) { /* 처음이면 기본 */ }
    return { th: 'basic', st: {} };
  }
  let deco = loadDeco(), decoOpen = false;
  const saveDeco = () => { try { localStorage.setItem('donsem:deco', JSON.stringify(deco)); } catch (e) { /* 저장 안 돼도 화면은 바뀌어요 */ } };
  const dayLabel = k => `${Number(k.slice(5, 7))}월 ${Number(k.slice(8))}일`;
  function decoHTML() {
    return `<div class="deco"><button type="button" class="deco-toggle${decoOpen ? ' on' : ''}" data-deco="toggle" aria-expanded="${decoOpen}">🎨 달력 꾸미기</button>${decoOpen ? `
      <p class="deco-h">테마</p><div class="deco-th">${THEMES.map(([k, n]) => `<button type="button" class="th-${k}${deco.th === k ? ' on' : ''}" data-pick="${k}"><i${k === 'basic' ? ' class="none"' : ''}></i>${n}</button>`).join('')}</div>
` : ''}</div>`;
  }
  function onDeco(e) {
    // 12-10 스티커는 없앴어요 (테마만 남김). 예전에 붙인 스티커는 저장만 남고 보이지 않아요
    const b = e.target.closest('[data-deco],[data-pick]');
    if (!b) return false;
    if (b.dataset.deco) decoOpen = !decoOpen;
    else { deco.th = b.dataset.pick; saveDeco(); }
    render();
    return true;
  }

  // ── 돈 일정: 세금 마감·연말정산·지원금 신청처럼 놓치면 손해인 날 (app.js의 MONEY_CAL) ──
  // 내 상황을 고르면 나와 상관있는 일정만 보여요 (donsem:mc-me)
  const ME = [['work', '직장인·알바'], ['biz', '사업자·프리랜서'], ['own', '집·차 있음'], ['invest', '예금·대출·투자 (금리)'], ['shop', '쇼핑 할인']];
  const meOf = e => e.tag === '쇼핑' ? 'shop' : e.tag === '금리' ? 'invest' : /종합소득세|부가세|법인세/.test(e.t) ? 'biz' : /종합부동산세|자동차세/.test(e.t) ? 'own' : 'work';
  let me = ['work', 'biz', 'own', 'invest', 'shop'];
  try { // { on: 켠 상황, known: 그때 있던 상황 } — 나중에 새로 생긴 상황은 켜진 채로 시작해요
    const v = JSON.parse(localStorage.getItem('donsem:mc-me')), on = Array.isArray(v) ? v : v && Array.isArray(v.on) ? v.on : null;
    const known = Array.isArray(v) ? ['work', 'biz', 'own', 'shop'] : v && Array.isArray(v.known) ? v.known : [];
    if (on) me = ME.map(x => x[0]).filter(k => on.includes(k) || !known.includes(k));
  } catch (e) { /* 처음이면 모두 */ }
  const MC_TAG = { '세금': 'tax', '연말정산': 'yet', '월급': 'pay', '지원금': 'aid', '쇼핑': 'shop', '금리': 'rate' };
  // 중요도 별점 (Save 앱 경제 캘린더처럼): ★★★ 꼭 챙길 마감, ★★ 알아 두면 좋은 날, ★ 쇼핑처럼 가벼운 날
  const impOf = e => e.imp || 2, stars = n => `<span class="imp-stars" aria-label="중요도 ${n}">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  let impF = 0, lossAll = false;
  const dateLabel = k => { const [y, m, d] = k.split('-').map(Number); return `${m}월 ${d}일 (${W[new Date(y, m - 1, d).getDay()]})`; };
  const moneyEvents = () => (typeof MONEY_CAL === 'undefined' ? [] : MONEY_CAL.filter(e => me.includes(meOf(e))));
  const mcOn = k => moneyEvents().filter(e => e.d === k);
  function lossHTML(ym) {
    const nowYm = iso(today).slice(0, 7);
    const list = moneyEvents().filter(e => e.d.startsWith(ym) && (ym !== nowYm || e.d >= iso(today)) && (!impF || impOf(e) === impF))
      .sort((a, b) => a.d.localeCompare(b.d) || impOf(b) - impOf(a));
    const row = e => { const n = typeof mcDays === 'function' ? mcDays(e.d) : 0;
      return `<button type="button" class="loss-row" data-mcday="${e.d}"><em class="${n <= 7 && !e.soft ? 'near' : ''}">${n < 0 ? '지남' : typeof mcBadge === 'function' ? mcBadge(e) : ''}</em><span>${esc(e.t)}</span>${stars(impOf(e))}<i class="mc-dot ${MC_TAG[e.tag] || ''}"></i></button>`; };
    let rows = '';
    if (lossAll) { // 전체 보기: 날짜별로 묶어서 차례로 (경제 캘린더 목록처럼)
      let prev = '';
      list.forEach(e => { if (e.d !== prev) { rows += `<p class="loss-date">${dateLabel(e.d)}</p>`; prev = e.d; } rows += row(e); });
    } else rows = list.slice(0, 3).map(row).join('');
    const chips = [[0, '전체'], [3, '★★★'], [2, '★★'], [1, '★']].map(([v, l]) => `<button type="button" class="${impF === v ? 'on' : ''}" data-imp="${v}">${l}</button>`).join('');
    return `<div class="cal-loss"><div class="loss-h"><b>${ym === nowYm ? '이번 달' : `${Number(ym.slice(5))}월`} 놓치면 손해</b><button type="button" class="loss-me-btn" data-meopen>내 상황 ›</button></div>
      ${mePanel ? `<div class="loss-me">${ME.map(([k, n]) => `<button type="button" class="${me.includes(k) ? 'on' : ''}" data-me="${k}">${n}</button>`).join('')}<small>고른 상황에 맞는 세금·지원금·금리·세일 일정만 달력에 보여요</small></div>` : ''}
      <div class="imp-f" role="group" aria-label="중요도로 거르기">${chips}</div>
      ${rows || `<p class="loss-none">${me.length ? (impF ? '이 중요도의 일정이 없어요' : '이 달에는 챙길 돈 일정이 없어요') : '내 상황을 골라 주세요'}</p>`}
      ${list.length > 3 ? `<button type="button" class="loss-all" data-lossall>${lossAll ? '접기 ︿' : `전체 ${list.length}개 날짜별로 보기 ›`}</button>` : ''}</div>`;
  }
  let mePanel = false;
  function mcDayHTML(k) {
    const list = mcOn(k);
    if (!list.length) return '';
    return `<div class="mc-day">${list.map(e => `<div class="mc-day-row"><p><span class="mc-tag ${MC_TAG[e.tag] || ''}">${esc(e.tag)}</span><b>${esc(e.t)}</b>${stars(impOf(e))}</p><small>${esc(e.who)}${e.when ? ` (날짜: ${esc(e.when)})` : ''}</small>
      <div class="mc-acts">${e.go ? `<a class="go" href="${e.go[0]}">${esc(e.go[1])} ›</a>` : ''}<button type="button" class="${typeof mcSubs === 'function' && mcSubs().has(mcSubKey(e)) ? 'on' : ''}" data-mcsub="${MONEY_CAL.indexOf(e)}">${typeof mcSubs === 'function' && mcSubs().has(mcSubKey(e)) ? '🔔 알림 받는 중' : '🔕 알림 받기'}</button><button type="button" data-mcics="${MONEY_CAL.indexOf(e)}">📅 휴대폰 달력에 넣기</button></div></div>`).join('')}</div>`;
  }
  // 달력 접기: 토스처럼 고른 날이 있는 한 주만 보여요
  let fold = false;
  try { fold = localStorage.getItem('donsem:cal-fold') === '1'; } catch (e) { /* 기본은 펼침 */ }
  // 지출 히트맵: 많이 쓴 날일수록 칸이 진해져요 (주식 테마 캘린더처럼 한눈에)
  let heat = false;
  // 히트맵 버튼은 없앴어요 (2026-11-11)

  // ── 일정: 여행·생일 같은 계획 (donsem:plans, 이 기기에만 저장) ──
  const PCOLORS = ['pink', 'orange', 'yellow', 'green', 'blue', 'purple'];
  function loadPlans() {
    try { const d = JSON.parse(localStorage.getItem('donsem:plans')); if (d && Array.isArray(d.items)) return d.items; } catch (e) { /* 처음이면 비어 있어요 */ }
    return [];
  }
  let plans = loadPlans(), pColor = 'pink', planOpen = false;
  const savePlans = () => { try { localStorage.setItem('donsem:plans', JSON.stringify({ items: plans })); } catch (e) { toast('이 브라우저에서는 저장할 수 없어요.'); } };
  // 반복 일정도 그날 걸치는 회차로 바꿔서 돌려줘요 (s·e는 이번 회차 날짜, id는 원래 일정)
  const plansOn = k => plans.map(p => { const o = typeof planOcc === 'function' ? planOcc(p, k) : (p.s <= k && k <= (p.e || p.s) ? { s: p.s, e: p.e || p.s } : null); return o && { ...p, s: o.s, e: o.e }; }).filter(Boolean)
    .sort((a, b) => a.s.localeCompare(b.s) || (a.allDay === false) - (b.allDay === false) || (a.st || '').localeCompare(b.st || '') || a.id.localeCompare(b.id));
  const mdLabel = k => `${Number(k.slice(5, 7))}.${Number(k.slice(8))}`;
  function planHTML() {
    if (!selDay) return '';
    const ps = plansOn(selDay);
    // 그날 일정 목록은 위 「날짜 상세」에 같이 보여요 (지우기 ×도 거기)
    return `<div class="plan-box">${planOpen ? `<p class="deco-h">일정 <span>${dayLabel(selDay)}</span></p>` : ''}
      ${planOpen ? `<div class="plan-form"><div class="field"><input id="p-title" maxlength="20" placeholder="일정 이름 (예: 제주도 여행)" autocomplete="off" enterkeyhint="done" aria-label="일정 이름"></div>
        <div class="plan-opt"><span class="plan-lab">언제까지</span><span class="field"><input id="p-end" type="date" value="${selDay}" min="${selDay}" aria-label="일정이 끝나는 날"></span><small>여행처럼 며칠 이어지면 바꿔요</small></div>
        <div class="plan-opt"><span class="plan-lab">색깔</span><div class="plan-colors" role="group" aria-label="일정 색">${PCOLORS.map(c => `<button type="button" class="pc-${c}${c === pColor ? ' on' : ''}" data-pc="${c}" aria-label="${c} 색"></button>`).join('')}</div></div>
        <div class="plan-btns"><button type="button" class="btn line" data-pcancel>취소</button><button type="button" class="btn fill" data-padd>저장</button></div></div>`
      : ''}</div>`;
  }
  function addPlan() {
    const t = $('p-title').value.trim().slice(0, 20), end = $('p-end').value;
    if (!t) { toast('일정 이름을 적어 주세요.'); $('p-title').focus(); return; }
    plans.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), s: selDay, e: end && end > selDay ? end : selDay, t, c: pColor });
    planOpen = false; savePlans(); render();
    toast(`'${t}' 일정을 넣었어요.`);
  }
  function onPlan(e) {
    const b = e.target.closest('[data-cgo],[data-csearch],[data-pc],[data-padd],[data-pdel],[data-cm],[data-ctoday],[data-popen],[data-pcancel],[data-goanal],[data-goassets],[data-mcday],[data-me],[data-meopen],[data-mcics],[data-mcsub],[data-heat],[data-fold],[data-imp],[data-lossall],[data-gobudget]');
    if (!b) return false;
    if (b.dataset.cgo) { goMonth(b.dataset.cgo); return true; }
    if (b.hasAttribute('data-csearch')) { openCalSearch(); return true; }
    if (b.dataset.pc) { pColor = b.dataset.pc; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }
    else if (b.hasAttribute('data-padd')) addPlan();
    else if (b.dataset.mcday) { const k = b.dataset.mcday; if (k.startsWith(month)) { selDay = k; planOpen = false; render(); } else goMonth(k.slice(0, 7), k); }
    else if (b.dataset.me) {
      me = me.includes(b.dataset.me) ? me.filter(x => x !== b.dataset.me) : me.concat(b.dataset.me);
      try { localStorage.setItem('donsem:mc-me', JSON.stringify({ on: me, known: ME.map(x => x[0]) })); } catch (err) { /* 저장 안 돼도 화면은 바뀌어요 */ }
      render();
    } else if (b.hasAttribute('data-meopen')) { mePanel = !mePanel; render(); }
    else if (b.dataset.mcsub) { if (typeof mcSubToggle === 'function') { mcSubToggle(MONEY_CAL[Number(b.dataset.mcsub)]); render(); } }
    else if (b.dataset.mcics) { if (typeof mcIcs === 'function') { const ev = MONEY_CAL[Number(b.dataset.mcics)]; mcIcs([ev], `돈셈-${ev.t}.ics`); } }
    else if (b.hasAttribute('data-gobudget')) {
      const card = $('budget'); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (!data.budget) { editingBudget = true; render(); }
    }
    else if (b.dataset.imp !== undefined) { impF = Number(b.dataset.imp); render(); }
    else if (b.hasAttribute('data-lossall')) { lossAll = !lossAll; render(); }
    else if (b.hasAttribute('data-fold')) { fold = !fold; try { localStorage.setItem('donsem:cal-fold', fold ? '1' : '0'); } catch (err) { /* 괜찮아요 */ } render(); }
    else if (b.hasAttribute('data-heat')) { heat = !heat; try { localStorage.setItem('donsem:heat', heat ? '1' : '0'); } catch (err) { /* 괜찮아요 */ } render(); }
    else if (b.hasAttribute('data-goanal') || b.hasAttribute('data-goassets')) { const box = b.hasAttribute('data-goassets') ? $('assets') : $('b-breakdown').closest('section'); if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (b.hasAttribute('data-popen')) openPlanEd(null);
    else if (b.dataset.pdel) {
      const p = plans.find(x => x.id === b.dataset.pdel);
      if (p && confirm(`'${p.t}' 일정을 지울까요?`)) { plans = plans.filter(x => x !== p); savePlans(); render(); }
    } else if (b.dataset.cm) { const [y, m] = month.split('-').map(Number); goMonth(iso(new Date(y, m - 1 + Number(b.dataset.cm), 1)).slice(0, 7)); }
    else goMonth(iso(today).slice(0, 7));
    return true;
  }

  // ── 달력 ──
  const short = n => n < 1e4 ? n.toLocaleString('ko-KR') : (n < 1e5 ? Math.round(n / 1e3) / 10 : Math.round(n / 1e4)).toLocaleString('ko-KR') + '만';
  // 지난달 같은 날까지 쓴 돈과 비교해서, 소비 습관이 유지되는지 한 줄로 알려 줘요
  const TK_ICO = '<svg class="tk-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.6 2.6 5-5"/></svg>';
  function monthChips(y, m) {
    let h = '';
    for (let k = -2; k <= 9; k++) { const d = new Date(y, m - 1 + k, 1), yy = d.getFullYear(), mm = d.getMonth() + 1, ym = iso(d).slice(0, 7);
      if (k === -2 || mm === 1) h += `<span class="cm-yr">${yy}</span>`;
      h += `<button type="button" data-cgo="${ym}"${k === 0 ? ' class="on" aria-current="true"' : ''}>${mm}월</button>`; }
    return h;
  }
  // 돋보기: 일정·기록 이름으로 찾기 → 누르면 그 달 그 날로 가요
  function openCalSearch() {
    showPe(`<div class="pe-top"><button type="button" class="pe-ib" data-pex aria-label="닫기">✕</button><b id="pe-h">찾기</b><span class="pe-ib"></span></div><div class="pe-body"><input type="search" id="cs-q" class="cs-q" placeholder="일정·지출 이름 (예: 월세, 결혼식)" aria-label="찾을 이름" autocomplete="off" enterkeyhint="search"><div id="cs-res" class="cs-res"></div></div>`);
    const q = $('cs-q'), res = $('cs-res');
    const run = () => { const k = q.value.trim().toLowerCase(); if (!k) { res.innerHTML = '<p class="cs-none">이름을 적으면 바로 찾아 줘요.</p>'; return; }
      const hits = [...plans.filter(p => String(p.t).toLowerCase().includes(k)).map(p => ({ d: p.s, t: p.t, c: p.c, a: '' })),
        ...data.entries.filter(e => String(e.memo || e.cat || '').toLowerCase().includes(k)).map(e => ({ d: e.date, t: e.memo || e.cat, a: (e.type === 'in' ? '+' : '-') + won(e.amt), in: e.type === 'in' }))]
        .sort((a, b) => b.d < a.d ? -1 : 1).slice(0, 40);
      res.innerHTML = hits.length ? hits.map(h => `<button type="button" class="cs-row" data-csgo="${h.d}"><span class="cs-d">${Number(h.d.slice(5, 7))}월 ${Number(h.d.slice(8))}일<small>${h.d.slice(0, 4)}</small></span>${h.c ? `<i class="pe-dot pc-${h.c}"></i>` : ''}<b>${esc(h.t)}</b>${h.a ? `<em${h.in ? ' class="in"' : ''}>${h.a}</em>` : ''}</button>`).join('') : '<p class="cs-none">찾은 게 없어요.</p>'; };
    q.addEventListener('input', run); run(); setTimeout(() => q.focus(), 250);
    res.addEventListener('click', e => { const r = e.target.closest('[data-csgo]'); if (!r) return; const d = r.dataset.csgo; closePe(); goMonth(d.slice(0, 7), d); });
  }
  function paceHTML(y, m) {
    const ym = `${y}-${String(m).padStart(2, '0')}`, prev = iso(new Date(y, m - 2, 1)).slice(0, 7);
    const days = new Date(y, m, 0).getDate(), pdays = new Date(y, m - 1, 0).getDate();
    const daily = k => { const a = [], [ky, km] = k.split('-').map(Number), fx = fixedByDay(ky, km, new Date(ky, km, 0).getDate()); data.entries.forEach(e => { if (e.type === 'out' && e.date.startsWith(k)) a[Number(e.date.slice(8))] = (a[Number(e.date.slice(8))] || 0) + e.amt; });
      Object.keys(fx).forEach(d => fx[d].forEach(x => { a[d] = (a[d] || 0) + Number(x.amt); })); return a; }; // 고정지출도 그날 쓴 돈으로 쳐요
    const cum = (a, n) => { const r = [0]; for (let d = 1; d <= n; d++) r[d] = r[d - 1] + (a[d] || 0); return r; };
    const now = cum(daily(ym), days), last = cum(daily(prev), pdays);
    const nowYm = iso(today).slice(0, 7), upTo = ym === nowYm ? today.getDate() : ym < nowYm ? days : 0;
    const a = now[upTo] || 0, b = last[Math.min(upTo, pdays)] || 0;
    let title;
    if (!upTo) title = '아직 오지 않은 달이에요';
    else if (!b && !a) title = '이번 달 첫 지출을 기록해 보세요';
    else if (!b) title = '지난달 기록이 없어서 비교할 수 없어요';
    else if (a < b * 0.9) title = `지난달보다 ${won(b - a)} 덜 쓰는 중`;
    else if (a > b * 1.1) title = `지난달보다 ${won(a - b)} 더 쓰는 중`;
    else title = '지난달과 비슷하게 쓰는 중';
    if (upTo && ym < nowYm) title = title.replace(' 쓰는 중', ' 썼어요');
    const hl = title.replace(/(\d[\d,]*원)/, '<em>$1</em>'); // 토스처럼 금액만 보라색으로
    return `<div class="cal-pace"><button type="button" class="pace-l" data-goanal><b>${hl}</b><small>분석·고정 지출 보기 ›</small></button>${paceChart(now, last, upTo, days, pdays)}</div>`;
  }
  // 토스 가계부처럼: 이번 달 쌓인 지출(보라 선, 오늘까지)과 지난달(회색)을 작은 그래프로
  function paceChart(now, last, upTo, days, pdays) {
    const W2 = 120, H = 44, max = Math.max(1, last[pdays] || 0, now[upTo] || 0), X = (d, n) => (d / n * W2).toFixed(1), Y = v => (H - 3 - v / max * (H - 8)).toFixed(1);
    const pl = last.map((v, d) => `${X(d, pdays)},${Y(v)}`).join(' ');
    const pn = now.slice(0, upTo + 1).map((v, d) => `${X(d, days)},${Y(v)}`).join(' ');
    return `<svg class="pace-chart" viewBox="0 0 ${W2} ${H}" width="${W2}" height="${H}" aria-hidden="true">
      ${last[pdays] ? `<polygon points="0,${H} ${pl} ${W2},${H}" class="pc-area"/><polyline points="${pl}" class="pc-last"/>` : ''}
      ${upTo ? `<polyline points="${pn}" class="pc-now"/><circle cx="${X(upTo, days)}" cy="${Y(now[upTo])}" r="3.5" class="pc-dot"/>` : ''}</svg>`;
  }
  // 이번 달 예산을 달력 위에서 바로 (뱅크샐러드 가계부처럼)
  function budgetLine(used) {
    if (!data.budget) return '<button type="button" class="cal-bud" data-gobudget><span>이번 달 예산</span><b>설정하기 ›</b></button>';
    const left = data.budget - used, r = Math.min(1, used / data.budget);
    return `<button type="button" class="cal-bud" data-gobudget><span>이번 달 예산 ${won(data.budget)}</span><b class="${left < 0 ? 'over' : ''}">${left < 0 ? `${won(-left)} 넘었어요` : `${won(left)} 남았어요`} ›</b><i class="bud-bar"><u style="width:${(r * 100).toFixed(1)}%" class="${r >= 1 ? 'over' : r >= .8 ? 'warn' : ''}"></u></i></button>`;
  }
  // 내 자산과 연동: 월별 순자산이 늘면 그래프가 오르고, 줄면 내려가요 (빨강 = 늘었어요, 파랑 = 줄었어요)
  function assetGraph(ym) {
    let h = {};
    try { const a = JSON.parse(localStorage.getItem('donsem:assets')); h = a && a.history && typeof a.history === 'object' ? a.history : {}; } catch (e) { h = {}; }
    const [y, m] = ym.split('-').map(Number), pts = [];
    let last = null;
    for (let i = -5; i <= 0; i++) { // 보고 있는 달까지 6개월, 적지 않은 달은 앞 달 값을 이어 써요
      const k = iso(new Date(y, m - 1 + i, 1)).slice(0, 7);
      if (h[k]) last = (Number(h[k].a) || 0) - (Number(h[k].d) || 0);
      if (last !== null) pts.push(last);
    }
    if (!pts.length) return '<button type="button" class="pace-r empty" data-goassets><small>순자산</small><span>내 자산을 적으면<br>그래프가 보여요 ›</span></button>';
    const net = pts[pts.length - 1], diff = pts.length > 1 ? net - pts[pts.length - 2] : 0;
    const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1, W = 120, H = 40;
    const xy = pts.map((v, i) => [pts.length > 1 ? i / (pts.length - 1) * W : W, hi === lo ? H / 2 : H - 4 - (v - lo) / span * (H - 8)]);
    const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : '';
    return `<button type="button" class="pace-r ${cls}" data-goassets aria-label="순자산 ${won(Math.abs(net))}, 지난달보다 ${diff >= 0 ? '늘었어요' : '줄었어요'}">
      <small>순자산 ${diff ? `${diff > 0 ? '+' : '-'}${short(Math.abs(diff))}` : ''}</small>
      <svg class="pace-g" viewBox="-4 0 ${W + 8} ${H}" aria-hidden="true"><polyline points="${xy.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}"/><circle cx="${xy[xy.length - 1][0].toFixed(1)}" cy="${xy[xy.length - 1][1].toFixed(1)}" r="3.5"/></svg></button>`;
  }
  // 고정지출(넷플릭스 같은 구독)을 결제일 칸에 미리 보여 줘요. 가계부에 기록한 달은 지출 금액으로 보여서 빼요
  // 12-18 날짜 칸 → 고정지출을 누르면 그 자리에서 달력 색을 골라요 (고정지출 탭과 같은 색 창)
  function fxColor(id) {
    let f = null; try { f = JSON.parse(localStorage.getItem('donsem:fixed')); } catch (e) { f = null; }
    const it = f && Array.isArray(f.items) ? f.items.find(x => x.id === id) : null;
    if (!it || !window.donsemColorPick) { location.href = '/budget/#fixed'; return; }
    window.donsemColorPick(it.c || '', it.name, c => {
      if (c) it.c = c; else delete it.c;
      try { localStorage.setItem('donsem:fixed', JSON.stringify(f)); } catch (e) { /* 저장 못 해도 괜찮아요 */ }
      window.dispatchEvent(new Event('donsem:fixed-sync')); render();
      if (typeof toast === 'function') toast(c ? `${it.name} 달력 색을 바꿨어요.` : `${it.name} 색을 뺐어요.`);
    });
  }
  // 12-21 지출·수입 기록 색: 직접 고른 색, 없으면 고정지출로 들어온 기록은 그 고정지출 색
  function recCol(e) {
    if (e.c) return e.c;
    const mt = /^fx-(.+)-\d{4}-\d{2}$/.exec(e.id || ''); if (!mt) return '';
    let f = null; try { f = JSON.parse(localStorage.getItem('donsem:fixed')); } catch (x) { f = null; }
    const it = f && Array.isArray(f.items) ? f.items.find(x => x && x.id === mt[1]) : null;
    return it && it.c || '';
  }
  function fixedByDay(y, m, last) {
    let items = [];
    try { const f = JSON.parse(localStorage.getItem('donsem:fixed')); items = f && Array.isArray(f.items) ? f.items : []; } catch (e) { items = []; }
    const ym = `${y}-${String(m).padStart(2, '0')}`, have = new Set(data.entries.map(e => e.id)), out = {};
    items.filter(x => x && Number(x.amt) > 0 && Number(x.day) > 0 && (x.cycle !== 'year' || Number(x.month) === m) && !have.has(`fx-${x.id}-${ym}`))
      .forEach(x => { const d = Math.min(Number(x.day), last); (out[d] = out[d] || []).push(x); });
    return out;
  }
  // 이 달 고정지출 중 오늘까지 지난 것의 합 (지난달은 전부, 다음 달은 0)
  function fixedPaid(y, m) {
    const last = new Date(y, m, 0).getDate(), ym = `${y}-${String(m).padStart(2, '0')}`, now = iso(today).slice(0, 7);
    const upTo = ym < now ? last : ym > now ? 0 : today.getDate(), fx = fixedByDay(y, m, last);
    let sum = 0; for (let d = 1; d <= upTo; d++) (fx[d] || []).forEach(x => { sum += Number(x.amt); });
    return sum;
  }
  function payDayOf(y, m) { // 이 달 월급날 (주말·공휴일이면 그 전 평일로 당겨요, 32는 말일)
    const p = data.payday;
    if (!p) return '';
    const last = new Date(y, m, 0).getDate(), d = new Date(y, m - 1, p.day === 32 ? last : Math.min(p.day, last));
    return iso(p.early !== false ? payEarly(d) : d);
  }
  // 토스 가계부처럼: 칸 아래에 그날 수입(보라)·지출(회색) 금액. 일정이 많으면 첫 번째만 보이고 「+n개」로 줄여요
  const calWon = n => n < 1e6 ? n.toLocaleString('ko-KR') : short(n);
  const calTags = a => a.length > 4 ? a.slice(0, 3).join('') + `<span class="cal-more">+${a.length - 3}개</span>` : a.join(''); // 12-10 칸 테두리를 없애 넓어져서 4개까지 보여요
  // ── 일정 고치기 (네이버 캘린더처럼): 종일·시간, 반복, 장소, 설명, 파일, 알림, 색, 완료, D-day ──
  const PL_REP = { none: '안 함', day: '매일', week: '매주', month: '매달', year: '매년' };
  const PALARM = typeof PL_ALARM !== 'undefined' ? PL_ALARM : { none: '없음' };
  const SV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PI = {
    clock: SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'), rep: SV('<path d="M4 9a7 7 0 0 1 12-3l2 2M20 15a7 7 0 0 1-12 3l-2-2"/><path d="M18 4v4h-4M6 20v-4h4"/>'),
    pin: SV('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'), note: SV('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'),
    clip: SV('<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7L13.5 4a3.4 3.4 0 0 1 4.8 4.8L10 17.1a1.7 1.7 0 0 1-2.4-2.4L15 7.3"/>'), bell: SV('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
    pal: SV('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.9-1.7h2.2A3.8 3.8 0 0 0 20.5 10 8.5 8.5 0 0 0 12 3.5z"/><circle cx="8" cy="11" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="15.5" cy="8" r="1"/>'),
    done: SV('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'), dday: SV('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 8.5v7h1.5a3.5 3.5 0 0 0 0-7z"/>'),
    copy: SV('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>'),
    cal: SV('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'), trash: SV('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  };
  // 일정 색 (네이버 캘린더처럼 색 × 5단계, 12-13부터 11가지 = 55색). c1~c35로 저장하고, 예전 6색(pink 등)도 그대로 보여요
  const PAL = [['#D52A55', '#EA5476', '#FF7F9E', '#FFCFDC', '#FBE4EA'], ['#C7491A', '#E86B3F', '#FF8F66', '#FFD9C2', '#FFEEDD'], ['#C78400', '#E3A100', '#F6BE1A', '#F9EA8E', '#F8F5BF'],
    ['#1C7A6A', '#18A98A', '#52C9A0', '#BEEDD2', '#E2F8E4'], ['#2546AE', '#3D73E3', '#6EA6FF', '#BDDBFF', '#DCEBFC'], ['#5E1DC2', '#7D42E6', '#AE85FF', '#DDC8FF', '#EFE3FF'], ['#4F555C', '#747A80', '#9AA5A8', '#CFD2D3', '#E8E8E8'],
    // 12-13 구글 캘린더처럼 빨강(토마토)·연두(아보카도)·청록(공작)·갈색(코코아) 줄 추가 → c36~c55
    ['#C62828', '#E53935', '#F2645A', '#F9C5C1', '#FDE7E5'], ['#7C9A1E', '#9DB72C', '#C0CA33', '#E2EA9A', '#F3F6D4'], ['#00838F', '#039BE5', '#4FC3F7', '#B3E5FC', '#E1F5FE'], ['#6D4C41', '#8D6E63', '#A88A7D', '#D7CCC8', '#EFEBE9']];
  const PAL_ROWS = [7, 0, 1, 2, 8, 3, 9, 4, 5, 10, 6]; // 보이는 줄 순서
  (() => { if (document.getElementById('pal-css')) return; const st = document.createElement('style'); st.id = 'pal-css'; // 진한 3단계까지는 흰 글씨
    st.textContent = PAL.flat().map((h, i) => `.pc-c${i + 1}{--pc:${h};${i % 5 < 3 ? '--pct:#fff;--pctb:#fff;' : ''}}`).join(''); document.head.append(st); })();
  const GPAL = [['자주', '#AD1457'], ['벚꽃', '#D81B60'], ['플라밍고', '#E67C73'], ['토마토', '#D50000'], ['귤', '#F4511E'], ['호박', '#EF6C00'], ['망고', '#F09300'], ['바나나', '#F6BF26'], ['병아리', '#E4C441'], ['아보카도', '#C0CA33'], ['피스타치오', '#7CB342'], ['바질', '#0B8043'], ['세이지', '#33B679'], ['유칼립투스', '#009688'], ['공작', '#039BE5'], ['코발트', '#4285F4'], ['라벤더', '#7986CB'], ['블루베리', '#3F51B5'], ['바이올렛', '#B39DDB'], ['자수정', '#9E69AF'], ['포도', '#8E24AA'], ['보라', '#7040A1'], ['코코아', '#795548'], ['흑연', '#616161'], ['자작나무', '#A79B8E'], ['먹색', '#2B2B30'],
    ['연분홍', '#F8BBD0'], ['장미', '#F4C7D4'], ['살구', '#FFCCBC'], ['복숭아', '#FFE0B2'], ['연노랑', '#FFF3B0'], ['레몬', '#F5F0A8'], ['연두', '#D7EFC7'], ['민트', '#BFE8E0'], ['연하늘', '#C6E6FA'], ['하늘', '#B9D7F7'], ['연파랑', '#CDD3F0'], ['연보라', '#DCCCF1'], ['라일락', '#EBCDEF'], ['베이지', '#E3D7CF'], ['모래', '#EDE3CC'], ['연회색', '#E4E4E7']];
  const GDARK = 26; // 앞 26개는 진한 색(흰 글씨), 뒤 16개는 연한 색(검은 글씨)
  (() => { if (document.getElementById('gpal-css')) return; const st = document.createElement('style'); st.id = 'gpal-css';
    st.textContent = GPAL.map(([, h], i) => `.pc-g${i + 1}{--pc:${h};${i < GDARK ? '--pct:#fff;--pctb:#fff;' : '--pct:#2B2433;--pctb:#2B2433;'}}`).join(''); document.head.append(st); })();
  const gRow = (cur, i) => `<button type="button" class="pc-g${i + 1}${cur === 'g' + (i + 1) ? ' on' : ''}" data-pec="g${i + 1}"><i></i>${GPAL[i][0]}</button>`;
  const palHTML = cur => `<div class="pe-pal pe-gpal" id="pe-pal" hidden role="group" aria-label="일정 색 고르기"><p>진한 색</p>${GPAL.slice(0, GDARK).map((_, i) => gRow(cur, i)).join('')}<p>연한 색</p>${GPAL.slice(GDARK).map((_, i) => gRow(cur, i + GDARK)).join('')}</div>`;
  let peEl = null, peCur = null, peMode = 'plan';
  const peShell = () => {
    if (peEl) return peEl;
    peEl = document.createElement('div'); peEl.className = 'pe'; peEl.hidden = true;
    peEl.innerHTML = '<div class="pe-dim" data-pex></div><div class="pe-panel" role="dialog" aria-modal="true" aria-labelledby="pe-h"></div>';
    document.body.append(peEl);
    peEl.addEventListener('click', onPe); peEl.addEventListener('change', onPeChange); peEl.addEventListener('input', onPeInput);
    peEl.addEventListener('keydown', e => { if (e.key === 'Escape') closePe(); });
    return peEl;
  };
  const showPe = html => {
    const el = peShell(); el.querySelector('.pe-panel').innerHTML = html; el.hidden = false;
    document.documentElement.classList.add('qa-open'); requestAnimationFrame(() => el.classList.add('show'));
  };
  const closePe = () => { if (!peEl) return; peEl.classList.remove('show'); document.documentElement.classList.remove('qa-open'); setTimeout(() => { peEl.hidden = true; }, 220); peCur = null; };
  const swHTML = (id, on, label) => `<label class="pe-sw"><input type="checkbox" id="${id}"${on ? ' checked' : ''} aria-label="${label}"><i></i></label>`;
  function openPlanEd(id, kind) {
    peMode = 'plan';
    const src = id && plans.find(p => p.id === id);
    peCur = src ? JSON.parse(JSON.stringify(src)) : { id: '', s: selDay || iso(today), e: selDay || iso(today), t: '', c: pColor || 'pink', allDay: true, st: '09:00', et: '10:00', rep: 'none', place: '', memo: '', files: [], alarm: 'none', done: false, dday: false, kind: kind === 'task' ? 'task' : undefined };
    const p = peCur; if (p.allDay === undefined) p.allDay = true; p.files = p.files || [];
    const tk = p.kind === 'task';
    showPe(`<div class="pe-top"><button type="button" class="pe-ib" data-pex aria-label="닫기">✕</button><b id="pe-h">${src ? (tk ? '할 일' : '일정') : (tk ? '새 할 일' : '새 일정')}</b><button type="button" class="pe-ib ok" data-pesave aria-label="저장">✓</button></div>
      <div class="pe-body${tk ? ' is-task' : ''}">
        <div class="pe-name"><i class="pe-dot pc-${p.c}"></i><input id="pe-t" maxlength="30" placeholder="${tk ? '할 일 (예: 동생 픽업)' : '일정 이름 (예: 제주도 여행)'}" value="${esc(p.t)}" autocomplete="off" enterkeyhint="done"></div>
        <div class="pe-kind" role="group" aria-label="일정 또는 할 일"><button type="button" data-pekind="plan"${tk ? '' : ' class="on"'}>일정</button><button type="button" data-pekind="task"${tk ? ' class="on"' : ''}>할 일</button></div>
        <div class="pe-line"><span class="pe-ico">${PI.clock}</span><b>종일</b>${swHTML('pe-all', p.allDay !== false, '종일')}</div>
        <div class="pe-when"><label><input type="date" id="pe-s" value="${p.s}"><input type="time" id="pe-st" value="${p.st || '09:00'}"${p.allDay !== false ? ' hidden' : ''}></label><span class="pe-arr">›</span><label><input type="date" id="pe-e" value="${p.e || p.s}"><input type="time" id="pe-et" value="${p.et || '10:00'}"${p.allDay !== false ? ' hidden' : ''}></label></div>
        <label class="pe-line"><span class="pe-ico">${PI.rep}</span><b>반복</b><select id="pe-rep">${Object.entries(PL_REP).map(([k, v]) => `<option value="${k}"${p.rep === k ? ' selected' : ''}>${v}</option>`).join('')}</select><span class="pe-chev">›</span></label>
        <label class="pe-line pe-nt"><span class="pe-ico">${PI.pin}</span><input id="pe-place" maxlength="40" placeholder="장소" value="${esc(p.place || '')}" autocomplete="off"></label>
        <label class="pe-line top"><span class="pe-ico">${PI.note}</span><textarea id="pe-memo" rows="2" maxlength="500" placeholder="설명">${esc(p.memo || '')}</textarea></label>
        <div class="pe-line pe-nt"><span class="pe-ico">${PI.clip}</span><b>파일</b><label class="pe-add">＋ 사진 넣기<input type="file" id="pe-file" accept="image/*" multiple hidden></label></div>
        <div class="pe-files pe-nt" id="pe-files">${peFilesHTML()}</div>
        <label class="pe-line"><span class="pe-ico">${PI.bell}</span><b>알림</b><select id="pe-alarm">${Object.entries(PALARM).map(([k, v]) => `<option value="${k}"${(p.alarm || 'none') === k ? ' selected' : ''}>${v}</option>`).join('')}</select><span class="pe-chev">›</span></label>
        <p class="pe-hint" id="pe-ahint"${!p.alarm || p.alarm === 'none' ? ' hidden' : ''}>돈셈을 켜 두거나 열면 알려 드려요. 휴대폰 알림을 허락하면 알림으로도 와요.</p>
        <button type="button" class="pe-line pe-cline" data-pecol aria-expanded="false"><span class="pe-ico">${PI.pal}</span><b>색</b><i class="pe-dot pc-${p.c}"></i><span class="pe-chev">›</span></button>
        ${palHTML(p.c)}
        <div class="pe-line pe-nt"><span class="pe-ico">${PI.done}</span><b>완료</b>${swHTML('pe-done', p.done, '완료')}</div>
        <div class="pe-line pe-nt"><span class="pe-ico">${PI.dday}</span><b>D-day 보기</b><small>달력 위에 남은 날을 보여 줘요</small>${swHTML('pe-dday', p.dday, 'D-day 보기')}</div>
        ${src && tk ? `<button type="button" class="pe-tdone${p.done ? ' undo' : ''}" data-petdone>${p.done ? '안 한 걸로 되돌리기' : '완료로 표시'}</button>` : ''}${src ? `<button type="button" class="pe-fb pe-copy" data-pecopy>${PI.copy}다른 날에 복사하기</button>` : ''}<div class="pe-foot">${src ? `<button type="button" class="pe-fb" data-peics>${PI.cal}휴대폰 달력에 넣기</button><button type="button" class="pe-fb del" data-pedel>${PI.trash}지우기</button>` : ''}</div>
      </div>`);
    if (!src) setTimeout(() => { const t = $('pe-t'); if (t) t.focus(); }, 250);
  }
  const peFilesHTML = () => (peCur && peCur.files || []).map((f, i) => `<span class="pe-fl"><img src="${f}" alt="첨부 사진 ${i + 1}"><button type="button" data-pefx="${i}" aria-label="사진 빼기">×</button></span>`).join('');
  const shrinkImg = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .7)); }; im.onerror = no; im.src = u; });
  function readPlanForm() {
    const p = peCur;
    p.t = $('pe-t').value.trim(); p.allDay = $('pe-all').checked; p.s = $('pe-s').value || p.s; p.e = $('pe-e').value || p.s; if (p.e < p.s) p.e = p.s;
    p.st = $('pe-st').value || '09:00'; p.et = $('pe-et').value || p.st; if (p.s === p.e && p.et < p.st) p.et = p.st;
    p.rep = $('pe-rep').value; p.place = $('pe-place').value.trim(); p.memo = $('pe-memo').value.trim(); p.alarm = $('pe-alarm').value; p.done = $('pe-done').checked; p.dday = $('pe-dday').checked;
    return p;
  }
  function savePlanEd() {
    const p = readPlanForm();
    if (!p.t) { toast(p.kind === 'task' ? '할 일을 적어 주세요.' : '일정 이름을 적어 주세요.'); $('pe-t').focus(); return; }
    if (p.kind !== 'task') delete p.kind;
    { const o = p.id && plans.find(x => x.id === p.id); if (o && (o.rep || 'none') !== p.rep) { delete p.skip; delete p.until; } } // 반복 방법을 바꾸면 「이번만 지우기」 표시는 새로 시작해요
    if (!p.id) { p.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); plans.push(p); } else plans = plans.map(x => x.id === p.id ? p : x);
    if (p.kind !== 'task') pColor = p.c; savePlans(); closePe(); render(); toast(`「${p.t}」 ${p.kind === 'task' ? '할 일' : '일정'}을 저장했어요.`);
  }
  // ── 지출·수입 기록 고치기 ──
  function openRecEd(id) {
    peMode = 'rec';
    const src = data.entries.find(x => x.id === id); if (!src) return;
    peCur = { ...src };
    const r = peCur;
    showPe(`<div class="pe-top"><button type="button" class="pe-ib" data-pex aria-label="닫기">✕</button><b id="pe-h">${r.type === 'in' ? '수입' : '지출'} 고치기</b><button type="button" class="pe-ib ok" data-pesave aria-label="저장">✓</button></div>
      <div class="pe-body">
        <div class="seg pe-type"><button type="button" data-pet="out" class="${r.type === 'out' ? 'on' : ''}">지출</button><button type="button" data-pet="in" class="${r.type === 'in' ? 'on' : ''}">수입</button></div>
        <div class="field pe-amt"><input id="pe-amt" inputmode="numeric" value="${r.amt.toLocaleString('ko-KR')}" aria-label="금액" autocomplete="off"><span>원</span></div>
        <div class="chips pe-cats" id="pe-cats">${peCatsHTML()}</div>
        <label class="pe-line"><span class="pe-ico">${PI.cal}</span><b>날짜</b><input type="date" id="pe-date" value="${r.date}"></label>
        <label class="pe-line"><span class="pe-ico">${PI.note}</span><input id="pe-rmemo" maxlength="40" placeholder="메모 (예: 점심 김밥)" value="${esc(r.memo || '')}" autocomplete="off"></label>
        ${data.pays.length ? `<div class="pe-line pe-payl" id="pe-payl"${r.type === 'out' ? '' : ' hidden'}><span class="pe-ico" aria-hidden="true">💳</span><div class="chips" id="pe-pays">${pePaysHTML()}</div></div>` : ''}
        <div class="pe-line" id="pe-impl"${r.type === 'out' ? '' : ' hidden'}><span class="pe-ico" aria-hidden="true">⚡</span><b>충동구매</b><small>통계에서 따로 모아 봐요</small>${swHTML('pe-imp', !!r.imp, '충동구매로 표시')}</div>
        <button type="button" class="pe-line pe-cline" data-pecol aria-expanded="false"><span class="pe-ico">${PI.pal}</span><b>색</b><i class="pe-dot${r.c ? ' pc-' + esc(r.c) : ''}"></i><span class="pe-chev">›</span></button>
        ${palHTML(r.c || '').replace(/<\/div>$/, '<button type="button" class="pe-nocol" data-pec="">색 없이 (회색)</button></div>')}
        <div class="pe-foot"><button type="button" class="pe-fb del" data-pedel>${PI.trash}이 기록 지우기</button></div>
      </div>`);
  }
  const pePaysHTML = () => data.pays.map(p => `<button type="button" class="${p.id === peCur.pay ? 'on' : ''}" data-pepay="${esc(p.id)}">${esc(p.name)}</button>`).join('') + `<button type="button" class="${data.pays.some(p => p.id === peCur.pay) ? '' : 'on'}" data-pepay="">선택 안 함</button>`;
  const peCatsHTML = () => CATS[peCur.type].map(c => `<button type="button" class="${c === peCur.cat ? 'on' : ''}" data-pecat="${esc(c)}">${typeof catIcon === 'function' ? catIcon(c) : ''}${esc(c)}</button>`).join('');
  function saveRecEd() {
    const r = peCur, amt = Math.round(Number(String($('pe-amt').value).replace(/[^0-9]/g, '')));
    if (!amt) { toast('금액을 넣어 주세요.'); $('pe-amt').focus(); return; }
    if (amt > MAX_REC) { toast('1,000억 원보다 큰 금액은 넣을 수 없어요.'); return; }
    r.amt = amt; r.date = $('pe-date').value || r.date; r.memo = $('pe-rmemo').value.trim().slice(0, 40);
    if (!CATS[r.type].includes(r.cat)) r.cat = CATS[r.type][0];
    if (r.type === 'out' && $('pe-imp') && $('pe-imp').checked) r.imp = 1; else delete r.imp;
    if (!(r.type === 'out' && r.pay && data.pays.some(p => p.id === r.pay))) delete r.pay;
    if (!r.c) delete r.c;
    data.entries = data.entries.map(x => x.id === r.id ? r : x);
    if (r.date.slice(0, 7) !== month) { month = r.date.slice(0, 7); } selDay = r.date;
    if (save()) { closePe(); render(); toast('기록을 고쳤어요.'); }
  }
  function onPe(e) {
    const b = e.target.closest('[data-pekind],[data-petdone],[data-pex],[data-pesave],[data-pedel],[data-peics],[data-pec],[data-pefx],[data-pet],[data-pecat],[data-pecol],[data-pepay],[data-pecopy]'); if (!b) return;
    if (!peCur && !b.hasAttribute('data-pex')) return; // 12-22 창이 닫히는 0.2초 사이에 저장을 또 누르면 오류가 나던 것
    if (b.dataset.pekind) { peCur.kind = b.dataset.pekind === 'task' ? 'task' : undefined; const tk = !!peCur.kind; peEl.querySelectorAll('[data-pekind]').forEach(x => x.classList.toggle('on', x === b)); peEl.querySelector('.pe-body').classList.toggle('is-task', tk); const h = $('pe-h'); if (h) h.textContent = (h.textContent.startsWith('새') ? '새 ' : '') + (tk ? '할 일' : '일정'); $('pe-t').placeholder = tk ? '할 일 (예: 동생 픽업)' : '일정 이름 (예: 제주도 여행)'; return; }
    if (b.hasAttribute('data-petdone')) { const p = readPlanForm(); p.done = !p.done; plans = plans.map(x => x.id === p.id ? p : x); savePlans(); closePe(); render(); toast(p.done ? `「${p.t}」 완료!` : `「${p.t}」을 안 한 걸로 되돌렸어요.`); return; }
    if (b.hasAttribute('data-pecol')) { const pal = $('pe-pal'); pal.hidden = !pal.hidden; b.setAttribute('aria-expanded', String(!pal.hidden)); if (!pal.hidden) pal.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (b.hasAttribute('data-pepay')) { peCur.pay = b.dataset.pepay; $('pe-pays').innerHTML = pePaysHTML(); return; }
    if (b.hasAttribute('data-pecopy')) { openCopy(readPlanForm()); return; }
    if (b.hasAttribute('data-pex')) closePe();
    else if (b.hasAttribute('data-pesave')) (peMode === 'plan' ? savePlanEd : saveRecEd)();
    else if (b.hasAttribute('data-pedel')) {
      if (peMode === 'plan') { const o = plans.find(x => x.id === peCur.id); if (o && o.rep && o.rep !== 'none') { openRepDel(o); return; } if (!confirm(`「${peCur.t}」 ${peCur.kind === 'task' ? '할 일' : '일정'}을 지울까요?`)) return; plans = plans.filter(x => x.id !== peCur.id); savePlans(); toast('일정을 지웠어요.'); }
      else { if (!confirm(`${peCur.cat} ${won(peCur.amt)} 기록을 지울까요?`)) return; data.entries = data.entries.filter(x => x.id !== peCur.id); save(); toast('기록을 지웠어요.'); }
      closePe(); render();
    }
    else if (b.hasAttribute('data-peics')) { if (typeof planIcs === 'function') planIcs(readPlanForm()); }
    else if (b.hasAttribute('data-pec') && peMode !== 'color') { peCur.c = b.dataset.pec; peEl.querySelectorAll('[data-pec]').forEach(x => x.classList.toggle('on', x === b)); peEl.querySelectorAll('.pe-dot').forEach(d => { d.className = `pe-dot${peCur.c ? ' pc-' + peCur.c : ''}`; }); $('pe-pal').hidden = true; }
    else if (b.dataset.pefx !== undefined) { peCur.files.splice(Number(b.dataset.pefx), 1); $('pe-files').innerHTML = peFilesHTML(); }
    else if (b.dataset.pet) { peCur.type = b.dataset.pet; peCur.cat = CATS[peCur.type][0]; peEl.querySelectorAll('[data-pet]').forEach(x => x.classList.toggle('on', x === b)); $('pe-cats').innerHTML = peCatsHTML(); $('pe-h').textContent = `${peCur.type === 'in' ? '수입' : '지출'} 고치기`; if ($('pe-impl')) $('pe-impl').hidden = peCur.type !== 'out'; if ($('pe-payl')) $('pe-payl').hidden = peCur.type !== 'out'; }
    else if (b.dataset.pecat) { peCur.cat = b.dataset.pecat; $('pe-cats').innerHTML = peCatsHTML(); }
  }
  async function onPeChange(e) {
    const t = e.target;
    if (t.id === 'pe-all') { peEl.querySelectorAll('#pe-st, #pe-et').forEach(x => { x.hidden = t.checked; }); }
    else if (t.id === 'pe-s') { const en = $('pe-e'); if (en.value < t.value) en.value = t.value; en.min = t.value; }
    else if (t.id === 'pe-alarm') {
      $('pe-ahint').hidden = t.value === 'none';
      if (t.value !== 'none' && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (err) { /* 허락 창이 안 뜨는 기기 */ } }
    }
    else if (t.id === 'pe-file' && t.files.length) {
      for (const f of [...t.files].slice(0, 3 - peCur.files.length)) { try { peCur.files.push(await shrinkImg(f)); } catch (err) { toast('사진을 넣지 못했어요.'); } }
      if (t.files.length && peCur.files.length >= 3) toast('사진은 3장까지 넣을 수 있어요.');
      $('pe-files').innerHTML = peFilesHTML(); t.value = '';
    }
  }
  function onPeInput(e) { if (e.target.id === 'pe-amt') { const d = e.target.value.replace(/[^0-9]/g, ''); e.target.value = d ? Number(d).toLocaleString('ko-KR') : ''; } }
  // D-day: 「D-day 보기」를 켠 일정은 달력 위에 남은 날을 보여 줘요
  function ddayHTML() {
    const t0 = iso(today), list = [];
    plans.filter(p => p.dday && !p.done).forEach(p => {
      for (let i = 0; i <= 400; i++) { const d = new Date(today); d.setDate(d.getDate() + i); const k = iso(d), o = typeof planOcc === 'function' ? planOcc(p, k) : null; if (o && (o.s === k || (i === 0 && o.s <= t0))) { list.push({ p, n: o.s <= t0 ? 0 : i }); break; } }
    });
    if (!list.length) return '';
    return `<div class="dday-row">${list.sort((a, b) => a.n - b.n).slice(0, 4).map(x => `<button type="button" class="dday pc-${x.p.c}" data-pedit="${esc(x.p.id)}"><b>${x.n ? `D-${x.n}` : 'D-DAY'}</b>${esc(x.p.t)}</button>`).join('')}</div>`;
  }


  // ── 1-1 (2027) 노션 캘린더에서 배운 편한 기능 3가지: 못 끝낸 할 일 넘기기 · 반복 일정 이번만 지우기 · 끌어서 옮기기와 복사 ──
  const addD = (k, n) => { const d = new Date(k + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const gapD = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  const koD = (k, w) => `${Number(k.slice(5, 7))}월 ${Number(k.slice(8))}일${w ? ` ${W[new Date(k + 'T00:00:00').getDay()]}요일` : ''}`;
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  // 아래에 잠깐 뜨는 「되돌리기」 줄
  let udEl = null, udT = 0;
  function undoBar(msg, before) {
    if (!udEl) { udEl = document.createElement('div'); udEl.className = 'ud-bar'; udEl.setAttribute('role', 'status'); document.body.append(udEl); }
    udEl.innerHTML = `<span>${esc(msg)}</span><button type="button">되돌리기</button>`; udEl.classList.add('show');
    udEl.querySelector('button').onclick = () => { plans = before; savePlans(); udEl.classList.remove('show'); render(); toast('되돌렸어요.'); };
    clearTimeout(udT); udT = setTimeout(() => udEl.classList.remove('show'), 6000);
  }
  // ① 못 끝낸 할 일: 지난 7일 안에 못 끝낸 것만 (반복하는 할 일은 빼요)
  const LATE_KEY = 'donsem:late-off';
  const lateList = () => { const t = iso(today), from = addD(t, -7); return plans.filter(p => p.kind === 'task' && !p.done && (!p.rep || p.rep === 'none') && (p.e || p.s) < t && (p.e || p.s) >= from).sort((a, b) => b.s.localeCompare(a.s)); };
  function lateHTML() {
    const t = iso(today); if (month !== t.slice(0, 7)) return '';
    try { if (localStorage.getItem(LATE_KEY) === t) return ''; } catch (e) { /* 기억 못 해도 괜찮아요 */ }
    const l = lateList(); if (!l.length) return '';
    const y = l.every(p => (p.e || p.s) === addD(t, -1));
    return `<div class="late-card"><div class="late-h"><img src="/img/semi/checklist.png" alt="" width="40" height="40"><div><b>${y ? '어제 ' : ''}못 끝낸 할 일이 ${l.length}개 있어요</b><small>오늘로 옮겨 둘까요?</small></div><button type="button" class="late-x" data-late="off" aria-label="오늘은 그만 보기">✕</button></div>
      <ul>${l.slice(0, 3).map(p => `<li><button type="button" class="late-ck" data-late="done" data-id="${esc(p.id)}" aria-label="${esc(p.t)} 끝냈어요"></button><span><b>${esc(p.t)}</b>${y ? '' : `<small>${koD(p.e || p.s)}</small>`}</span><button type="button" class="late-go" data-late="one" data-id="${esc(p.id)}" aria-label="${esc(p.t)} 오늘로 옮기기">오늘로</button></li>`).join('')}</ul>${l.length > 3 ? `<p class="late-more">그 밖에 ${l.length - 3}개 더 있어요</p>` : ''}
      ${l.length > 1 ? `<button type="button" class="late-all" data-late="all">${l.length}개 모두 오늘로 옮기기</button>` : ''}</div>`;
  }
  function onLate(e) {
    const b = e.target.closest('[data-late]'); if (!b) return false;
    const k = b.dataset.late, t = iso(today), before = plans, id = b.dataset.id, one = plans.find(p => p.id === id);
    if (k === 'off') { try { localStorage.setItem(LATE_KEY, t); } catch (err) { /* 저장 못 하면 다음에 또 보여요 */ } render(); return true; }
    const ids = k === 'all' ? lateList().map(p => p.id) : [id];
    plans = plans.map(p => !ids.includes(p.id) ? p : k === 'done' ? { ...p, done: true } : { ...p, s: t, e: addD(t, gapD(p.s, p.e || p.s)) });
    savePlans(); render();
    undoBar(k === 'done' ? `「${one.t}」 완료!` : k === 'all' ? `${ids.length}개를 오늘로 옮겼어요` : `「${one.t}」 오늘로 옮겼어요`, before);
    return true;
  }
  // 아래에서 올라오는 고르기 창 (PC는 가운데)
  let psEl = null, psFrom = null;
  const closePs = () => { if (!psEl) return; const el = psEl; psEl = null; el.classList.remove('show'); setTimeout(() => el.remove(), 220); if (psFrom && psFrom.isConnected) psFrom.focus({ preventScroll: true }); };
  function openPs(title, html, onPick) {
    closePs(); psFrom = document.activeElement;
    const el = psEl = document.createElement('div'); el.className = 'ps';
    el.innerHTML = `<div class="ps-dim" data-psx></div><div class="ps-panel" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">${html}</div>`;
    document.body.append(el); el.offsetHeight; el.classList.add('show'); el.querySelector('.ps-panel').focus({ preventScroll: true });
    el.addEventListener('click', e => { if (e.target.closest('[data-psx]')) closePs(); else onPick(e, el); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closePs(); } });
  }
  const psOpt = (k, on, t, s) => `<button type="button" class="ps-opt${on ? ' on' : ''}" data-ps="${k}" aria-pressed="${!!on}"><span><b>${t}</b><small>${s}</small></span><i></i></button>`;
  const psPick = (el, b) => el.querySelectorAll('.ps-opt').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  // 지금 보고 있는 날에 걸친 회차의 시작일 (없으면 오늘부터 가장 가까운 회차)
  function occOf(p) {
    if (!p.rep || p.rep === 'none') return p.s;
    const at = k => { const o = typeof planOcc === 'function' ? planOcc(p, k) : null; return o && o.s; };
    const hit = selDay && at(selDay); if (hit) return hit;
    for (let i = 0; i <= 400; i++) { const o = at(addD(iso(today), i)); if (o) return o; }
    return p.s;
  }
  // ② 반복 일정 지우기: 이번만 / 앞으로 모두 / 전부
  function openRepDel(p) {
    const o = occOf(p), first = o <= p.s, LB = { one: '이번만 지우기', next: '앞으로 모두 지우기', all: '전부 지우기' }; let pick = 'one';
    const d0 = new Date(p.s + 'T00:00:00'), how = { day: '매일', week: `매주 ${W[d0.getDay()]}요일마다`, month: `매달 ${d0.getDate()}일마다`, year: `매년 ${koD(p.s)}마다` }[p.rep];
    openPs('반복 일정 지우기', `<h3>「${esc(p.t)}」 지울까요?</h3><p>${how} 반복되는 ${p.kind === 'task' ? '할 일' : '일정'}이에요.</p>
      ${psOpt('one', true, LB.one, `${koD(o)} 것만 빠져요`)}${first ? '' : psOpt('next', false, LB.next, `${koD(o)}부터 없어지고, 그 전 것은 남아요`)}${psOpt('all', false, LB.all, '지난 것까지 모두 없어져요')}
      <button type="button" class="ps-main" data-psgo>${LB.one}</button><button type="button" class="ps-sub" data-psx>취소</button>`, (e, el) => {
      const b = e.target.closest('[data-ps]');
      if (b) { pick = b.dataset.ps; psPick(el, b); el.querySelector('[data-psgo]').textContent = LB[pick]; return; }
      if (!e.target.closest('[data-psgo]')) return;
      const before = plans;
      plans = pick === 'all' ? plans.filter(x => x.id !== p.id) : plans.map(x => x.id !== p.id ? x : pick === 'one' ? { ...x, skip: [...(x.skip || []), o] } : { ...x, until: addD(o, -1) });
      savePlans(); closePs(); closePe(); render();
      undoBar(pick === 'one' ? `${koD(o)} 것만 지웠어요` : pick === 'next' ? `${koD(o)}부터 모두 지웠어요` : `「${p.t}」 전부 지웠어요`, before);
    });
  }
  // ③-1 다른 날에 복사하기: 다음 주 / 다음 달 / 날짜 직접 고르기(여러 날)
  const single = (p, s) => { const q = JSON.parse(JSON.stringify(p)), len = gapD(p.s, p.e || p.s); delete q.skip; delete q.until; return { ...q, id: newId(), s, e: addD(s, len), rep: 'none' }; };
  function openCopy(p) {
    if (!p.t) { toast('이름을 먼저 적어 주세요.'); return; }
    const base = occOf(p), [y, m, d] = base.split('-').map(Number), wk = addD(base, 7), mo = iso(new Date(y, m, Math.min(d, new Date(y, m + 1, 0).getDate())));
    let pick = 'wk', days = [], cm = base.slice(0, 7);
    const grid = () => { const [gy, gm] = cm.split('-').map(Number), f = new Date(gy, gm - 1, 1).getDay(), n = new Date(gy, gm, 0).getDate();
      return `<div class="ps-mh"><button type="button" data-pm="-1" aria-label="이전 달">‹</button><b>${gy}년 ${gm}월</b><button type="button" data-pm="1" aria-label="다음 달">›</button></div><div class="ps-grid">${[...W].map(w => `<span>${w}</span>`).join('')}${'<span></span>'.repeat(f)}${Array.from({ length: n }, (_, i) => { const k = `${cm}-${String(i + 1).padStart(2, '0')}`; return `<button type="button" data-pday="${k}" class="${days.includes(k) ? 'on' : ''}" aria-pressed="${days.includes(k)}" aria-label="${koD(k, 1)}"${k === base ? ' disabled' : ''}>${i + 1}</button>`; }).join('')}</div>`; };
    const list = () => pick === 'wk' ? [wk] : pick === 'mo' ? [mo] : days;
    const label = () => { const l = list(); return !l.length ? '날짜를 골라 주세요' : l.length === 1 ? `${koD(l[0])}에 복사하기` : `날짜 ${l.length}개에 복사하기`; };
    openPs('다른 날에 복사하기', `<h3>언제로 복사할까요?</h3><p>「${esc(p.t)}」 ${p.allDay === false && p.st ? `${Number(p.st.slice(0, 2)) < 12 ? '오전' : '오후'} ${Number(p.st.slice(0, 2)) % 12 || 12}:${p.st.slice(3)} 시간 ` : ''}그대로 넣어요.</p>
      ${psOpt('wk', true, '다음 주 같은 요일', koD(wk, 1))}${psOpt('mo', false, mo.slice(8) === base.slice(8) ? '다음 달 같은 날' : '다음 달 마지막 날', koD(mo, 1))}${psOpt('my', false, '날짜 직접 고르기', '여러 날을 골라도 돼요')}<div class="ps-cal" hidden></div>
      <button type="button" class="ps-main" data-psgo>${label()}</button><button type="button" class="ps-sub" data-psx>취소</button>`, (e, el) => {
      const b = e.target.closest('[data-ps],[data-pm],[data-pday],[data-psgo]'); if (!b) return; const cal = el.querySelector('.ps-cal'), go = el.querySelector('[data-psgo]');
      if (b.hasAttribute('data-psgo')) {
        const l = list(); if (!l.length) return;
        const before = plans; plans = plans.concat(l.map(k => ({ ...single(p, k), done: false, dday: false })));
        savePlans(); closePs(); closePe(); render(); undoBar(l.length === 1 ? `${koD(l[0])}에 복사했어요` : `날짜 ${l.length}개에 복사했어요`, before); return;
      }
      if (b.dataset.ps) { pick = b.dataset.ps; psPick(el, b); cal.hidden = pick !== 'my'; if (pick === 'my') { cal.innerHTML = grid(); go.scrollIntoView({ block: 'nearest' }); } }
      else if (b.dataset.pm) { const [gy, gm] = cm.split('-').map(Number); cm = iso(new Date(gy, gm - 1 + Number(b.dataset.pm), 1)).slice(0, 7); cal.innerHTML = grid(); }
      else { const k = b.dataset.pday; days = days.includes(k) ? days.filter(x => x !== k) : days.concat(k).sort(); cal.innerHTML = grid(); }
      go.textContent = label(); go.disabled = !list().length;
    });
  }
  // ③-2 끌어서 옮기기: 휴대폰은 0.4초 꾹 누른 뒤, PC는 마우스로 바로. 반복 일정은 그 회차만 옮겨요
  function movePlan(id, occ, to) {
    const p = plans.find(x => x.id === id); if (!p || to === occ) return;
    const before = plans, rep = p.rep && p.rep !== 'none';
    plans = rep ? plans.map(x => x.id === id ? { ...x, skip: [...(x.skip || []), occ] } : x).concat(single(p, to)) : plans.map(x => x.id === id ? { ...x, s: to, e: addD(to, gapD(x.s, x.e || x.s)) } : x);
    savePlans(); render(); undoBar(`${koD(to)}로 ${rep ? '이번만 ' : ''}옮겼어요`, before);
  }
  { const box = $('b-cal'); let st = null, hold = 0, ghost = null, hint = null, raf = 0, block = 0;
    const cellAt = (x, y) => { if (phone.matches && y > innerHeight - 92) return null; return [...box.querySelectorAll('.cal-day')].find(c => { const r = c.getBoundingClientRect(); return x >= r.left && x < r.right && y >= r.top && y < r.bottom; }) || null; };
    const paint = () => {
      ghost.style.left = `${st.x - st.dx}px`; ghost.style.top = `${st.y - st.dy}px`;
      const c = cellAt(st.x, st.y); box.querySelectorAll('.cal-day.drop').forEach(x => x !== c && x.classList.remove('drop')); if (c) c.classList.add('drop');
      st.to = c ? addD(c.dataset.day, -st.off) : null;
      hint.textContent = !st.to ? '날짜 위에 놓아 주세요' : st.to === st.occ ? '다른 날짜로 끌어 주세요' : `${koD(st.to, 1)}로 옮겨요`;
    };
    const scroll = () => { if (!ghost) return; const up = st.y < 90, dn = st.y > innerHeight - (phone.matches ? 130 : 60); if (up || dn) { window.scrollBy(0, up ? -7 : 7); paint(); } raf = requestAnimationFrame(scroll); };
    const begin = () => {
      const el = st.el, r = el.getBoundingClientRect(), w = Math.min(r.width, 190), c = cellAt(st.x, st.y) || el.closest('.cal-day');
      st.off = Math.max(0, gapD(st.occ, c.dataset.day)); st.dx = Math.min(st.x - r.left, w - 8); st.dy = st.y - r.top + (st.touch ? 26 : 0); // 손가락에 가리지 않게 위로 조금 띄워요
      ghost = el.cloneNode(true); ghost.className += ' drag-ghost'; ghost.removeAttribute('data-drag'); ghost.style.cssText = `width:${w}px;height:${r.height}px`;
      hint = document.createElement('div'); hint.className = 'drag-hint'; document.body.append(ghost, hint);
      box.querySelectorAll('[data-drag]').forEach(x => x.classList.toggle('dragging', x.dataset.drag === el.dataset.drag && x.dataset.occ === st.occ));
      document.documentElement.classList.add('dragging-plan'); try { if (st.touch && navigator.vibrate) navigator.vibrate(12); } catch (e) { /* 진동이 없는 기기 */ }
      paint(); raf = requestAnimationFrame(scroll);
    };
    const end = drop => {
      clearTimeout(hold); if (!st) return; const s = st; st = null; if (!ghost) return;
      cancelAnimationFrame(raf); ghost.remove(); hint.remove(); ghost = hint = null; block = Date.now() + 500;
      document.documentElement.classList.remove('dragging-plan'); box.querySelectorAll('.drop, .dragging').forEach(x => x.classList.remove('drop', 'dragging'));
      if (drop && s.to) movePlan(s.el.dataset.drag, s.occ, s.to);
    };
    const start = (el, x, y, touch) => { st = { el, x, y, x0: x, y0: y, touch, occ: el.dataset.occ, to: null }; };
    box.addEventListener('touchstart', e => { const el = e.target.closest('[data-drag]'); if (!el || e.touches.length > 1) { end(false); return; } const t = e.touches[0]; start(el, t.clientX, t.clientY, true); clearTimeout(hold); hold = setTimeout(begin, 400); }, { passive: true });
    box.addEventListener('touchmove', e => { if (!st) return; const t = e.touches[0]; st.x = t.clientX; st.y = t.clientY; if (ghost) { e.preventDefault(); paint(); } else if (Math.hypot(st.x - st.x0, st.y - st.y0) > 8) end(false); }, { passive: false });
    box.addEventListener('touchend', e => { if (ghost) e.preventDefault(); end(true); }, { passive: false });
    box.addEventListener('touchcancel', () => end(false));
    box.addEventListener('contextmenu', e => { if (st && st.touch) e.preventDefault(); });
    box.addEventListener('mousedown', e => { const el = e.button === 0 && e.target.closest('[data-drag]'); if (el) start(el, e.clientX, e.clientY, false); });
    document.addEventListener('mousemove', e => { if (!st || st.touch) return; st.x = e.clientX; st.y = e.clientY; if (ghost) paint(); else if (Math.hypot(st.x - st.x0, st.y - st.y0) > 5) begin(); });
    document.addEventListener('mouseup', () => { if (st && !st.touch) end(true); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ghost) end(false); });
    box.addEventListener('click', e => { if (Date.now() < block) { block = 0; e.preventDefault(); e.stopPropagation(); } }, true); // 놓은 뒤 날짜 창이 열리지 않게
  }

  const clean = n => String(n || '').replace(/\s*\(고정지출\)$/, '');
  // 날짜를 누르면 달력 바로 밑에 그날 한 장 (네이버 캘린더처럼): 왼쪽 이름표 · 색 막대 · 내용 · 오른쪽 금액
  function daySumHTML(list, y, m, last, payKey) {
    if (!selDay || !selDay.startsWith(month)) return '';
    const dt = new Date(selDay + 'T00:00:00'), es = list.filter(e => e.date === selDay).slice().reverse(), fs = fixedByDay(y, m, last)[dt.getDate()] || [];
    const out = es.filter(e => e.type === 'out').reduce((a, e) => a + e.amt, 0) + fs.reduce((a, x) => a + Number(x.amt), 0), inn = es.filter(e => e.type === 'in').reduce((a, e) => a + e.amt, 0);
    const wd = d => `${d.getMonth() + 1}. ${d.getDate()}.(${W[d.getDay()]})`, dd = k => wd(new Date(k + 'T00:00:00'));
    const row = (lab, bar, title, sub, right, act, ico = '') => `<li class="ds-row${act ? ' tap' : ''}"${act ? ` ${act} role="button" tabindex="0"` : ''}><span class="ds-lab">${lab}</span><i class="ds-bar ${bar}"></i>${ico}<div class="ds-txt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right || ''}${act ? '<span class="ds-go" aria-hidden="true">›</span>' : ''}</li>`;
    const rows = [
      ...plansOn(selDay).map(p => row(p.allDay === false && p.st ? `${p.st}<small>${p.et || ''}</small>` : '종일', `pc-${p.c}`, `${p.done ? '✓ ' : ''}${esc(p.t)}`,
        [p.e && p.e !== p.s ? `${dd(p.s)} - ${dd(p.e)}` : '', p.rep && p.rep !== 'none' ? `↻ ${PL_REP[p.rep]}` : '', p.place ? `📍 ${esc(p.place)}` : ''].filter(Boolean).join(' · '),
        `${p.files && p.files.length ? '<span class="ds-clip" title="첨부 파일">📎</span>' : ''}${p.alarm && p.alarm !== 'none' ? '<span class="ds-clip" title="알림">🔔</span>' : ''}`, `data-pedit="${esc(p.id)}"`).replace('class="ds-row', `class="ds-row${p.done ? ' done' : ''}`)),
      ...(selDay === payKey ? [row('종일', 'ds-pay', '💰 월급날', '', '')] : []),
      ...mcOn(selDay).map(e => row('종일', `ds-mc ${MC_TAG[e.tag] || ''}`, esc(e.t), `<span class="ds-why">${esc(e.ex || e.who || '')}</span><span class="ds-link">${esc(e.tag)} · ${esc(e.go ? e.go[1] : '돈 달력')}${!e.go || /계산기$/.test(e.go[1]) ? '에서 보기' : ''} ›</span>`, '', `data-mcgo="${esc(e.go ? e.go[0] : '/money-calendar/')}"`).replace('class="ds-row', 'class="ds-row mc')), // 누르면 관련 계산기로
      ...fs.map(x => row('고정지출', `ds-fx${x.c ? ' pc-' + esc(x.c) : ''}`, esc(x.name || x.cat || '고정지출'), `${esc(x.cat || '구독')} · 색 바꾸기`, `<em class="ds-amt out">-${won(Number(x.amt))}</em>`, `data-fxgo="${esc(x.id)}"`, bIco(x.name, 36))),
      ...es.map(e => { const ic = bIco(e.memo, 36); const ec = recCol(e); return row(e.type === 'in' ? '수입' : '지출', (e.type === 'in' ? 'ds-in' : 'ds-out') + (ec ? ' ds-fx pc-' + esc(ec) : ''), ic ? esc(clean(e.memo)) : esc(e.cat), [ic ? esc(e.cat) : e.memo ? esc(e.memo) : '', e.pay && payName(e.pay) ? esc(payName(e.pay)) : '', e.imp ? '⚡ 충동구매' : ''].filter(Boolean).join(' · '), `<em class="ds-amt ${e.type}">${e.type === 'in' ? '+' : '-'}${won(e.amt)}</em>`, `data-eedit="${esc(e.id)}"`, ic); }),
    ];
    const pop = dsPop && phone.matches, anim = pop && dsIn; dsIn = false;
    return `${pop ? `<div class="ds-dim${anim ? ' in' : ''}" data-dsx aria-hidden="true"></div>` : ''}<div class="day-sheet${pop ? ' pop' : ''}${anim ? ' in' : ''}"${pop ? ' role="dialog" aria-modal="true"' : ''}>${pop ? '<button type="button" class="ds-grip-btn" data-dsx aria-label="닫기"><span class="ds-grip"></span></button>' : '<span class="ds-grip" aria-hidden="true"></span>'}
      <div class="ds-head"><b>${dt.getMonth() + 1}. ${dt.getDate()}. ${W[dt.getDay()]}</b>${HOLI[iso(dt)] ? `<em class="ds-hol">${HOLI[iso(dt)]}</em>` : ''}${selDay === iso(today) ? '<em>오늘</em>' : ''}<span class="ds-sum">${out ? `<span class="out">-${won(out)}</span>` : ''}${inn ? `<span class="in">+${won(inn)}</span>` : ''}</span></div>
      ${rows.length ? `<ul class="ds-list">${rows.join('')}</ul>` : '<p class="ds-none">이날은 아무것도 없어요.</p>'}
      <div class="ds-btns"><button type="button" class="ds-add" data-dsrec>＋ 이날 쓴 돈 적기</button><button type="button" class="ds-add line" data-popen>＋ 일정</button></div></div>`;
  }
  // 대한민국 공휴일·대체공휴일 (한국천문연구원 월력요항·인사혁신처 발표, 12-13 확인). 해마다 새 해를 더해요
  const HOLI = (() => { const o = {}; Object.entries({
    2025: '0101 신정|0127 임시공휴일|0128 설 연휴|0129 설날|0130 설 연휴|0301 삼일절|0303 대체공휴일|0505 어린이날|0506 대체공휴일|0603 대통령선거|0606 현충일|0815 광복절|1003 개천절|1005 추석 연휴|1006 추석|1007 추석 연휴|1008 대체공휴일|1009 한글날|1225 크리스마스',
    2026: '0101 신정|0216 설 연휴|0217 설날|0218 설 연휴|0301 삼일절|0302 대체공휴일|0501 노동절|0505 어린이날|0524 부처님오신날|0525 대체공휴일|0603 지방선거|0606 현충일|0717 제헌절|0815 광복절|0817 대체공휴일|0924 추석 연휴|0925 추석|0926 추석 연휴|1003 개천절|1005 대체공휴일|1009 한글날|1225 크리스마스',
    2027: '0101 신정|0206 설 연휴|0207 설날|0208 설 연휴|0209 대체공휴일|0301 삼일절|0501 노동절|0503 대체공휴일|0505 어린이날|0513 부처님오신날|0606 현충일|0717 제헌절|0719 대체공휴일|0815 광복절|0816 대체공휴일|0914 추석 연휴|0915 추석|0916 추석 연휴|1003 개천절|1004 대체공휴일|1009 한글날|1011 대체공휴일|1225 크리스마스|1227 대체공휴일',
  }).forEach(([y, s]) => s.split('|').forEach(x => { o[`${y}-${x.slice(0, 2)}-${x.slice(2, 4)}`] = x.slice(5); })); return o; })();
  function drawCal(list) {
    const [y, m] = month.split('-').map(Number), first = new Date(y, m - 1, 1).getDay(), last = new Date(y, m, 0).getDate();
    const rows = Math.ceil((first + last) / 7), by = {}, fx = fixedByDay(y, m, last);
    list.forEach(e => { const d = by[e.date] = by[e.date] || { in: 0, out: 0 }; d[e.type] += e.amt; });
    const heatMax = Math.max(1, ...Object.values(by).map(d => d.out));
    // 12-13 공휴일이 있는 주는 모든 칸에 이름 줄 자리를 비워 둬서, 여러 날 일정 막대가 공휴일 이름을 덮지 않게 해요
    // 월급날엔 💰 표시 (12-13 무지출 빨간 점은 헷갈려서 없앰)
    const payKeys = [payDayOf(y, m), payDayOf(y, m + 1)], payKey = payKeys.includes(selDay) ? selDay : payKeys[0]; // 1일 월급은 쉬는 날이면 이 달 말로 당겨져요
    let cells = '';
    const focus = selDay && selDay.startsWith(month) ? Number(selDay.slice(8)) : month === iso(today).slice(0, 7) ? today.getDate() : 1;
    const row0 = fold ? Math.floor((first + focus - 1) / 7) : 0, row1 = fold ? row0 + 1 : rows;
    for (let i = row0 * 7; i < row1 * 7; i++) { // 앞뒤 달 날짜도 흐리게 채워서 실제 달력처럼 보여요
      const dt = new Date(y, m - 1, i - first + 1), key = iso(dt), dow = i % 7, own = key.startsWith(month), t = own && by[key];
      const hol = HOLI[key], wkHol = !hol && [0, 1, 2, 3, 4, 5, 6].some(j => HOLI[iso(new Date(y, m - 1, i - dow + j - first + 1))]), ps = plansOn(key), fs = own ? fx[dt.getDate()] || [] : [], ms = own ? mcOn(key) : [];
      const hv = heat && own && t && t.out ? Math.max(.12, Math.sqrt(t.out / heatMax)) : 0; // 제곱근으로 눌러서 작은 지출도 보이게
      const chips = ps.map(p => { const st = p.s === key || dow === 0, en = (p.e || p.s) === key || dow === 6;
        // 여러 날 일정은 이름이 이번 주 끝(또는 일정 끝)까지 이어지게 폭을 넓혀요
        const span = st ? Math.min(Math.round((new Date((p.e || p.s) + 'T00:00:00') - dt) / 864e5), 6 - dow) + 1 : 1;
        return `<span data-drag="${esc(p.id)}" data-occ="${p.s}" class="cal-plan ${p.kind === 'task' ? 'task ' : ''}pc-${p.c}${p.done ? ' done' : ''}${st ? ' st' : ''}${en ? ' en' : ''}${span > 1 ? ' long' : ''}"${span > 1 ? ` style="--span:${span}"` : ''}>${st ? (p.kind === 'task' ? TK_ICO : '') + esc(p.t) : '&nbsp;'}</span>`; });
      cells += `<button type="button"${hv ? ` style="--heat:${hv.toFixed(2)}"` : ''} class="cal-day${hv ? ' hot' : ''}${hol ? ' hol' : ''}${own ? '' : ' out'}${dow === 0 ? ' sun' : dow === 6 ? ' sat' : ''}${key === iso(today) ? ' today' : ''}${key === selDay ? ' sel' : ''}" data-day="${key}" aria-label="${dt.getMonth() + 1}월 ${dt.getDate()}일${hol ? ' ' + hol : ''}${ps.length ? ' 일정 ' + ps.map(p => p.t).join(', ') : ''}${fs.length ? ' 고정지출 ' + fs.map(x => `${x.name || x.cat} ${won(Number(x.amt))}`).join(', ') : ''}${ms.length ? ' 돈 일정 ' + ms.map(e => e.t).join(', ') : ''}${t && t.out ? ` 지출 ${won(t.out)}` : ''}${t && t.in ? ` 수입 ${won(t.in)}` : ''}">
        <span class="cal-n">${dt.getDate()}</span>${hol ? `<span class="cal-hol">${hol}</span>` : wkHol ? '<span class="cal-hol" aria-hidden="true">&nbsp;</span>' : ''}${calTags([...chips, ...(payKeys.includes(key) ? ['<span class="cal-pay">💰 월급</span>'] : []), ...ms.map(e => `<span class="cal-mc ${MC_TAG[e.tag] || ''}">${esc(e.t)}</span>`), ...fs.map(x => `<span class="cal-fx${x.c ? ' fxc pc-' + esc(x.c) : ''}">${bIco(x.name, 13)}${esc(x.name || x.cat || '고정지출')}</span>`), ...(own ? list.filter(e => e.date === key).map(e => { const ec = recCol(e); return `<span class="cal-fx paid${e.type === 'in' ? ' inc' : ''}${ec ? ' fxc pc-' + esc(ec) : ''}">${bIco(e.memo, 13)}${esc(String(e.memo || e.cat).replace(/\s*\(고정지출\)$/, ''))}</span>`; }) : [])])}${(() => { const inn = t ? t.in : 0, out = (t ? t.out : 0) + fs.reduce((a, x) => a + Number(x.amt), 0); return inn || out ? `<span class="cal-amt">${inn ? `<span class="cal-in">+${calWon(inn)}</span>` : ''}${out ? `<span class="cal-out">-${calWon(out)}</span>` : ''}</span>` : ''; })()}</button>`;
    }
    const nowYm = iso(today).slice(0, 7);
    // 토스처럼 달력 위에 이달 지출·수입 합계
    const tot = list.reduce((o, e) => (o[e.type] += e.amt, o), { in: 0, out: fixedPaid(y, m) }); // 오늘까지 지난 고정지출(애플뮤직 같은 구독)도 지출에 넣어요. 아직 안 온 날은 빼요
    const sumHTML = `<div class="cal-sum"><div class="cal-tot"><div><span>지출</span><b>${tot.out ? '-' : ''}${won(tot.out)}</b></div><div><span>수입</span><b>${tot.in ? '+' : ''}${won(tot.in)}</b></div></div></div>`;
    $('b-cal').dataset.th = deco.th;
    $('b-cal').innerHTML = `<div class="cal-paper"><div class="cal-head cal-head2">
        <button type="button" class="cal-title" data-cmtog aria-expanded="${moOpen}" aria-label="달 고르기 열고 닫기"><b>${y}년 ${m}월</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        <span class="cal-pill cal-glass"><button type="button" data-csearch aria-label="일정·기록 찾기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button><button type="button" data-cgo="${nowYm}" aria-label="오늘로 돌아가기"><b class="cal-tdy">${today.getDate()}</b></button></span></div>
      <div class="cal-mwrap${moOpen ? ' open' : ''}"><div><div class="cal-months cal-glass" role="group" aria-label="달 고르기">${monthChips(y, m)}</div></div></div>
      ${sumHTML}${lateHTML()}${ddayHTML()}<div class="cal-week">${[...W].map(w => `<span>${w}</span>`).join('')}</div><div class="cal-grid">${cells}</div><button type="button" class="cal-fold" data-fold aria-expanded="${!fold}">${fold ? '﹀ 달력 펼치기' : '︿ 한 주만 보기'}</button></div>`;
    // 달력 바로 밑: 일정·꾸미기 → (그날 내역) → 놓치면 손해 → 그날 돈 일정
    $('b-cal-mid').innerHTML = daySumHTML(list, y, m, last, payKey);
    document.documentElement.classList.toggle('ds-open', dsPop && phone.matches);
    $('b-cal-more').innerHTML = decoHTML() + lossHTML(month) + mcDayHTML(selDay);
  }
  // ＋ 버튼: 캘린더에서는 누르면 위로 펼쳐져요 (쓴 돈 적기 · 들어온 돈 · 고정지출 · 일정). 쓴 돈 적기는 예전 기록 창 그대로
  (() => {
    const L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    const IT = [['plan', '일정', '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13.5v4M10 15.5h4"/>'],
      ['task', '할 일', '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.2 2.5 2.5 4.9-5"/>'],
      ['out', '쓴 돈 적기', '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="m14.5 5.5 3 3"/>']];
    let dial = null, pass = false;
    const onCal = () => { const t = document.querySelector('[data-ptabs] a.on'); return !t || t.dataset.t === 'cal'; };
    const close = () => { if (!dial) return; dial.classList.remove('show'); document.documentElement.classList.remove('fd-open'); setTimeout(() => { if (dial && !dial.classList.contains('show')) dial.hidden = true; }, 200); };
    const fab = () => document.querySelector('.fab-add');
    const real = then => { pass = true; const f = fab(); if (f) f.click(); pass = false; if (then) setTimeout(then, 80); };
    const open = () => {
      if (!dial) {
        dial = document.createElement('div'); dial.className = 'fd'; dial.hidden = true;
        dial.innerHTML = `<div class="fd-dim" data-fd="x"></div><div class="fd-list" role="menu" aria-label="무엇을 적을까요">${IT.map(([k, t, d]) => `<button type="button" role="menuitem" class="fd-it${k === 'out' ? ' main' : ''}" data-fd="${k}">${L}${d}</svg>${t}</button>`).join('')}</div><button type="button" class="fd-x" data-fd="x" aria-label="닫기">${L}<path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
        document.body.append(dial);
        dial.addEventListener('click', e => { const b = e.target.closest('[data-fd]'); if (!b) return; const k = b.dataset.fd; close();
          if (k === 'plan') openPlanEd();
          else if (k === 'task') openPlanEd(null, 'task');
          else if (k === 'out') real();
          else if (k === 'in') real(() => { const d = document.querySelector('.qa [data-mode="direct"]'); if (d) d.click(); const v = document.querySelector('.qa .qa-type [data-v="in"]'); if (v) v.click(); });
          else if (k === 'fixed') { const t = document.querySelector('[data-ptabs] a[data-t="fixed"]'); if (t) t.click(); setTimeout(() => { const q = $('f-quick'); if (q) { q.scrollIntoView({ block: 'center', behavior: 'smooth' }); q.focus(); } }, 150); } });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && dial && !dial.hidden) close(); });
      }
      dial.hidden = false; document.documentElement.classList.add('fd-open'); requestAnimationFrame(() => dial.classList.add('show'));
    };
    document.addEventListener('click', e => { if (pass || !e.target.closest('.fab-add') || !onCal()) return; e.preventDefault(); e.stopImmediatePropagation(); open(); }, true);
  })();
  // 고정지출 색 고르기: 일정과 같은 42색 목록 (fixed.js가 불러요)
  window.donsemColorPick = (cur, name, done) => {
    peMode = 'color';
    showPe(`<div class="pe-top"><button type="button" class="pe-ib" data-pex aria-label="닫기">‹</button><b id="pe-h">${esc(name)} 색</b><span class="pe-ib"></span></div><div class="pe-body">${palHTML(cur).replace(' hidden role', ' role')}<button type="button" class="pe-nocol" data-pec="">색 없이 (회색)</button></div>`);
    const pal = peEl.querySelector('.pe-body'); const on = pal.querySelector('.on'); if (on) setTimeout(() => on.scrollIntoView({ block: 'center' }), 60);
    pal.addEventListener('click', e => { const b = e.target.closest('[data-pec]'); if (!b) return; e.stopPropagation(); closePe(); done(b.dataset.pec); render(); });
  };
  const calBoxes = ['b-cal', 'b-cal-mid', 'b-cal-more'].map($);
  calBoxes.forEach(box => {
    box.addEventListener('change', e => { if (e.target.id === 'b-jump' && /^\d{4}-\d{2}$/.test(e.target.value)) goMonth(e.target.value); });
    box.addEventListener('keydown', e => { if (e.target.id === 'p-title' && e.key === 'Enter') { e.preventDefault(); addPlan(); } });
    box.addEventListener('input', e => { if (e.target.id === 'p-end' && e.target.value && e.target.value < selDay) e.target.value = selDay; });
    box.addEventListener('click', onCalClick);
    box.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.ds-row.tap')) { e.preventDefault(); e.target.click(); } });
  });
  let moOpen = (() => { try { return localStorage.getItem('donsem:cal-mo') === '1'; } catch (e) { return false; } })(); // 달 줄 펼침 (처음엔 접힘)
  function onCalClick(e) {
    const tg = e.target.closest('[data-cmtog]');
    if (tg) { moOpen = !moOpen; try { localStorage.setItem('donsem:cal-mo', moOpen ? '1' : '0'); } catch (err) { /* 저장 못 해도 괜찮아요 */ } tg.setAttribute('aria-expanded', moOpen); const w = $('b-cal').querySelector('.cal-mwrap'); if (w) { w.classList.toggle('open', moOpen); if (moOpen) { const r = w.querySelector('.cal-months'), on = r && r.querySelector('.on'); if (on) r.scrollLeft = on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2; } } return; }
    if (e.target.id === 'b-jump') { try { e.target.showPicker(); } catch (err) { /* 누르면 바로 열리는 브라우저도 있어요 */ } return; }
    if (e.target.closest('[data-dsx]')) { dsPop = false; render(); return; }
    if (onLate(e) || onPlan(e) || onDeco(e)) return;
    const ed = e.target.closest('[data-pedit], [data-eedit], [data-fxgo], [data-mcgo]');
    if (ed) { if (ed.dataset.mcgo) location.href = ed.dataset.mcgo; else if (ed.dataset.pedit) openPlanEd(ed.dataset.pedit); else if (ed.dataset.eedit) openRecEd(ed.dataset.eedit); else fxColor(ed.dataset.fxgo); return; }
    const d = e.target.closest('[data-eid], [data-dsrec]');
    if (d && d.dataset.eid) {
      const it = data.entries.find(x => x.id === d.dataset.eid);
      if (it && confirm(`${it.date} ${it.cat} ${won(it.amt)} 기록을 지울까요?`)) { data.entries = data.entries.filter(x => x.id !== it.id); save(); render(); }
      return;
    }
    if (d) { // 이날 쓴 돈 적기: 「바로 기록하기」 창을 이 날짜로 열어요
      if (typeof window.openQuickAdd === 'function') window.openQuickAdd(selDay); return;
    }
    const b = e.target.closest('[data-day]');
    if (!b) return;
    if (!b.dataset.day.startsWith(month)) return goMonth(b.dataset.day.slice(0, 7), b.dataset.day);
    selDay = b.dataset.day; planOpen = false; if (phone.matches) { dsPop = true; dsIn = true; } render();
  }
  // 아래로 쓸어내리거나 Esc를 누르면 한 장을 닫아요
  { let y0 = null; const mid = $('b-cal-mid');
    mid.addEventListener('touchstart', e => { const sh = e.target.closest('.day-sheet.pop'); y0 = sh && sh.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    mid.addEventListener('touchmove', e => { if (y0 === null) return; const sh = mid.querySelector('.day-sheet.pop'), dy = e.touches[0].clientY - y0; if (sh) sh.style.transform = dy > 0 ? `translateY(${dy}px)` : ''; }, { passive: true });
    mid.addEventListener('touchend', e => { if (y0 === null) return; const sh = mid.querySelector('.day-sheet.pop'), dy = e.changedTouches[0].clientY - y0; y0 = null; if (!sh) return; if (dy > 90) { dsPop = false; render(); } else sh.style.transform = ''; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && dsPop && !document.querySelector('.pe, .qa.show')) { dsPop = false; render(); } });
    phone.addEventListener('change', () => { if (dsPop) render(); }); }
  $('b-view').addEventListener('click', e => {
    const v = e.target.closest && e.target.closest('[data-v]') && e.target.closest('[data-v]').dataset.v;
    if (!v) return;
    view = v;
    try { localStorage.setItem('donsem:budget-view', v); } catch (err) { /* 저장 안 돼도 괜찮아요 */ }
    render();
  });
  // 내역 검색: 메모·분류·금액으로 모든 달에서 찾아요
  let query = '';
  $('b-q').addEventListener('input', e => { query = e.target.value.trim(); drawHits(); });
  $('b-q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); });
  $('b-q-go').addEventListener('click', () => { if (query) $('b-q').blur(); else $('b-q').focus(); });
  // 12-16 찾기 칸은 가계부 탭 맨 위로 옮겼어요. 찾은 내역은 칸 바로 아래에 보여요
  function drawHits() {
    const ul = $('b-hits'); ul.hidden = !query; if (!query) { ul.innerHTML = ''; return; }
    const list = searchHits(), sum = t => list.filter(e => e.type === t).reduce((a, e) => a + e.amt, 0), out = sum('out'), inn = sum('in');
    ul.innerHTML = list.length ? `<li class="bq-sum"><b>'${esc(query)}' ${list.length}건</b><span>${out ? `<i class="w-out">지출 ${won(out)}</i>` : ''}${out && inn ? ' · ' : ''}${inn ? `<i class="w-in">수입 ${won(inn)}</i>` : ''}</span></li>` + itemsHTML(list, true)
      : `<li class="empty">'${esc(query)}'에 맞는 기록이 없어요.</li>`;
  }
  function searchHits() {
    const q = query.toLowerCase(), qn = q.replace(/[^0-9]/g, '');
    return data.entries.filter(e => (e.memo || '').toLowerCase().includes(q) || e.cat.toLowerCase().includes(q) || (qn && String(e.amt).includes(qn)));
  }
  function drawList(list) {
    const ul = $('b-items');
    $('b-view').hidden = false;
    const cal = view === 'cal';
    $('b-cal').hidden = $('b-cal-mid').hidden = $('b-cal-more').hidden = !cal;
    $('b-view').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
    if (cal) {
      drawCal(list);
      if (!selDay || !selDay.startsWith(month)) { ul.innerHTML = '<li class="empty">날짜를 누르면 그날 내역이 보여요.</li>'; return; }
      ul.innerHTML = ''; return; // 그날 내역은 달력 밑 한 장에 같이 보여요
      list = list.filter(e => e.date === selDay);
      if (!list.length) { ul.innerHTML = ''; return; }
      ul.innerHTML = ''; return; // 그날 내역은 달력 밑 한 장에 같이 보여요
    }
    if (!list.length) {
      ul.innerHTML = `<li class="empty">${month === iso(today).slice(0, 7) ? '이번 달 첫 기록을 남겨 보세요. 위에서 금액과 카테고리만 고르면 돼요.' : '이 달에는 기록이 없어요.'}</li>`;
      return;
    }
    ul.innerHTML = itemsHTML(list);
  }
  function itemsHTML(list, withYear) {
    const days = {};
    list.forEach(e => (days[e.date] = days[e.date] || []).push(e));
    return Object.keys(days).sort().reverse().map(d => {
      const items = days[d].slice().reverse(), dt = new Date(d + 'T00:00:00');
      const out = items.filter(e => e.type === 'out').reduce((s, e) => s + e.amt, 0);
      return `<li class="day"><span>${withYear && dt.getFullYear() !== today.getFullYear() ? `${dt.getFullYear()}년 ` : ''}${dt.getMonth() + 1}월 ${dt.getDate()}일 (${W[dt.getDay()]})</span><span>${out ? '지출 ' + won(out) : ''}</span></li>` +
        items.map(e => { const ic = bIco(e.memo, 32); return `<li class="item">${ic || catIcon(e.cat, 32).replace('cat-ico', 'item-ico')}<div>${ic ? `<b>${esc(clean(e.memo))}</b><span>${esc(e.cat)}</span>` : `<b>${esc(e.cat)}</b>${e.memo ? `<span>${esc(e.memo)}</span>` : ''}`}</div>
          <b class="amt ${e.type}">${e.type === 'in' ? '+' : '-'}${won(e.amt)}</b>
          <button type="button" class="del" data-id="${esc(e.id)}" aria-label="${esc(e.cat)} ${won(e.amt)} 기록 지우기">×</button></li>`; }).join('');
    }).join('');
  }
  ['b-items', 'b-hits'].forEach(k => $(k).addEventListener('click', e => {
    const id = e.target.dataset && e.target.dataset.id;
    if (!id) return;
    const it = data.entries.find(x => x.id === id);
    if (!it || !confirm(`${it.date} ${it.cat} ${won(it.amt)} 기록을 지울까요?`)) return;
    data.entries = data.entries.filter(x => x.id !== id);
    save(); render();
  }));

  function drawBreakdown(list, sumOut) {
    const box = $('b-breakdown');
    if (!sumOut) { box.innerHTML = '<p class="empty">지출을 기록하면 어디에 많이 썼는지 보여 드려요.</p>'; return; }
    const by = {};
    list.filter(e => e.type === 'out').forEach(e => { by[e.cat] = (by[e.cat] || 0) + e.amt; });
    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
    const [topCat, topAmt] = rows[0];
    box.innerHTML = `<p class="insight"><b>한 줄 정리</b>${month === iso(today).slice(0, 7) ? '이번 달은' : `${Number(month.slice(5))}월은`} <strong>${esc(topCat)}</strong>에 가장 많이 썼어요. 전체 지출의 ${Math.round(topAmt / sumOut * 100)}%예요.</p>` +
      rows.map(([c, a]) => `<div class="cat-row"><div class="cat-top"><span>${catIcon(c)}${esc(c)}</span><span><b class="w-out">${won(a)}</b> · ${Math.round(a / sumOut * 100)}%</span></div><div class="bar"><i style="width:${a / topAmt * 100}%"></i></div></div>`).join('');
  }

  // ── 백업 ──
  const stamp = () => iso(new Date()).replace(/-/g, '');
  const readKey = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  $('b-export').addEventListener('click', () => {
    donsemSave(`돈셈-가계부-백업-${stamp()}.json`, JSON.stringify({ app: 'donsem', version: 1, ...data, deco, plans, fixed: readKey('donsem:fixed'), assets: readKey('donsem:assets') }, null, 2), 'application/json', '백업 파일을 저장했어요. 안전한 곳에 보관하세요.');
  });
  $('b-csv').addEventListener('click', () => {
    const q = s => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [['날짜', '구분', '카테고리', '금액', '메모', '충동구매', '결제수단'].join(',')].concat(
      data.entries.slice().sort((a, b) => a.date.localeCompare(b.date)).map(e => [e.date, e.type === 'in' ? '수입' : '지출', q(e.cat), e.amt, q(e.memo || ''), e.imp ? 'O' : '', q(payName(e.pay))].join(',')));
    donsemSave(`돈셈-가계부-${stamp()}.csv`, '﻿' + lines.join('\n'), 'text/csv', '엑셀에서 열 수 있는 파일로 저장했어요.'); // 엑셀에서 한글이 깨지지 않게 BOM을 붙여요
  });
  // 은행·카드 내역 파일 올리기 (/bankfile.js 가 읽고, 여기서는 넣고 빼기만 해요)
  window.donsemBudgetApi = {
    cats: CATS, entries: () => data.entries, pays: () => data.pays,
    add(list) { data.entries = data.entries.concat(list); save(); render(); },
    remove(ids) { const s = new Set(ids); data.entries = data.entries.filter(x => !s.has(x.id)); save(); render(); },
  };
  if ($('b-bank')) $('b-bank').addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length && window.donsemBankFiles) window.donsemBankFiles(fs); });
  $('b-import').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!d || !Array.isArray(d.entries)) throw new Error('형식');
      const have = new Set(data.entries.map(x => x.id));
      const fresh = d.entries.filter(x => x && x.id && !have.has(x.id) && (x.type === 'in' || x.type === 'out') && Number(x.amt) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.date))
        .map(x => ({ id: String(x.id), type: x.type, amt: Number(x.amt), cat: String(x.cat || '기타').slice(0, 20), date: x.date, memo: String(x.memo || '').slice(0, 40), ...(x.imp && x.type === 'out' ? { imp: 1 } : {}), ...(x.pay && x.type === 'out' ? { pay: String(x.pay).slice(0, 20) } : {}) }));
      if (!confirm(`백업 파일에서 새 기록 ${fresh.length}개를 찾았어요. 지금 가계부에 합칠까요?`)) return;
      data.entries = data.entries.concat(fresh);
      if (!data.budget && d.budget) data.budget = Number(d.budget) || 0;
      if (!Object.keys(data.cats).length) data.cats = cleanCats(d.cats);
      if (!data.payday) data.payday = cleanPay(d.payday);
      if (!data.week) data.week = cleanWeek(d.week);
      if (!data.pays.length) data.pays = payList(d);
      if (d.deco && d.deco.st && typeof d.deco.st === 'object') { // 스티커는 비어 있는 날에만 채워요
        Object.keys(d.deco.st).forEach(k => { const l = d.deco.st[k]; if (/^\d{4}-\d{2}-\d{2}$/.test(k) && !deco.st[k] && Array.isArray(l)) deco.st[k] = l.filter(c => STICKERS.includes(c)).slice(0, ST_MAX); });
        if (deco.th === 'basic' && THEMES.some(t => t[0] === d.deco.th)) deco.th = d.deco.th;
        saveDeco();
      }
      if (Array.isArray(d.plans)) { // 일정도 없는 것만 더해요
        const ids = new Set(plans.map(p => p.id));
        plans = plans.concat(d.plans.filter(p => p && p.id && !ids.has(p.id) && /^\d{4}-\d{2}-\d{2}$/.test(p.s) && p.t)
          .map(p => ({ id: String(p.id), s: p.s, e: /^\d{4}-\d{2}-\d{2}$/.test(p.e) && p.e > p.s ? p.e : p.s, t: String(p.t).slice(0, 20), c: PCOLORS.includes(p.c) || /^[cg]\d{1,2}$/.test(p.c) ? p.c : 'pink' })));
        savePlans();
      }
      let more = false; // 고정지출·내 자산은 이 기기에 아무것도 없을 때만 백업으로 채워요
      [['donsem:fixed', d.fixed], ['donsem:assets', d.assets]].forEach(([k, v]) => {
        const cur = readKey(k);
        if (v && Array.isArray(v.items) && v.items.length && !(cur && Array.isArray(cur.items) && cur.items.length)) { try { localStorage.setItem(k, JSON.stringify(v)); more = true; } catch (err) { /* 저장 안 되면 넘어가요 */ } }
      });
      save(); render();
      toast(`기록 ${fresh.length}개를 불러왔어요.${more ? ' 고정지출과 내 자산도 불러와서 화면을 새로 열어요.' : ''}`);
      if (more) setTimeout(() => location.reload(), 1200);
    } catch (err) {
      toast('돈셈 가계부 백업 파일이 아니에요. 파일을 다시 확인해 주세요.');
    }
  });
  $('b-reset').addEventListener('click', () => {
    if (!data.entries.length && !data.budget) return toast('지울 기록이 없어요.');
    if (!confirm(`가계부 기록 ${data.entries.length}개와 예산을 모두 지울까요? 지우면 되돌릴 수 없어요. 먼저 백업 파일을 저장해 두는 걸 추천해요.`)) return;
    data = { entries: [], budget: 0, cats: {}, payday: null, week: 0, pays: [], payLast: '' };
    save(); render();
    toast('가계부를 모두 지웠어요.');
  });

  $('b-streak').addEventListener('click', e => {
    const b = e.target.closest('[data-restore]');
    if (!b || !useRestore(b.dataset.restore)) return;
    render();
    toast(`복구권을 썼어요. 연속 기록이 ${budgetStreak(data.entries).current}일로 이어졌어요 🎟️`);
  });

  // 같은 화면의 고정지출·내 자산에서 바꾸면 달력도 바로 다시 그려요
  window.addEventListener('donsem:data', () => { data = load(); plans = loadPlans(); try { const k = sessionStorage.getItem('donsem:selday'); if (k && /^\d{4}-\d{2}-\d{2}$/.test(k)) { selDay = k; month = k.slice(0, 7); } sessionStorage.removeItem('donsem:selday'); } catch (e) { /* 괜찮아요 */ } render(); });

  drawCats();
  render();
})();
