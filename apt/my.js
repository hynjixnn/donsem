// 돈셈 「내 관심 단지」 (/apt/my/): ☆ 저장한 단지를 폴더로 나누고, 지도에 띄우고, 폴더째 링크로 보내고, 한 번에 비교해요
// 저장: 이 기기에만 — donsem:apt-fav {단지id: {a 면적, seen 마지막으로 본 거래일, t 이름, fd 폴더}}, donsem:apt-folders [폴더 이름]
// 링크로 받은 폴더(?n=이름&s=id.id): 읽기 전용으로 보여 주고 「내 관심 단지에 담기」로 가져와요
(() => {
  const root = document.getElementById('apt-my'); if (!root) return;
  const FK = 'donsem:apt-fav', DK = 'donsem:apt-folders', XY = 'donsem:apt-xy', BASE = '관심 단지';
  const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 기기 */ } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const man = v => { v = Math.round(v); const e = Math.floor(v / 10000), r = v % 10000; return e ? `${e}억${r ? ' ' + r.toLocaleString('ko-KR') : ''}` : `${r.toLocaleString('ko-KR')}만`; };
  const ymd = d => `${String(d).slice(0, 4)}.${+String(d).slice(4, 6)}.${+String(d).slice(6, 8)}`;
  const say = m => (typeof toast === 'function' ? toast(m) : alert(m));
  const qs = new URLSearchParams(location.search), shared = qs.get('s') ? { n: (qs.get('n') || BASE).slice(0, 20), ids: qs.get('s').split('.').filter(x => /^\d{5}-[0-9a-f]{6}$/.test(x)).slice(0, 30) } : null;
  let D = {}, cur = BASE, cmpOpen = false, map = null, pins = [];

  const favs = () => rd(FK, {});
  const folders = () => { const f = rd(DK, []), all = [BASE, ...f.filter(x => x && x !== BASE)]; Object.values(favs()).forEach(v => { if (v.fd && !all.includes(v.fd)) all.push(v.fd); }); return all; };
  const mainArea = c => Object.keys(c.a).sort((x, y) => c.a[y].n - c.a[x].n)[0];
  const itemOf = (id, a) => { const c = D[id]; if (!c) return null; const ar = c.a[a] ? a : mainArea(c), s = c.a[ar]; return { id, c, ar, s }; };
  const idsIn = name => shared ? shared.ids.filter(id => D[id]) : Object.entries(favs()).filter(([id, v]) => (v.fd || BASE) === name && D[id]).map(([id]) => id);

  function rowHtml(id) {
    const v = favs()[id] || {}, it = itemOf(id, v.a); if (!it) return '';
    const { c, ar, s } = it, ch = s.p ? s.l - s.p : 0, isNew = !shared && v.seen && s.d > v.seen;
    const fsel = shared ? '' : `<select data-mv="${id}" aria-label="폴더 옮기기">${folders().map(f => `<option${f === (v.fd || BASE) ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select><button type="button" class="am-x" data-rm="${id}" aria-label="관심 단지에서 빼기">✕</button>`;
    return `<li><span class="am-dot${isNew ? ' new' : ''}"></span><a href="/apt/${id}/"><b>${esc(c.t)} <small>${ar}㎡</small></b><small>${esc(c.g)} ${esc(c.d)} · ${ymd(s.d)} ${man(s.l)}${ch ? ` · <span style="white-space:nowrap">지난 거래보다 ${ch > 0 ? '▲' : '▼'} ${man(Math.abs(ch))}</span>` : ''}</small></a>${isNew ? '<em>새 거래</em>' : ''}<span class="am-tools">${fsel}</span></li>`;
  }
  function cmpHtml(ids) {
    const rows = ids.map(id => itemOf(id, (favs()[id] || {}).a)).filter(Boolean).map(({ id, c, ar, s }) => {
      const m = s.m || [], chg = m.length > 1 ? (m[m.length - 1][1] - m[0][1]) / m[0][1] * 100 : null;
      return `<tr><td><a href="/apt/${id}/">${esc(c.t)}</a><small>${esc(c.g)} · ${c.b || ''}년</small></td><td>${ar}㎡</td><td><b>${man(s.l)}</b></td><td>${man(c.p)}</td><td class="${chg > 0 ? 'up' : chg < 0 ? 'dn' : ''}">${chg == null ? '-' : (chg > 0 ? '▲' : chg < 0 ? '▼' : '') + Math.abs(chg).toFixed(1) + '%'}</td><td>${c.n}건</td></tr>`;
    }).join('');
    return `<div class="am-cmp"><table><tr><th>단지</th><th>전용</th><th>최근 거래</th><th>평당가</th><th>처음→최근</th><th>거래</th></tr>${rows}</table><p>평당가는 단지 전체 중간값, 「처음→최근」은 같은 면적의 첫 달과 마지막 달 평균 거래가를 비교했어요 (국토부 실거래 신고 기준).</p></div>`;
  }
  function draw() {
    const fl = folders(); if (!shared && !fl.includes(cur)) cur = BASE;
    const ids = idsIn(shared ? shared.n : cur), total = Object.keys(favs()).length;
    root.innerHTML = (shared ? `<div class="am-shared"><b>📩 받은 폴더 「${esc(shared.n)}」</b><span>단지 ${ids.length}곳 · 링크를 보낸 사람이 고른 단지예요</span><button type="button" class="btn fill" data-take>내 관심 단지에 담기</button></div>` :
      `<div class="am-folds">${fl.map(f => { const n = idsIn(f).length; return `<button type="button" data-fd="${esc(f)}" class="${f === cur ? 'on' : ''}"><b>${esc(f)}</b><span>${n}곳</span></button>`; }).join('')}<button type="button" data-newfd><b>+ 새 폴더</b><span>&nbsp;</span></button></div>`) +
      `<div class="am-map" id="am-map"${ids.length ? '' : ' hidden'}></div>` +
      (ids.length ? `<ul class="am-list">${ids.map(rowHtml).join('')}</ul>` :
        `<div class="am-empty">${total ? `「${esc(cur)}」 폴더가 비어 있어요. 다른 폴더의 단지 옆 목록에서 이 폴더로 옮길 수 있어요.` : '아직 관심 단지가 없어요. 단지 페이지 제목 옆 <b>☆ 관심 단지</b>를 누르면 여기에 모이고, 새 거래가 신고되면 알림함에서 알려 드려요.'}<a class="btn line" href="/apt/">서울 아파트 실거래가 보기 ›</a></div>`) +
      (ids.length && !shared ? `<div class="am-btns"><button type="button" class="btn fill" data-share>폴더 링크 보내기</button><button type="button" class="btn line" data-cmp>${cmpOpen ? '비교 접기' : '폴더 단지 한 번에 비교'}</button></div>` : '') +
      (ids.length && (cmpOpen || shared) ? cmpHtml(ids) : '') +
      (!shared && cur !== BASE ? `<p class="am-fdtools"><button type="button" class="link" data-ren>폴더 이름 바꾸기</button> · <button type="button" class="link" data-delfd>폴더 지우기</button></p>` : '');
    window.donsemFav = ids.map(id => itemOf(id, (favs()[id] || {}).a)).filter(Boolean).map(({ c, ar, s }) => ({ t: c.t, g: c.g, p: c.p, ar, l: s.l, f: s.f, m: s.m || [] })); document.dispatchEvent(new Event('donsem:fav')); // 돈셈 AI 칸 (/ai-say.js)
    drawMap(ids);
  }

  // ── 지도: 카카오 지도에 단지 위치를 핀으로 (주소는 「구 동 단지명」으로 한 번 찾아서 이 기기에 기억해요) ──
  const KAKAO_KEY = '659255150dcc2175d56e029a25d0d460';
  let kReady = null;
  const loadK = () => kReady || (kReady = new Promise((ok, no) => { if (window.kakao && kakao.maps && kakao.maps.services) return ok(); const s = document.createElement('script'); s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false&libraries=services`; s.onload = () => kakao.maps.load(ok); s.onerror = no; document.head.append(s); }));
  const findXY = id => new Promise(ok => {
    const memo = rd(XY, {}); if (memo[id]) return ok(memo[id]);
    const c = D[id]; new kakao.maps.services.Places().keywordSearch(`${c.g} ${c.d} ${c.t}`, (r, st) => {
      if (st !== kakao.maps.services.Status.OK || !r.length) return ok(null);
      const p = r.find(x => /아파트/.test(x.category_name)) || r[0], xy = [+p.y, +p.x]; const m2 = rd(XY, {}); m2[id] = xy; wr(XY, m2); ok(xy);
    }, { size: 3 });
  });
  async function drawMap(ids) {
    const el = document.getElementById('am-map'); if (!el || !ids.length) return;
    try { await loadK(); } catch (e) { el.innerHTML = '<p class="am-mapfail">지도를 불러오지 못했어요.</p>'; return; }
    const K = kakao.maps; map = new K.Map(el, { center: new K.LatLng(37.55, 126.98), level: 8 }); pins = [];
    const b = new K.LatLngBounds(); let n = 0;
    for (const id of ids) {
      const xy = await findXY(id); if (!xy || !document.body.contains(el)) continue;
      const it = itemOf(id, (favs()[id] || {}).a), d = document.createElement('a'); d.className = 'am-pin'; d.href = `/apt/${id}/`; d.textContent = `★ ${it.c.t.slice(0, 9)} ${man(it.s.l)}`;
      new K.CustomOverlay({ map, position: new K.LatLng(xy[0], xy[1]), content: d, yAnchor: 1.2 }); b.extend(new K.LatLng(xy[0], xy[1])); n++;
    }
    if (n > 1) map.setBounds(b, 40, 40, 40, 40); else if (n === 1) { map.setCenter(b.getSouthWest()); map.setLevel(5); }
  }

  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.fd) { cur = b.dataset.fd; cmpOpen = false; draw(); }
    else if ('newfd' in b.dataset) { const n = (prompt('새 폴더 이름 (예: 신혼집 후보)') || '').trim().slice(0, 20); if (!n) return; const f = rd(DK, []); if (!f.includes(n) && n !== BASE) f.push(n); wr(DK, f); cur = n; draw(); }
    else if (b.dataset.rm) { const f = favs(); delete f[b.dataset.rm]; wr(FK, f); try { localStorage.removeItem('donsem:apt-fav-news'); } catch (x) { /* 괜찮아요 */ } draw(); }
    else if ('cmp' in b.dataset) { cmpOpen = !cmpOpen; draw(); }
    else if ('share' in b.dataset) {
      const ids = idsIn(cur), url = `https://doncalculator.com/apt/my/?n=${encodeURIComponent(cur)}&s=${ids.join('.')}`, text = `「${cur}」 아파트 ${ids.length}곳 실거래가 같이 봐`;
      if (navigator.share) navigator.share({ title: cur, text, url }).catch(() => {}); else if (navigator.clipboard) { await navigator.clipboard.writeText(url); say('링크를 복사했어요'); }
    }
    else if ('ren' in b.dataset) { const n = (prompt('폴더 새 이름', cur) || '').trim().slice(0, 20); if (!n || n === cur || n === BASE) return; wr(DK, rd(DK, []).map(x => x === cur ? n : x).concat(rd(DK, []).includes(cur) ? [] : [n])); const f = favs(); Object.values(f).forEach(v => { if (v.fd === cur) v.fd = n; }); wr(FK, f); cur = n; draw(); }
    else if ('delfd' in b.dataset) { if (!confirm(`「${cur}」 폴더를 지울까요? 안의 단지는 「${BASE}」로 옮겨요.`)) return; wr(DK, rd(DK, []).filter(x => x !== cur)); const f = favs(); Object.values(f).forEach(v => { if (v.fd === cur) delete v.fd; }); wr(FK, f); cur = BASE; draw(); }
    else if ('take' in b.dataset) {
      const f = favs(), n = shared.n, dk = rd(DK, []); if (n !== BASE && !dk.includes(n)) { dk.push(n); wr(DK, dk); }
      shared.ids.forEach(id => { const c = D[id]; if (!c || f[id]) return; const a = mainArea(c); f[id] = { a, seen: c.a[a].d, t: c.t, fd: n === BASE ? undefined : n }; }); wr(FK, f);
      say(`「${n}」 폴더에 담았어요`); location.href = '/apt/my/';
    }
  });
  root.addEventListener('change', e => { const s = e.target.closest('select[data-mv]'); if (!s) return; const f = favs(), v = f[s.dataset.mv]; if (!v) return; if (s.value === BASE) delete v.fd; else v.fd = s.value; wr(FK, f); draw(); });

  fetch('/apt/cmp.json?v=5').then(r => r.json()).then(j => { D = j; draw(); }).catch(() => { root.innerHTML = '<p>단지 자료를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'; });
})();
