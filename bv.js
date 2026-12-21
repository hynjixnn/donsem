/* 혜택·미션 새 화면 (2026-12-21): 무지출 배너 + 연속 출석 + 돈 관리 코스 + 오늘의 돈셈 + 더 해 볼 만한 것
   기존 화면(app.js가 그린 출석·코스·미션)의 자료와 단추를 그대로 써요. */
(function () {
  var root = document.getElementById('bn-root');
  if (!root) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var num = function (t) { var m = String(t || '').match(/\d+/); return m ? +m[0] : 0; };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var J = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

  function noSpend() {
    var s = J('donsem:nospend') || {}, b = J('donsem:budget') || {}, list = Array.isArray(b.entries) ? b.entries : [];
    var days = Array.isArray(s.days) ? s.days : [], goal = Number(s.goal) || 10, m = iso(new Date()).slice(0, 7);
    var spent = function (d) { return list.some(function (e) { return e.type === 'out' && e.date === d && !String(e.id).startsWith('fx-'); }); };
    var n = days.filter(function (d) { return d.startsWith(m) && !spent(d); }).length;
    return { n: n, goal: goal };
  }

  var box = document.createElement('div');
  box.className = 'bv';
  var h1 = $('.bn-h1', root);
  root.insertBefore(box, h1 ? h1.nextSibling : root.firstChild);
  document.body.classList.add('bv-on');

  function streakHTML() {
    var stk = $('#stk-card .stk');
    var n = stk ? num(($('.stk-tx strong', stk) || {}).textContent) : 0;
    var line = stk ? (($('.stk-tx span', stk) || {}).textContent || '') : '';
    var dow = (new Date().getDay() + 6) % 7;
    var week = '월화수목금토일'.split('').map(function (d, i) {
      var it = stk && stk.querySelectorAll('.stk-week i')[i];
      var done = it && /\bdone\b/.test(it.className);
      return '<span class="bv-d"><small>' + d + '</small><i class="' + (done ? 'on' : i === dow ? 'td' : '') + '">' + (done ? '✓' : '') + '</i></span>';
    }).join('');
    var m0 = $('#bn-cards .bn-m[data-i="0"]'), lab = m0 ? (($('em', m0) || {}).textContent || '').trim() : '';
    var attended = !m0 || (lab && lab !== '참여하기' && !/받기/.test(lab));
    var btn = attended ? '<button type="button" class="bv-pb off" disabled>오늘 출석 완료</button>'
      : '<button type="button" class="bv-pb" data-px="att">' + (/받기/.test(lab) ? '₩ 10P 받기' : '출석하기 +10P') + '</button>';
    var pn = $('#stk-card .stk-pn'), fz = $('#stk-card .stk-fz');
    var sub = esc(line) + (pn ? ' · <button type="button" class="bv-lk" data-px="pn">저녁 8시 알림 받기</button>' : ' · 저녁 8시 알림');
    var fzb = fz && !fz.disabled ? '<button type="button" class="bv-lk" data-px="fz">❄ 얼리기 · 50P</button>' : '';
    return '<div class="bv-card bv-stk"><div class="bv-stk-h"><span>🔥 연속 출석</span><b>' + n + '<em>일</em></b></div>'
      + '<div class="bv-week">' + week + '</div><div class="bv-stk-f"><span>' + sub + (fzb ? ' · ' + fzb : '') + '</span>' + btn + '</div></div>';
  }

  function courseHTML() {
    var p = $('#pth-mini');
    if (!p) return '';
    var small = (($('small', p) || {}).textContent || '돈 관리 코스').replace(/\s*·\s*유닛\s*\d+/, '');
    var name = (($('b', p) || {}).textContent || '').replace(/^다음 칸:\s*/, '');
    var em = (($('em', p) || {}).textContent || '0/79').split('/');
    var cur = num(em[0]) || 1, all = num(em[1]) || 79, img = ($('img', p) || {}).src || '/icons/wage.webp';
    if (cur > all) cur = all;
    var st = Math.max(1, Math.min(cur - 2, all - 3)), nodes = [];
    for (var k = st; k < st + 4; k++) nodes.push(k < cur ? '<i class="on">✓</i>' : k === cur ? '<i class="td">' + k + '</i>' : '<i>' + k + '</i>');
    nodes.push('<i>🎁</i>');
    var path = nodes.map(function (x, i) { return (i ? '<u class="' + (st + i - 1 < cur ? 'on' : '') + '"></u>' : '') + x; }).join('');
    return '<a class="bv-card bv-crs" href="/path/"><small class="bv-cap">' + esc(small) + '</small>'
      + '<div class="bv-crs-h"><h2>다음 칸 <em>' + esc(name) + '</em></h2><span>' + cur + '/' + all + '</span></div>'
      + '<span class="bv-bar"><i style="width:' + Math.round(cur / all * 100) + '%"></i></span>'
      + '<span class="bv-path">' + path + '</span>'
      + '<span class="bv-row"><span class="bv-sq"><img src="' + esc(img) + '" alt="" width="26" height="26"></span><span class="bv-tx"><b>' + esc(name) + '</b><small>3분이면 한 칸 끝나요</small></span><span class="bv-pb">이어 하기</span></span>'
      + '<span class="bv-more">코스 전체 보기</span></a>';
  }

  function bannerHTML() {
    var s = noSpend(), mo = new Date().getMonth() + 1;
    var big = s.n ? s.n + '일째 성공했어요' : '오늘부터 도장 찍어요';
    return '<a class="bv-ban" href="/no-spend/"><img src="/img/semi/trophy.png" alt="" width="120" height="120"><span><small>' + mo + '월 무지출 챌린지</small><b>' + big + '</b><small>이번 달 목표 ' + s.goal + '일</small></span></a>';
  }

  function moreHTML() {
    var s = noSpend();
    var rows = [['/money-type/', 'money-type.webp', '돈BTI 테스트', '3분'], ['/recap/', 'wrap.webp', '올해 내 돈 결산', '새로 나옴'], ['/asset-rank/', 'asset-rank.webp', '내 자산 순위', '1분'],
      ['/hidden-money/', 'hidden-money.webp', '숨은 돈 찾기', '1분'], ['/no-spend/', 'no-spend.webp', '무지출 챌린지', s.n ? s.n + '일째' : '도장 찍기'], ['/money-calendar/', 'money-calendar.webp', '돈 달력 채우기', '달력 보기']];
    return '<div class="bv-card bv-mo"><h2>더 해 볼 만한 것</h2><p>한 번만 해도 내 돈이 보여요</p>' + rows.map(function (r) {
      return '<a href="' + r[0] + '"><span class="bv-sq"><img src="/icons/' + r[1] + '" alt="" width="24" height="24"></span><b>' + r[2] + '</b><em>' + r[3] + '</em></a>';
    }).join('') + '</div>';
  }

  // 오늘의 미션: 기존 카드(#bn-cards)를 그대로 옮겨 줄 모양으로 보여 줘요
  var mis = document.createElement('div');
  mis.className = 'bv-card bv-mis';
  mis.innerHTML = '<small class="bv-cap">오늘의 돈셈</small><h2 class="bv-mis-h">미션 <em>5개</em> 남았어요</h2>';
  var cards = $('#bn-cards');
  if (cards) mis.appendChild(cards);
  var tree = document.createElement('a');
  tree.className = 'bv-more'; tree.href = '/quiz/'; tree.textContent = '나무 키우기 보기';
  mis.appendChild(tree);

  var top = document.createElement('div'), side = document.createElement('div'), moreBox = document.createElement('div');
  top.className = 'bv-l'; side.className = 'bv-r';
  box.appendChild(top); box.appendChild(side);
  side.appendChild(mis); side.appendChild(moreBox);

  function misHead() {
    var left = cards ? [].filter.call(cards.querySelectorAll('.bn-m'), function (b) { var t = (($('em', b) || {}).textContent || '').trim(); return t === '참여하기' || /받기/.test(t); }).length : 0;
    var h = $('.bv-mis-h', mis);
    if (h) h.innerHTML = left ? '미션 <em>' + left + '개</em> 남았어요' : '오늘 미션 <em>모두</em> 끝냈어요';
  }

  var busy = false;
  function draw() {
    if (busy) return; busy = true;
    top.innerHTML = bannerHTML() + streakHTML() + courseHTML();
    moreBox.innerHTML = moreHTML();
    misHead();
    if (cards) [].forEach.call(cards.querySelectorAll('.bn-m b br'), function (br) { br.replaceWith(' '); });
    busy = false;
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-px]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var t = b.dataset.px === 'att' ? $('#bn-cards .bn-m[data-i="0"]') : b.dataset.px === 'pn' ? $('#stk-card .stk-pn') : $('#stk-card .stk-fz');
    if (t) t.click();
    setTimeout(draw, 300);
  });
  var tm;
  var mo = new MutationObserver(function (ms) {
    if (ms.every(function (m) { return box.contains(m.target) && !(cards && cards.contains(m.target)); })) return;
    clearTimeout(tm); tm = setTimeout(draw, 60);
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style'] });
  draw();
  window.addEventListener('pageshow', draw);
})();
