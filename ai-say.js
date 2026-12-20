// 돈셈 AI 한마디 (12-17): 숫자가 많은 화면에 쉬운 말 풀이를 보여 줘요 — 아파트 단지 실거래 · 계산기 결과(예전 「한 줄 정리」) · 머니스토리 세 줄 요약
// 관심 단지(/apt/my/)와 재개발 구역(/redev/z/)도 같은 칸을 써요. 「셈이에게 더 물어보기」를 누르면 그 화면 내용을 아는 채로 셈이 대화창이 열려요
// 아파트·계산기는 화면에 이미 있는 숫자로 문장을 만들어요(셈이에게 질문을 보낼 때만 그 화면 내용을 함께 보내요). 머니스토리 글은 tools/moneystory.py 가 미리 넣어 둬요.
// vt.js 가 필요한 화면에서만 불러와요
(() => {
  // 휴대폰에서 접어 둔 결과 줄(.cs)은 innerText 로 안 읽혀서, 읽는 순간만 펴요 (화면에는 안 보여요)
  const openRead = (r, f) => { const c = r.closest('.card'); if (!c || c.classList.contains('slip-open')) return f(); c.classList.add('slip-open'); try { return f(); } finally { c.classList.remove('slip-open'); } };
  const STAR = '<svg class="ais-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1.3 6.6 4.4 9.7 11 11-6.6 1.3-9.7 4.4-11 11-1.3-6.6-4.4-9.7-11-11 6.6-1.3 9.7-4.4 11-11z"/></svg>';
  const INFO = {
    apt: ['국토교통부에 신고된 실거래 숫자를 정해 둔 규칙에 따라 쉬운 말로 풀었어요. 방향·수리 상태는 넣지 않았어요.', '집을 사거나 팔라고 권하는 글이 아니에요.'],
    calc: ['넣은 숫자와 계산 결과를 정해 둔 규칙에 따라 쉬운 말로 풀었어요. 「셈이에게 더 물어보기」로 질문할 때만 넣은 숫자와 결과를 AI 서버로 보내요.', '실제 금액은 은행·회사·세무서마다 조금 다를 수 있어요.'],
    redev: ['서울시 자료와 공개된 소식의 단계를 정해 둔 규칙에 따라 쉬운 말로 풀었어요. 실제 일정과 분담금은 조합에서 확인하세요.', '집이나 입주권을 사라고 권하는 글이 아니에요.'],
    ms: ['이번 호의 긴 글을 AI가 세 줄로 줄였어요. 빠지거나 사실과 다른 내용이 있을 수 있으니 전체 글도 함께 읽어 보세요.', '투자나 상품을 권하는 글이 아니에요.']
  };
  // 제목·버튼 글자는 data-t 로 보여 줘요 (엑셀 저장·공유 글에 섞여 들어가지 않게)
  const head = (t, k) => `<b class="ais-h">${STAR}<span data-t="${t}"></span><button type="button" class="ais-i" data-ais="${k}" aria-label="돈셈 AI 안내 보기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.5v.1" stroke-linecap="round"/></svg></button></b>`;

  const ASK = '<button type="button" class="ais-ask" data-t="셈이에게 더 물어보기" aria-label="이 내용으로 셈이에게 더 물어보기"><img src="/img/semi/happy.png" width="26" height="26" alt=""></button>';
  const box = (k, t, L, a = '') => `<section class="ais" aria-label="돈셈 AI 풀이">${head(t, k)}${L.map(x => `<p>${x}</p>`).join('')}<div class="ais-go">${a}${ASK}</div></section>`;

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
    big.insertAdjacentHTML('afterend', box('apt', '돈셈 AI가 실거래를 읽었어요', L, a));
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
    let p = r.querySelector('.ais-new'); const big = r.querySelector('.big'), t = openRead(r, () => [...r.children].filter(e => e !== p).map(e => e.innerText).join('\n')).replace(/\n+/g, '\n'), ln = t.split('\n').map(x => x.trim());
    const row = k => { const i = ln.findIndex(x => x.startsWith(k)); return i < 0 ? '' : ln[i].slice(k.length).match(/[\d,]+원/) ? ln[i].slice(k.length) : ln[i + 1] || ''; };
    let L = []; try { L = big && ![...r.querySelectorAll('.insight:not(.ais-new)')].some(e => !e.closest('details')) ? fresh[id](num(big.textContent), row, t).filter(Boolean) : []; } catch (e) { /* 문장을 못 만들면 칸을 안 보여요 */ }
    const key = L.join('|');
    if (!key) { if (p) p.remove(); return; }
    if (p && p.dataset.key === key) return;
    if (!p) { p = document.createElement('p'); p.className = 'insight ais ais-new'; r.append(p); }
    p.dataset.key = key; p.innerHTML = head('돈셈 AI가 풀어 봤어요', 'calc') + L.map(x => ` <span class="ais-l">${x}</span>`).join('') + `<span class="ais-go">${ASK}</span>`;
  });
  const calc = () => document.querySelectorAll('.result .insight:not(.ais)').forEach(p => {
    if (p.closest('.os-how')) return; // 접어 둔 계산 과정 안은 그대로
    const b = p.querySelector('b'); if (!b || b.textContent.trim() !== '한 줄 정리') return;
    p.classList.add('ais'); b.outerHTML = head('돈셈 AI가 풀어 봤어요', 'calc');
    const f = more[(p.closest('.result') || {}).id]; if (f) p.insertAdjacentHTML('beforeend', f());
    const g = p.querySelector('.ais-go'); g ? g.insertAdjacentHTML('beforeend', ASK) : p.insertAdjacentHTML('beforeend', `<span class="ais-go">${ASK}</span>`);
  });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ais-type]'); if (b) { const s = document.querySelector(`[data-k="l_type"] [data-v="${b.dataset.aisType}"]`); if (s) s.click(); } });

  // ── 관심 단지: /apt/my.js 가 고른 폴더의 단지를 넘겨줘요 (donsemFav) ──
  const fav = () => {
    const at = document.querySelector('#apt-my > .am-folds, #apt-my > .am-shared'), F = (window.donsemFav || []).map(x => { const n = x.m.reduce((a, b) => a + b[2], 0), avg = n ? x.m.reduce((a, b) => a + b[1] * b[2], 0) / n : 0; return { ...x, d: n >= 3 && avg ? Math.round((x.l / avg - 1) * 100) : null }; });
    if (!at || !F.length || at.parentElement.querySelector('.ais')) return;
    const C = F.filter(x => x.d !== null), low = C.filter(x => x.d < 0), top = [...C].sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0], L = [];
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    if (C.length > 1) L.push(`${C.length < F.length ? '비교할 수 있는' : '이 폴더'} ${C.length}곳 중 ${low.length ? `<strong>${low.length}곳</strong>은 최근 거래가 평균보다 낮아요.` : '최근 거래가 평균보다 낮은 곳은 없어요.'}`);
    if (top && top.d) L.push(`${esc(top.t)} ${top.ar}㎡${C.length > 1 ? '의 차이가 가장 커요. 평균보다' : ' 최근 거래는 평균보다'} <strong>약 ${Math.abs(top.d)}% ${top.d > 0 ? '높아요' : '낮아요'}</strong>.${top.d < 0 && top.f > 0 && top.f <= 3 ? ` ${top.f}층 거래라 낮았을 수 있어요.` : ''}`);
    else if (C.length === 1) L.push(`${esc(top.t)} ${top.ar}㎡ 최근 거래는 평균과 <strong>거의 같아요</strong>.`);
    const P = [...F].sort((a, b) => b.p - a.p);
    if (P.length > 1) L.push(`1평 가격은 <strong>${P.slice(0, 3).map(x => esc(x.t)).join(', ')}</strong> 순서로 높아요.`);
    if (L.length) at.insertAdjacentHTML('afterend', box('apt', '돈셈 AI가 관심 단지를 읽었어요', L));
  };

  // ── 재개발 구역: 지금 단계와 다음 단계를 쉬운 말로 ──
  const STEP = { '구역 지정': '낡은 동네를 새로 지을 곳으로 정하는 단계예요.', '추진위': '주민들이 조합을 만들려고 준비 모임을 꾸리는 단계예요.', '조합 설립': '집주인들이 모여 사업을 이끌 조합을 만드는 단계예요.', '건축심의': '건물 높이와 배치 같은 설계를 심사받는 단계예요.', '시공사 선정': '아파트를 지을 건설사를 고르는 단계예요.', '사업시행인가': '어떤 아파트를 지을지 구청에 허락받는 단계예요.', '관리처분인가': '<strong>조합원이 받을 집과 낼 돈</strong>을 정하는 단계예요.', '이주·철거': '살던 집을 비우고 건물을 허무는 단계예요.', '착공': '새 아파트 공사를 시작하는 단계예요.', '입주': '다 지은 아파트에 들어가 사는 단계예요.' };
  const redev = () => { // 구역 페이지(/redev/z/)와 지도·목록에서 여는 구역 창(#rd-body) 둘 다
    const root = document.getElementById('rd-body') || document, ol = root.querySelector('.rd-steps'); if (!ol || root.querySelector('.ais')) return;
    const li = [...ol.children], i = li.findIndex(x => x.classList.contains('now')), nm = k => li[k] ? li[k].textContent.trim() : '', mp = li.findIndex(x => x.textContent.trim() === '관리처분인가');
    if (i < 0 || !STEP[nm(i)]) return;
    const end = t => { const c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c % 28 ? '이에요' : '예요'; };
    const L = [`지금은 ${li.length}단계 중 ${i + 1}번째, <strong>${nm(i)}</strong>${end(nm(i))}. ${STEP[nm(i)]}`];
    if (STEP[nm(i + 1)]) L.push(`다음은 <strong>${nm(i + 1)}</strong>${end(nm(i + 1))}. ${STEP[nm(i + 1)]}`);
    if (mp >= 0) L.push(i < mp ? `${i + 1 < mp ? '조합원이 낼 돈은 관리처분인가 때 정해져요. ' : ''}그전에 나온 분담금은 <strong>어림값</strong>이에요.` : '정해진 분담금도 공사비가 오르면 바뀔 수 있어요.');
    ol.insertAdjacentHTML('afterend', box('redev', '돈셈 AI가 단계를 풀어 봤어요', L));
  };

  // ── 셈이에게 더 물어보기: 보고 있던 화면 내용을 질문 뒤에 붙여 보내요 (대화창을 닫으면 끝) ──
  let ctx = null, chips0 = null;
  const tx = e => e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : '';
  const inputs = () => [...document.querySelectorAll('[data-k]')].filter(e => (e.offsetParent || e.closest('.cs-body') && !e.closest('[hidden]')) && !e.closest('.result')).map(e => {
    const bx = e.classList.contains('seg') ? e : e.closest('.field') || e; let l = bx; while (l && l.tagName !== 'LABEL') l = l.previousElementSibling;
    const v = e.classList.contains('seg') ? tx(e.querySelector('.on')) : e.type === 'checkbox' ? (e.checked ? '예' : '아니요') : e.value ? e.value + (e.closest('.field') ? tx(e.closest('.field').querySelector('span')) : '') : '';
    return v ? `${l ? [...l.childNodes].filter(x => x.nodeName !== 'SMALL' && x.nodeName !== 'BUTTON').map(x => x.textContent).join('').replace(/\([^)]*\)|\?/g, '').trim() + ' ' : ''}${v}` : '';
  }).filter(Boolean);
  const CHIPS = {
    '/loan/': ['매달 10만 원씩 더 갚으면 어떻게 돼?', '원금균등으로 바꾸면 뭐가 달라져?', '갚는 기간을 20년으로 줄이면 어떻게 돼?'],
    '/salary/': ['연봉이 500만 원 오르면 얼마 더 받아?', '월급에서 왜 이만큼 빠지는 거야?', '공제를 줄일 수 있는 방법이 있어?'],
    '/savings/': ['매달 10만 원씩 더 넣으면 얼마가 돼?', '이자가 생각보다 적은 이유가 뭐야?', '예금으로 넣으면 뭐가 달라져?'],
    calc: ['이 결과를 아주 쉽게 설명해 줘', '이 결과에서 꼭 알아 둘 점이 뭐야?', '숫자를 바꾸면 결과가 어떻게 달라져?'],
    apt: ['이 집을 사면 취득세는 얼마나 나와?', '최근 거래가 평균과 다른 이유가 뭘까?', '계약하기 전에 뭘 확인해야 해?'],
    fav: ['저장한 단지들을 쉽게 비교해 줘', '평균보다 낮게 팔린 이유가 뭘까?', '계약하기 전에 뭘 확인해야 해?'],
    redev: ['다음 단계에서는 뭐가 정해져?', '분담금은 언제 확정되는 거야?', '조합원은 지금 뭘 챙겨야 해?']
  };
  // 대출은 계산기에 없는 「더 갚으면」을 미리 계산해서 건네요 (셈이가 숫자를 지어내지 않게)
  const loanFacts = () => {
    const P = val('l_amt'), n = val('l_n'), r = val('l_r') / 1200; if (seg('l_type') !== 'equal' || !(P > 0 && n > 0 && r > 0)) return '';
    const pay = (k, x = r) => P * x / (1 - Math.pow(1 + x, -k)), m = pay(n), I = m * n - P;
    const more = [10, 20, 30, 50].map(a => { const q = m + a * 1e4, k = -Math.log(1 - P * r / q) / Math.log(1 + r), c = Math.round(n - k); return c > 0 ? `매달 ${a}만 원씩 더 갚으면 약 ${c >= 12 ? `${Math.floor(c / 12)}년 ` : ''}${c % 12 ? `${c % 12}개월 ` : ''}먼저 끝나고 이자 약 ${man(I - (q * k - P))} 줄어요` : ''; }).filter(Boolean);
    const term = [10, 15, 20, 30].filter(y => y * 12 !== n).map(y => `${y}년이면 매달 약 ${w(pay(y * 12))}, 총 이자 약 ${man(pay(y * 12) * y * 12 - P)}`);
    return `. 돈셈이 정확히 계산해 둔 값(그대로 써도 됨, 중도상환수수료는 안 넣음): ${more.join(' / ')} / 기간을 바꾸면 ${term.join(' / ')}`;
  };
  const context = b => {
    const h = tx(document.querySelector('h1')).replace('☆ 관심 단지', '').replace('★ 관심 단지', '').trim(), say = [...b.closest('.ais').querySelectorAll('p, .ais-l')].map(tx).join(' ');
    if (/^\/apt\/my\//.test(location.pathname)) { const L = (window.donsemFav || []).slice(0, 8).map(x => `${x.t}(${x.g}) ${x.ar}㎡ 최근 ${man(x.l * 1e4)}, ${x.f}층`); return { k: 'fav', t: '관심 단지를 보고 있어요', show: L.slice(0, 4), full: `관심 단지 ${L.join(' / ')}. ${say}` }; }
    if (/^\/apt\//.test(location.pathname)) return { k: 'apt', t: `${h}를 보고 있어요`, show: [tx(document.querySelector('.apt-big span')), tx(document.querySelector('.apt-big b'))], full: `${h}. ${tx(document.querySelector('.apt-big'))}. ${say}` };
    const rb = b.closest('#rd-body');
    if (rb) { const n = tx(rb.querySelector('.rd-head > div')); return { k: 'redev', t: `${tx(rb.querySelector('.rd-head b'))} 정보를 보고 있어요`, show: [`지금 단계: ${tx(rb.querySelector('.rd-steps .now'))}`], full: `${tx(rb.querySelector('.rd-kind'))} 구역 ${n}. ${[...rb.querySelectorAll('.rd-tb tr')].map(tx).join(', ')}`.slice(0, 900) + `. ${say}` }; }
    if (/^\/redev\/z\//.test(location.pathname)) return { k: 'redev', t: `${h}를 보고 있어요`, show: [`지금 단계: ${tx(document.querySelector('.rd-steps .now'))}`], full: `${h}. ${tx(document.querySelector('.card .sub'))} ${say}` };
    const r = b.closest('.result'), I = inputs(), big = r.querySelector('.big'), lab = big && big.previousElementSibling ? tx(big.previousElementSibling) : '결과';
    const rows = openRead(r, () => [...r.querySelectorAll('.rows > *')].map(tx).join(', '));
    return { k: CHIPS[location.pathname] ? location.pathname : 'calc', t: `${h} 결과를 보고 있어요`, show: [I.slice(0, 3).join(' · '), `${lab.length < 24 ? lab + ' ' : ''}${tx(big)}`], full: `${h}. 넣은 값: ${I.join(', ')}. 결과: ${lab} ${tx(big)}, ${rows}`.slice(0, 700) + (location.pathname === '/loan/' ? loanFacts() : '') };
  };
  const clear = () => { ctx = null; document.querySelectorAll('.ais-ctx').forEach(e => e.remove()); document.querySelectorAll('.ai-log.ais-on').forEach(e => e.classList.remove('ais-on')); const c = document.querySelector('.ai-chips'); if (c && chips0) { c.replaceChildren(...chips0); chips0 = null; } };
  const ask = async b => {
    const c = context(b), op = document.querySelector('[aria-label="셈이 AI에게 물어보기"]'); if (!op) return;
    clear(); op.click();
    let a; for (let i = 0; i < 40 && !(a = document.querySelector('.ai.show .ai-log')); i++) await new Promise(r => setTimeout(r, 50));
    if (!a) return;
    ctx = c; a.classList.add('ais-on');
    const d = document.createElement('div'); d.className = 'ai-a ais-ctx';
    const t = document.createElement('b'); t.textContent = c.t; d.append(t);
    c.show.filter(Boolean).forEach(x => { const s = document.createElement('span'); s.textContent = x; d.append(s); });
    const n = document.createElement('small'); n.textContent = '질문을 보내면 이 내용도 AI에 함께 보내요.'; d.append(n); a.append(d);
    const ch = document.querySelector('.ai.show .ai-chips'), f = document.querySelector('.ai.show .ai-form');
    if (ch && f) {
      chips0 = [...ch.childNodes];
      ch.replaceChildren(...CHIPS[c.k].map(q => { const x = document.createElement('button'); x.type = 'button'; x.textContent = q; x.addEventListener('click', e => { e.stopPropagation(); const i = f.querySelector('input:not([type=file])'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); f.requestSubmit(); }); return x; })); ch.scrollLeft = 0;
    }
    const sc = a.parentElement; sc.scrollTop = sc.scrollHeight;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.classList.contains('ais-ask')) ask(b);
    else if (ctx && (b.classList.contains('ai-x') || (e.isTrusted && !b.closest('.ai') && /셈이/.test(b.getAttribute('aria-label') || '')))) clear();
  });
  const fetch0 = window.fetch;
  window.fetch = function (u, o) {
    if (ctx && o && typeof o.body === 'string' && /\/ai\/chat(?:\?|$)/.test(String((u && u.url) || u))) {
      try {
        const j = JSON.parse(o.body), m = Array.isArray(j.msgs) && [...j.msgs].reverse().find(x => x.role === 'user' && typeof x.content === 'string');
        if (m) { m.content += `\n\n[내가 지금 돈셈에서 보고 있는 화면] ${ctx.full}`; o = { ...o, body: JSON.stringify(j) }; }
      } catch (e) { /* 모양이 다르면 그대로 보내요 */ }
    }
    return fetch0.call(this, u, o);
  };

  const go = () => {
    if (/^\/(?:redev|real-estate)\/$/.test(location.pathname)) { document.addEventListener('donsem:rd', redev); if (document.getElementById('rd-body')) redev(); }
    if (/^\/apt\/my\//.test(location.pathname)) { document.addEventListener('donsem:fav', fav); return fav(); }
    if (/^\/redev\/z\//.test(location.pathname)) return redev();
    if (/^\/apt\/\d{5}-/.test(location.pathname)) return apt();
    const R = document.querySelectorAll('.result'); if (!R.length) return;
    const run = () => { calc(); make(); };
    run(); const o = new MutationObserver(run); R.forEach(r => o.observe(r, { childList: true, subtree: true }));
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();
