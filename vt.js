// ── 애플 기기(아이폰·아이패드·맥)는 내장 한글 글꼴(애플 SD 산돌고딕 Neo)이 프리텐다드와 거의 같아요.
//    프리텐다드는 90조각으로 나뉘어 와서 조각이 올 때마다 화면 전체를 다시 배치해 잔렉이 생겨서, 애플 기기에선 내려받지 않아요 (12-02 속도 개선)
(() => {
  if (!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) return;
  document.documentElement.classList.add('apple-font');
  document.querySelectorAll('link[href*="pretendard"]').forEach(l => { l.onload = null; l.remove(); });
})();

// ── 화면 모드(라이트/다크/기기 설정): 화면이 그려지기 전에 먼저 적용해서 흰 화면이 번쩍이지 않게 해요 ──
(() => {
  let t = 'light';
  try { t = localStorage.getItem('donsem:theme') || 'light'; } catch (e) { /* 저장이 막힌 브라우저 */ }
  if (!['light', 'dark', 'auto'].includes(t)) t = 'light';
  document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#000000' : '#ffffff';
})();

// ── 페이지를 오갈 때 방향 정하기 (화면이 처음 그려지기 전에 알아야 해서 <head>에서 읽어요): 들어가면 오른쪽에서, 뒤로 가거나 첫 화면으로 가면 왼쪽에서, 돈 관리 탭끼리는 겹쳐서 ──
const MONEY_TABS = ['/budget/', '/fixed/', '/assets/', '/goals/'];
// 돈 관리 탭끼리 오갈 때는 브라우저 기능에 맡기지 않고 돈셈이 직접 움직여요 (아이폰 사파리에서도 똑같이 보이게)
let mmFrom = -1;
try { const v = sessionStorage.getItem('donsem:mm-from'); if (v !== null) mmFrom = Number(v); } catch (e) { mmFrom = -1; }
const mmHere = MONEY_TABS.indexOf(location.pathname), mmTab = mmHere >= 0 && mmFrom >= 0 && mmFrom !== mmHere;
if (mmTab) document.documentElement.classList.add(mmHere > mmFrom ? 'mm-in-next' : 'mm-in-prev'); // 화면이 그려지기 전에 들어올 방향을 정해 둬요
// 아래 탭바를 눌러 왔으면: 새 화면 내용만 살짝 떠오르듯 나타나요 (탭바 하이라이트는 누른 화면에서 이미 옮겨 왔어요)
let tbNav = '';
try { tbNav = sessionStorage.getItem('donsem:tb-nav') || ''; } catch (e) { tbNav = ''; }
if ((tbNav === 'next' || tbNav === 'prev') && !mmTab) document.documentElement.classList.add('tb-in-' + tbNav);
// 1-02 아래 메뉴로 가는 화면들: 새 모양으로 다 만들기 전에는 보여 주지 않아요 (옛 화면이 0.1초 번쩍이던 것)
if (['/', '/calculators/', '/real-estate/', '/budget/', '/my/'].includes(location.pathname)) {
  const root = document.documentElement;
  root.classList.add('ds-build', 'near-top'); // near-top: 첫 화면의 ＋단추가 번쩍였다 사라지지 않게 처음부터 숨겨요
  // 아래 메뉴로 넘어올 때만 글을 다 읽을 때까지 첫 그림을 미뤄요 (처음 여는 화면은 검은 상단바부터 바로 보여요)
  if (tbNav || mmTab) { const end = document.createElement('link'); end.rel = 'expect'; end.setAttribute('blocking', 'render'); end.href = '#ds-end'; document.head.append(end); }
  const show = () => root.classList.remove('ds-build');
  // 글을 다 읽은 순간 바로 보여 줘요. DOMContentLoaded는 바깥 방문 통계 파일까지 기다려서 화면이 잠깐 비었어요
  document.addEventListener('readystatechange', show, { once: true });
  setTimeout(show, 3000); // 혹시 무언가 늦어도 화면은 꼭 나와요
}
// 1-02 맨 위 근처인지 표시해요: 위로 당길 때 검은 상단바 위로 하얀 틈이 안 보이게 (style.css)
{
  const mark = () => document.documentElement.classList.toggle('at-top', scrollY < 160);
  mark(); addEventListener('scroll', mark, { passive: true }); addEventListener('pageshow', mark);
}
window.addEventListener('pagereveal', e => {
  if (!e.viewTransition) return;
  [e.viewTransition.ready, e.viewTransition.finished, e.viewTransition.updateCallbackDone].forEach(p => p && p.catch(() => {})); // 전환을 건너뛰면 '건너뜀' 오류가 남아서 조용히 넘겨요
  if (mmTab) { e.viewTransition.skipTransition(); return; } // 브라우저 전환과 겹치지 않게
  if (tbNav) { const c = document.documentElement.classList; c.remove('tb-in-next', 'tb-in-prev'); c.add('tb-nav'); e.viewTransition.finished.finally(() => c.remove('tb-nav')); e.viewTransition.types.add('tab'); return; } // 아래 메뉴: 옛 화면 위에 새 화면이 부드럽게 겹쳐 바뀌어요
  const act = window.navigation && navigation.activation;
  if (!act || !act.from) return; // 방향을 알 수 없으면 브라우저 기본(겹쳐 바뀌기)
  if (act.navigationType === 'reload') { e.viewTransition.skipTransition(); return; }
  const from = new URL(act.from.url).pathname, to = location.pathname;
  let type = 'forward';
  if (MONEY_TABS.includes(from) && MONEY_TABS.includes(to)) type = MONEY_TABS.indexOf(to) > MONEY_TABS.indexOf(from) ? 'tab-next' : 'tab-prev'; // 오른쪽 탭이면 오른쪽에서, 왼쪽 탭이면 왼쪽에서
  else if (act.navigationType === 'traverse' ? act.from.index > act.entry.index : to === '/') type = 'back';
  e.viewTransition.types.add(type);
});

