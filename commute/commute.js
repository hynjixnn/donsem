// 돈셈 출근 시간 지도 (/commute/): 회사 근처 역을 고르면, 지하철(1~8호선)로 N분 안에 갈 수 있는 서울 아파트 단지를 지도·목록으로 보여 줘요
// 자료: /commute/subway.json {s: [역 이름, 호선, 위도, 경도], e: [역 번호, 역 번호, 분], a: {단지id: [위도, 경도]}} + /apt/cmp.json (실거래)
// 계산: 역 사이 표준 운행시간 + 역마다 30초 정차 + 처음 기다리기 3분 + 갈아타기 5분 + 집→역 걷기(직선 거리 × 1.3, 분당 80m)
(() => {
  const root = document.getElementById('cm'); if (!root) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const man = v => { v = Math.round(v); const e = Math.floor(v / 10000), r = v % 10000; return e ? `${e}억${r ? ' ' + r.toLocaleString('ko-KR') : ''}` : `${r.toLocaleString('ko-KR')}만`; };
  const qs = new URLSearchParams(location.search);
  let S = null, D = null, st = qs.get('st') || '', lim = [20, 30, 45, 60].includes(+qs.get('m')) ? +qs.get('m') : 30, res = [], map = null, ovs = [];
  const WAIT = 3, XFER = 5, DWELL = 0.5, WALK = 80, MAXWALK = 1500;
  const dist = (a, b, c, d) => { const R = 6371000, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * R; };

  function solve(name) {
    const N = S.s.length, G = Array.from({ length: N }, () => []);
    S.e.forEach(([a, b, m]) => { G[a].push([b, m + DWELL]); G[b].push([a, m + DWELL]); });
    const by = {}; S.s.forEach(([n], i) => (by[n] = by[n] || []).push(i));
    Object.values(by).forEach(ids => ids.forEach(x => ids.forEach(y => { if (x !== y) G[x].push([y, XFER]); })));
    const d = new Array(N).fill(Infinity), done = new Array(N).fill(false);
    (by[name] || []).forEach(i => { d[i] = WAIT; });
    for (let k = 0; k < N; k++) { // 역이 277곳뿐이라 단순한 방법으로 충분해요
      let u = -1; for (let i = 0; i < N; i++) if (!done[i] && (u < 0 || d[i] < d[u])) u = i;
      if (u < 0 || d[u] === Infinity) break; done[u] = true;
      G[u].forEach(([v, w]) => { if (d[u] + w < d[v]) d[v] = d[u] + w; });
    }
    return d;
  }
  function compute() {
    const d = solve(st), out = [];
    Object.entries(S.a).forEach(([id, [la, lo]]) => {
      const c = D[id]; if (!c) return;
      let best = null;
      S.s.forEach(([n, l, sla, slo], i) => { const w = dist(la, lo, sla, slo) * 1.3; if (w > MAXWALK || d[i] === Infinity) return; const t = n === st ? w / WALK : d[i] + w / WALK; if (!best || t < best.t) best = { t, walk: w / WALK, n, l, ride: n === st ? 0 : d[i] }; }); // 회사 역까지 걸어가면 기다리는 시간 없이 걷는 시간만
      if (best) out.push({ id, c, ...best });
    });
    return out.sort((x, y) => x.t - y.t);
  }
  const mainA = c => Object.keys(c.a).sort((x, y) => c.a[y].n - c.a[x].n)[0];
  const color = t => t <= 20 ? '#5b2d8e' : t <= 30 ? '#7040A1' : t <= 45 ? '#9b7cc4' : '#c3b1de';

  function draw() {
    const names = [...new Set(S.s.map(x => x[0]))].sort((a, b) => a.localeCompare(b, 'ko'));
    const okSt = names.includes(st);
    const inLim = okSt ? res.filter(r => r.t <= lim) : [];
    root.innerHTML = `<div class="cm-q"><label for="cm-st">회사(학교) 근처 지하철역</label><div class="cm-in"><input id="cm-st" list="cm-names" placeholder="예: 강남" value="${esc(st)}" autocomplete="off"><button type="button" class="btn fill" data-go>찾기</button></div><datalist id="cm-names">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="cm-chips">${[20, 30, 45, 60].map(m => `<button type="button" data-m="${m}" class="${m === lim ? 'on' : ''}">${m}분</button>`).join('')}</div></div>` +
      (okSt ? `<p class="cm-sum"><b>${esc(st)}역</b>까지 지하철로 <b>${lim}분 안</b>에 가는 단지 <b>${inLim.length}곳</b>${inLim.length ? ` · 가장 가까운 곳 약 ${Math.round(inLim[0].t)}분` : ''}</p>
        <div class="cm-map" id="cm-map"></div>
        <ul class="cm-list">${inLim.slice(0, 40).map(r => { const a = mainA(r.c), s = r.c.a[a]; return `<li><a href="/apt/${r.id}/"><span class="cm-t" style="background:${color(r.t)}">${Math.round(r.t)}분</span><span class="cm-x"><b>${esc(r.c.t)}</b><small>${esc(r.c.g)} ${esc(r.c.d)} · ${r.ride ? `걸어서 ${Math.max(1, Math.round(r.walk))}분 → ${esc(r.n)}역(${r.l}호선) → ${esc(st)}역 ${Math.round(r.ride)}분` : `${esc(st)}역까지 걸어서 ${Math.max(1, Math.round(r.walk))}분`}</small></span><span class="cm-p">${man(s.l)}<small>${a}㎡ 최근</small></span></a></li>`; }).join('')}</ul>
        ${inLim.length > 40 ? `<p class="cm-more">가까운 순서로 40곳까지 보여 드려요.</p>` : ''}
        ${inLim.length ? `<button type="button" class="btn line wide" data-share>이 출근 시간 지도 링크 보내기</button>` : `<p class="cm-more">${lim}분 안에 있는 단지가 없어요. 시간을 늘려 보세요.</p>`}`
        : (st ? `<p class="cm-sum">「${esc(st)}」역을 찾지 못했어요. 목록에서 골라 주세요.</p>` : '<p class="cm-sum">역 이름을 넣으면 그 역까지 지하철로 가까운 아파트 단지와 최근 실거래가를 보여 드려요.</p>')) +
      `<p class="cm-note">서울교통공사 1~8호선 표준 운행시간 기준이에요. <b>9호선·신분당선·경의중앙선·공항철도 등은 아직 넣지 않아서</b> 그 노선을 타면 더 빠른 곳은 실제보다 길게 나와요. 기다리기 3분·갈아타기 5분·걷기 분당 80m로 어림한 시간이에요. 버스는 계산하지 않아요.</p>`;
    if (okSt && inLim.length) drawMap(inLim);
  }

  const KAKAO_KEY = '659255150dcc2175d56e029a25d0d460';
  let kReady = null;
  const loadK = () => kReady || (kReady = new Promise((ok, no) => { if (window.kakao && kakao.maps) return ok(); const s = document.createElement('script'); s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false`; s.onload = () => kakao.maps.load(ok); s.onerror = no; document.head.append(s); }));
  async function drawMap(list) {
    const el = document.getElementById('cm-map'); if (!el) return;
    try { await loadK(); } catch (e) { el.innerHTML = '<p class="cm-more" style="padding:16px">지도를 불러오지 못했어요.</p>'; return; }
    const K = kakao.maps, s0 = S.s.find(x => x[0] === st);
    map = new K.Map(el, { center: new K.LatLng(s0[2], s0[3]), level: lim <= 20 ? 7 : lim <= 30 ? 8 : 9 });
    const b = new K.LatLngBounds(); b.extend(new K.LatLng(s0[2], s0[3]));
    const co = document.createElement('div'); co.className = 'cm-co'; co.textContent = `🏢 ${st}`;
    new K.CustomOverlay({ map, position: new K.LatLng(s0[2], s0[3]), content: co, yAnchor: 1.1, zIndex: 3 });
    list.slice(0, 40).forEach((r, k) => {
      const [la, lo] = S.a[r.id], a = document.createElement('a'); a.className = 'cm-pin'; a.href = `/apt/${r.id}/`; a.style.background = color(r.t);
      a.textContent = k < 8 ? `${Math.round(r.t)}분 ${r.c.t.slice(0, 6)}` : `${Math.round(r.t)}분`; a.title = r.c.t; // 가까운 8곳만 이름, 나머지는 분만 (겹침 줄이기)
      new K.CustomOverlay({ map, position: new K.LatLng(la, lo), content: a, yAnchor: 1.2, zIndex: k < 8 ? 2 : 1 }); b.extend(new K.LatLng(la, lo));
    });
    map.setBounds(b, 30, 30, 30, 30);
    setTimeout(() => { map.relayout(); map.setBounds(b, 20, 20, 20, 20); }, 400); // 휴대폰에서 화면 크기가 늦게 정해져 너무 넓게 보이는 것 막기
  }

  function go(name) {
    st = String(name || '').trim().replace(/역$/, ''); if (st === '서울') st = '서울역';
    res = S.s.some(x => x[0] === st) ? compute() : [];
    history.replaceState(null, '', `/commute/?st=${encodeURIComponent(st)}&m=${lim}`);
    draw();
  }
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('go' in b.dataset) go(document.getElementById('cm-st').value);
    else if (b.dataset.m) { lim = +b.dataset.m; if (st) history.replaceState(null, '', `/commute/?st=${encodeURIComponent(st)}&m=${lim}`); draw(); }
    else if ('share' in b.dataset) {
      const url = `https://doncalculator.com/commute/?st=${encodeURIComponent(st)}&m=${lim}`, text = `${st}역까지 지하철 ${lim}분 안 아파트 시세`;
      if (navigator.share) navigator.share({ title: '출근 시간 지도', text, url }).catch(() => {}); else if (navigator.clipboard) { await navigator.clipboard.writeText(url); if (typeof toast === 'function') toast('링크를 복사했어요'); }
    }
  });
  root.addEventListener('keydown', e => { if (e.target.id === 'cm-st' && e.key === 'Enter') go(e.target.value); });
  Promise.all([fetch('/commute/subway.json?v=1').then(r => r.json()), fetch('/apt/cmp.json?v=5').then(r => r.json())])
    .then(([s, d]) => { S = s; D = d; if (st) go(st); else draw(); })
    .catch(() => { root.innerHTML = '<p>자료를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'; });
})();
