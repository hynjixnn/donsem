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
  // 「한 줄 정리」가 없던 계산기 17개 (12-17): 넣은 숫자와 결과 줄로 한두 문장을 만들어요. 문장이 없으면 칸도 안 보여요
  const num = t => { t = String(t || '').replace(/,/g, ''); if (/\d\s*[억만]/.test(t)) return won(t); const m = t.match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : 0; };
  const jo = (n, a, b) => '013678'.includes(String(n).slice(-1)) ? a : b; // 숫자 뒤 받침
  const seg = k => { const b = document.querySelector(`[data-k="${k}"] .on`); return b ? b.dataset.v : ''; };
  const w = v => `${Math.round(v).toLocaleString('ko-KR')}원`, pc = v => `${+v.toFixed(v < 10 ? 1 : 0)}%`, B = x => `<strong>${x}</strong>`;
  const fresh = { // (결과 첫 숫자, 줄 찾기, 결과 글 전체) → 문장들
    at_out: (v, row) => { const p = val('at_price'); return p && v ? [`집값에 세금까지 더하면 ${B(`약 ${man(p + v)}`)}이 필요해요.`, seg('at_first') === 'no' && seg('at_count') === '1' && p <= 12e8 && '태어나서 처음 사는 집이면 세금이 줄 수 있어요. 위에서 「네, 생애최초」를 눌러 보세요.'] : []; },
    ar_out: (v, row, t) => { const g = t.match(/상위 ([\d.]+)%까지\s+(.+?) 더 모으면/); return [v > 0 && `우리나라 100가구를 자산 순서로 세우면 ${B(`약 ${Math.max(1, Math.round(v))}번째`)}예요.`, g && `${g[2]}을 더 모으면 ${B(`상위 ${g[1]}%`)}로 올라가요.`]; },
    bf_out: v => v ? [`이야기해서 10%만 낮춰도 ${B(`약 ${man(v * .1)}`)}을 아껴요.`, seg('bf_vat') === 'no' && '부가세를 따로 받는 곳도 있으니 계약 전에 물어보세요.'] : [],
    o_out: () => { const l = val('o_list'), a = val('o_rate'), b = val('o_rate2'), k = seg('o_mode') === 'rate' ? (l ? (1 - val('o_sale') / l) * 100 : 0) : 100 - (100 - a) * (100 - b) / 100; return k > 0 && k < 100 ? [`1만 원짜리를 ${B(w(1e4 - k * 100))}에 사는 셈이에요.`, seg('o_mode') !== 'rate' && a && b && `${a}%와 ${b}%를 이어서 할인하면 ${a + b}%가 아니라 ${B(pc(k))}예요.`] : []; },
    fb_out: (v, row, t) => { const g = [...t.matchAll(/\n([^\n]+)\n[\d,]+원 \((\d+)%\)/g)].sort((x, y) => y[2] - x[2])[0]; return v ? [`하루로 치면 ${B(`약 ${w(v / 365)}`)}이에요.`, g && `가장 큰 몫은 ${B(`${g[1].trim()}(${g[2]}%)`)}예요.`] : []; },
    dv_out: v => { const tip = val('dv_n') * val('dv_tip'); return v ? [`하루로 치면 ${B(`약 ${w(v * 12 / 365)}`)}을 배달에 써요.`, tip > 0 && `그중 ${B(pc(tip / v * 100))}가 배달팁이에요.`] : []; },
    ll_out: (v, row) => { const y = val('ll_inc'), m = num(row('다 빌리면 매달')); return y && v ? [`한도는 연봉의 ${B(`약 ${+(v / y).toFixed(1)}배`)}예요.`, m && `다 빌리면 세전 월급의 ${B(`약 ${pc(m / (y / 12) * 100)}`)}를 매달 갚아요.`] : []; },
    q_out: v => { const a = val('q_a'), b = val('q_b'), f = x => (+x.toFixed(2)).toLocaleString('ko-KR'), m = seg('q_mode'); if (!a || !b) return []; return m === 'of' ? [`${f(a)}의 1%는 ${B(f(a / 100))}${jo(f(a / 100), '이에요', '예요')}. 여기에 ${f(b)}${jo(f(b), '을', '를')} 곱하면 돼요.`] : m === 'ratio' ? [`B를 100으로 보면 A는 ${B(f(a / b * 100))}${jo(f(a / b * 100), '이에요', '예요')}.`] : [`100이던 것이 ${B(f(b / a * 100))}${jo(f(b / a * 100), '이', '가')} 된 셈이에요.`]; },
    jc_out: () => { const p = val('jc_price'), d = val('jc_dep'), sum = d + val('jc_loan') + val('jc_other'); return p && d ? [sum < p ? `집값이 ${B(`약 ${pc((1 - sum / p) * 100)}`)} 떨어지면 빚과 보증금을 합친 돈과 같아져요. 그 아래로는 보증금을 다 돌려받기 어려워요.` : `빚과 보증금을 합친 돈이 집값보다 ${sum > p ? B(`${man(sum - p)} 많아요`) : B('적지 않아요')}.`, sum > p * .7 && sum - p * .7 < d && `합친 돈이 집값의 70%가 되려면 보증금이 ${B(`약 ${man(sum - p * .7)}`)} 낮아야 해요.`] : []; },
    ls_out: (v, row, t) => { const x = [...t.matchAll(/\+([\d,]+)원/g)].map(m => num(m[1])), hi = Math.max(...x), lo = Math.min(...x); return x.length > 1 && hi ? [hi > lo ? `가장 많이 받는 곳과 적게 받는 곳의 차이는 ${B(w(hi - lo))}이에요.` : '어디에 두어도 받는 돈이 같아요.', '중간에 꺼낼 일이 있는지도 함께 생각해 보세요.'] : []; },
    si_out: (v, row) => { const m = seg('si_mode');
      if (m === 'save') { const a = num(row('만기까지 두면')), b = num(row('지금 깨면')); return a > b ? [`지금 깨면 받을 이자의 ${B(`약 ${pc((1 - b / a) * 100)}`)}가 사라져요.`, `만기까지는 ${B(`${Math.max(0, val('si_sn') - val('si_sm'))}개월`)} 남았어요.`] : []; }
      if (m === 'loan') { const d = val('si_lo') - val('si_lw'); return d > 0 ? [`금리가 ${+d.toFixed(2)}%p 낮아지면 첫 달 이자가 ${B(`약 ${man(val('si_la') * d / 1200)}`)} 줄어요.`] : ['새 금리가 지금보다 낮지 않아서 이자는 줄지 않아요.']; }
      const a = val('si_ab'), n = val('si_an'); return a > n && n ? [`더 사지 않으면 산 값까지 돌아오는 데 ${B(`약 ${pc((a / n - 1) * 100)}`)} 올라야 해요.`] : []; },
    sc_out: v => v ? [`만점 84점까지 ${B(`${84 - v}점`)} 남았어요.`, seg('sc_home') === 'yes' && '무주택 기간과 청약통장 점수는 시간이 지나면 저절로 올라요(정해진 만점까지).'] : [],
    up_out: (v, row, t) => { const p = val('up_price'), m = val('up_m'), now = num((t.match(/\n([\d,]+원)/) || [])[1]); return p > now && now && m ? [`한 달에 ${B(`약 ${w((p - now) / m)}`)}씩 값이 떨어진 셈이에요.`, seg('up_box') === 'no' && '상자나 구성품을 찾아 함께 팔면 값을 더 받을 수 있어요.'] : []; },
    'rdc-out': () => { const g = k => { const e = document.querySelector(`[data-k="${k}"]`) || document.getElementById(k); return e ? num(e.value) : 0; }, o = g('rdc_old'), n = g('rdc_new'), d = n - o * g('rdc_ratio') / 100; return o && n ? [`비례율이 10%p 바뀔 때마다 ${B(man(o * .1))}씩 달라져요.`, d > 0 ? `분담금은 새 아파트 값의 ${B(`약 ${pc(d / n * 100)}`)}예요.` : ''] : []; },
    tv_out: (v, row) => { const r = num(row('출퇴근까지')); return v ? [`하루 8시간 일하면 ${B(`약 ${w(v * 8)}`)}을 버는 셈이에요.`, r && r < v && `출퇴근 시간까지 넣으면 시급이 ${B(w(v - r))} 줄어요.`] : []; },
    os_out: v => { const n = val('os_gain') - val('os_loss') - val('os_fee'), L = 25e5; return n > L ? [v && `번 돈의 ${B(`약 ${pc(v / n * 100)}`)}를 세금으로 내요.`, `100만 원을 더 벌면 세금이 ${B('22만 원')} 늘어요.`] : n > 0 ? [n < L ? `올해 ${B(man(L - n))}을 더 벌어도 해외주식 세금은 0원이에요.` : '조금만 더 벌면 세금이 생겨요. 넘은 금액의 22%예요.'] : []; },
    fi_out: v => { const x = val('fi_int') + val('fi_div'), L = 2e7; return !x ? [] : x < L ? [`이자·배당이 ${B(man(L - x))} 더 늘어도 추가로 낼 세금은 없어요.`] : x === L ? ['여기서 이자·배당이 더 늘면 세금을 다시 계산해요.'] : [v ? `이자·배당의 ${B(`약 ${pc(v / x * 100)}`)}를 더 내는 셈이에요. 받을 때 이미 뗀 세금과는 따로예요.` : '2,000만 원을 넘었지만, 받을 때 뗀 세금으로 충분해서 더 낼 세금은 없어요.']; }
  };
  const make = () => Object.keys(fresh).forEach(id => {
    const r = document.getElementById(id); if (!r || !r.classList.contains('result')) return;
    r.querySelectorAll('details .ais-new').forEach(e => e.remove());
    let p = r.querySelector('.ais-new'); const big = r.querySelector('.big'), t = [...r.children].filter(e => e !== p).map(e => e.innerText).join('\n').replace(/\n+/g, '\n'), ln = t.split('\n').map(x => x.trim());
    const row = k => { const i = ln.findIndex(x => x.startsWith(k)); return i < 0 ? '' : ln[i].slice(k.length).match(/[\d,]+원/) ? ln[i].slice(k.length) : ln[i + 1] || ''; };
    let L = []; try { L = big && ![...r.querySelectorAll('.insight:not(.ais-new)')].some(e => !e.closest('details')) ? fresh[id](num(big.textContent), row, t).filter(Boolean) : []; } catch (e) { /* 문장을 못 만들면 칸을 안 보여요 */ }
    const key = L.join('|');
    if (!key) { if (p) p.remove(); return; }
    if (p && p.dataset.key === key) return;
    if (!p) { p = document.createElement('p'); p.className = 'insight ais ais-new'; r.append(p); }
    p.dataset.key = key; p.innerHTML = head('돈셈 AI가 풀어 봤어요', 'calc') + L.map(x => ` <span class="ais-l">${x}</span>`).join('');
  });
  const calc = () => document.querySelectorAll('.result .insight:not(.ais)').forEach(p => {
    if (p.closest('.os-how')) return; // 접어 둔 계산 과정 안은 그대로
    const b = p.querySelector('b'); if (!b || b.textContent.trim() !== '한 줄 정리') return;
    p.classList.add('ais'); b.outerHTML = head('돈셈 AI가 풀어 봤어요', 'calc');
    const f = more[(p.closest('.result') || {}).id]; if (f) p.insertAdjacentHTML('beforeend', f());
  });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ais-type]'); if (b) { const s = document.querySelector(`[data-k="l_type"] [data-v="${b.dataset.aisType}"]`); if (s) s.click(); } });

  const go = () => {
    if (/^\/apt\/\d{5}-/.test(location.pathname)) return apt();
    const R = document.querySelectorAll('.result'); if (!R.length) return;
    const run = () => { calc(); make(); };
    run(); const o = new MutationObserver(run); R.forEach(r => o.observe(r, { childList: true, subtree: true }));
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();
