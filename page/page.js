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
  let adding = '', buying = null, ed = '', editing = false, undo = [];
  const COLORS = ['br', 'sand', 'yl', 'gr', 'bl', 'pu', 'pk', 'rd', 'gy'], CNAME = ['갈색', '살구색', '노랑', '초록', '파랑', '보라', '분홍', '빨강', '회색'];
  const TAGC = ['#8a3f66', '#a4443c', '#b0662a', '#8a6a1f', '#2f6b4a', '#3b5f96', '#6a4a9c', '#6b6b73'];
  const EMO = ['✅', '📝', '💊', '🪥', '🚿', '🧺', '🏃', '💆', '🍀', '💙', '🛍️', '🧻', '🎂', '✈️', '💰', '📚', '💪', '💡', '🔥', '🌙', '☀️', '📌', '💌', '🎯', '🐰', '🌷', '🍋', '⭐'];
  // 글 맨 앞의 이모티콘 하나 (깃발·숫자 키·피부색·합친 그림까지)
  const LEAD = /^(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|[\u{E0020}-\u{E007F}])*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*)*)[ \t]*/u;
  const split = v => { const m = String(v).match(LEAD); return m ? [m[0].trim(), String(v).slice(m[0].length)] : ['', String(v)]; };
  const label = (key, def) => ((S.labels || {})[key] || {}).t || def;
  const color = (key, def) => ((S.labels || {})[key] || {}).c || def;
  const setLabel = (key, part) => { S.labels = S.labels || {}; S.labels[key] = Object.assign({}, S.labels[key], part); save(); };
  const tagColor = (tag, base) => (S.tagC || {})[tag] || base[tag] || base.기타;
  const DEF = { 'sec:todo': '📝 할 일', 'sec:shop': '🛍️ 살 것', 'sec:dday': '⏳ D-DAY · ' + new Date().getFullYear() + ' 남은 날', 'sec:goals': '🎯 ' + new Date().getFullYear() + ' 목표', 'sec:review': '💌 일요일의 편지', 'box:brief': '🌅 오늘의 브리핑', 'box:am': '☀️ 아침 · 매일', 'box:pm': '🌙 저녁 · 매일', 'box:once': '📌 오늘만' };
  const DEFC = { 'sec:todo': 'br', 'sec:shop': 'gr', 'sec:dday': 'rd', 'sec:goals': 'pu', 'sec:review': 'pk', 'box:brief': 'yl', 'box:am': 'sand', 'box:pm': 'pk', 'box:once': 'gy' };
  // 눌러서 고칠 수 있는 곳마다: 지금 글(get), 새 글 저장(set), 색(colors·col·paint), 지우기(del)
  function target(key) {
    const i = key.indexOf(':'), kind = i < 0 ? key : key.slice(0, i), id = key.slice(i + 1);
    const one = list => list.find(x => x.id === id);
    if (kind === 'sec' || kind === 'box') return { get: () => label(key, DEF[key]), set: v => setLabel(key, { t: v }), colors: COLORS, col: () => color(key, DEFC[key]), paint: (v, el) => { setLabel(key, { c: v }); const box = el.closest(kind === 'sec' ? '.mp-t' : '.mp-box'); COLORS.forEach(x => box.classList.remove('k-' + x)); box.classList.add('k-' + v); } };
    if (kind === 'emo') return { get: () => (S.emo || {})[id] || { sched: '🗓️', money: '💸', year: '⏳' }[id], set: v => { S.emo = Object.assign({}, S.emo, { [id]: v }); save(); }, emoji: true };
    if (kind === 'be') { const x = (S.blocks || {})[id]; return x && { get: () => x.e || (x.type === 'page' ? '📄' : '💡'), set: v => { x.e = v; save(); }, emoji: true }; }
    if (kind === 'bulb') return { get: () => S.bulb || '💡', set: v => { S.bulb = v; save(); }, emoji: true };
    if (kind === 'icon') return { get: () => S.iconChar || ICONS[S.icon % ICONS.length], set: v => { S.iconChar = v; save(); }, emoji: true };
    if (kind === 'r') { const x = one(S.routines); return x && { get: () => x.t, set: v => { x.t = v; save(); }, del: () => { S.routines = S.routines.filter(y => y !== x); } }; }
    if (kind === 'p') { const x = one(plans()); return x && { get: () => one(plans()).t, set: v => savePlans(plans().map(p => p.id === id ? Object.assign(p, { t: v }) : p)), del: () => savePlans(plans().filter(p => p.id !== id)) }; }
    if (kind === 's') { const x = one(S.shop); return x && { get: () => x.t, set: v => { x.t = v; save(); }, del: () => { S.shop = S.shop.filter(y => y !== x); } }; }
    if (kind === 'd') { const x = one(S.dday); return x && { get: () => x.t, set: v => { x.t = v; save(); }, date: () => x.date, setDate: v => { x.date = v; save(); }, del: () => { S.dday = S.dday.filter(y => y !== x); } }; }
    if (kind === 'g') { const x = one(S.goals); return x && { get: () => x.t, set: v => { x.t = v; save(); }, del: () => { S.goals = S.goals.filter(y => y !== x); } }; }
    if (kind === 'stag' || kind === 'gtag') {
      const base = kind === 'stag' ? SHOPS : GOALS, x = one(kind === 'stag' ? S.shop : S.goals);
      return x && { get: () => x.tag, set: v => { const c = tagColor(x.tag, base); x.tag = v; S.tagC = Object.assign({}, S.tagC, { [v]: c }); save(); }, colors: TAGC, col: () => tagColor(x.tag, base), paint: (v, el) => { S.tagC = Object.assign({}, S.tagC, { [x.tag]: v }); save(); el.closest('.mp-ed').style.setProperty('--tag', v); }, noEmoji: true };
    }
    return null;
  }
  function editor(key) {
    const t = target(key), v = t.get();
    return `<div class="mp-ed" data-key="${esc(key)}"><div class="mp-ed-row"><input class="mp-ed-in${t.emoji ? ' emo' : ''}" value="${esc(v)}" maxlength="${t.emoji ? 8 : 60}" enterkeyhint="done" autocomplete="off" aria-label="고치기"><button type="button" class="mp-ed-ok" data-a="edok">완료</button></div>${t.date ? `<input type="date" class="mp-ed-date" value="${esc(t.date())}" aria-label="날짜">` : ''}${t.colors ? `<div class="mp-sw">${t.colors.map((c, i) => `<button type="button" data-a="color" data-v="${c}" class="${t.colors === COLORS ? 'k-' + c : ''}${t.col() === c ? ' on' : ''}"${t.colors === COLORS ? ` aria-label="${CNAME[i]}"` : ` style="--k:${c}" aria-label="색 ${i + 1}"`}></button>`).join('')}</div>` : ''}${t.noEmoji ? '' : `<div class="mp-emo"><button type="button" class="mp-more" data-a="pick" data-key="${esc(key)}">전체<br>보기</button>${EMO.map(x => `<button type="button" data-a="emo" data-v="${x}">${x}</button>`).join('')}</div>`}${t.del ? '<button type="button" class="mp-ed-del" data-a="eddel">이 항목 지우기</button>' : ''}</div>`;
  }
  const emo = (key, e) => `<button type="button" class="mp-e" data-a="pick" data-key="${esc(key)}" aria-label="이모티콘 바꾸기">${e}</button>`;
  const txt = (key, value, cls, style) => {
    if (ed === key) return editor(key);
    const only = cls === 'mp-ic' || cls === 'mp-bulb', [e, rest] = only || cls === 'mp-tag' ? ['', value] : split(value);
    const b = `<button type="button" class="mp-tx ${cls || ''}" data-a="${only ? 'pick' : 'ed'}" data-key="${esc(key)}"${style ? ` style="${style}"` : ''}>${esc(rest || value)}</button>`;
    return e && rest ? `<span class="mp-lab">${emo(key, e)}${b}</span>` : b;
  };
  const name = key => txt(key, label(key, DEF[key]));
  const closeEd = () => { const el = root.querySelector('.mp-ed'); ed = ''; if (el) draw(); };

  const today = () => iso(new Date());
  const plans = () => read('donsem:plans', { items: [] }).items || [];
  const occurs = (p, k) => typeof planOcc === 'function' ? !!planOcc(p, k) : p.s <= k && k <= (p.e || p.s);
  const savePlans = items => { write('donsem:plans', Object.assign(read('donsem:plans', {}), { items })); window.dispatchEvent(new Event('donsem:data')); };
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const plus = (k, label) => `<button type="button" class="mp-plus" data-a="add" data-k="${k}" aria-label="${label || '추가'}">＋</button>`;
  const hidden = id => (S.hide || []).includes(id);
  const sec = k => `<div class="mp-sec"><div class="mp-t k-${color('sec:' + k, DEFC['sec:' + k])}" role="heading" aria-level="2">${name('sec:' + k)}${['shop', 'dday', 'goals'].includes(k) ? plus(k) : ''}</div></div>`;
  const lone = k => hidden('h-' + k) ? plus(k) : ''; // 제목 칸을 지웠으면 목록에서 더해요
  const head = (key, tail, add) => `<div class="mp-bh">${name(key)}${tail ? `<span>${tail}</span>` : ''}${add ? plus(add) : ''}</div>`;
  const kc = key => 'k-' + color(key, DEFC[key]);
  const del = (kind, id) => `<button type="button" class="mp-x" data-a="del" data-k="${kind}" data-id="${esc(id)}" aria-label="지우기">✕</button>`; // 정리 모드에서만 보여요
  const form = (kind, fields) => adding === kind ? `<form class="mp-form" data-k="${kind}">${fields}<div><button type="submit">넣기</button><button type="button" data-a="cancel">닫기</button></div></form>` : '';
  const text = ph => `<input name="t" maxlength="60" placeholder="${ph}" aria-label="${ph}" autocomplete="off">`;
  const select = (name, obj) => `<select name="${name}" aria-label="종류">${Object.keys(obj).map(x => `<option>${x}</option>`).join('')}</select>`;
  const check = (on, a, k, id, text, key) => `<div class="mp-c${on ? ' on' : ''}" data-item="${esc(id)}" data-list="${k}"><button type="button" class="mp-ck" data-a="${a}" data-id="${esc(id)}" role="checkbox" aria-checked="${!!on}" aria-label="${esc(text)}"><i>${on ? '✓' : ''}</i></button>${txt(key, text, 'mp-name')}${del(k, id)}</div>`;

  function todo(k) {
    const items = plans(), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1); const yk = iso(y);
    const sched = items.filter(p => p && p.t && p.kind !== 'task' && occurs(p, k)).map(p => p.t + (p.allDay === false && p.st ? ' ' + p.st : ''));
    const ents = (read('donsem:budget', {}).entries || []).filter(e => e.type === 'out' && e.date === yk).reduce((a, e) => a + (+e.amt || 0), 0);
    const brief = `<div class="mp-box ${kc('box:brief')}">${head('box:brief', `${now.getMonth() + 1}월 ${now.getDate()}일 (${W[now.getDay()]})`)}<div class="mp-ln">${emo('emo:sched', target('emo:sched').get())}<a href="/budget/">일정: ${esc(sched.join(', ') || '없어요')}</a></div><div class="mp-ln">${emo('emo:money', target('emo:money').get())}<a href="/budget/">어제 쓴 돈: ${ents ? won(ents) : '적은 것이 없어요'}</a></div></div>`;
    const done = S.done[k] || [];
    const group = g => { const l = S.routines.filter(r => r.g === g); return `<div class="mp-box ${kc('box:' + g)}">${head('box:' + g, '', g)}${l.map(r => check(done.includes(r.id), 'routine', g, r.id, r.t, 'r:' + r.id)).join('')}${form(g, text('예) 물 마시기'))}</div>`; };
    const once = items.filter(p => p && p.kind === 'task' && (!p.rep || p.rep === 'none') && p.s <= k && (p.done ? (p.e || p.s) >= k : k <= (p.e || p.s)));
    return { 'h-todo': sec('todo'), brief, am: group('am'), pm: group('pm'), once: `<div class="mp-box ${kc('box:once')}">${head('box:once', '', 'once')}${once.length ? once.map(p => check(p.done, 'task', 'once', p.id, p.t, 'p:' + p.id)).join('') : '<p class="mp-empty">오늘만 할 일을 적으면 캘린더에도 들어가요</p>'}${form('once', text('예) 베개 커버 빨기'))}</div>` };
  }
  function shop() {
    const l = S.shop;
    return { 'h-shop': sec('shop'), shop: (l.length ? l.map(x => `<div class="mp-card${x.got ? ' got' : ''}" data-item="${esc(x.id)}" data-list="shop"><div>${txt('s:' + x.id, x.t, 'mp-name')}${txt('stag:' + x.id, x.tag, 'mp-tag', '--tag:' + tagColor(x.tag, SHOPS))}</div>${del('shop', x.id)}<button type="button" class="mp-buy" data-a="buy" data-id="${esc(x.id)}" aria-pressed="${!!x.got}">${x.got ? '샀음 ✓' : '샀어요'}</button></div>`).join('') : '<p class="mp-empty">살 것을 적어 두면 「샀어요」로 가계부에도 적을 수 있어요</p>') +
      form('shop', text('예) 휴지') + select('tag', SHOPS)) + lone('shop') };
  }
  function dday(k) {
    const t0 = day(k), own = S.dday.map(x => ({ id: x.id, t: x.t, date: x.date, mine: 1 }));
    const cal = plans().filter(p => p && p.dday && p.s >= k).map(p => ({ id: p.id, t: p.t, date: p.s }));
    const l = own.concat(cal).sort((a, b) => a.date.localeCompare(b.date));
    const rows = l.map(x => { const n = Math.round((day(x.date) - t0) / 864e5); return `<div class="mp-dd"><div>${x.mine ? txt('d:' + x.id, x.t, 'mp-name') : `<span class="mp-name">${esc(x.t)}</span>`}<small>${+x.date.slice(5, 7)}월 ${+x.date.slice(8)}일</small></div><b>${n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + -n}</b>${x.mine ? del('dday', x.id) : ''}</div>`; }).join('');
    const now = t0, y = now.getFullYear(), total = (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 864e5, passed = Math.round((Date.UTC(y, now.getMonth(), now.getDate()) - Date.UTC(y, 0, 1)) / 864e5) + 1;
    let months = '';
    for (let m = 0; m < 12; m++) {
      const n = new Date(y, m + 1, 0).getDate(), gone = m < now.getMonth() ? n : m > now.getMonth() ? 0 : now.getDate();
      months += `<div class="mp-mo"><b>${m + 1}월</b><div role="img" aria-label="${m + 1}월 ${n}일 중 ${gone}일 지남">${Array.from({ length: n }, (_, i) => `<i${i < gone ? ' class="gone"' : ''}></i>`).join('')}</div></div>`;
    }
    return { 'h-dday': sec('dday'), dday: (rows || '<p class="mp-empty">생일, 여행처럼 기다리는 날을 넣어 보세요</p>') +
      form('dday', text('예) 여행') + `<input name="date" type="date" aria-label="날짜" value="${k}">`) + lone('dday'), year: `<div class="mp-year"><b>${emo('emo:year', target('emo:year').get())} D-${total - passed} · 올해의 ${(passed / total * 100).toFixed(1)}% 지남</b><p class="mp-leg"><span class="a">■ 지난 날</span><span class="b">■ 남은 날</span></p><div class="mp-months">${months}</div></div>` };
  }
  function goals() {
    const l = S.goals;
    return { 'h-goals': sec('goals'), goals: (l.length ? l.map(g => `<div class="mp-goal" data-item="${esc(g.id)}" data-list="goals"><div class="mp-gh">${txt('g:' + g.id, g.t, 'mp-name')}${del('goals', g.id)}</div>${txt('gtag:' + g.id, g.tag, 'mp-tag', '--tag:' + tagColor(g.tag, GOALS))}<div class="mp-gr"><button type="button" data-a="pct" data-v="-10" data-id="${esc(g.id)}" aria-label="10% 내리기">−</button><div class="mp-bar"><u style="width:${g.pct}%"></u></div><button type="button" data-a="pct" data-v="10" data-id="${esc(g.id)}" aria-label="10% 올리기">＋</button><span>${g.pct}%</span></div></div>`).join('') : '<p class="mp-empty">예) 매달 저축하기, 한 달에 책 한 권</p>') +
      form('goals', text('올해 이루고 싶은 것') + select('tag', GOALS)) + lone('goals') };
  }
  function review(k) {
    const d = day(k); d.setDate(d.getDate() + (7 - d.getDay()) % 7); const wk = iso(d); // 이번 주 일요일
    const label = x => { const a = day(x); return `${a.getMonth() + 1}월 ${a.getDate()}일 일요일`; };
    const old = Object.keys(S.reviews).filter(x => x !== wk && S.reviews[x]).sort().reverse();
    return { 'h-review': sec('review'), review: `<div class="mp-letter"><b>${label(wk)}</b><textarea data-wk="${wk}" rows="4" maxlength="1000" aria-label="이번 주 돌아보기" placeholder="이번 주에 좋았던 일, 아쉬운 일, 다음 주에 하고 싶은 것">${esc(S.reviews[wk] || '')}</textarea></div>` +
      (old.length ? `<details class="mp-old"><summary>지난 편지 ${old.length}개</summary>${old.map(x => `<div class="mp-letter"><b>${label(x)}</b><p>${esc(S.reviews[x])}</p></div>`).join('')}</details>` : '') };
  }
  // 칸 자리: 위(전체 폭)·왼쪽·오른쪽. 휴대폰은 위에서 아래로 한 줄
  const ZONES = { top: ['motto'], left: ['h-todo', 'brief', 'am', 'pm', 'once', 'h-review', 'review'], right: ['h-shop', 'shop', 'h-dday', 'dday', 'year', 'h-goals', 'goals'] };
  function layout() {
    const built = Object.values(ZONES).flat(), seen = new Set(), out = {};
    const src = S.lay || { top: ZONES.top, left: ZONES.left.slice(), right: ZONES.right };
    if (!S.lay && S.order) src.left = ['h-todo'].concat(S.order, ['h-review', 'review']); // 전에 옮긴 순서 이어받기
    Object.keys(ZONES).forEach(z => { out[z] = (src[z] || []).filter(x => (built.includes(x) || B.has(x)) && !seen.has(x) && seen.add(x)); });
    Object.entries(ZONES).forEach(([z, l]) => l.forEach((x, i) => { if (!seen.has(x)) { seen.add(x); out[z].splice(Math.min(i, out[z].length), 0, x); } }));
    B.ids().forEach(x => { if (!seen.has(x)) out.right.push(x); });
    Object.keys(out).forEach(z => { out[z] = out[z].filter(x => !hidden(x)); });
    return out;
  }
  const place = (id, after) => { // 새 칸은 맨 아래, 복제는 바로 밑
    const all = S.blocks || {}, host = after ? Object.values(all).find(x => x.kids && x.kids.includes(after)) : cur && all[cur];
    if (host) { const i = after ? host.kids.indexOf(after) : host.kids.length - 1; host.kids.splice(i + 1, 0, id); return; }
    const l = layout(); Object.values(l).forEach(a => { const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); });
    const z = after && Object.values(l).find(a => a.includes(after));
    if (z) z.splice(z.indexOf(after) + 1, 0, id); else l.right.push(id);
    S.lay = l;
  };
  // 하위 페이지: 주소 뒤 #p=아이디
  const fromHash = () => (location.hash.match(/^#p=([a-z0-9]+)$/) || [])[1] || '';
  let cur = fromHash(), depth = 0;
  const go = id => { depth++; location.hash = 'p=' + id; };
  const back = () => { if (depth > 0) { depth--; history.back(); } else location.hash = ''; };
  const NAMES = { motto: '한 줄 다짐', 'h-todo': '할 일 제목', brief: '오늘의 브리핑', am: '아침 할 일', pm: '저녁 할 일', once: '오늘만 할 일', 'h-review': '편지 제목', review: '일요일 편지', 'h-shop': '살 것 제목', shop: '살 것', 'h-dday': 'D-day 제목', dday: 'D-day', year: '올해 남은 날', 'h-goals': '목표 제목', goals: '올해 목표' };
  const restore = { list: () => cur ? [] : (S.hide || []).map(id => [id, NAMES[id] || id]), add: id => { S.hide = (S.hide || []).filter(x => x !== id); save(); draw(); } };
  const B = window.mpBlocks({ restore, snap: () => snap(), cur: () => cur, go: id => go(id), getS: () => S, save, draw: () => draw(), esc, uid, root, COLORS, CNAME, openPick: k => openPick(k), place, toast: m => { if (typeof toast === 'function') toast(m); } });
  // 정리 모드: 꾹 누르면 켜져요. 지우기·옮기기·나란히
  const snap = () => { undo.push([JSON.stringify(S), localStorage.getItem('donsem:plans')]); if (undo.length > 20) undo.shift(); };
  function goBack() {
    const u = undo.pop(); if (!u) return;
    S = JSON.parse(u[0]); save();
    if (u[1] !== null && u[1] !== localStorage.getItem('donsem:plans')) { localStorage.setItem('donsem:plans', u[1]); window.dispatchEvent(new Event('donsem:data')); }
    draw();
  }
  function setEditing(on) { editing = on; ed = ''; adding = ''; if (!on) { undo = []; B.gc(); } draw(); }
  const isHead = id => id.startsWith('h-');
  // 지금 좌우로 짝인 칸 (없으면 null)
  function mate(el) {
    if (!el.classList.contains('half')) return null;
    let run = [];
    for (const x of el.parentNode.querySelectorAll(':scope > [data-box]')) {
      if (x.classList.contains('half')) run.push(x); else { if (run.includes(el)) break; run = []; }
    }
    const i = run.indexOf(el); return run[i % 2 ? i - 1 : i + 1] || null;
  }
  function side(id) {
    const el = root.querySelector(`.mp-zone > [data-box="${id}"]`); if (!el) return;
    const m = mate(el);
    if (m) { snap(); el.classList.remove('half'); m.classList.remove('half'); }
    else {
      const ok = x => x && !isHead(x.dataset.box) && !mate(x);
      let n = el.nextElementSibling; while (n && !ok(n)) n = n.nextElementSibling;
      if (!n) { n = el.previousElementSibling; while (n && !ok(n)) n = n.previousElementSibling; if (n) el.parentNode.insertBefore(n, el.nextSibling); }
      else el.parentNode.insertBefore(n, el.nextSibling);
      if (!n) { if (typeof toast === 'function') toast('붙일 수 있는 칸이 없어요'); return; }
      snap(); el.classList.add('half'); n.classList.add('half');
    }
    saveOrder(el); draw();
  }
  function removeBox(id) {
    snap();
    if (B.has(id)) B.remove(id); else S.hide = (S.hide || []).concat(id);
    S.half = (S.half || []).filter(x => x !== id);
    save(); draw(); if (typeof toast === 'function') toast('지웠어요. 아래 「되돌리기」로 살릴 수 있어요');
  }
  function buySheet() {
    if (!buying) return '';
    const cats = ['생활', '식비', '의료', '쇼핑', '미용', '기타'];
    return `<div class="mp-dim" data-a="skip"></div><form class="mp-sheet" role="dialog" aria-modal="true" aria-label="가계부에 적기"><h3>가계부에도 적을까요?</h3><p>「${esc(buying.t)}」을 샀다고 표시했어요.</p><label>금액<input name="amt" inputmode="numeric" placeholder="0" autocomplete="off"></label><label>분류<select name="cat">${cats.map(c => `<option${c === buying.cat ? ' selected' : ''}>${c}</option>`).join('')}</select></label><button type="submit">가계부에 적기</button><button type="button" data-a="skip">괜찮아요</button></form>`;
  }
  function drawSub(x) {
    const up = Object.values(S.blocks).find(p => p.kids && p.kids.includes(cur));
    root.innerHTML = `<div class="mp mp-sub${editing ? ' editing' : ''}"><button type="button" class="mp-back" data-a="back">‹ ${esc(up ? up.t || '제목 없는 페이지' : '내 페이지')}</button>
      <div class="mp-icw2"><button type="button" class="mp-ic" data-a="pick" data-key="be:${cur}" aria-label="이모티콘 바꾸기">${x.e || '📄'}</button></div>
      <input class="mp-title" data-pt maxlength="60" value="${esc(x.t)}" placeholder="제목 없는 페이지" aria-label="페이지 제목">
      <div class="mp-zone" data-zone="sub">${x.kids.filter(B.has).map(id => blk(id, B.html(id))).join('')}</div>
      ${x.kids.length ? '' : '<p class="mp-empty">아래 「칸 추가」로 이 페이지를 채워 보세요</p>'}
      ${foot()}</div>`;
    B.fit();
  }
  const blk = (id, inner) => {
    const half = (S.half || []).includes(id) && !isHead(id);
    return `<div class="mp-blk${half ? ' half' : ''}" data-box="${id}">${inner}<button type="button" class="mp-del" data-a="rm" data-id="${id}" aria-label="이 칸 지우기">✕</button><div class="mp-ctl">${isHead(id) ? '' : `<button type="button" data-a="side" data-id="${id}">${half ? '▭ 한 줄' : '◫ 나란히'}</button>`}${B.has(id) ? '<button type="button" data-a="b-menu" aria-label="색·복제·모양">⋯</button>' : ''}</div></div>`;
  };
  const foot = () => `<div class="mp-foot"><button type="button" class="mp-newblk" data-a="b-add">＋ 칸 추가</button><button type="button" class="mp-newblk" data-a="edon">✥ 옮기기·지우기</button></div>
    <div class="mp-editbar"><span>끌어서 옮겨요</span><button type="button" data-a="undo"${undo.length ? '' : ' disabled'}>↩ 되돌리기</button><button type="button" data-a="edoff">다 했어요</button></div>`;
  function draw() {
    const k = today(), c = COVERS[S.cover % COVERS.length];
    const sub = cur && B.get(cur);
    if (sub && sub.type === 'page') return drawSub(sub);
    cur = '';
    root.innerHTML = `<div class="mp${editing ? ' editing' : ''}"><div class="mp-cv" style="background:linear-gradient(135deg,${c[0]},${c[1]})"><img src="/img/semi/${c[2]}.png" alt=""><button type="button" data-a="cover">표지 바꾸기</button></div>
      <div class="mp-icw">${txt('icon', target('icon').get(), 'mp-ic')}</div>
      <input class="mp-title" data-f="title" maxlength="30" value="${esc(S.title)}" aria-label="제목">
      ${zones(k)}
      ${foot()}</div>${buySheet()}`;
    B.fit();
  }
  function zones(k) {
    const motto = `<div class="mp-q">${txt('bulb', target('bulb').get(), 'mp-bulb')}<input data-f="motto" maxlength="60" value="${esc(S.motto)}" aria-label="한 줄 다짐" placeholder="나에게 해 주고 싶은 말"></div>`;
    const parts = Object.assign({ motto }, todo(k), review(k), shop(), dday(k), goals()), l = layout();
    // 전에 제목 칸을 반으로 붙여 둔 것은 짝까지 풀어요 (다른 짝이 밀리지 않게)
    const half = S.half || [];
    if (half.some(isHead)) {
      const off = new Set(half.filter(isHead));
      Object.values(l).forEach(a => { for (let i = 0; i < a.length; i++) if (half.includes(a[i]) && half.includes(a[i + 1])) { if (isHead(a[i]) || isHead(a[i + 1])) { off.add(a[i]); off.add(a[i + 1]); } i++; } });
      S.half = half.filter(x => !off.has(x)); save();
    }
    const zone = z => `<div class="mp-zone" data-zone="${z}">${l[z].map(id => blk(id, parts[id] !== undefined ? parts[id] : B.html(id))).join('')}</div>`;
    return zone('top') + `<div class="mp-2">${zone('left')}${zone('right')}</div>`;
  }
  const focusForm = () => { const i = root.querySelector('.mp-form input'); if (i) i.focus(); };

  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (editing) { // 정리 모드에서는 정리 버튼만 눌려요
      const a = b && b.dataset.a;
      if (!['edoff', 'undo', 'rm', 'side', 'b-menu', 'del', 'b-add', 'back'].includes(a)) { e.preventDefault(); return; }
      if (a === 'edoff') return setEditing(false);
      if (a === 'undo') return goBack();
      if (a === 'rm') return removeBox(b.dataset.id);
      if (a === 'side') return side(b.dataset.id);
      if (a === 'del') snap();
    } else if (b && b.dataset.a === 'edon') return setEditing(true);
    if (b && b.dataset.a === 'pick') return openPick(b.dataset.key);
    if (ed && !e.target.closest('.mp-ed')) { // 다른 곳을 누르면 고치기를 닫아요
      const field = e.target.closest('input, textarea, select'), el = root.querySelector('.mp-ed');
      if (field && el) { const t = target(ed); const k2 = ed; ed = ''; el.outerHTML = txt(k2, t.get(), 'mp-name'); return; }
      ed = ''; if (!b) return draw();
    }
    if (!b) return;
    const a = b.dataset.a, id = b.dataset.id, k = today();
    if (a === 'back') return back();
    if (a.startsWith('b-')) return B.click(b);
    if (a === 'ed') { ed = b.dataset.key; adding = ''; draw(); const i = root.querySelector('.mp-ed-in'); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); i.closest('.mp-ed').scrollIntoView({ block: 'center' }); } return; }
    if (a === 'edok') return closeEd();
    if (a === 'eddel') { const t = target(ed); ed = ''; if (t && t.del) t.del(); save(); return draw(); }
    if (a === 'emo') return applyEmoji(ed, b.dataset.v);
    if (a === 'color') { target(ed).paint(b.dataset.v, b); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (a === 'cover') S.cover = (S.cover + 1) % COVERS.length;
    else if (a === 'add') { adding = b.dataset.k; draw(); return focusForm(); }
    else if (a === 'cancel') adding = '';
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
  // 이모티콘 고르기: 고치는 칸이 열려 있으면 그 입력칸에, 아니면 바로 저장
  function applyEmoji(key, v) {
    const t = target(key); if (!t) return;
    const join = old => t.emoji ? v : (v ? v + ' ' : '') + split(old)[1];
    const i = ed === key && root.querySelector('.mp-ed-in');
    if (i) { i.value = join(i.value).slice(0, 60); i.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const nv = join(t.get()).slice(0, 60); if (nv.trim()) t.set(nv);
    ed = ''; draw();
  }
  const TABS = [['r', '🕘', '최근'], ['p', '😀', '사람'], ['n', '🍀', '자연'], ['f', '🥕', '음식'], ['a', '⚽', '활동'], ['t', '✈️', '여행'], ['o', '💡', '사물'], ['s', '✅', '기호'], ['g', '🏳️', '깃발']];
  const TONES = ['', '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];
  const toned = e => { const t = TONES[S.tone || 0]; return t ? e.replace(/^(\p{Emoji_Modifier_Base})\uFE0F?/u, '$1' + t) : e; };
  let pick = null;
  const closePick = () => { if (pick) { pick.el.remove(); pick = null; document.documentElement.classList.remove('mp-lock'); } };
  function openPick(key) {
    closePick();
    if (!window.MP_EMOJI) { const sc = document.createElement('script'); sc.src = '/page/emoji.js?v=2'; sc.onload = () => openPick(key); sc.onerror = () => { if (typeof toast === 'function') toast('이모티콘을 불러오지 못했어요'); }; document.head.append(sc); return; }
    const t = target(key); if (!t) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // 자판을 닫아요
    const el = document.createElement('div'); el.className = 'mp-pk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '이모티콘 고르기');
    document.body.append(el); document.documentElement.classList.add('mp-lock'); pick = { el, key };
    const fill = tab => {
      pick.tab = tab;
      const list = (tab === 'r' ? (S.recent || []) : window.MP_EMOJI[tab].split(' ').map(toned));
      el.innerHTML = `<div class="mp-pkp"><div class="mp-pkh">${t.emoji ? '<span></span>' : '<button type="button" data-p="none">빼기</button>'}<b>${TABS.find(x => x[0] === tab)[2]}</b><button type="button" data-p="close">닫기</button></div><button type="button" class="mp-tone" data-p="tone">${'✋' + TONES[S.tone || 0]} 피부색</button><div class="mp-pkg">${list.map(x => `<button type="button" data-p="e" data-v="${esc(x)}">${esc(x)}</button>`).join('') || '<p>고른 이모티콘이 여기에 모여요</p>'}</div><div class="mp-pkt">${TABS.map(([k, i, n]) => `<button type="button" data-p="tab" data-v="${k}" class="${k === tab ? 'on' : ''}" aria-label="${n}">${i}</button>`).join('')}</div></div>`;
    };
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-p]');
      if (!b) { if (ev.target === el) closePick(); return; }
      const p = b.dataset.p, v = b.dataset.v;
      if (p === 'close') closePick();
      else if (p === 'tab') fill(v);
      else if (p === 'tone') { S.tone = ((S.tone || 0) + 1) % TONES.length; save(); fill(pick.tab); }
      else { const k = pick.key; if (p === 'e') { S.recent = [v].concat((S.recent || []).filter(x => x !== v)).slice(0, 32); save(); } closePick(); applyEmoji(k, p === 'e' ? v : ''); }
    });
    fill((S.recent || []).length ? 'r' : 'p');
  }
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (pick) closePick(); else if (editing) setEditing(false); });

  // 꾹 누르면 옮겨요 (직접 더한 칸은 ⋮⋮ 손잡이를 바로 끌어도 돼요)
  let drag = null, hold = 0, from = null, eat = false;
  const cancelHold = () => { clearTimeout(hold); hold = 0; };
  function lift() {
    const el = from.el; hold = 0;
    snap(); editing = true; ed = ''; root.querySelector('.mp').classList.add('editing');
    drag = { el, x: from.x, y: from.y, sx: from.x, sel: el.dataset.item ? `[data-item][data-list="${el.dataset.list}"]` : '[data-box]' };
    el.classList.add('drag'); const sel = window.getSelection && getSelection(); if (sel) sel.removeAllRanges();
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    if (navigator.vibrate) navigator.vibrate(15);
  }
  function press(t, x, y) {
    if (ed || drag) return;
    const handle = t.closest('.mp-h');
    if (!handle && t.closest('select, video, .mp-ed, .mp-form, .mp-file, .mp-del, .mp-ctl, .mp-x')) return;
    const field = t.closest('input, textarea, [contenteditable]');
    if (field && field === document.activeElement) return; // 적는 중인 칸은 글자 고르기
    const el = !handle && t.closest('[data-item]') || t.closest('[data-box]');
    if (!el) return;
    from = { x, y, el, handle: !!handle }; cancelHold();
    if (!handle) hold = setTimeout(lift, editing ? 180 : 450);
  }
  function move(x, y, e) {
    if (!drag) {
      if (from && from.handle) { if (e.cancelable) e.preventDefault(); if (Math.hypot(x - from.x, y - from.y) > 6) lift(); }
      else if (hold && Math.hypot(x - from.x, y - from.y) > 9) cancelHold();
      if (!drag) return;
    }
    if (e.cancelable) e.preventDefault();
    const el = drag.el, shift = () => { el.style.transform = `translate(${x - drag.x}px, ${y - drag.y}px)`; };
    el.style.pointerEvents = 'none'; const over = document.elementFromPoint(x, y); el.style.pointerEvents = '';
    const to = over && over.closest(drag.sel), zone = over && drag.sel === '[data-box]' && over.closest('.mp-zone');
    const shifted = fn => { // 자리를 바꿔도 손가락에서 떨어지지 않게
      el.style.transform = ''; const a = el.getBoundingClientRect(); fn();
      const b = el.getBoundingClientRect(); drag.x += b.left - a.left; drag.y += b.top - a.top;
    };
    if (to && to !== el && !el.contains(to)) {
      const r = to.getBoundingClientRect(), rel = (x - r.left) / r.width;
      // 옆으로 끌어가 다른 칸의 가장자리에 대면 좌우로 나란히
      const side = drag.sel !== '[data-box]' || isHead(el.dataset.box) || isHead(to.dataset.box) ? 0 : rel > .55 && x - drag.sx > 30 ? 1 : rel < .45 && drag.sx - x > 30 ? -1 : 0;
      const after = side ? side > 0 : y > r.top + r.height / 2;
      const there = after ? to.nextElementSibling === el : el.nextElementSibling === to;
      const halves = el.classList.contains('half'), ok = side ? there && halves && to.classList.contains('half') : there && !halves;
      if (!ok) shifted(() => {
        el.classList.toggle('half', !!side); if (side) to.classList.add('half');
        if (!there) to.parentNode.insertBefore(el, after ? to.nextElementSibling : to);
      });
    } else if (!to && zone && zone !== el.parentNode && !zone.querySelector(':scope > [data-box]')) shifted(() => zone.append(el));
    shift();
    const step = y < 150 ? -10 : y > innerHeight - 130 ? 10 : 0;
    if (step) { const a = scrollY; scrollBy(0, step); drag.y -= scrollY - a; }
  }
  function saveOrder(el) {
    const list = el.dataset.list;
    if (!list) {
      const boxes = [...root.querySelectorAll('.mp-zone > [data-box]')], shown = boxes.map(x => x.dataset.box), ids = z => [...z.querySelectorAll(':scope > [data-box]')].map(x => x.dataset.box);
      S.half = (S.half || []).filter(x => !shown.includes(x)).concat(boxes.filter(x => x.classList.contains('half')).map(x => x.dataset.box));
      if (cur) S.blocks[cur].kids = ids(root.querySelector('.mp-zone'));
      else { S.lay = {}; root.querySelectorAll('.mp-zone').forEach(z => { S.lay[z.dataset.zone] = ids(z); }); }
      return save();
    }
    const ids = [...el.parentNode.querySelectorAll(`:scope > [data-list="${list}"]`)].map(x => x.dataset.item);
    const sort = (arr, key) => { const pick = ids.map(i => arr.find(x => x.id === i)).filter(Boolean); let n = 0; return arr.map(x => ids.includes(x.id) ? pick[n++] : x); };
    if (list === 'once') savePlans(sort(plans()));
    else if (list === 'shop' || list === 'goals') S[list] = sort(S[list]);
    else S.routines = sort(S.routines);
    save();
  }
  function drop() {
    cancelHold(); from = null; if (!drag) return;
    const el = drag.el; drag = null; el.classList.remove('drag'); el.style.transform = '';
    saveOrder(el);
    if (undo.length && undo[undo.length - 1][0] === JSON.stringify(S) && undo[undo.length - 1][1] === localStorage.getItem('donsem:plans')) undo.pop(); // 안 옮겼으면 되돌릴 것 없음
    draw();
    eat = true; setTimeout(() => { eat = false; }, 350); // 손을 뗄 때 눌림으로 치지 않게
  }
  root.addEventListener('touchstart', e => { if (e.touches.length === 1) press(e.target, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  root.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  root.addEventListener('touchend', e => { if (drag && e.cancelable) e.preventDefault(); drop(); });
  root.addEventListener('touchcancel', drop);
  root.addEventListener('mousedown', e => { if (e.button === 0 && !matchMedia('(pointer: coarse)').matches) press(e.target, e.clientX, e.clientY); });
  window.addEventListener('mousemove', e => { if (from || drag) move(e.clientX, e.clientY, e); });
  window.addEventListener('mouseup', drop);
  root.addEventListener('contextmenu', e => { if (e.target.closest('[data-box]') && !e.target.closest('input, textarea, video, [contenteditable]')) e.preventDefault(); });
  root.addEventListener('dragstart', e => e.preventDefault());
  root.addEventListener('click', e => { if (eat) { eat = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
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
    save(); draw(); focusForm(); // 이어서 더 적을 수 있게
  });
  root.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.bf) B.input(t);
    else if (t.hasAttribute('data-pt')) { if (S.blocks[cur]) { S.blocks[cur].t = t.value; save(); } }
    else if (t.classList.contains('mp-ed-in')) { const v = t.value.trim(), x = ed && target(ed); if (v && x) x.set(v); } // 지우고 비워 두면 전 글이 남아요
    else if (t.classList.contains('mp-ed-date')) { const x = ed && target(ed); if (t.value && x) x.setDate(t.value); }
    else if (t.dataset.f) { S[t.dataset.f] = t.value; save(); }
    else if (t.dataset.wk) { S.reviews[t.dataset.wk] = t.value; save(); }
    else if (t.name === 'amt') { const n = t.value.replace(/[^0-9]/g, ''); t.value = n ? (+n).toLocaleString('ko-KR') : ''; }
  });
  root.addEventListener('change', e => { if (e.target.dataset.bf) B.changed(e.target); });
  root.addEventListener('keydown', e => { if (e.target.dataset.bf) return B.key(e); });
  root.addEventListener('keydown', e => { if (ed && e.target.closest('.mp-ed') && (e.key === 'Escape' || (e.key === 'Enter' && !e.isComposing && e.target.tagName === 'INPUT'))) { e.preventDefault(); closeEd(); } });
  root.addEventListener('mousedown', e => { if (e.target.closest('.mp-emo button, .mp-sw button')) e.preventDefault(); }); // 그림·색을 골라도 자판이 안 닫히게
  window.addEventListener('hashchange', () => { cur = fromHash(); ed = ''; adding = ''; editing = false; undo = []; B.close(); B.hideBar(); draw(); window.scrollTo(0, 0); });
  window.addEventListener('storage', () => { S = Object.assign(blank(), read('donsem:mypage', {})); draw(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !ed && !drag && !root.contains(document.activeElement)) draw(); });
  draw();
})();