// ── 글 화면 꾸미기 (12-15): 글만 길게 있던 화면을 읽기 쉽게 — 제목 속 핵심 단어는 보라, 소제목마다 셈이, 목록은 카드, 질문은 펼치기, 숫자는 색 막대. 글 내용은 바꾸지 않아요. 모양은 style.css 맨 아래 ──
document.addEventListener('DOMContentLoaded', () => {
  // 약관처럼 접힌 칸 안을 가리키는 주소(#ga 등)로 오면 그 칸을 열어요
  const open = () => { let t; try { t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; } const d = t && t.closest('.tx-page details'); if (d) { d.open = true; t.scrollIntoView({ block: 'center' }); } };
  open(); window.addEventListener('hashchange', open);
  const roots = document.querySelectorAll('.card.gd, .guide:not(.tx-page), .card.rz, .card.rz ~ .card.sub-card');
  if (!roots.length) return;
  const $$ = (e, s) => [...e.querySelectorAll(s)], mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const plain = e => [...e.children].every(c => c.matches('.nw-num, .kn, em:empty'));
  const NUM = /(?:약 |월 |연 |주 |최대 |상위 )?-?\d[\d,.]*(?:억 ?[\d,]*)?\s?(?:(?:천|백)?만 ?|천 ?|억 ?)?(?:[\d,]+\s?)?(?:원|%p?|시간|년|개월|평|점|개|가지|단계|곳|㎡)/;
  const KEY = /신용점수|취득세|내 돈은 얼마나|육아휴직 급여|월세 세액공제|72의 법칙|미리 계산|내 예산|복비|통장 쪼개기|연차|아파트 브랜드|순자산|자동차 할부|종합부동산세|자녀 세액공제|관리비 고지서|부양가족|이자 차이|신용카드 체크카드|배당금|비상금|퇴직연금|금융소득종합과세|증여세|예금자보호|추가 할인|청약통장|계약금·중도금·잔금|교육비|수수료 차이|전세대출|막차|중도상환수수료|대출 갈아타기|부대비용|전세 vs 월세|환급|양도세|보증금 지키는 법|계산법|이자 진짜|고향사랑기부제|대출 한도|구독료|돈 체크리스트|등기부등본|실업급여|계좌 이전|월급은 얼마|바뀌는 점|상위 몇 %|일정 한눈에|4대보험|최저시급|청약 가점|비과세 수당|계약갱신청구권|체크리스트|평균임금|부가세|간소화 PDF|실수령액|돈과 권리|세금|소득공제|놓친 공제|총정리/;
  const SKIP = /^(?:꼭|다른|왜|내|그|이|더|그럼|그래서|같은|먼저|누가|이럴|자주|잘|안|못|\d+\.|[①-⑳]|\d단계\.|먼저,|때|예시:|예시로|예시)$/;
  // 글자 하나하나는 그대로 두고 핵심 부분만 <em>으로 감싸요
  const paint = (el, text, key) => { const i = key ? text.indexOf(key) : -1; el.textContent = ''; if (i < 0) { el.append(text); return; } el.append(text.slice(0, i), mk('em', '', key), text.slice(i + key.length)); };
  const keyOf = (t, name) => { if (name && t.startsWith(name)) return name; if (/^자주 묻는/.test(t)) return t.slice(3); const n = t.replace(/^\d+[.단]\S*\s/, s => ' '.repeat(s.length)).match(NUM); if (n) return n[0].trim(); return t.split(' ').find(w => w && !SKIP.test(w)) || ''; };
  const ICON = [[/묻는|궁금/, 'question'], [/어디서 왔|참고한|규칙|원칙|기준|조건|요율|세율/, 'scroll'], [/일정|언제|월별|달력/, 'calendar'], [/주의|조심|안 되|다르다면|놓치|불이익|거절/, 'megaphone'], [/체크|확인할|확인 |할 일|챙길|서류|준비/, 'checklist'], [/보호|안전|보증|특약/, 'shield'], [/자녀|부양|가족|아이|출산|결혼|엄마/, 'heart'], [/카드|구독/, 'card'], [/퍼센트|비교|차이| vs |vs\./, 'scale'], [/예시|예를|직접/, 'pencil'], [/계산/, 'calc'], [/표$|순위|상위|한눈에|평균|얼마나/, 'chart'], [/집|아파트|전세|월세|구역|단지|매매|면적/, 'house'], [/월급|연봉|실수령|시급|수당|급여|통장/, 'wallet'], [/적금|예금|저축|모으|연금|IRP/, 'piggy'], [/기부|혜택|감면|돌려받|환급|더 받/, 'gift'], [/찾|조회|어디/, 'search'], [/읽는|란\?|이란|뭐예요|무엇/, 'book'], [/세금|돈|금액|이자|얼마/, 'coin'], [/기간|시간|단계|순서/, 'clock']];
  const icon = t => `url(/img/semi/s/${(ICON.find(([r]) => r.test(t)) || [0, 'idea'])[1]}.webp)`;
  const won = s => { const m = String(s).replace(/[,\s]/g, '').match(/(?:(\d+(?:\.\d+)?)억)?(?:(\d+)만)?(\d+)?원/); return m ? (+m[1] || 0) * 1e8 + (+m[2] || 0) * 1e4 + (+m[3] || 0) : 0; };
  const share = (title, parts) => { // 부동산 화면의 매매·전세·월세 막대처럼
    const sum = parts.reduce((a, p) => a + p[1], 0), C = ['#7B2FF2', '#F29F3D', '#3BB6A0', '#E0559A', '#4C8DF6', '#9AA0AC', '#C9A7F5', '#F2C94C'];
    const box = mk('div', 'tx-share'), bar = mk('div', 'tx-track'), key = mk('div', 'tx-key'); box.append(mk('b', '', title), bar, key); bar.setAttribute('aria-hidden', 'true');
    parts.forEach(([n, v, l], i) => { const c = C[i % C.length], s = mk('span', '', n + ' '), b = mk('i'); b.style.cssText = `--c:${c};flex:${v / sum * 100} 1 0`; s.style.setProperty('--c', c); s.append(mk('em', '', l || (v / sum * 100).toFixed(1).replace('.0', '') + '%')); bar.append(b); key.append(s); });
    return box;
  };
  const job = root => {
    // 큰 제목
    const h1 = root.querySelector(':scope > h1'); let name = '';
    if (h1 && !h1.querySelector('em') && plain(h1)) {
      const t = h1.textContent, [a, ...b] = t.split(' | '); let k;
      if (root.matches('.rz')) k = name = a.split(/ \(| 재개발| 재건축/)[0]; else if (root.matches('.apt-page')) k = a.split(' 실거래가')[0];
      else if (root.matches('.sal-page')) k = (a.match(NUM) || [a.split(' ')[0]])[0].trim(); else k = (a.match(KEY) || a.match(NUM) || [''])[0].trim();
      paint(h1, a, k); if (b.length) h1.append(mk('span', 'tx-bar', ' | '), mk('span', 'tx-sub', b.join(' | ')));
    }
    // 질문과 답 → 펼치기
    $$(root, 'h2').filter(h => /^자주 묻는/.test(h.textContent)).forEach(h => {
      const more = h.parentElement.querySelector('[data-faq-more]'); if (more) more.replaceWith(...more.childNodes);
      const qs = mk('div', 'g-qs'); let n = h.nextElementSibling, cur;
      while (n && !n.matches('h2, .gd-go, .gd-note, .gd-calc, .sal-nav, .g-qs, .ys-pro')) { const nx = n.nextElementSibling; if (n.matches('h3')) { cur = mk('details', 'g-q'); cur.append(mk('summary', '', n.textContent), mk('div')); qs.append(cur); n.remove(); } else if (cur) cur.lastChild.append(n); n = nx; }
      if (qs.children.length) { qs.firstChild.open = true; h.after(qs); }
    });
    // 소제목
    $$(root, 'h2, .guide > h3, .guide-plus > h3').filter(h => !h.closest('.g-q, .gd-rel, .cuts') && !(root.matches('.rc-page') && /^\d\./.test(h.textContent)) && root.matches('.guide') === !!h.closest('.guide')).forEach(h => { const t = h.textContent.trim(); if (!t) return; h.classList.add('tx-h'); h.style.setProperty('--i', icon(t)); if (plain(h)) paint(h, t, keyOf(t, name)); });
    // 소제목 바로 아래 첫 문장은 크게
    $$(root, '.tx-h').forEach(h => {
      const p = h.nextElementSibling; if (!p || p.tagName !== 'P' || p.className || /^\s*[①-⑨]/.test(p.textContent)) return;
      const t = p.textContent, m = t.match(/^[\s\S]*?[요죠다까]\s?[.?!](?=\s|$)/), end = m ? m[0].length : t.length; if (end > 90 || end < 8) return;
      const w = document.createTreeWalker(p, 4); let n, at = 0; while ((n = w.nextNode())) { if (at + n.data.length >= end) break; at += n.data.length; } if (!n) return;
      const g = document.createRange(); g.setStart(p, 0); g.setEnd(n, end - at); const s = mk('span', 'tx-first'); s.append(g.extractContents()); p.prepend(s);
    });
    // 굵은 말로 시작하는 목록 → 카드, 나머지는 보라 점 목록
    $$(root, 'ul:not([class])').filter(u => !u.closest('.gd-sum, .g-sum, .g-q, li, nav')).forEach(u => {
      const li = [...u.children], lead = li.length > 1 && li.every(l => l.firstElementChild && l.firstElementChild.tagName === 'B' && !(l.firstChild.nodeType === 3 && l.firstChild.data.trim()));
      u.className = lead ? 'tx-cards' : 'tx-dots';
      if (lead) li.forEach(l => { l.classList.add('tx-card'); const n = l.firstElementChild.nextSibling; if (n && n.nodeType === 3) n.data = n.data.replace(/^\s*[:：—-]\s*/, ''); });
    });
    // ①②③ 문단 → 번호 카드
    $$(root, 'p').filter(p => !p.closest('.g-q') && /^\s*[①-⑨]/.test(p.textContent)).forEach(p => {
      const w = document.createTreeWalker(p, 4); let n = w.nextNode(); while (n && !n.data.trim()) n = w.nextNode(); if (!n) return;
      const m = n.data.match(/^\s*([①-⑨])\s*/); if (!m) return; n.data = n.data.slice(m[0].length); p.dataset.n = m[1].charCodeAt(0) - 9311; p.classList.add('tx-card', 'tx-step');
      const b = p.querySelector('b'); if (b && !p.textContent.trim().indexOf(b.textContent)) { [...p.childNodes].forEach(c => { if (c.nodeType === 3 && !c.data.trim()) c.remove(); }); const x = b.nextSibling; if (x && x.nodeType === 3) x.data = x.data.replace(/^\s*[:：]\s*/, ''); }
    });
    // 글이 긴 표는 왼쪽 맞춤
    $$(root, '.tbl').forEach(t => { const c = $$(t, 'tr td:last-child'); if (c.length && c.filter(d => d.textContent.trim().length > 14 && !/^[\d,.\s약억만천원%~→-]+$/.test(d.textContent)).length >= c.length / 2) t.classList.add('tx-l'); });
    // 주소가 그대로 보이던 링크 → 버튼
    $$(root, '.gd-go').forEach(p => { const a = p.querySelector('a'), t = p.textContent.replace(/^\s*👉\s*/, ''); if (!a || p.querySelectorAll('a').length > 1) return; const i = t.indexOf(a.textContent), l = t.slice(0, i).replace(/[:：]\s*$/, '').trim(); if (/doncalculator|^https?:|^\//.test(a.textContent) && l) { a.textContent = l; p.replaceChildren(a); } });
    // 매거진 첫 문단은 크게
    const sum = root.querySelector(':scope > .gd-sum'); if (sum && sum.nextElementSibling && sum.nextElementSibling.matches('p') && sum.nextElementSibling.textContent.length < 110) sum.nextElementSibling.classList.add('gd-lead');
    // 색 막대: 월급에서 빠지는 돈 / 원금과 이자 / 재건축 단계
    const big = root.querySelector('.sal-big'), tb = root.querySelector('.tbl');
    if (root.matches('.sal-page') && big && tb) {
      const rows = $$(tb, 'tr').map(r => [...r.children].map(c => c.textContent.trim())), off = rows.filter(r => r.length === 2 && /^[-−]\s?[\d,]+원$/.test(r[1])), g = rows.find(r => r.length === 2 && /^[\d,]+원$/.test(r[1]));
      const s = big.querySelector('small'), m = s && s.textContent.match(/총 이자 ([^·]+원).*총 상환액 ([^·]+원)/);
      if (off.length > 2 && g) { const cut = off.map(r => [r[0].replace(/\s*\(.*\)/, '').replace('근로소득세 + 지방소득세', '세금'), won(r[1])]), net = won(g[1]) - cut.reduce((a, c) => a + c[1], 0); if (net > 0) tb.before(share('월급은 이렇게 나뉘어요', [['내 통장', net], ...cut])); }
      else if (m) { const i = won(m[1]), all = won(m[2]); if (i > 0 && all > i) root.querySelector('.gd-calc, .tbl').before(share('갚는 돈은 이렇게 나뉘어요', [['원금', all - i], ['이자', i]])); }
    }
    if (root.matches('.rz') && h1) { const st = $$(root, ':scope > h3.rd-h3').map(h => [h.firstChild.textContent.trim(), parseInt((h.querySelector('small') || {}).textContent, 10) || 0]).filter(x => x[1]); if (st.length > 1) root.querySelector('h3.rd-h3').before(share('지금 어느 단계일까요?', st.map(([n, v]) => [n, v, v + '곳']))); }
  };
  roots.forEach(r => { try { job(r); } catch (e) { /* 꾸미기가 안 돼도 글은 그대로 보여요 */ } });
});

// ── 매거진 글 차례 (12-20): 첫 소제목부터 위에 따라다니고, 누르면 그 부분으로 가요 ──
document.addEventListener('DOMContentLoaded', () => {
  if (!/^\/guide\/./.test(location.pathname)) return;
  const hs = [...document.querySelectorAll('.card.gd h2')].filter(h => !/^매거진 다른/.test(h.textContent.trim()));
  if (hs.length < 3) return;
  const name = h => h.dataset.toc || (/^자주 묻는/.test(h.textContent.trim()) ? '질문' : h.textContent.trim().replace(/^\d+[.)]\s*/, '').split(/ [—–] /)[0].replace(/\s*\([^)]*\)/g, ''));
  const nav = document.createElement('nav'), row = document.createElement('div'); nav.className = 'gd-toc'; nav.setAttribute('aria-label', '이 글의 차례'); nav.inert = true; nav.append(row);
  const bs = hs.map(h => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name(h); row.append(b); return b; });
  document.body.append(nav);
  const bar = document.querySelector('.topbar'); let cur = -1, until = 0, run = 0, lock = 0;
  const tick = () => {
    const top = bar ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0, line = top + nav.offsetHeight + 40, tops = hs.map(h => h.getBoundingClientRect().top);
    nav.style.top = top + 'px';
    const on = tops[0] < line; nav.classList.toggle('on', on); nav.inert = !on;
    let i = tops.filter(y => y < line).length - 1; if (performance.now() < lock) i = cur;
    if (i !== cur || !bs[Math.max(i, 0)].classList.contains('on')) { cur = i; bs.forEach((b, j) => { b.classList.toggle('on', j === i); if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); if (i >= 0) row.scrollTo({ left: bs[i].offsetLeft - (row.clientWidth - bs[i].offsetWidth) / 2, behavior: 'smooth' }); }
    if (performance.now() < until) requestAnimationFrame(tick); else run = 0;
  };
  const ask = () => { until = performance.now() + 400; if (!run) { run = 1; requestAnimationFrame(tick); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
  const go = (i, how) => { const y = hs[i].getBoundingClientRect().top, h = (y < 0 || innerWidth > 760) && bar ? bar.offsetHeight : 0; scrollTo({ top: y + scrollY - h - nav.offsetHeight - 16, behavior: how }); };
  // 가까우면 부드럽게, 멀면 바로 가요 (긴 글에서 중간에 멈추지 않게)
  bs.forEach((b, i) => b.addEventListener('click', () => { lock = performance.now() + 900; cur = i; bs.forEach((x, j) => x.classList.toggle('on', j === i)); row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2 }); go(i, Math.abs(hs[i].getBoundingClientRect().top) < innerHeight * 1.5 ? 'smooth' : 'instant'); setTimeout(ask, 950); }));
});

// ── 휴대폰 계산기: 결과 금액이 화면 안에 있어도 아래 메뉴에 가려져 있으면, 떠 있는 결과 줄을 보여 줘요 (12-16: 해외주식 화면에서 답이 안 보이던 것) ──
document.addEventListener('DOMContentLoaded', () => {
  const res = document.querySelector('.card > .result, .cs > .result:not(#rdc-out)');
  if (!res || !window.matchMedia) return;
  const phone = matchMedia('(max-width: 640px)');
  let wait = 0;
  const check = () => {
    wait = 0;
    const dock = document.querySelector('.dock'), big = res.querySelector('.big'), bar = document.querySelector('.tabbar');
    if (!dock) return;
    const b = big && big.getBoundingClientRect(), top = bar ? bar.getBoundingClientRect().top : innerHeight;
    dock.classList.toggle('under', !!(phone.matches && b && b.height && b.bottom > top));
  };
  const ask = () => { if (!wait) wait = requestAnimationFrame(check); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask);
  new MutationObserver(ask).observe(res, { childList: true, subtree: true });
  setTimeout(ask, 600);
});

// ── 돈셈 AI 한마디 (12-17): 아파트 단지·계산기 결과·머니스토리에서만 불러와요 (/ai-say.js) ──
(() => {
  const add = () => { const s = document.createElement('script'); s.src = '/ai-say.js'; document.head.append(s); };
  if (/^\/(?:apt\/(?:\d{5}-|my\/)|redev\/|real-estate\/|moneystory\/)/.test(location.pathname)) add();
  else document.addEventListener('DOMContentLoaded', () => { if (document.querySelector('.result')) add(); });
})();

// ── 「답 먼저」 계산기(.cs) 공통 (12-20) ──
// 1) 엑셀·공유·저장은 화면에 보이는 칸만 읽어서, 누르는 순간만 접힌 조건과 결과를 펴요 (바로 다시 접어서 눈에는 안 보여요)
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.share button, .save button, .calc-report'), card = b && document.querySelector('.cs') && document.querySelector('.cs').closest('.card'); if (!card) return;
  const cond = document.getElementById('cs-cond'), back = [];
  if (!card.classList.contains('slip-open')) { card.classList.add('slip-open'); back.push(() => card.classList.remove('slip-open')); }
  if (cond && !cond.classList.contains('open')) { cond.classList.add('open'); back.push(() => cond.classList.remove('open')); }
  if (back.length) setTimeout(() => back.forEach(f => f()));
}, true);
// 2) 「지난번에 입력한 숫자를 불러왔어요」는 입력칸 바로 아래에 둬요
(() => { const put = () => { const n = document.querySelector('.cs > .shared-note'); if (n) document.querySelector('.cs-in').append(n); }; document.addEventListener('DOMContentLoaded', () => { put(); setTimeout(put, 300); }); addEventListener('load', put); })();

