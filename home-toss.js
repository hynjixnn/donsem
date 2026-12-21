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
  var money = document.createElement('section');
  money.className = 'ht-card ht-money';
  money.setAttribute('aria-label', '이번 달 내 돈');
  money.innerHTML =
    row('/budget/', '/icons/budget.webp', cnt ? won(out) : '첫 기록 남기기', cnt ? mo + '월에 쓴 돈 · ' + cnt + '건' : mo + '월에 쓴 돈을 적어 보세요', '기록', 'add') +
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
  var C = [
    ['월급', '/salary/', 'salary', '연봉 실수령액', '연봉 4천만 원', '294만 원', '매달 받는 돈'],
    ['세금', '/pension/', 'pension', '연금저축·IRP', '1년 꽉 채우면', '148만 5천 원', '최대 환급'],
    ['대출', '/loan/', 'loan', '대출 이자', '1억 · 4% · 30년', '47.7만 원', '매달 갚는 돈'],
    ['월급', '/unemployment/', 'unemployment', '실업급여', '하루 최대', '68,100원', '하루 받는 돈'],
    ['저축', '/savings/', 'savings', '적금 이자', '월 50만 · 3.5% · 1년', '9.6만 원', '세금 뗀 이자'],
    ['생활', '/discount/', 'discount', '할인율', '20%에 10% 쿠폰', '28%', '진짜 할인']
  ];
  var calc = document.createElement('section');
  calc.className = 'ht-card ht-calc';
  calc.setAttribute('aria-label', '계산기, 답부터 보기');
  calc.innerHTML = '<div class="ht-h"><h2>계산기, 답부터 보기</h2><span class="ht-en" aria-hidden="true">MONEY, SIMPLE.</span></div>' +
    '<div class="ht-tabs" role="tablist">' + ['전체', '월급', '세금', '저축', '대출', '생활'].map(function (t, i) { return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-c="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
    '<div class="ht-list">' + C.map(function (c) {
      return '<a class="ht-calc-a" data-c="' + c[0] + '" href="' + c[1] + '">' + sq('/icons/' + c[2] + '.webp') + '<span class="ht-tx"><span class="ht-n">' + c[3] + '</span><small>' + c[4] + '</small></span><span class="ht-v"><b>' + c[5] + '</b><small>' + c[6] + '</small></span></a>';
    }).join('') + '</div>' +
    '<a class="ht-more" href="/calculators/">계산기 모두 보기</a>';
  calc.querySelector('.ht-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    [].forEach.call(this.children, function (x) { x.setAttribute('aria-selected', x === b); });
    var c = b.dataset.c;
    [].forEach.call(calc.querySelectorAll('.ht-calc-a'), function (a) { a.hidden = c !== '전체' && a.dataset.c !== c; });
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
