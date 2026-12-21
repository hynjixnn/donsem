// 계산기 화면 새 디자인 (2026-12-21): 주제 줄(전체·월급·세금·부동산·대출·저축·생활) 고정 + 최근 본 계산기 + 분류별 목록
(function () {
  if (!document.body.classList.contains('calc-page')) return;
  var G = [["pay", "월급·세금", "salary.webp", [["월급·일", [["/salary/", "연봉 실수령액", "월급 · 4대보험", "salary.webp"], ["/wage/", "시급·월급·연봉", "서로 바꾸기", "wage.webp"], ["/holiday-pay/", "주휴수당", "알바 · 주 15시간", "holiday-pay.webp"], ["/severance/", "퇴직금", "근속 · 평균임금", "severance.webp"], ["/unemployment/", "실업급여", "하루 · 받는 기간", "unemployment.webp"], ["/salary-rank/", "연봉 상위 %", "내 연봉 위치", "salary-rank.webp"], ["/money-map/", "연봉 하나로 내 돈 지도", "월급 나누기", "money-map.png"], ["/time-value/", "내 시간 가치", "1시간은 얼마", "time-value.webp"], ["/payday/", "월급날 정산서", "월급날 할 일", "payday.png"]]], ["세금", [["/year-end-tax/", "연말정산 환급", "환급 · 공제", "year-end-tax.webp"], ["/year-end/", "연말정산 모아보기", "마감 · 할 일", "year-end.webp"], ["/guide/year-end-1231/", "12월 31일 전 체크리스트", "올해 마감", "year-end-1231.png"], ["/year-end-recover/", "놓친 연말정산 되찾기", "5년 · 환급", "year-end-recover.png"], ["/income-tax/", "종합소득세", "프리랜서 · 부업", "income-tax.webp"], ["/vat/", "부가세", "사업자 · 신고", "vat.webp"], ["/corporate-tax/", "법인세", "법인 · 세율", "corporate-tax.webp"], ["/hidden-money/", "숨은 돈 찾기", "환급 · 지원금", "hidden-money.webp"], ["/claim/", "받을 돈 되찾기", "잠든 돈", "claim.png"]]]]], ["home", "부동산·대출", "real-estate.webp", [["집", [["/real-estate/", "부동산 지도", "실거래가", "real-estate.webp"], ["/apt-budget/", "내 예산 아파트", "살 수 있는 집", "apt-budget.png"], ["/apt/my/", "내 관심 단지", "모아 보기", "apt-my.png"], ["/commute/", "출근 시간 지도", "통근 시간", "commute.png"], ["/redev/", "재건축 조합원 도우미", "분담금 · 이주비", "real-estate.webp"], ["/acquisition-tax/", "취득세", "집 살 때", "acquisition-tax.webp"], ["/brokerage-fee/", "중개수수료", "복비", "brokerage-fee.webp"], ["/jeonse-check/", "전세 안심 진단", "깡통전세", "jeonse-check.webp"], ["/subscription-score/", "청약 가점", "84점 만점", "subscription-score.webp"], ["/rent/", "전월세 전환", "보증금 ↔ 월세", "rent.webp"], ["/pyeong/", "평수", "㎡ ↔ 평", "pyeong.webp"]]], ["대출", [["/loan/", "대출 이자", "원리금 · 원금", "loan.webp"], ["/loan-limit/", "대출 한도", "DSR", "loan-limit.webp"], ["/refinance/", "대출 갈아타기", "이자 아끼기", "refinance.webp"], ["/prepayment/", "중도상환수수료", "일찍 갚을 때", "prepayment.webp"], ["/car-loan/", "자동차 할부", "매달 얼마", "car-loan.webp"]]]]], ["save", "저축·생활", "savings.webp", [["저축·투자", [["/savings/", "적금 이자", "세금 뗀 이자", "savings.webp"], ["/deposit/", "예금 이자", "목돈 맡기기", "deposit.webp"], ["/compound/", "복리 투자", "시간의 힘", "compound.webp"], ["/pension/", "연금저축·IRP", "세액공제", "pension.webp"], ["/isa/", "ISA 절세", "세금 아끼기", "isa.webp"], ["/goal/", "목표 저축", "매달 얼마씩", "goal.webp"], ["/lump-sum/", "목돈 굴리기 비교", "어디에 둘까", "lump-sum.webp"], ["/dividend/", "배당금", "세후 배당", "dividend.webp"], ["/avg-price/", "물타기", "평균 단가", "avg-price.webp"], ["/loss-recovery/", "손실 회복 수익률", "몇 % 올라야 본전", "loss-recovery.webp"], ["/etf-fee/", "ETF 보수 비교", "보수 차이", "etf-fee.webp"], ["/overseas-stock-tax/", "해외주식 양도세", "미국 주식", "overseas-stock-tax.webp"], ["/financial-income-tax/", "금융소득종합과세", "2천만 원 넘으면", "financial-income-tax.webp"], ["/retirement/", "노후자금", "은퇴할 때", "retirement.webp"], ["/inflation/", "물가상승률", "돈의 가치", "inflation.webp"], ["/asset-rank/", "순자산 상위 %", "내 자산 위치", "asset-rank.webp"], ["/invest/", "투자 계산 모음", "한곳에", "invest.webp"], ["/should-i/", "해야 할까, 말까?", "숫자로 정하기", "semi-question.png"]]], ["생활", [["/discount/", "할인율", "쿠폰 겹치기", "discount.webp"], ["/percent/", "퍼센트", "몇 %일까", "percent.webp"], ["/unit-price/", "단가 비교", "뭐가 더 쌀까", "unit-price.webp"], ["/used-price/", "중고 시세", "얼마에 팔까", "used-price.webp"], ["/delivery/", "배달비", "한 끼 진짜 값", "delivery.webp"], ["/fan-budget/", "덕질 비용", "한 달 얼마", "fan-budget.webp"], ["/fuel/", "유류비", "기름값", "fuel.webp"], ["/dutch-pay/", "더치페이", "나눠 내기", "dutch-pay.webp"], ["/date/", "날짜", "며칠 남았나", "date.webp"], ["/calculator/", "계산기", "바로 계산", "percent.webp"]]], ["돈 관리", [["/budget/", "캘린더 · 가계부", "쓴 돈 적기", "budget.webp"], ["/budget/#fixed", "고정지출", "매달 나가는 돈", "fixed.webp"], ["/budget/#assets", "내 자산", "모아 보기", "assets.webp"], ["/money-calendar/", "돈 달력", "월급날 · 마감", "money-calendar.webp"], ["/recap/", "올해 내 돈 결산", "한 해 정리", "recap.png"], ["/guide/", "돈 가이드", "매거진", "guide.webp"], ["/quiz/", "오늘의 돈 퀴즈", "하루 한 문제", "quiz.webp"], ["/no-spend/", "무지출 챌린지", "안 쓴 날 도장", "no-spend.webp"], ["/money-type/", "돈BTI 테스트", "3분", "money-type.webp"], ["/collection/", "내 컬렉션", "모은 배지", "collection.webp"]]]]]];
  var REC = ["/salary/", "/year-end-tax/", "/pension/", "/loan/", "/rent/", "/savings/", "/discount/"];
  var byP = {};
  G.forEach(function (g) { g[3].forEach(function (s) { s[1].forEach(function (r) { if (!byP[r[0]]) byP[r[0]] = r; }); }); });
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ico(f, cls) { return '<span class="' + cls + '"><img src="/icons/' + f + '" alt="" width="28" height="28" decoding="async"></span>'; }
  var rec = [];
  try { (JSON.parse(localStorage.getItem('donsem:recent') || '[]') || []).forEach(function (x) { var p = x && x.p; if (p && byP[p] && rec.indexOf(p) < 0) rec.push(p); }); } catch (e) {}
  REC.forEach(function (p) { if (rec.indexOf(p) < 0) rec.push(p); });
  rec = rec.slice(0, 7);
  var tabs = '<div class="cl3-tabs" role="tablist"><div class="cl3-tabs-in"><button type="button" role="tab" class="on" aria-selected="true" data-g="all">전체</button>' +
    G.map(function (g) { return '<button type="button" role="tab" aria-selected="false" data-g="' + g[0] + '"><img src="/icons/' + g[2] + '" alt="" width="20" height="20">' + esc(g[1]) + '</button>'; }).join('') + '</div></div>';
  var recH = '<section class="cl3-card cl3-rec"><h2>최근 본 계산기</h2><div class="cl3-rg">' + rec.map(function (p) { var r = byP[p]; return '<a href="' + r[0] + '">' + ico(r[3], 'cl3-sq') + '<span>' + esc(r[1]) + '</span></a>'; }).join('') +
    '<a href="#cl3-pay" data-more="1">' + ico('assets.webp', 'cl3-sq') + '<span>더 보기</span></a></div></section>';
  var groups = G.map(function (g) {
    var n = 0; g[3].forEach(function (s) { n += s[1].length; });
    return '<section class="cl3-card cl3-g" id="cl3-' + g[0] + '"><div class="cl3-gh"><h2>' + esc(g[1]) + '</h2><span>' + n + '개</span></div>' +
      g[3].map(function (s) { return (g[3].length > 1 ? '<h3>' + esc(s[0]) + '</h3>' : '') + '<div class="cl3-list">' + s[1].map(function (r) {
        return '<a href="' + r[0] + '">' + ico(r[3], 'cl3-sq') + '<b>' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></a>'; }).join('') + '</div>'; }).join('') + '</section>';
  }).join('');
  var box = document.createElement('div');
  box.className = 'cl3';
  box.innerHTML = tabs + '<div class="cl3-body">' + recH + groups + '</div>';
  function mount() {
    var w = document.querySelector('.wrap'); if (!w || document.querySelector('.cl3')) return;
    w.parentNode.insertBefore(box, w);
    document.body.classList.add('cl3-on');
    setup();
  }
  function hdH() { var h = document.querySelector('header.topbar'); return h && /sticky|fixed/.test(getComputedStyle(h).position) ? h.getBoundingClientRect().height : 0; }
  function setup() {
    var bar = box.querySelector('.cl3-tabs'), btns = [].slice.call(bar.querySelectorAll('button'));
    function place() { bar.style.top = hdH() + 'px'; }
    place(); addEventListener('resize', place);
    function off() { return hdH() + bar.offsetHeight + 8; }
    function go(id) {
      if (id === 'all') { scrollTo({ top: 0, behavior: 'smooth' }); return; }
      var el = document.getElementById('cl3-' + id); if (!el) return;
      scrollTo({ top: el.getBoundingClientRect().top + scrollY - off(), behavior: 'smooth' });
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) go(b.dataset.g); });
    box.querySelector('[data-more]').addEventListener('click', function (e) { e.preventDefault(); go('pay'); });
    function mark() {
      var cur = 'all', o = off() + 4;
      G.forEach(function (g) { var el = document.getElementById('cl3-' + g[0]); if (el && el.getBoundingClientRect().top <= o) cur = g[0]; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = G[G.length - 1][0];
      btns.forEach(function (b) { var on = b.dataset.g === cur; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    }
    addEventListener('scroll', mark, { passive: true }); mark();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
