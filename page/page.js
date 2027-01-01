// 돈셈 「내 페이지」: 노션처럼 한 장에 적는 할 일·살 것·D-day·올해 목표·일요일 편지. 저장: 이 기기에만 (donsem:mypage). 「오늘만」 할 일은 캘린더(donsem:plans)에 같이 들어가요
(() => {
  const root = document.getElementById('mp'); if (!root) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { if (typeof toast === 'function') toast('저장하지 못했어요'); return false; } };
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const day = k => new Date(k + 'T00:00:00');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const W = '일월화수목금토';
  const ICONS = ['🍋', '🌷', '🐰', '⭐', '🌙', '🔥', '🍀', '🎀'];
  const COVERS = [['#E9DFF7', '#FBE6D4', 'diary'], ['#DCEFE4', '#E4ECFB', 'flower'], ['#FBE0E6', '#FFF1CF', 'happy'], ['#2A2340', '#4B3170', 'clover']];
  const SHOPS = { 마트: '#8a3f66', 다이소: '#a4443c', 약국: '#2f6b4a', 온라인: '#3b5f96', 기타: '#6b6b73' };
  const GOALS = { 돈: '#8a6a1f', 배움: '#3b5f96', 건강: '#2f6b4a', 기타: '#6b6b73' };
  const blank = () => ({ title: '나의 ' + new Date().getFullYear() + ' 다이어리', icon: 0, cover: 0, motto: '오늘도 하나씩, 천천히!', routines: [{ id: 'r1', g: 'am', t: '💊 영양제 먹기' }, { id: 'r2', g: 'am', t: '🪥 양치하기' }, { id: 'r3', g: 'pm', t: '🚿 샤워하기' }], done: {}, shop: [], dday: [], goals: [], reviews: {} });
  let S = Object.assign(blank(), read('donsem:mypage', {}));
  const save = () => write('donsem:mypage', S);
  let adding = '', edit = '', buying = null;

  const today = () => iso(new Date());
  const plans = () => read('donsem:plans', { items: [] }).items || [];
  const occurs = (p, k) => typeof planOcc === 'function' ? !!planOcc(p, k) : p.s <= k && k <= (p.e || p.s);
  const savePlans = items => { write('donsem:plans', Object.assign(read('donsem:plans', {}), { items })); window.dispatchEvent(new Event('donsem:data')); };
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const sec = (k, bar, title, body) => `<section class="mp-sec" data-sec="${k}"><div class="mp-t mp-${bar}"><h2>${title}</h2></div>${body}</section>`;
  const del = (kind, id) => edit === kind ? `<button type="button" class="mp-x" data-a="del" data-k="${kind}" data-id="${esc(id)}" aria-label="지우기">✕</button>` : '';
  const tools = (kind, label, has) => `<div class="mp-tools"><button type="button" class="mp-add" data-a="add" data-k="${kind}">＋ ${label}</button>${has ? `<button type="button" class="mp-add" data-a="edit" data-k="${kind}">${edit === kind ? '다 했어요' : '지우기'}</button>` : ''}</div>`;
  const form = (kind, fields) => adding === kind ? `<form class="mp-form" data-k="${kind}">${fields}<div><button type="submit">넣기</button><button type="button" data-a="cancel">취소</button></div></form>` : '';
  const text = ph => `<input name="t" maxlength="60" placeholder="${ph}" aria-label="${ph}" autocomplete="off">`;
  const select = (name, obj) => `<select name="${name}" aria-label="종류">${Object.keys(obj).map(x => `<option>${x}</option>`).join('')}</select>`;
  const check = (on, a, k, id, label) => `<div class="mp-c${on ? ' on' : ''}"><button type="button" class="mp-ck" data-a="${a}" data-id="${esc(id)}" role="checkbox" aria-checked="${!!on}"><i>${on ? '✓' : ''}</i><span>${esc(label)}</span></button>${del(k, id)}</div>`;

  function todo(k) {
    const items = plans(), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1); const yk = iso(y);
    const sched = items.filter(p => p && p.t && p.kind !== 'task' && occurs(p, k)).map(p => p.t + (p.allDay === false && p.st ? ' ' + p.st : ''));
    const ents = (read('donsem:budget', {}).entries || []).filter(e => e.type === 'out' && e.date === yk).reduce((a, e) => a + (+e.amt || 0), 0);
    const brief = `<div class="mp-box mp-brief"><b>🌅 오늘의 브리핑 · ${now.getMonth() + 1}월 ${now.getDate()}일 (${W[now.getDay()]})</b><a href="/budget/"><p>🗓️ 일정: ${esc(sched.join(', ') || '없어요')}</p><p>💸 어제 쓴 돈: ${ents ? won(ents) : '적은 것이 없어요'}</p></a></div>`;
    const done = S.done[k] || [];
    const group = (g, cls, title) => { const l = S.routines.filter(r => r.g === g); return `<div class="mp-box ${cls}"><b>${title}</b>${l.map(r => check(done.includes(r.id), 'routine', g, r.id, r.t)).join('')}${form(g, text('예) 물 마시기'))}${tools(g, '추가', l.length)}</div>`; };
    const once = items.filter(p => p && p.kind === 'task' && (!p.rep || p.rep === 'none') && p.s <= k && (p.done ? (p.e || p.s) >= k : k <= (p.e || p.s)));
    return sec('todo', 'br', '📝 할 일', brief + group('am', 'mp-am', '☀️ 아침 · 매일') + group('pm', 'mp-pm', '🌙 저녁 · 매일') +
      `<div class="mp-box mp-once"><b>📌 오늘만</b>${once.length ? once.map(p => check(p.done, 'task', 'once', p.id, p.t)).join('') : '<p class="mp-empty">오늘만 할 일을 적으면 캘린더에도 들어가요</p>'}${form('once', text('예) 베개 커버 빨기'))}${tools('once', '추가', once.length)}</div>`);
  }
  function shop() {
    const l = S.shop;
    return sec('shop', 'gr', '🛍️ 살 것', (l.length ? l.map(x => `<div class="mp-card${x.got ? ' got' : ''}"><div><b>${esc(x.t)}</b><em style="background:${SHOPS[x.tag] || SHOPS.기타}">${esc(x.tag)}</em></div>${del('shop', x.id)}<button type="button" class="mp-buy" data-a="buy" data-id="${esc(x.id)}" aria-pressed="${!!x.got}">${x.got ? '샀음 ✓' : '샀어요'}</button></div>`).join('') : '<p class="mp-empty">살 것을 적어 두면 「샀어요」로 가계부에도 적을 수 있어요</p>') +
      form('shop', text('예) 휴지') + select('tag', SHOPS)) + tools('shop', '살 것 추가', l.length));
  }
  function dday(k) {
    const t0 = day(k), own = S.dday.map(x => ({ id: x.id, t: x.t, date: x.date, mine: 1 }));
    const cal = plans().filter(p => p && p.dday && p.s >= k).map(p => ({ id: p.id, t: p.t, date: p.s }));
    const l = own.concat(cal).sort((a, b) => a.date.localeCompare(b.date));
    const rows = l.map(x => { const n = Math.round((day(x.date) - t0) / 864e5); return `<div class="mp-dd"><span>${esc(x.t)}<small>${+x.date.slice(5, 7)}월 ${+x.date.slice(8)}일</small></span><b>${n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + -n}</b>${x.mine ? del('dday', x.id) : ''}</div>`; }).join('');
    const now = t0, y = now.getFullYear(), total = (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 864e5, passed = Math.round((Date.UTC(y, now.getMonth(), now.getDate()) - Date.UTC(y, 0, 1)) / 864e5) + 1;
    let months = '';
    for (let m = 0; m < 12; m++) {
      const n = new Date(y, m + 1, 0).getDate(), gone = m < now.getMonth() ? n : m > now.getMonth() ? 0 : now.getDate();
      months += `<div class="mp-mo"><b>${m + 1}월</b><div role="img" aria-label="${m + 1}월 ${n}일 중 ${gone}일 지남">${Array.from({ length: n }, (_, i) => `<i${i < gone ? ' class="gone"' : ''}></i>`).join('')}</div></div>`;
    }
    return sec('dday', 'rd', `⏳ D-DAY · ${y} 남은 날`, (rows || '<p class="mp-empty">생일, 여행처럼 기다리는 날을 넣어 보세요</p>') +
      form('dday', text('예) 여행') + `<input name="date" type="date" aria-label="날짜" value="${k}">`) + tools('dday', 'D-day 추가', own.length) +
      `<div class="mp-year"><b>⏳ D-${total - passed} · 올해의 ${(passed / total * 100).toFixed(1)}% 지남</b><p class="mp-leg"><span class="a">■ 지난 날</span><span class="b">■ 남은 날</span></p><div class="mp-months">${months}</div></div>`);
  }
  function goals() {
    const l = S.goals;
    return sec('goals', 'pu', `🎯 ${new Date().getFullYear()} 목표`, (l.length ? l.map(g => `<div class="mp-goal"><div class="mp-gh"><b>${esc(g.t)}</b>${del('goals', g.id)}</div><em style="background:${GOALS[g.tag] || GOALS.기타}">${esc(g.tag)}</em><div class="mp-gr"><button type="button" data-a="pct" data-v="-10" data-id="${esc(g.id)}" aria-label="10% 내리기">−</button><div class="mp-bar"><u style="width:${g.pct}%"></u></div><button type="button" data-a="pct" data-v="10" data-id="${esc(g.id)}" aria-label="10% 올리기">＋</button><span>${g.pct}%</span></div></div>`).join('') : '<p class="mp-empty">예) 매달 저축하기, 한 달에 책 한 권</p>') +
      form('goals', text('올해 이루고 싶은 것') + select('tag', GOALS)) + tools('goals', '목표 추가', l.length));
  }
  function review(k) {
    const d = day(k); d.setDate(d.getDate() + (7 - d.getDay()) % 7); const wk = iso(d); // 이번 주 일요일
    const label = x => { const a = day(x); return `${a.getMonth() + 1}월 ${a.getDate()}일 일요일`; };
    const old = Object.keys(S.reviews).filter(x => x !== wk && S.reviews[x]).sort().reverse();
    return sec('review', 'pk', '💌 일요일의 편지', `<div class="mp-letter"><b>${label(wk)}</b><textarea data-wk="${wk}" rows="4" maxlength="1000" aria-label="이번 주 돌아보기" placeholder="이번 주에 좋았던 일, 아쉬운 일, 다음 주에 하고 싶은 것">${esc(S.reviews[wk] || '')}</textarea></div>` +
      (old.length ? `<details class="mp-old"><summary>지난 편지 ${old.length}개</summary>${old.map(x => `<div class="mp-letter"><b>${label(x)}</b><p>${esc(S.reviews[x])}</p></div>`).join('')}</details>` : ''));
  }
  function buySheet() {
    if (!buying) return '';
    const cats = ['생활', '식비', '의료', '쇼핑', '미용', '기타'];
    return `<div class="mp-dim" data-a="skip"></div><form class="mp-sheet" role="dialog" aria-modal="true" aria-label="가계부에 적기"><h3>가계부에도 적을까요?</h3><p>「${esc(buying.t)}」을 샀다고 표시했어요.</p><label>금액<input name="amt" inputmode="numeric" placeholder="0" autocomplete="off"></label><label>분류<select name="cat">${cats.map(c => `<option${c === buying.cat ? ' selected' : ''}>${c}</option>`).join('')}</select></label><button type="submit">가계부에 적기</button><button type="button" data-a="skip">괜찮아요</button></form>`;
  }
  function draw() {
    const k = today(), c = COVERS[S.cover % COVERS.length];
    root.innerHTML = `<div class="mp"><div class="mp-cv" style="background:linear-gradient(135deg,${c[0]},${c[1]})"><img src="/img/semi/${c[2]}.png" alt=""><button type="button" data-a="cover">표지 바꾸기</button></div>
      <button type="button" class="mp-ic" data-a="icon" aria-label="아이콘 바꾸기">${ICONS[S.icon % ICONS.length]}</button>
      <input class="mp-title" data-f="title" maxlength="30" value="${esc(S.title)}" aria-label="제목">
      <label class="mp-q"><span>💡</span><input data-f="motto" maxlength="60" value="${esc(S.motto)}" aria-label="한 줄 다짐" placeholder="나에게 해 주고 싶은 말"></label>
      <div class="mp-2"><div>${todo(k)}${review(k)}</div><div>${shop()}${dday(k)}${goals()}</div></div></div>${buySheet()}`;
  }
  const focusForm = () => { const i = root.querySelector('.mp-form input'); if (i) i.focus(); };

  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.dataset.id, k = today();
    if (a === 'cover') S.cover = (S.cover + 1) % COVERS.length;
    else if (a === 'icon') S.icon = (S.icon + 1) % ICONS.length;
    else if (a === 'add') { adding = b.dataset.k; edit = ''; draw(); return focusForm(); }
    else if (a === 'cancel') adding = '';
    else if (a === 'edit') edit = edit === b.dataset.k ? '' : b.dataset.k;
    else if (a === 'routine') { const l = S.done[k] || []; S.done = { [k]: l.includes(id) ? l.filter(x => x !== id) : l.concat(id) }; } // 날이 바뀌면 체크가 풀려요
    else if (a === 'task') savePlans(plans().map(p => p.id === id ? Object.assign(p, { done: !p.done }) : p));
    else if (a === 'pct') { const g = S.goals.find(x => x.id === id); if (g) g.pct = Math.max(0, Math.min(100, g.pct + +b.dataset.v)); }
    else if (a === 'skip') buying = null;
    else if (a === 'buy') {
      const x = S.shop.find(v => v.id === id); if (!x) return; x.got = !x.got;
      buying = x.got ? { t: x.t, cat: x.tag === '약국' ? '의료' : x.tag === '온라인' ? '쇼핑' : '생활' } : null;
    } else if (a === 'del') {
      const kind = b.dataset.k;
      if (kind === 'once') savePlans(plans().filter(p => p.id !== id));
      else if (kind === 'am' || kind === 'pm') S.routines = S.routines.filter(r => r.id !== id);
      else S[kind] = S[kind].filter(x => x.id !== id);
    }
    save(); draw();
  });
  root.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, v = n => (f.elements[n] ? f.elements[n].value : '').trim();
    if (f.classList.contains('mp-sheet')) {
      const amt = +v('amt').replace(/[^0-9]/g, '');
      if (!amt) { f.elements.amt.focus(); return; }
      const B = read('donsem:budget', {}); B.entries = (B.entries || []).concat({ id: uid(), date: today(), type: 'out', cat: v('cat'), amt, memo: buying.t });
      if (write('donsem:budget', B)) { window.dispatchEvent(new Event('donsem:budget')); if (typeof toast === 'function') toast('가계부에 적었어요'); }
      buying = null; return draw();
    }
    const kind = f.dataset.k, t = v('t'); if (!t) { f.elements.t.focus(); return; }
    if (kind === 'am' || kind === 'pm') S.routines.push({ id: uid(), g: kind, t });
    else if (kind === 'once') savePlans(plans().concat({ id: uid(), s: today(), e: today(), t, c: 'g12', allDay: true, rep: 'none', kind: 'task' }));
    else if (kind === 'shop') S.shop.push({ id: uid(), t, tag: v('tag'), got: false });
    else if (kind === 'dday') { if (!v('date')) return; S.dday.push({ id: uid(), t, date: v('date') }); }
    else if (kind === 'goals') S.goals.push({ id: uid(), t, tag: v('tag'), pct: 0 });
    adding = ''; save(); draw();
  });
  root.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.f) { S[t.dataset.f] = t.value; save(); }
    else if (t.dataset.wk) { S.reviews[t.dataset.wk] = t.value; save(); }
    else if (t.name === 'amt') { const n = t.value.replace(/[^0-9]/g, ''); t.value = n ? (+n).toLocaleString('ko-KR') : ''; }
  });
  window.addEventListener('storage', () => { S = Object.assign(blank(), read('donsem:mypage', {})); draw(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !root.contains(document.activeElement)) draw(); });
  draw();
})();