// 12-22 아이폰 사파리는 낱말 단위 줄바꿈(keep-all)에서도 여는 따옴표·괄호 뒤를 갈라, 「 만 윗줄 끝에 혼자 남아요 → 여는 부호와 첫 낱말을 한 덩어리로 묶어요 (애플 브라우저만)
(() => {
  if (!/Apple/.test(navigator.vendor || '')) return;
  const RE = /(^|\s)((?:["'“‘「『(])[^\s]{1,13})(?=\s|$)/;
  const tie = () => {
    const w = document.createTreeWalker(document.querySelector('main') || document.querySelector('.wrap') || document.body, NodeFilter.SHOW_TEXT), list = [];
    let n; while ((n = w.nextNode())) { const p = n.parentElement; if (p && RE.test(n.nodeValue) && !p.closest('script,style,svg,select,button,label,.out,[id$="_out"],.trust,x-nb,[contenteditable],textarea')) list.push(n); }
    list.forEach(t => { const f = document.createDocumentFragment(); t.nodeValue.split(/(\s+)/).forEach(s => { if (/^["'“‘「『(][^\s]{1,13}$/.test(s)) { const b = document.createElement('x-nb'); b.style.whiteSpace = 'nowrap'; b.textContent = s; f.append(b); } else if (s) f.append(s); }); t.replaceWith(f); });
  };
  addEventListener('load', () => setTimeout(tie, 0));
})();
