// 홈 「돈셈 AI 분석」: 오늘 날짜와 이 기기에 저장된 기록(최근 계산·가계부·고정지출·관심 단지)을 보고 어울리는 주제를 골라요
// 기록은 밖으로 보내지 않아요. 켜고 끄기는 이 기기에만 저장해요 (donsem:ai-pick = '0' 이면 접힘)
// 미리 보기: 주소 뒤에 ?ai-date=2027-05-10 을 붙이면 그 날짜 기준으로 골라요
(() => {
  const box = document.getElementById('ai-pick'); if (!box) return;
  const rd = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const js = (k, d) => { try { return JSON.parse(rd(k)) || d; } catch (e) { return d; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fake = (location.search.match(/[?&]ai-date=(\d{4})-(\d{2})-(\d{2})/) || []).slice(1).map(Number), now = fake.length ? new Date(fake[0], fake[1] - 1, fake[2], 14) : new Date();
  const Y = now.getFullYear(), M = now.getMonth() + 1, D = now.getDate(), W = now.getDay(), H = now.getHours();
  const left = (m, d) => Math.round((new Date(Y, m - 1, d) - new Date(Y, M - 1, D)) / 864e5);
  const bat = s => { const c = s.charCodeAt(s.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 > 0; };
  const ieyo = s => s + (bat(s) ? '이에요' : '예요');

  // 화면 주소 → 그림. 매거진 글은 글 사진, 나머지는 돈셈 아이콘
  const PNG = ['apt-budget', 'commute', 'money-map', 'payday', 'recap', 'year-end-recover', 'claim'];
  const pic = p => {
    const g = p.match(/^\/guide\/([^/]+)\//); if (g) return ['/img/mag/s/' + g[1] + '.webp', 1];
    if (p.includes('#calendar')) return ['/icons/money-calendar.webp', 0];
    let s = p.split('/')[1]; if (s === 'redev' || s === 'apt') s = 'real-estate'; if (s === 'year-end') s = 'year-end-tax';
    return ['/icons/' + s + (PNG.includes(s) ? '.png' : '.webp'), 0];
  };

  // 달마다 먼저 볼 주제: [주제 이름, 주소, 한 줄, [알약 글, 주소]들]
  const dd = (m, d) => { const n = left(m, d); return n > 0 ? `${m}월 ${d}일까지 <b>${n}일</b> 남았어요.` : n === 0 ? `<b>오늘</b>이 마지막 날이에요.` : ''; };
  const YE = [['미리 보는 연말정산 환급', '/year-end-tax/'], ['카드 공제 잘 받는 법', '/guide/card-deduction/']];
  const SEASON = {
    1: ['연말정산', '/year-end/', '이달 중순부터 간소화 자료를 받을 수 있어요.', [['지금 챙길 연말정산 환급', '/year-end-tax/'], ['연말정산 일정 보기', '/guide/year-end-schedule/'], ['새해 목표 저축', '/goal/']]],
    2: ['연말정산 결과', '/year-end-tax/', '환급금은 보통 2~3월 월급에 함께 들어와요.', [['빠뜨린 공제 찾기', '/guide/missed-deductions/'], ['지난 5년 공제 되찾기', '/year-end-recover/']]],
    3: ['이번 달 예산', '/budget/', '새 학기와 이사로 돈이 많이 나가는 때예요.', [['이사 비용 미리 보기', '/guide/moving-costs/'], ['놓친 공제 되찾기', '/year-end-recover/']]],
    4: ['종합소득세', '/income-tax/', '5월 신고 전에 미리 계산해 두면 편해요.', [['3.3% 미리 돌려받기', '/income-tax/'], ['프리랜서 환급 읽기', '/guide/freelancer-tax-refund/']]],
    5: ['종합소득세', '/income-tax/', dd(5, 31), [['이달 마감 종합소득세', '/income-tax/'], ['프리랜서 환급 읽기', '/guide/freelancer-tax-refund/']]],
    6: ['상반기 지출', '/budget/', '한 해의 절반, 쓴 돈을 돌아보기 좋은 때예요.', [['안 쓰는 구독 정리', '/guide/subscription-cleanup/'], ['남은 반년 목표 저축', '/goal/']]],
    7: ['부가세', '/vat/', D <= 25 ? dd(7, 25) : '상반기 신고가 끝났어요. 하반기 숫자를 준비해요.', [['사업자 부가세 계산', '/vat/'], ['부가세 신고 쉽게 읽기', '/guide/vat-filing/']]],
    8: ['휴가 비용', '/fuel/', '기름값과 밥값을 미리 나눠 두면 마음이 편해요.', [['휴가길 기름값', '/fuel/'], ['휴가비 나누기', '/dutch-pay/']]],
    9: ['명절 예산', '/budget/', '선물과 이동으로 지출이 늘기 쉬운 때예요.', [['고향 가는 기름값', '/fuel/'], ['가계부에 예산 정하기', '/budget/']]],
    10: ['연말정산 미리 보기', '/year-end-tax/', '지금 알면 12월까지 바꿀 시간이 있어요.', YE],
    11: ['연말정산 미리 보기', '/year-end-tax/', '지금 알면 12월까지 바꿀 시간이 있어요.', YE],
    12: ['연말정산', '/year-end/', dd(12, 31), [['마감 앞둔 연말정산 환급', '/year-end-tax/'], ['31일 전에 할 5가지', '/guide/year-end-1231/'], ['이자·배당 2,000만 원 확인', '/financial-income-tax/'], ['해외주식 250만 원 공제', '/overseas-stock-tax/'], ['놓치기 쉬운 공제', '/guide/missed-deductions/'], ['내년에 달라지는 돈', '/guide/2027-money-changes/']]],
  };
  // 최근에 쓴 계산기 → 이어서 보면 좋은 것
  const NEXT = {
    '/salary/': ['내 연봉 순위', '/salary-rank/'], '/salary-rank/': ['내 연봉 실수령액', '/salary/'], '/year-end-tax/': ['지난 5년 공제 되찾기', '/year-end-recover/'],
    '/loan/': ['대출 갈아타기 계산', '/refinance/'], '/refinance/': ['중도상환수수료', '/prepayment/'], '/loan-limit/': ['내 예산에 맞는 아파트', '/apt-budget/'], '/prepayment/': ['대출 갈아타기 계산', '/refinance/'],
    '/savings/': ['목표 금액 저축', '/goal/'], '/deposit/': ['적금 이자', '/savings/'], '/goal/': ['복리로 불리기', '/compound/'], '/compound/': ['물가로 본 돈의 값', '/inflation/'],
    '/severance/': ['실업급여', '/unemployment/'], '/unemployment/': ['퇴직금', '/severance/'], '/wage/': ['주휴수당', '/holiday-pay/'], '/holiday-pay/': ['시급·월급 바꾸기', '/wage/'],
    '/rent/': ['전세 안전 진단', '/jeonse-check/'], '/jeonse-check/': ['전월세 전환', '/rent/'], '/acquisition-tax/': ['중개수수료', '/brokerage-fee/'], '/brokerage-fee/': ['취득세', '/acquisition-tax/'],
    '/redev/': ['서울 재건축 지도', '/real-estate/#re-redev'], '/apt-budget/': ['대출 한도', '/loan-limit/'], '/asset-rank/': ['내 순자산 정리', '/assets/'], '/vat/': ['종합소득세', '/income-tax/'], '/income-tax/': ['부가세', '/vat/'],
    '/fuel/': ['더치페이', '/dutch-pay/'], '/delivery/': ['무지출 챌린지', '/no-spend/'], '/dividend/': ['ISA 절세', '/isa/'], '/isa/': ['배당금', '/dividend/'], '/pension/': ['노후 자금', '/retirement/'], '/retirement/': ['국민연금', '/pension/'],
  };

  const ym = `${Y}-${String(M).padStart(2, '0')}`;
  const recent = js('donsem:recent', []).filter(r => r && typeof r.p === 'string' && r.name), last = recent[0];
  const used = new Set(recent.map(r => r.p));
  const spent = (js('donsem:budget', {}).entries || []).filter(e => e && e.type === 'out' && String(e.date).startsWith(ym));
  const fixed = js('donsem:fixed', {}).items || [], seen = js('donsem:re-recent', []).filter(x => x && x.name);
  const homes = js('donsem:homes', {}), nHome = (Array.isArray(homes) ? homes : homes.items || []).length;

  const [topic, tHref, tLine, tPicks] = SEASON[M], P = [], has = new Set();
  const add = (t, p) => { if (!has.has(p)) { has.add(p); P.push([t, p]); } };
  tPicks.slice(0, 2).forEach(x => add(...x));
  const nx = last && NEXT[last.p]; if (nx) add('이어서 보는 ' + nx[0], nx[1]);
  add(spent.length ? '이번 달 쓴 돈 보기' : '처음 쓰는 가계부', '/budget/');
  add(seen.length || nHome ? '관심 단지 다시 보기' : '지도로 우리 동네 찾기', '/real-estate/');
  tPicks.slice(2).forEach(x => add(...x));
  if (W === 0 || W === 6) add('주말 모임비 나누기', '/dutch-pay/'); else if (H >= 18 || H < 5) add('오늘 야근했다면 수당', '/guide/overtime-pay/');
  if (!used.has('/salary/')) add('통장에 찍히는 내 월급', '/salary/'); else add('내 연봉은 몇 등일까', '/salary-rank/');
  add(fixed.length ? '고정지출 점검하기' : '월세·구독료 자동 기록', '/fixed/');
  add('캘린더 사용법', '/budget/#calendar');
  add('내 예산에 맞는 아파트', '/apt-budget/');
  add('나도 모르는 숨은 돈', '/hidden-money/');
  add('출퇴근 편한 집 찾기', '/commute/');
  add('내 자산은 몇 등일까', '/asset-rank/');
  add('적금 이자 미리 보기', '/savings/');
  add('대출 이자 한눈에', '/loan/');
  add('전세 보증금 지키기', '/jeonse-check/');
  const picks = P.slice(0, 16);

  // 큰 문장 + 한 줄 설명
  const cat = {}; spent.forEach(e => { if (e.cat) cat[e.cat] = (cat[e.cat] || 0) + (+e.amt || 0); });
  const top = Object.entries(cat).sort((a, b) => b[1] - a[1])[0];
  const mine = last || spent.length || seen.length;
  const me = spent.length >= 3 && top ? `이번 달 가계부에서 가장 많이 쓴 건 <b>${esc(top[0])}</b>${ieyo(top[0]).slice(top[0].length)}.`
    : nx ? `최근에 본 <b>${esc(last.name.replace(/ 계산기$/, ''))}</b> 다음에는 <a href="${nx[1]}">${esc(nx[0])}</a>도 보면 좋아요.`
    : seen.length ? `최근에 <b>${esc(seen[0].name)}</b>도 찾아보셨네요.` : '계산기를 한 번 써 보면 나에게 더 맞는 주제를 골라 드려요.';
  const star = '<svg class="aip-star" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="aip-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5851DB"/><stop offset=".5" stop-color="#8A3FE0"/><stop offset="1" stop-color="#E1559A"/></linearGradient></defs><path fill="url(#aip-g)" d="M12 1c1 6.6 4.4 10 11 11-6.6 1-10 4.4-11 11-1-6.6-4.4-10-11-11C7.6 11 11 7.6 12 1Z"/></svg>';
  const chip = ([t, p], i) => { const [s, ph] = pic(p); return `<a class="aip-chip" href="${p}" style="order:${i}"><span class="aip-pic${ph ? ' ph' : ''}"><img src="${s}" alt="" width="30" height="30"></span>${esc(t)}</a>`; };
  const ask = `<button type="button" class="aip-chip aip-ask" style="order:${picks.length}"><span class="aip-pic"><img src="/img/semi/s/wave.webp" alt="" width="30" height="30"></span>셈이에게 직접 물어보기</button>`;
  const on = rd('donsem:ai-pick') !== '0';
  box.innerHTML = `<div class="aip-head"><h2>${star}<span>돈셈 AI 분석</span></h2><button type="button" class="aip-i" aria-label="어떻게 고르는지 보기" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M12 11v5.5M12 7.6v.1"/></svg></button>
      <button type="button" class="aip-sw" role="switch" aria-checked="${on}" aria-label="돈셈 AI 분석 보기"><i></i></button></div>
    <p class="aip-info" hidden>오늘 날짜와 이 기기에 저장된 기록(최근 계산, 가계부, 고정지출, 관심 단지)을 정해진 기준으로 살펴보고 골라요. 이때 기록은 밖으로 보내지 않아요.</p>
    <div class="aip-body"${on ? '' : ' hidden'}><p class="aip-t">${mine ? '내 기록과 오늘 날짜로 어울리는 주제를 골랐어요' : `${M}월에 챙기면 좋은 돈 주제를 골랐어요`}</p>
      <p class="aip-d">지금 먼저 볼 건 <a href="${tHref}">${topic}</a>${ieyo(topic).slice(topic.length)}. ${tLine} <span class="aip-me">${me}</span></p>
      <div class="aip-scroll"><div class="aip-row">${picks.filter((x, i) => i % 2 === 0).map((x, i) => chip(x, i * 2)).join('')}</div><div class="aip-row">${picks.filter((x, i) => i % 2).map((x, i) => chip(x, i * 2 + 1)).join('')}${ask}</div></div></div>`;
  box.hidden = false;
  // PC에서는 알약이 딱 두 줄만 보이게, 넘치면 순서가 뒤인 것부터 숨겨요 (글꼴이 늦게 오거나 창 크기가 바뀌면 다시 맞춰요)
  const wide = matchMedia('(min-width: 761px)'), links = [...box.querySelectorAll('a.aip-chip')].sort((a, b) => b.style.order - a.style.order);
  const fit = () => {
    links.forEach(a => { a.hidden = false; }); if (!wide.matches) return;
    const rows = () => new Set([...box.querySelectorAll('.aip-chip:not([hidden])')].map(c => c.offsetTop)).size;
    const mx = matchMedia('(min-width: 900px)').matches && document.body.classList.contains('home') ? 4 : 2; // 12-21 홈 PC는 옆 칸 높이만큼 네 줄까지 채워요
    for (let i = 0; i < links.length - 4 && rows() > mx; i++) links[i].hidden = true;
  };
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(fit, 120); });

  // 「캘린더 사용법」: 홈에서 바로 뜨는 짧은 안내
  const HOW = [['coin', '쓴 돈 적기', '보라색 ＋ 버튼을 누르고 금액만 넣으면 그날 칸에 적혀요.'], ['calendar', '하루 자세히 보기', '날짜를 누르면 그날 쓴 돈과 일정이 한 장에 나와요.'], ['card', '고정지출 맡기기', '월세·구독료를 한 번 적어 두면 매달 저절로 보여요.'], ['megaphone', '돈 마감일 챙기기', '세금·연말정산 같은 마감일이 캘린더에 함께 보여요.']];
  let dlg;
  const how = () => {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'ai-pick aip-dlg'; dlg.setAttribute('aria-labelledby', 'aip-dt');
      dlg.innerHTML = `<button type="button" class="aip-x" aria-label="닫기">✕</button><h2 id="aip-dt">캘린더, <em>이렇게</em> 써요</h2><ol>${HOW.map(([m, t, d]) => `<li><img src="/img/semi/s/${m}.webp" alt="" width="48" height="48"><div><b>${t}</b><span>${d}</span></div></li>`).join('')}</ol><a class="aip-go" href="/budget/#calendar">캘린더 열기</a>`;
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.aip-x')) dlg.close(); });
      document.body.append(dlg);
    }
    dlg.showModal();
  };
  box.addEventListener('click', e => {
    // 어떤 추천을 누르는지 횟수만 세요 (누른 주소·순서만 보내고, 기록이나 금액은 보내지 않아요)
    const hit = e.target.closest('.aip-chip, .aip-d a');
    if (hit && typeof gaEvent === 'function') try { gaEvent('ai_pick', { pick: hit.getAttribute('href') || 'semi', place: hit.matches('.aip-chip') ? +hit.style.order + 1 : 0 }); } catch (err) { /* 통계가 막혀도 화면은 그대로예요 */ }
    const cal = e.target.closest('a[href="/budget/#calendar"]'); if (cal && window.HTMLDialogElement && !e.metaKey && !e.ctrlKey) { e.preventDefault(); return how(); }
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('.aip-i')) { const p = box.querySelector('.aip-info'); p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); }
    if (b.matches('.aip-sw')) { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); box.querySelector('.aip-body').hidden = !v; if (v) fit(); try { localStorage.setItem('donsem:ai-pick', v ? '1' : '0'); } catch (err) { /* 저장이 막혀도 화면은 바뀌어요 */ } }
    if (b.matches('.aip-ask')) { const a = document.querySelector('.ts-ai'); if (a) a.click(); }
  });
})();
