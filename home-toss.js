// 홈 새 디자인 (2026-12-21, 토스 캡처 보고 만든 시안): 이번 달 내 돈 · 부동산/숨은 돈 카드 · 계산기 답부터 보기
// 기존 홈 칸(사진, AI 분석, 연말정산, 셈이, 오늘의 돈셈, 매거진)은 그대로 두고, 순서와 모양은 style.css 끝 「홈 새 디자인」에서 바꿔요.
(function () {
  var wrap = document.querySelector('body.home .wrap');
  if (!wrap || wrap.querySelector('.ht-money')) return;
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '원'; };
  var read = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var now = new Date(), ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'), mo = now.getMonth() + 1;
  var sq = function (src) { return '<span class="ht-sq"><img src="' + src + '" alt="" width="26" height="26" loading="lazy"></span>'; };
  var row = function (href, src, b, s, btn, act) {
    return '<div class="ht-row"><a class="ht-row-a" href="' + href + '">' + sq(src) + '<span class="ht-tx"><b>' + b + '</b><small>' + s + '</small></span></a>' +
      (act ? '<button type="button" class="ht-gb" data-act="' + act + '">' + btn + '</button>' : '<a class="ht-gb" href="' + href + '">' + btn + '</a>') + '</div>';
  };

  // 1) 이번 달 내 돈 (내 기록으로)
  var bud = read('donsem:budget'), out = 0, cnt = 0;
  ((bud && bud.entries) || []).forEach(function (e) { if (e && e.type === 'out' && String(e.date || '').slice(0, 7) === ym) { out += +e.amt || 0; cnt++; } });
  var fx = (read('donsem:fixed') || {}).items || [], fxMon;
  // 가계부(캘린더)와 같게: 오늘까지 나간 고정지출 중 아직 기록으로 안 들어간 것도 더해요
  (function () {
    var have = {}, nd = new Date(), m = nd.getMonth() + 1, last = new Date(nd.getFullYear(), m, 0).getDate(), td = nd.getDate();
    ((bud && bud.entries) || []).forEach(function (e) { if (e) have[e.id] = 1; });
    fx.forEach(function (x) {
      if (!x || !(+x.amt > 0) || !(+x.day > 0) || (x.cycle === 'year' && +x.month !== m) || have['fx-' + x.id + '-' + ym]) return;
      if (Math.min(+x.day, last) <= td) { out += +x.amt; cnt++; }
    });
  })();
  fxMon = fx.filter(function (f) { return f && f.cycle !== 'year'; });
  var nextFx = null;
  fxMon.forEach(function (f) { var d = +f.day || 0; if (d >= now.getDate() && (!nextFx || d < +nextFx.day)) nextFx = f; });
  if (!nextFx && fxMon.length) nextFx = fxMon.slice().sort(function (a, b) { return (+a.day || 0) - (+b.day || 0); })[0];
  // 12-21 오늘 일정: 내 일정(donsem:plans) + 오늘 나가는 고정지출. 왼쪽에 앱 로고(클로드·넷플릭스…)나 알맞은 그림
  var tk = ym + '-' + String(now.getDate()).padStart(2, '0'), today = [];
  var KW = [[/미용|헤어|머리|펌|염색|커트|컷|네일|속눈썹|왁싱|피부과|마사지/, '미용'], [/병원|치과|안과|한의원|약국|검진|진료|주사|접종/, '의료'], [/동물병원|강아지|고양이|산책|애견|펫/, '반려동물'],
    [/여행|비행기|항공|호텔|숙소|공항|캠핑|휴가/, '여행'], [/생일|결혼|돌잔치|장례|부조|축의|조의|기념일/, '경조사'], [/카페|커피|디저트|빵/, '카페·간식'],
    [/밥|점심|저녁|아침|회식|식사|맛집|약속|모임|술/, '식비'], [/학원|수업|시험|강의|공부|과외|스터디|레슨/, '교육'], [/영화|공연|콘서트|전시|뮤지컬|야구|축구|운동|헬스|필라테스|요가|PT/, '문화·여가'],
    [/쇼핑|택배|주문|구매|장보기|마트/, '쇼핑'], [/주유|세차|정비|자동차|차량|타이어/, '자동차'], [/기차|KTX|SRT|버스|지하철|택시/, '교통'], [/월세|관리비|전기|가스|수도|통신|인터넷|이사|집/, '주거·통신'],
    [/보험/, '보험'], [/월급|급여/, '월급'], [/적금|예금|저축/, '예·적금'], [/구독|결제|요금/, '구독']];
  var catOf = function (t) { for (var i = 0; i < KW.length; i++) if (KW[i][0].test(t)) return KW[i][1]; return ''; };
  var icoOf = function (t, cat) {
    var b = window.donsemBrandIco ? window.donsemBrandIco(t, 40) : '';
    if (b) return '<span class="ht-sq ht-brand">' + b + '</span>';
    var c = cat || catOf(t);
    return sq(c && typeof catSrc === 'function' && typeof CAT_ICONS !== 'undefined' && CAT_ICONS[c] ? catSrc(c) : '/icons/money-calendar.webp');
  };
  (read('donsem:plans') || {}).items && read('donsem:plans').items.forEach(function (p) {
    if (!p || !p.t || p.done) return;
    var o = typeof planOcc === 'function' ? planOcc(p, tk) : (p.s <= tk && tk <= (p.e || p.s) ? 1 : null);
    if (!o) return;
    today.push({ t: p.t, sub: (p.allDay === false && p.st ? p.st + (p.et ? ' - ' + p.et : '') : '하루 종일') + (p.place ? ' · ' + p.place : ''), st: p.allDay === false && p.st ? p.st : '' });
  });
  var hasRec = {}; ((bud && bud.entries) || []).forEach(function (e) { if (e) hasRec[e.id] = 1; });
  fx.forEach(function (x) {
    var last = new Date(now.getFullYear(), mo, 0).getDate();
    if (!x || hasRec['fx-' + x.id + '-' + ym] || !(+x.amt > 0) || !(+x.day > 0) || (x.cycle === 'year' && +x.month !== mo) || Math.min(+x.day, last) !== now.getDate()) return;
    var nm = String(x.name || x.cat || '고정지출');
    today.push({ t: nm + ((x.cat || '구독') === '구독' ? ' 구독' : ' 결제'), ico: nm, sub: '오늘 ' + won(+x.amt) + ' 나가요', st: '' });
  });
  // 12-21 오늘 적은 지출·수입 기록도 (캘린더 칸에 보이는 것과 같게)
  ((bud && bud.entries) || []).forEach(function (e) {
    if (!e || e.date !== tk || !(+e.amt > 0)) return;
    var nm = String(e.memo || '').replace(/\s*\(고정지출\)$/, '').trim(), inn = e.type === 'in';
    var br = nm && window.donsemBrandIco && window.donsemBrandIco(nm, 40);
    today.push({ t: nm || e.cat || (inn ? '수입' : '지출'), ico: nm, cat: br ? '' : e.cat, sub: (inn ? '수입 +' : '지출 -') + won(+e.amt) + (nm && e.cat ? ' · ' + e.cat : ''), st: '' });
  });
  // 세금 마감·지원금 같은 돈 일정 (캘린더에서 고른 내 상황에 맞는 것만)
  if (typeof MONEY_CAL !== 'undefined') {
    var me = ['work', 'biz', 'own', 'invest', 'shop'];
    try { var mv = JSON.parse(localStorage.getItem('donsem:mc-me')), on = Array.isArray(mv) ? mv : mv && Array.isArray(mv.on) ? mv.on : null, kn = Array.isArray(mv) ? ['work', 'biz', 'own', 'shop'] : mv && Array.isArray(mv.known) ? mv.known : [];
      if (on) me = me.filter(function (k) { return on.indexOf(k) > -1 || kn.indexOf(k) < 0; }); } catch (x) { /* 처음이면 모두 */ }
    var meOf = function (e) { return e.tag === '쇼핑' ? 'shop' : e.tag === '금리' ? 'invest' : /종합소득세|부가세|법인세/.test(e.t) ? 'biz' : /종합부동산세|자동차세/.test(e.t) ? 'own' : 'work'; };
    MONEY_CAL.forEach(function (e) { if (e && e.d === tk && me.indexOf(meOf(e)) > -1) today.push({ t: e.t, ico: e.t, sub: '돈 일정 · ' + (e.tag || ''), st: '', href: e.go ? e.go[0] : '/money-calendar/' }); });
  }
  today.sort(function (a, b) { return (a.st || '00').localeCompare(b.st || '00'); });
  var todayHTML = function () {
    if (!today.length) return row('/budget/', '/icons/money-calendar.webp', '오늘 일정 없어요', '오늘의 일정·결제가 여기 보여요', '추가');
    return today.slice(0, 3).map(function (x, i) {
      var more = i === 2 && today.length > 3 ? ' · 외 ' + (today.length - 3) + '건' : '';
      return '<div class="ht-row ht-today"><a class="ht-row-a" href="' + (x.href || '/budget/') + '">' + icoOf(x.ico || x.t, x.cat) + '<span class="ht-tx"><b>' + esc(x.t) + '</b><small>' + (i ? '' : '오늘 일정 · ') + esc(x.sub) + more + '</small></span></a><a class="ht-gb" href="' + (x.href || '/budget/') + '">보기</a></div>';
    }).join('');
  };
  var money = document.createElement('section');
  money.className = 'ht-card ht-money';
  money.setAttribute('aria-label', '이번 달 내 돈');
  money.innerHTML =
    row('/budget/', '/icons/budget.webp', cnt ? won(out) : '첫 기록 남기기', cnt ? mo + '월에 쓴 돈 · ' + cnt + '건' : mo + '월에 쓴 돈을 적어 보세요', '기록', 'add') +
    todayHTML() +
    row('/fixed/', '/icons/fixed.webp', fxMon.length ? (fxMon.length > 1 ? esc(fxMon[0].name) + ' 외 ' + (fxMon.length - 1) + '건' : esc(fxMon[0].name)) : '월세·통신비',
      fxMon.length ? '고정지출 · ' + (nextFx ? (+nextFx.day < now.getDate() ? '다음 달 ' : '') + nextFx.day + '일에 ' + esc(nextFx.name) + ' 나가요' : fxMon.length + '건') : '말만 하면 달력에 적어 드려요', '맡기기') +
    row('/asset-rank/', '/icons/asset-rank.webp', '내 자산 순위', '우리나라에서 몇 등쯤인지 봐요', '보기') +
    row('#daily', '/icons/quiz.webp', '<span class="ht-ring">0 / 3</span>', '오늘의 돈셈 미션', '하기') +
    '<a class="ht-more" href="/budget/">가계부 · 고정지출 · 내 자산 모두 보기</a>';
  money.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="add"]');
    if (!b) return;
    var f = document.querySelector('.fab-add');
    if (f) f.click(); else location.href = '/budget/';
  });

  // 2) 부동산 지도 · 숨은 돈 (셈이 3D)
  var duo = document.createElement('div');
  duo.className = 'ht-duo';
  duo.innerHTML =
    '<a class="ht-card ht-two" href="/real-estate/"><b>내 집 마련<br>부동산 지도</b><small>실거래가 보기</small><img src="/img/semi/house.png" alt="" width="84" height="84" loading="lazy"></a>' +
    '<a class="ht-card ht-two" href="/hidden-money/"><b>숨은 돈<br>찾아 드려요</b><small>1분이면 끝</small><img src="/img/semi/detective.png" alt="" width="84" height="84" loading="lazy"></a>';

  // 3) 계산기, 답부터 보기 (계산기 페이지 예시 답과 같은 숫자 — 요율이 바뀌면 같이 고쳐요)
  // 12-21 주제마다 6개씩: 숫자는 각 계산기 「답 먼저」 예시와 같아요 (top은 「전체」에 보여요). 새해(Y27)엔 2027년 숫자
  var y27 = typeof Y27 !== 'undefined' && Y27;
  var C = [
    ['월급', '/salary/', 'salary', '연봉 실수령액', '연봉 4천만 원', y27 ? '293만 원' : '294만 원', '매달 받는 돈', 1],
    ['세금', '/pension/', 'pension', '연금저축·IRP', '1년 꽉 채우면', '148만 5천 원', '최대 환급', 1],
    ['대출', '/loan/', 'loan', '대출 이자', '1억 · 4% · 30년', '47.7만 원', '매달 갚는 돈', 1],
    ['월급', '/unemployment/', 'unemployment', '실업급여', y27 ? '8시간 근무면' : '하루 최대', y27 ? '68,480원' : '68,100원', '하루 받는 돈', 1],
    ['저축', '/savings/', 'savings', '적금 이자', '월 50만 · 3.5% · 1년', '9.6만 원', '세금 뗀 이자', 1],
    ['생활', '/discount/', 'discount', '할인율', '20%에 10% 쿠폰', '28%', '진짜 할인', 1],
    ['월급', '/wage/', 'wage', '시급·월급', '최저시급 · 주 40시간', y27 ? '223.6만 원' : '215.7만 원', '한 달 월급'],
    ['월급', '/holiday-pay/', 'holiday-pay', '주휴수당', '최저시급 · 주 20시간', y27 ? '42,800원' : '41,280원', '한 주에 더 받는 돈'],
    ['월급', '/severance/', 'severance', '퇴직금', '월급 300만 · 3년 7개월', '1,068만 원', '예상 퇴직금'],
    ['월급', '/salary-rank/', 'salary-rank', '연봉 상위 %', '연봉 5천만 원', '상위 30%', '내 연봉 위치'],
    ['세금', '/year-end-tax/', 'year-end-tax', '연말정산 환급', '총급여 4천만 · 혼자 살면', '43,460원', '돌려받는 돈'],
    ['세금', '/income-tax/', 'income-tax', '종합소득세', '프리랜서 3천만 · 경비 500만', '142만 원', '5월에 더 낼 돈'],
    ['세금', '/acquisition-tax/', 'acquisition-tax', '취득세', '8억 집 · 1주택 · 85㎡ 이하', '2,050만 원', '교육세까지'],
    ['세금', '/vat/', 'vat', '부가세', '부가세 포함 11만 원', '10,000원', '부가세'],
    ['세금', '/overseas-stock-tax/', 'overseas-stock-tax', '해외주식 세금', '수익 250만 원 넘는 부분', '22%', '양도소득세'],
    ['저축', '/deposit/', 'deposit', '예금 이자', '1천만 · 3% · 1년', '25.4만 원', '세금 뗀 이자'],
    ['저축', '/goal/', 'goal', '목표 금액 모으기', '1억 · 5년 · 3.5%', '152만 원', '매달 모을 돈'],
    ['저축', '/compound/', 'compound', '복리', '500만 + 월 50만 · 7% · 10년', '9,536만 원', '10년 뒤 내 돈'],
    ['저축', '/isa/', 'isa', 'ISA 절세', '수익 200만 원까지', '세금 0원', '비과세'],
    ['저축', '/inflation/', 'inflation', '물가 상승', '100만 원짜리 · 2% · 10년', '122만 원', '10년 뒤 값'],
    ['대출', '/loan-limit/', 'loan-limit', '대출 한도', '연봉 5천 · 4.2% · 30년', '2억 8,710만 원', '최대 한도'],
    ['대출', '/refinance/', 'refinance', '대출 갈아타기', '2억 · 5%→4% · 20년', '2,456만 원', '아끼는 이자'],
    ['대출', '/car-loan/', 'car-loan', '자동차 할부', '4천만 차 · 36개월 · 5.5%', '90.6만 원', '매달 할부금'],
    ['대출', '/rent/', 'rent', '전월세 전환', '전세 2억 → 보증금 5천', '62.5만 원', '매달 월세'],
    ['대출', '/prepayment/', 'prepayment', '중도상환수수료', '대출받고 3년 지나면', '0원', '일찍 갚아도'],
    ['생활', '/dutch-pay/', 'dutch-pay', '더치페이', '87,000원 · 4명', '21,800원', '한 사람당'],
    ['생활', '/fuel/', 'fuel', '기름값', '400km · 연비 12km/L', '56,667원', '편도 기름값'],
    ['생활', '/delivery/', 'delivery', '배달비', '한 달 8번 · 팁 3천 원', '22.4만 원', '한 달 배달에'],
    ['생활', '/used-price/', 'used-price', '중고 시세', '155만 원 폰 · 1년 사용', '92만 원', '팔면 받는 돈'],
    ['생활', '/unit-price/', 'unit-price', '단위 가격', '500g 3,980원 vs 1kg 6,900원', '1kg', '100g당 더 싸요']
  ];
  var calc = document.createElement('section');
  calc.className = 'ht-card ht-calc';
  calc.setAttribute('aria-label', '계산기, 답부터 보기');
  calc.innerHTML = '<div class="ht-h"><h2>계산기, 답부터 보기</h2></div>' +
    '<div class="ht-tabs" role="tablist">' + ['전체', '월급', '세금', '저축', '대출', '생활'].map(function (t, i) { return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-c="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
    '<div class="ht-list">' + C.map(function (c) {
      return '<a class="ht-calc-a" data-c="' + c[0] + '"' + (c[7] ? '' : ' hidden') + ' href="' + c[1] + '">' + sq('/icons/' + c[2] + '.webp') + '<span class="ht-tx"><span class="ht-n">' + c[3] + '</span><small>' + c[4] + '</small></span><span class="ht-v"><b>' + c[5] + '</b><small>' + c[6] + '</small></span></a>';
    }).join('') + '</div>' +
    '<a class="ht-more" href="/calculators/">계산기 모두 보기</a>';
  calc.querySelector('.ht-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    [].forEach.call(this.children, function (x) { x.setAttribute('aria-selected', x === b); });
    var c = b.dataset.c;
    [].forEach.call(calc.querySelectorAll('.ht-calc-a'), function (a) { var i = C[[].indexOf.call(calc.querySelectorAll('.ht-calc-a'), a)]; a.hidden = c === '전체' ? !i[7] : a.dataset.c !== c; });
  });

  wrap.appendChild(money);
  wrap.appendChild(duo);
  wrap.appendChild(calc);

  // 오늘의 돈셈 칸에 적힌 「1 / 3」 같은 숫자를 내 돈 칸에도 보여 줘요 (오늘의 돈셈은 나중에 그려져요)
  var ring = money.querySelector('.ht-ring');
  var sync = function () {
    var t = document.querySelector('#daily .today-card');
    var m = t && (t.innerText || '').match(/(\d)\s*\/\s*3/);
    if (m) ring.textContent = m[1] + ' / 3';
  };
  sync();
  var d = document.getElementById('daily');
  if (d && window.MutationObserver) new MutationObserver(sync).observe(d, { childList: true, subtree: true, characterData: true });
})();

