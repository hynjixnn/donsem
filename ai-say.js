// 돈셈 AI 한마디 (12-17): 숫자가 많은 화면에 쉬운 말 풀이를 보여 줘요 — 아파트 단지 실거래 · 계산기 결과(예전 「한 줄 정리」) · 머니스토리 세 줄 요약
// 아파트·계산기는 화면에 이미 있는 숫자로 문장을 만들어요(서버로 아무것도 보내지 않아요). 머니스토리 글은 tools/moneystory.py 가 미리 넣어 둬요.
// vt.js 가 필요한 화면에서만 불러와요
(() => {
  const STAR = '<svg class="ais-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1.3 6.6 4.4 9.7 11 11-6.6 1.3-9.7 4.4-11 11-1.3-6.6-4.4-9.7-11-11 6.6-1.3 9.7-4.4 11-11z"/></svg>';
  const INFO = {
    apt: ['국토교통부에 신고된 실거래 숫자를 정해 둔 규칙에 따라 쉬운 말로 풀었어요. 층·방향·수리 상태는 넣지 않았어요.', '집을 사거나 팔라고 권하는 글이 아니에요.'],
    calc: ['넣은 숫자와 계산 결과를 정해 둔 규칙에 따라 쉬운 말로 풀었어요. 넣은 숫자는 이 기기 밖으로 나가지 않아요.', '실제 금액은 은행·회사·세무서마다 조금 다를 수 있어요.'],
    ms: ['이번 호의 긴 글을 AI가 세 줄로 줄였어요. 빠지거나 사실과 다른 내용이 있을 수 있으니 전체 글도 함께 읽어 보세요.', '투자나 상품을 권하는 글이 아니에요.']
  };
  // 제목·버튼 글자는 data-t 로 보여 줘요 (엑셀 저장·공유 글에 섞여 들어가지 않게)
  const head = (t, k) => `<b class="ais-h">${STAR}<span data-t="${t}"></span><button type="button" class="ais-i" data-ais="${k}" aria-label="돈셈 AI 안내 보기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.5v.1" stroke-linecap="round"/></svg></button></b>`;

  // ⓘ 안내 창
  let dlg;
  document.addEventListener('click', e => {
    const i = e.target.closest && e.target.closest('.ais-i');
    if (!i) return;
    e.preventDefault();
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'ais-dlg'; dlg.setAttribute('aria-label', '돈셈 AI 안내');
      dlg.addEventListener('click', x => { if (x.target === dlg || x.target.closest('button')) dlg.close(); });
      document.body.append(dlg);
    }
    const t = INFO[i.dataset.ais] || INFO.calc;
    dlg.innerHTML = `<div><h2>돈셈 AI가 정리했어요</h2><ul><li>${t[0]}</li><li><b>참고용이에요.</b> ${t[1]}</li></ul><button type="button">확인</button></div>`;
    dlg.showModal();
  });

  // ── 아파트 단지: 최근 거래·평균·구 중간값을 쉬운 말로 ──
  const won = s => { const m = String(s).replace(/,/g, '').match(/(?:(\d+)억)?\s*(?:(\d+)만)?/); return m ? (+m[1] || 0) * 1e8 + (+m[2] || 0) * 1e4 : 0; };
  const apt = () => {
    const big = document.querySelector('.apt-big'); if (!big || document.querySelector('.ais')) return;
    const top = big.querySelector('span').textContent, small = big.querySelector('small').textContent, L = [];
    const size = (top.match(/전용 ([\d.]+㎡)/) || [])[1], now = won(big.querySelector('b').textContent);
    const av = small.match(/같은 면적 (\d+)건 평균 ([^·]+?)원/), n = av ? +av[1] : 0, avg = av ? won(av[2]) : 0;
    if (size && now && avg && n >= 3) {
      const d = Math.round((now / avg - 1) * 100);
      L.push(`${size} 최근 거래는 평균${d ? `보다 <strong>약 ${Math.abs(d)}% ${d > 0 ? '높아요' : '낮아요'}</strong>` : '과 <strong>거의 같아요</strong>'}.`);
    }
    const body = [...document.querySelectorAll('main p, .card p, article p')].map(p => p.textContent).find(t => /^전용면적 3\.3㎡/.test(t)) || '';
    const g = body.match(/([가-힣]+구) 아파트 전체 중간값.*?보다 (\d+)% (높|낮)아요/);
    if (g) L.push(+g[2] ? `1평 가격은 ${g[1]} 중간값보다 <strong>${g[2]}% ${g[3]}아요</strong>.` : `1평 가격은 ${g[1]} 중간값과 <strong>거의 같아요</strong>.`);
    const tot = +((document.querySelector('.trust') || {}).textContent || '').replace(/^.*신고 (\d+)건.*$/s, '$1');
    if (size && tot && n && n < tot) L.push(`신고된 거래 ${tot}건 중 <strong>${n}건이 ${size}</strong>예요.`);
    else if (size && tot && n === tot) L.push(`신고된 거래 ${tot}건이 <strong>모두 ${size}</strong>예요.`);
    if (!L.length) return;
    const a = [['/loan/', '매달 이자는?'], ['/acquisition-tax/', '취득세는?']].map(([p, t]) => { const x = document.querySelector(`.apt-calcs a[href^="${p}"]`); return x ? `<a href="${x.getAttribute('href').replace(/"/g, '&quot;').replace(/&(?!quot;)/g, '&amp;')}">${t}</a>` : ''; }).join('');
    big.insertAdjacentHTML('afterend', `<section class="ais" aria-label="돈셈 AI 풀이">${head('돈셈 AI가 실거래를 읽었어요', 'apt')}${L.map(x => `<p>${x}</p>`).join('')}${a ? `<div class="ais-go">${a}</div>` : ''}</section>`);
  };

  // ── 계산기 결과: 「한 줄 정리」 자리를 돈셈 AI 칸으로 ──
  const val = k => { const e = document.querySelector(`[data-k="${k}"]`); return e ? +String(e.value).replace(/[^\d.]/g, '') : 0; };
  const man = v => { const m = Math.round(v / 1e4); return m >= 1e4 ? `${Math.floor(m / 1e4)}억${m % 1e4 ? ` ${(m % 1e4).toLocaleString('ko-KR')}만` : ''} 원` : m >= 10 ? `${m.toLocaleString('ko-KR')}만 원` : `${Math.round(v).toLocaleString('ko-KR')}원`; };
  const more = { // 계산기마다 한두 줄 더
    l_out: () => {
      const P = val('l_amt'), n = val('l_n'), r = val('l_r') / 1200, on = document.querySelector('[data-k="l_type"] .on'), ty = on ? on.dataset.v : 'equal', up = r + 0.01 / 12;
      if (!(P > 0 && n > 0)) return '';
      const eq = x => x ? P * x / (1 - Math.pow(1 + x, -n)) : P / n;
      const first = { equal: eq, principal: x => P / n + P * x, bullet: x => P * x }[ty]; if (!first) return '';
      const d = first(up) - first(r), L = [];
      if (ty === 'equal' && r) L.push(`원금균등은 첫 달에 <strong>약 ${man(P / n + P * r)}</strong>을 내고, 갈수록 줄어요.`);
      L.push(`금리가 1%p 오르면 ${ty === 'principal' ? '첫 달에' : '매달'} <strong>약 ${man(d)}</strong>을 더 내요.`);
      return L.map(x => ` <span class="ais-l">${x}</span>`).join('') + (ty === 'equal' && r ? '<span class="ais-go"><button type="button" data-ais-type="principal" data-t="원금균등으로 보기"></button></span>' : '');
    }
  };
  const calc = () => document.querySelectorAll('.result .insight:not(.ais)').forEach(p => {
    const b = p.querySelector('b'); if (!b || b.textContent.trim() !== '한 줄 정리') return;
    p.classList.add('ais'); b.outerHTML = head('돈셈 AI가 풀어 봤어요', 'calc');
    const f = more[(p.closest('.result') || {}).id]; if (f) p.insertAdjacentHTML('beforeend', f());
  });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ais-type]'); if (b) { const s = document.querySelector(`[data-k="l_type"] [data-v="${b.dataset.aisType}"]`); if (s) s.click(); } });

  const go = () => {
    if (/^\/apt\/\d{5}-/.test(location.pathname)) return apt();
    const R = document.querySelectorAll('.result'); if (!R.length) return;
    calc(); const o = new MutationObserver(calc); R.forEach(r => o.observe(r, { childList: true, subtree: true }));
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();
