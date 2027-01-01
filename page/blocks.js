// 「내 페이지」에 직접 더하는 칸 (노션의 블록처럼): 글·제목·할 일·목록·토글·콜아웃·인용·구분선·표·사진·링크
// 저장: S.blocks[id] = { type, ... } — page.js 가 불러 써요
window.mpBlocks = ({ getS, save, draw, esc, uid, toast, root, COLORS, CNAME, openPick, place, cur, go, restore, snap }) => {
  const TYPES = [['text', '📝', '글'], ['h', '🔠', '제목'], ['todo', '✅', '할 일'], ['bul', '•', '글머리 목록'], ['num', '1.', '번호 목록'], ['toggle', '▶️', '토글'], ['callout', '💡', '콜아웃'], ['quote', '❝', '인용'], ['divider', '➖', '구분선'], ['table', '🔲', '표'], ['img', '🖼️', '사진'], ['link', '🔗', '링크'], ['page', '📄', '하위 페이지'], ['video', '🎬', '영상'], ['file', '📎', '파일']];
  const TEXTY = ['text', 'h', 'callout', 'quote', 'toggle'], LISTY = ['todo', 'bul', 'num'];
  const all = () => (getS().blocks = getS().blocks || {});
  const get = id => all()[id];
  const make = type => LISTY.includes(type) ? { type, items: [{ t: '' }] } : type === 'table' ? { type, rows: [['', ''], ['', '']] } : type === 'callout' ? { type, e: '💡', t: '', c: 'gy' } : type === 'page' ? { type, e: '📄', t: '', kids: [] } : { type, t: '' };
  // 굵게·형광펜: 글칸에는 <b> <mark> <br> 만 남겨요
  const HL = ['yl', 'gr', 'pk'];
  const parse = h => new DOMParser().parseFromString(String(h || ''), 'text/html').body;
  const clean = node => [...node.childNodes].reduce((out, n) => {
    if (n.nodeType === 3) return out + esc(n.nodeValue).replace(/\n/g, '<br>');
    if (n.nodeType !== 1) return out;
    if (n.tagName === 'BR') return out + '<br>';
    const in_ = clean(n);
    if (/^(DIV|P|LI)$/.test(n.tagName)) return out + (out && !out.endsWith('<br>') ? '<br>' : '') + in_;
    if (!in_) return out;
    if (n.tagName === 'MARK') return out + `<mark class="${HL.find(c => n.classList.contains(c)) || 'yl'}">${in_}</mark>`;
    if (/^(B|STRONG)$/.test(n.tagName) || /bold|[6-9]00/.test(n.style.fontWeight)) return out + `<b>${in_}</b>`;
    return out + in_;
  }, '');
  const plain = h => parse(String(h || '').replace(/<br>/g, '\n')).textContent;
  const toH = (h, t) => h != null ? clean(parse(h)) : esc(t || '').replace(/\n/g, '<br>');
  const rich = (f, h, t, ph, cls, extra) => `<div class="mp-rt ${cls || ''}" contenteditable="true" role="textbox" data-bf="${f}" data-ph="${ph}" aria-label="${ph}"${extra || ''}>${toH(h, t)}</div>`;
  const area = (f, b, ph, cls) => f === 'body' ? rich(f, b.bh, b.body, ph, cls) : rich(f, b.h, b.t, ph, cls);

  // 영상·파일은 용량이 커서 IndexedDB 에 따로 둬요
  let dbp = null; const urls = {};
  const db = () => dbp || (dbp = new Promise((ok, no) => { const q = indexedDB.open('donsem-mp', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onsuccess = () => ok(q.result); q.onerror = () => { dbp = null; no(q.error); }; }));
  const tx = (mode, fn) => db().then(d => new Promise((ok, no) => { const t = d.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }));
  const size = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  const hydrate = () => root.querySelectorAll('[data-fid]').forEach(el => {
    const id = el.dataset.fid, set = u => { if (el.tagName === 'VIDEO') el.src = u + '#t=0.1'; else el.href = u; };
    if (urls[id]) return set(urls[id]);
    tx('readonly', o => o.get(id)).then(blob => { if (blob) return set(urls[id] = urls[id] || URL.createObjectURL(blob)); const p = document.createElement('p'); p.className = 'mp-empty'; p.textContent = '이 기기에서 파일을 찾을 수 없어요'; el.replaceWith(p); }).catch(() => {});
  });
  const gc = () => { const used = new Set(Object.values(all()).map(x => x.fid).filter(Boolean)); tx('readonly', o => o.getAllKeys()).then(keys => keys.filter(k => !used.has(k)).forEach(k => { tx('readwrite', o => o.delete(k)); if (urls[k]) { URL.revokeObjectURL(urls[k]); delete urls[k]; } })).catch(() => {}); };
  function keep(b, file) {
    if (b.type === 'video' && !/^video\//.test(file.type)) return toast('영상 파일을 골라 주세요');
    if (file.size > 100 * 1048576) return toast('100MB까지 넣을 수 있어요');
    const fid = 'f' + uid(), blob = b.type === 'video' ? file : new Blob([file], { type: 'application/octet-stream' }); // 받은 파일이 사이트 안에서 열리지 않게
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    toast('저장하는 중이에요');
    tx('readwrite', o => o.put(blob, fid)).then(() => { Object.assign(b, { fid, name: file.name, size: file.size }); save(); draw(); }).catch(() => toast('저장 공간이 모자라 넣지 못했어요'));
  }
  const line = (f, v, ph, cls, extra) => `<input data-bf="${f}" value="${esc(v || '')}" maxlength="200" class="${cls || ''}" placeholder="${ph}" aria-label="${ph}" autocomplete="off"${extra || ''}>`;
  const href = u => { const x = String(u || '').trim(); return !x ? '' : /^https?:\/\//i.test(x) ? x : 'https://' + x.replace(/^[a-z]+:/i, ''); };
  const body = b => {
    if (b.type === 'text') return area('t', b, '여기에 적어요');
    if (b.type === 'h') return area('t', b, '제목', 'big');
    if (b.type === 'quote') return `<div class="mp-qt">${area('t', b, '마음에 든 문장')}</div>`;
    if (b.type === 'callout') return `<div class="mp-co"><button type="button" class="mp-e" data-a="b-emo" aria-label="이모티콘 바꾸기">${b.e || '💡'}</button>${area('t', b, '눈에 띄게 적어 둘 말')}</div>`;
    if (b.type === 'page') return `<div class="mp-pg"><button type="button" class="mp-e" data-a="b-emo" aria-label="이모티콘 바꾸기">${b.e || '📄'}</button><button type="button" class="mp-pgo" data-a="b-go"><b>${esc(b.t || '제목 없는 페이지')}</b><span>›</span></button></div>`;
    if (b.type === 'video') return b.fid ? `<video class="mp-vd" data-fid="${esc(b.fid)}" controls playsinline preload="metadata"></video><small class="mp-fn">${esc(b.name)} · ${size(b.size)}</small>` : '<label class="mp-file">🎬 영상 고르기<input type="file" accept="video/*" data-bf="file" hidden></label>';
    if (b.type === 'file') return b.fid ? `<div class="mp-fl"><div><b>📎 ${esc(b.name)}</b><small>${size(b.size)}</small></div><a data-fid="${esc(b.fid)}" download="${esc(b.name)}">저장</a></div>` : '<label class="mp-file">📎 파일 고르기<input type="file" data-bf="file" hidden></label>';
    if (b.type === 'divider') return '<hr>';
    if (b.type === 'toggle') return `<div class="mp-tg"><button type="button" data-a="b-open" aria-expanded="${!!b.open}" aria-label="펼치기">${b.open ? '▼' : '▶'}</button>${line('t', b.t, '토글 제목')}</div>${b.open ? area('body', b, '숨겨 둘 내용', 'in') : ''}`;
    if (LISTY.includes(b.type)) return b.items.map((x, i) => `<div class="mp-li${x.on ? ' on' : ''}">${b.type === 'todo' ? `<button type="button" class="mp-lk" data-a="b-check" data-i="${i}" role="checkbox" aria-checked="${!!x.on}" aria-label="${esc(x.t || '할 일')}"><i>${x.on ? '✓' : ''}</i></button>` : `<span>${b.type === 'num' ? i + 1 + '.' : '•'}</span>`}${rich('li', x.h, x.t, b.type === 'todo' ? '할 일' : '목록', '', ` data-i="${i}" enterkeyhint="enter"`)}</div>`).join('');
    if (b.type === 'table') return `<div class="mp-tb"><table>${b.rows.map((r, i) => `<tr>${r.map((v, j) => `<td>${line('cell', v, '', '', ` data-r="${i}" data-c="${j}"`)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    if (b.type === 'img') return b.src ? `<img class="mp-img" src="${esc(b.src)}" alt="내가 넣은 사진">` : '<label class="mp-file">🖼️ 사진 고르기<input type="file" accept="image/*" data-bf="file" hidden></label>';
    if (b.type === 'link') return `<div class="mp-lnk">${line('t', b.t, '이름')}${line('url', b.url, '주소 붙여넣기', '', ' inputmode="url" autocapitalize="off"')}${b.url ? `<a href="${esc(href(b.url))}" target="_blank" rel="noopener noreferrer">열기 ↗</a>` : ''}</div>`;
    return '';
  };
  const html = id => { const b = get(id); return b ? `<div class="mp-ub t-${b.type}${b.c ? ' tint k-' + b.c : ''}">${body(b)}</div>` : ''; };
  const fit = hydrate;
  const focus = (id, sel) => { const box = root.querySelector(`[data-box="${id}"]`), e = box && box.querySelector(sel || '.mp-rt, input:not([type=file])'); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' }); } };
  const remove = id => { const b = get(id); if (!b) return; (b.kids || []).forEach(remove); delete all()[id]; };
  const copy = id => { const n = 'u' + uid(), b = JSON.parse(JSON.stringify(get(id))); if (b.kids) b.kids = b.kids.filter(get).map(copy); all()[n] = b; return n; };

  let sheet = null;
  const close = () => { if (sheet) { sheet.remove(); sheet = null; document.documentElement.classList.remove('mp-lock'); } };
  function open(inner, onClick) {
    close();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // 자판이 창을 가리지 않게
    sheet = document.createElement('div'); sheet.className = 'mp-pk'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
    sheet.innerHTML = `<div class="mp-pkp mp-menu">${inner}</div>`;
    sheet.addEventListener('click', e => { if (e.target === sheet) return close(); const b = e.target.closest('[data-p]'); if (b) onClick(b.dataset.p, b.dataset.v); });
    document.body.append(sheet); document.documentElement.classList.add('mp-lock');
  }
  const head = t => `<div class="mp-pkh"><span></span><b>${t}</b><button type="button" data-p="close">닫기</button></div>`;
  function add() {
    open(head('칸 추가') + `<div class="mp-types">${TYPES.map(([k, i, n]) => `<button type="button" data-p="add" data-v="${k}"><i>${i}</i>${n}</button>`).join('')}</div>` + (restore.list().length ? `<p class="mp-cap">지운 칸 다시 넣기</p><div class="mp-acts">${restore.list().map(([k, n]) => `<button type="button" data-p="back" data-v="${k}">↩ ${esc(n)}</button>`).join('')}</div>` : ''), (p, type) => {
      close(); if (p === 'back') return restore.add(type); if (p !== 'add') return;
      const id = 'u' + uid(); all()[id] = make(type); place(id); save(); if (type === 'page') return go(id); draw(); focus(id);
    });
  }
  function menu(id) {
    const b = get(id); if (!b) return;
    const group = TEXTY.includes(b.type) ? TEXTY : LISTY.includes(b.type) ? LISTY : null;
    open(head('칸 설정') + (['divider', 'img', 'video'].includes(b.type) ? '' : `<div class="mp-sw"><button type="button" data-p="color" data-v="" class="none${b.c ? '' : ' on'}" aria-label="색 없음">✕</button>${COLORS.map((c, i) => `<button type="button" data-p="color" data-v="${c}" class="k-${c}${b.c === c ? ' on' : ''}" aria-label="${CNAME[i]}"></button>`).join('')}</div>`) +
      (group ? `<p class="mp-cap">다른 모양으로 바꾸기</p><div class="mp-types">${TYPES.filter(x => group.includes(x[0]) && x[0] !== b.type).map(([k, i, n]) => `<button type="button" data-p="turn" data-v="${k}"><i>${i}</i>${n}</button>`).join('')}</div>` : '') +
      `<div class="mp-acts"><button type="button" data-p="dup">⧉ 복제</button>${b.type === 'table' ? '<button type="button" data-p="addrow">＋ 줄 넣기</button><button type="button" data-p="addcol">＋ 칸 넣기</button><button type="button" data-p="delrow">마지막 줄 빼기</button><button type="button" data-p="delcol">마지막 칸 빼기</button>' : ''}<button type="button" data-p="del" class="red">🗑 지우기</button></div>`, (p, v) => {
      if (p !== 'close') snap();
      if (p === 'color') { b.c = v; }
      else if (p === 'addrow') b.rows.push(b.rows[0].map(() => ''));
      else if (p === 'addcol') { if (b.rows[0].length < 6) b.rows.forEach(r => r.push('')); }
      else if (p === 'turn') {
        if (TEXTY.includes(v)) {
          const all_ = [toH(b.h, b.t), b.type === 'toggle' ? toH(b.bh, b.body) : ''].filter(Boolean).join('<br>'), lines = all_.split('<br>'), head_ = lines[0], rest = lines.slice(1).join('<br>');
          const h = v === 'toggle' ? head_ : all_;
          Object.assign(b, { type: v, h, t: plain(h), bh: v === 'toggle' ? rest : '', body: v === 'toggle' ? plain(rest) : '', e: b.e || '💡', open: v === 'toggle' });
        } else b.type = v;
      }
      else if (p === 'dup') { place(copy(id), id); }
      else if (p === 'del') {
        const x = sheet.querySelector('.red');
        if (b.kids && b.kids.length && !x.dataset.sure) { x.dataset.sure = 1; x.textContent = '🗑 안의 칸까지 모두 지우기'; return; }
        remove(id);
      }
      else if (p === 'delrow') { if (b.rows.length > 1) b.rows.pop(); }
      else if (p === 'delcol') { if (b.rows[0].length > 1) b.rows.forEach(r => r.pop()); }
      close(); if (p !== 'close') { if (!save()) { if (p === 'dup') toast('저장 공간이 모자라요'); } draw(); }
    });
  }
  function shrink(file, done) {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); done(c.toDataURL('image/jpeg', .72)); };
    img.onerror = () => { URL.revokeObjectURL(url); toast('이 사진은 열 수 없어요'); };
    img.src = url;
  }
  const idOf = el => el.closest('[data-box]').dataset.box;
  const addLine = (id, at) => { const b = get(id); b.items.splice(at, 0, { t: '' }); save(); draw(); const e = root.querySelector(`[data-box="${id}"] .mp-rt[data-i="${at}"]`); if (e) e.focus(); };

  // 글칸을 고르면 아래에 굵게·형광펜 줄이 떠요
  let bar = null, at = null;
  const vv = window.visualViewport;
  const setBar = () => { if (bar) bar.style.top = ((vv ? vv.offsetTop + vv.height : innerHeight) - bar.offsetHeight - (matchMedia('(pointer: coarse)').matches ? 64 : 8)) + 'px'; }; // 휴대폰은 자판 위 도구 줄만큼 더 올려요
  const hideBar = () => { if (bar) { bar.remove(); bar = null; at = null; } };
  const unwrap = m => { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); m.remove(); };
  function format(kind) {
    const sel = getSelection(); if (!at || !sel.rangeCount || !at.contains(sel.anchorNode)) return;
    if (kind === 'b') document.execCommand('bold');
    else {
      const range = sel.getRangeAt(0), top = range.commonAncestorContainer, el = top.nodeType === 1 ? top : top.parentNode, inside = el.closest('mark');
      const marks = [...at.querySelectorAll('mark')].filter(m => range.intersectsNode(m));
      if (kind === 'x') { document.execCommand('removeFormat'); marks.forEach(unwrap); }
      else if (inside && at.contains(inside)) { if (inside.className === kind) unwrap(inside); else inside.className = kind; }
      else if (range.collapsed) return toast('칠할 글자를 먼저 골라 주세요');
      else {
        const m = document.createElement('mark'); m.className = kind; m.append(range.extractContents()); m.querySelectorAll('mark').forEach(unwrap); range.insertNode(m);
        at.querySelectorAll('mark:empty').forEach(x => x.remove()); sel.removeAllRanges(); const r2 = document.createRange(); r2.selectNodeContents(m); sel.addRange(r2);
      }
    }
    at.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function showBar(el) {
    at = el; if (bar) return setBar();
    bar = document.createElement('div'); bar.className = 'mp-bar2'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', '글자 꾸미기');
    bar.innerHTML = '<button type="button" data-f="b" aria-label="굵게"><b>B</b> 굵게</button><button type="button" data-f="yl" class="hl yl" aria-label="노랑 형광펜">형광</button><button type="button" data-f="gr" class="hl gr" aria-label="초록 형광펜">형광</button><button type="button" data-f="pk" class="hl pk" aria-label="분홍 형광펜">형광</button><button type="button" data-f="x">지우개</button>';
    bar.addEventListener('mousedown', e => e.preventDefault()); bar.addEventListener('pointerdown', e => e.preventDefault()); // 고른 글자가 풀리지 않게
    bar.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) format(b.dataset.f); });
    document.body.append(bar); setBar();
  }
  root.addEventListener('focusin', e => { if (e.target.classList.contains('mp-rt')) showBar(e.target); });
  root.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !a.classList.contains('mp-rt')) hideBar(); }, 150));
  root.addEventListener('paste', e => { if (!e.target.closest('.mp-rt')) return; e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  root.addEventListener('drop', e => { if (e.target.closest && e.target.closest('.mp-rt')) e.preventDefault(); });
  if (vv) { vv.addEventListener('resize', setBar); vv.addEventListener('scroll', setBar); }
  return {
    has: id => !!get(id), get, html, fit, add, close, hideBar, remove, gc,
    ids: () => { const kids = new Set(Object.values(all()).flatMap(x => x.kids || [])); return Object.keys(all()).filter(x => !kids.has(x)); },
    click(el) {
      const a = el.dataset.a;
      if (a === 'b-add') return add();
      const id = idOf(el), b = get(id);
      if (a === 'b-menu') return menu(id);
      if (a === 'b-line') return addLine(id, b.items.length);
      if (a === 'b-emo') return openPick('be:' + id);
      if (a === 'b-go') return go(id);
      if (a === 'b-open') b.open = !b.open;
      else if (a === 'b-check') b.items[+el.dataset.i].on = !b.items[+el.dataset.i].on;
      else if (a === 'b-row') b.rows.push(b.rows[0].map(() => ''));
      else if (a === 'b-col') { if (b.rows[0].length >= 6) return toast('칸은 6개까지예요'); b.rows.forEach(r => r.push('')); }
      save(); draw();
    },
    input(t) {
      const b = get(idOf(t)), f = t.dataset.bf; if (!b) return;
      if (f === 'file') {
        const file = t.files && t.files[0]; if (!file) return;
        if (b.type !== 'img') return keep(b, file);
        return shrink(file, src => {
          const used = Object.values(all()).reduce((a, x) => a + (x.src ? x.src.length : 0), 0);
          if (used + src.length > 1.5e6) return toast('사진을 더 넣을 자리가 없어요. 다른 사진 칸을 지워 주세요'); // 가계부 저장 자리를 남겨 둬요
          b.src = src; if (!save()) { delete b.src; return; } draw();
        });
      }
      if (t.classList.contains('mp-rt')) {
        let h = clean(t).replace(/<br>$/, ''); const v = plain(h);
        if (!v && t.innerHTML) t.innerHTML = ''; // 비면 안내 글이 다시 보이게
        if (!v) h = '';
        if (f === 'li') Object.assign(b.items[+t.dataset.i], { t: v, h }); else if (f === 'body') { b.body = v; b.bh = h; } else { b.t = v; b.h = h; }
      }
      else if (f === 'cell') b.rows[+t.dataset.r][+t.dataset.c] = t.value;
      else b[f] = t.value;
      save();
    },
    changed(t) { if (t.dataset.bf === 'url') draw(); },
    // 목록에서 엔터 = 다음 줄, 빈 줄에서 지우기 = 줄 없애기
    key(e) {
      const t = e.target, f = t.dataset.bf;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b' && t.classList.contains('mp-rt')) { e.preventDefault(); at = t; return format('b'); }
      if (f !== 'li') { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && t.classList.contains('mp-rt')) { e.preventDefault(); document.execCommand('insertLineBreak'); } return; }
      const id = idOf(t), b = get(id), i = +t.dataset.i;
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); addLine(id, i + 1); }
      else if (e.key === 'Enter') e.preventDefault();
      else if (e.key === 'Backspace' && !t.textContent && b.items.length > 1) { e.preventDefault(); b.items.splice(i, 1); save(); draw(); const p = root.querySelector(`[data-box="${id}"] .mp-rt[data-i="${Math.max(0, i - 1)}"]`); if (p) { p.focus(); const sel = getSelection(); sel.selectAllChildren(p); sel.collapseToEnd(); } }
    },
  };
};