// 연말정산 칸 켜고 끄기 (12-21)
(function () {
  if (!document.body.classList.contains('home')) return;
  var K = 'donsem:cdHomeOff';
  function setup() {
    var c = document.querySelector('.wrap > a.cd-home');
    if (!c || c.querySelector('.ht-sw')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ht-sw'; b.setAttribute('role', 'switch');
    b.setAttribute('aria-label', '연말정산 칸 크게 보기'); b.innerHTML = '<i></i>';
    var mq = matchMedia('(max-width: 760px)'); if (mq.addEventListener) mq.addEventListener('change', function () { draw(); });
    function draw() { var off = mq.matches && localStorage.getItem(K) === '1'; c.classList.toggle('ht-off', off); b.setAttribute('aria-checked', off ? 'false' : 'true'); }
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { localStorage.setItem(K, localStorage.getItem(K) === '1' ? '0' : '1'); } catch (x) {}
      draw();
    });
    c.appendChild(b); draw();
  }
  setup();
  var w = document.querySelector('.wrap');
  if (w) new MutationObserver(setup).observe(w, { childList: true });
})();
// 연말정산 D-숫자가 「D-」와 「숫자」로 끊기지 않게: 빼기표를 줄바꿈 안 되는 빼기표로 바꿔요 (12-22)
(function () {
  var a = document.querySelector('.hq-chips a.hot');
  if (!a) return;
  function fix() {
    a.childNodes.forEach(function (n) {
      if (n.nodeType === 3 && /D-/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/D-/g, 'D\u2011');
    });
  }
  fix();
  new MutationObserver(fix).observe(a, { childList: true, characterData: true, subtree: true });
})();
