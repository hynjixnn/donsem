// 아파트 단지 페이지: 「다른 단지와 비교」 — 같은 면적 월 평균 거래가를 한 차트에 겹쳐 보여 줘요 (자료: /apt/cmp.json, 국토부 실거래가)
(async () => {
  const m = location.pathname.match(/^\/apt\/(\d+-[0-9a-f]{6})\/$/);
  if (!m) return;
  const anchor = [...document.querySelectorAll('.apt-page h2')].find(h => h.textContent.trim().startsWith('최근 매매 신고'));
  if (!anchor) return;
  let D;
  try { D = await (await fetch('/apt/cmp.json')).json(); } catch (e) { return; }
  const me = D[m[1]];
  if (!me) return;
  const E = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const sh = v => { // 만원 → "27억 5,000" / "9,500"
    v = Math.round(v); const e = Math.floor(v / 10000), r = v % 10000;
    return e ? `${e}억${r ? ' ' + r.toLocaleString('ko-KR') : ''}` : `${r.toLocaleString('ko-KR')}만`;
  };
  const shm = v => { const t = sh(v); return t.endsWith('만') ? t : t + '만'; }; // 평당가처럼 단위가 꼭 필요한 곳
  const areasOf = c => Object.keys(c.a).map(Number).sort((a, b) => c.a[b].n - c.a[a].n);
  const nearArea = (c, a) => Object.keys(c.a).map(Number).sort((x, y) => Math.abs(x - a) - Math.abs(y - a))[0];
  const qs = new URLSearchParams(location.search);
  let other = D[qs.get('vs')] && qs.get('vs') !== m[1] ? qs.get('vs') : null;
  const myAreas = areasOf(me).slice(0, 4).sort((a, b) => a - b);
  let area = myAreas.includes(+qs.get('ar')) ? +qs.get('ar') : areasOf(me)[0];
  const ids = Object.keys(D).filter(k => k !== m[1]);
  const fits = (k, a) => Math.abs(nearArea(D[k], a) - a) <= 10; // 면적이 ±10㎡ 안이어야 같은 면적으로 비교해요
  const nearOf = a => ids.filter(k => D[k].n >= 6 && fits(k, a)).sort((x, y) => Math.abs(D[x].p - me.p) - Math.abs(D[y].p - me.p)).slice(0, 6); // 평당가가 비슷한 단지

  // ☆ 관심 단지: 제목 옆 버튼, 이 기기에만 저장 (donsem:apt-fav). 페이지를 열면 지금 최신 거래까지 본 것으로 기억해요
  const FK = 'donsem:apt-fav', rdF = () => { try { return JSON.parse(localStorage.getItem(FK)) || {}; } catch (e) { return {}; } }, wrF = v => { try { localStorage.setItem(FK, JSON.stringify(v)); localStorage.removeItem('donsem:apt-fav-news'); } catch (e) { /* 저장소를 못 쓰면 그냥 넘어가요 */ } };
  const mainA = areasOf(me)[0], h1 = document.querySelector('.apt-page h1');
  if (h1) {
    const fv = rdF(); if (fv[m[1]]) { const a = me.a[fv[m[1]].a] ? fv[m[1]].a : mainA; fv[m[1]].seen = me.a[a].d; wrF(fv); }
    const star = document.createElement('button'); star.type = 'button'; star.className = 'apt-star';
    const paint = () => { const on = !!rdF()[m[1]]; star.textContent = on ? '★ 관심 단지' : '☆ 관심 단지'; star.classList.toggle('on', on); star.setAttribute('aria-pressed', String(on)); };
    star.addEventListener('click', () => { const fv = rdF(); if (fv[m[1]]) delete fv[m[1]]; else fv[m[1]] = { a: mainA, seen: me.a[mainA].d, t: me.t }; wrF(fv); paint();
      const tip = document.createElement('p'); tip.className = 'apt-star-tip'; tip.innerHTML = fv[m[1]] ? '저장했어요. 새 거래가 신고되면 알림함에서 알려 드려요.<a href="/apt/my/">폴더·지도로 보기 ›</a>' : '관심 단지에서 뺐어요.';
      document.querySelectorAll('.apt-star-tip').forEach(x => x.remove()); h1.after(tip); setTimeout(() => tip.remove(), 6000); });
    if (Object.keys(rdF()).length) { const lk = document.createElement('a'); lk.className = 'apt-my-link'; lk.href = '/apt/my/'; lk.textContent = `★ 내 관심 단지 ${Object.keys(rdF()).length}곳 ›`; h1.after(lk); }
    paint(); h1.append(star);
  }
  const box = document.createElement('section');
  box.className = 'apt-cmp';
  anchor.before(box);

  const chart = (A, B) => { // A, B: [[yyyymm, 만원, 건수]...]
    const all = [...A, ...(B || [])];
    const months = [...new Set(all.map(p => p[0]))].sort((a, b) => a - b);
    if (!months.length) return '';
    const vals = all.map(p => p[1]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = Math.max((hi - lo) * 0.18, hi * 0.03); lo -= pad; hi += pad;
    const W = 320, H = 170, L = 40, Rr = 10, T = 14, Bm = 26;
    const mi = ym => months.indexOf(ym);
    const x = ym => months.length === 1 ? (L + W - Rr) / 2 : L + mi(ym) * (W - Rr - L) / (months.length - 1);
    const y = v => T + (hi - v) * (H - T - Bm) / (hi - lo);
    const ticks = [0, 1, 2, 3].map(i => lo + (hi - lo) * (3 - i) / 3);
    const line = (P, cls) => P.length ? `<polyline class="${cls}" fill="none" points="${P.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}"/>` + P.map(p => `<circle class="${cls}" cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="${p === P[P.length - 1] ? 4.5 : 2.5}"/>`).join('') : '';
    const lastLabel = (P, cls, up) => { if (!P.length) return ''; const p = P[P.length - 1]; return `<text class="${cls}" x="${Math.min(x(p[0]), W - Rr)}" y="${y(p[1]) + (up ? -9 : 16)}" text-anchor="end">${sh(p[1])}</text>`; };
    const aLast = A.length ? A[A.length - 1][1] : 0, bLast = B && B.length ? B[B.length - 1][1] : 0;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="월 평균 거래가 흐름">` +
      ticks.map(v => `<line class="g" x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 4}" y="${y(v) + 3}" text-anchor="end">${hi - lo < 40000 && hi >= 10000 ? (v / 10000).toFixed(1) + '억' : sh(v).replace(/ .*/, '')}</text>`).join('') +
      months.map((ym, i) => (months.length <= 7 || i % 2 === 0 || i === months.length - 1) ? `<text class="ax" x="${x(ym)}" y="${H - 8}" text-anchor="middle">${ym % 100}월</text>` : '').join('') +
      (B ? line(B, 'b') : '') + line(A, 'a') + (B ? lastLabel(B, 'b', bLast >= aLast) : '') + lastLabel(A, 'a', aLast >= bLast) + '</svg>';
  };
  const stat = (c, a) => {
    const s = c.a[a]; if (!s) return null;
    const P = s.m, ch = P.length >= 2 ? (P[P.length - 1][1] / P[0][1] - 1) * 100 : null;
    return { last: s.l, ch, n: s.n };
  };
  const chg = v => v === null ? '<span class="cmp-na">—</span>' : `<span class="${v > 0.5 ? 'cmp-up' : v < -0.5 ? 'cmp-dn' : ''}">${v > 0.5 ? '▲' : v < -0.5 ? '▼' : ''} ${Math.abs(v).toFixed(1)}%</span>`;

  const draw = () => {
    const o = other && D[other], oa0 = o ? nearArea(o, area) : null, same = o && Math.abs(oa0 - area) <= 10, oa = same ? oa0 : null;
    const A = me.a[area].m, B = same ? o.a[oa].m : null;
    const s1 = stat(me, area), s2 = same ? stat(o, oa) : null, near = nearOf(area);
    box.innerHTML = `<h2>다른 단지와 비교</h2>
<div class="cmp-vs"><div class="cmp-chip me"><b>${E(me.t)}</b><small>${E(me.g)}${me.b ? ' · ' + me.b + '년' : ''}</small></div>` +
      (o ? `<button type="button" class="cmp-chip ot" data-x><b>${E(o.t)}</b><small>${E(o.g)}${o.b ? ' · ' + o.b + '년' : ''} ✕</small></button>`
        : `<label class="cmp-chip add"><input list="cmp-dl" placeholder="+ 단지 찾기" aria-label="비교할 단지 이름"></label>`) + `</div>
<datalist id="cmp-dl">${ids.map(k => `<option value="${E(D[k].t)} · ${E(D[k].g)}">`).join('')}</datalist>` +
      (o ? '' : `<div class="cmp-near"><span>평당가가 비슷한 단지 (전용 ${area}㎡ 거래 있음)</span>${near.map(k => `<button type="button" data-id="${k}">${E(D[k].t)}</button>`).join('')}</div>`) +
      `<div class="cmp-seg" role="tablist">${myAreas.map(a => `<button type="button" role="tab" data-a="${a}" class="${a === area ? 'on' : ''}">전용 ${a}㎡</button>`).join('')}</div>` +
      chart(A, B) +
      `<table class="cmp-tb"><tr><th></th><th class="a">${E(me.t)}</th>${o ? `<th>${E(o.t)}</th>` : ''}</tr>
<tr><td>최근 거래 (${same && oa !== area ? `${area}㎡ / ${oa}㎡` : `${area}㎡`})</td><td class="a"><b>${sh(s1.last)}</b></td>${o ? `<td>${s2 ? sh(s2.last) : '<span class="cmp-na">거래 없음</span>'}</td>` : ''}</tr>
<tr><td>처음 → 마지막 달 변화</td><td>${chg(s1.ch)}</td>${o ? `<td>${s2 ? chg(s2.ch) : '<span class="cmp-na">—</span>'}</td>` : ''}</tr>
<tr><td>평당가 (중간값)</td><td>${shm(me.p)}</td>${o ? `<td>${shm(o.p)}</td>` : ''}</tr>
<tr><td>거래 건수 (전체)</td><td>${me.n}건</td>${o ? `<td>${o.n}건</td>` : ''}</tr></table>
<p class="gd-note">같은 면적의 월 평균 거래가예요. 거래가 없는 달은 건너뛰고 이어서 그렸어요.${same && oa !== area ? ` 비교 단지에 ${area}㎡ 거래가 없어서 가장 가까운 ${oa}㎡로 비교했어요.` : ''}${o && !same ? ` ${E(o.t)}에는 전용 ${area}㎡와 비슷한 면적(±10㎡) 거래가 없어서 차트에 넣지 않았어요. 평당가로 비교해 보세요.` : ''} 호가가 아니라 신고된 실제 거래 금액이에요.</p>` +
      (o ? `<button type="button" class="btn line cmp-share">이 비교 링크 보내기</button>` : '');
  };
  const pickByText = v => { const k = ids.find(k => `${D[k].t} · ${D[k].g}` === v.trim()) || ids.find(k => D[k].t === v.trim()); if (k) { other = k; draw(); } };
  box.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.a) { area = +t.dataset.a; draw(); }
    else if (t.dataset.id) { other = t.dataset.id; draw(); }
    else if ('x' in t.dataset) { other = null; draw(); }
    else if (t.classList.contains('cmp-share')) {
      const url = `${location.origin}${location.pathname}?vs=${other}&ar=${area}`;
      try { if (navigator.share) { await navigator.share({ title: `${me.t} vs ${D[other].t} 실거래가 비교`, url }); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(url); t.textContent = '링크를 복사했어요 ✓'; } catch (err) { prompt('이 링크를 복사해 주세요', url); }
    }
  });
  box.addEventListener('change', e => { if (e.target.matches('input[list]')) pickByText(e.target.value); });
  draw();
})();
