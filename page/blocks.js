// 「내 페이지」에 직접 더하는 칸 (노션의 블록처럼): 글·제목·할 일·목록·토글·콜아웃·인용·구분선·표·사진·링크
// 저장: S.blocks[id] = { type, ... } — page.js 가 불러 써요
window.mpBlocks = ({ getS, save, draw, esc, uid, toast, root, COLORS, CNAME, openPick, place }) => {
  const TYPES = [['text', '📝', '글'], ['h', '🔠', '제목'], ['todo', '✅', '할 일'], ['bul', '•', '글머리 목록'], ['num', '1.', '번호 목록'], ['toggle', '▶️', '토글'], ['callout', '💡', '콜아웃'], ['quote', '❝', '인용'], ['divider', '➖', '구분선'], ['table', '🔲', '표'], ['img', '🖼️', '사진'], ['link', '🔗', '링크']];
  const TEXTY = ['text', 'h', 'callout', 'quote', 'toggle'], LISTY = ['todo', 'bul', 'num'];
  const all = () => (getS().blocks = getS().blocks || {});
  const get = id => all()[id];
  const make = type => LISTY.includes(type) ? { type, items: [{ t: '' }] } : type === 'table' ? { type, rows: [['', ''], ['', '']] } : type === 'callout' ? { type, e: '💡', t: '', c: 'gy' } : { type, t: '' };
  const area = (f, v, ph, cls) => `<textarea data-bf="${f}" rows="1" maxlength="4000" class="${cls || ''}" placeholder="${ph}" aria-label="${ph}">${esc(v || '')}</textarea>`;
  const line = (f, v, ph, cls, extra) => `<input data-bf="${f}" value="${esc(v || '')}" maxlength="200" class="${cls || ''}" placeholder="${ph}" aria-label="${ph}" autocomplete="off"${extra || ''}>`;
  const href = u => { const x = String(u || '').trim(); return !x ? '' : /^https?:\/\//i.test(x) ? x : 'https://' + x.replace(/^[a-z]+:/i, ''); };
  const body = b => {
    if (b.type === 'text') return area('t', b.t, '여기에 적어요');
    if (b.type === 'h') return area('t', b.t, '제목', 'big');
    if (b.type === 'quote') return `<div class="mp-qt">${area('t', b.t, '마음에 든 문장')}</div>`;
    if (b.type === 'callout') return `<div class="mp-co"><button type="button" class="mp-e" data-a="b-emo" aria-label="이모티콘 바꾸기">${b.e || '💡'}</button>${area('t', b.t, '눈에 띄게 적어 둘 말')}</div>`;
    if (b.type === 'divider') return '<hr>';
    if (b.type === 'toggle') return `<div class="mp-tg"><button type="button" data-a="b-open" aria-expanded="${!!b.open}" aria-label="펼치기">${b.open ? '▼' : '▶'}</button>${line('t', b.t, '토글 제목')}</div>${b.open ? area('body', b.body, '숨겨 둘 내용', 'in') : ''}`;
    if (LISTY.includes(b.type)) return b.items.map((x, i) => `<div class="mp-li${x.on ? ' on' : ''}">${b.type === 'todo' ? `<button type="button" class="mp-lk" data-a="b-check" data-i="${i}" role="checkbox" aria-checked="${!!x.on}" aria-label="${esc(x.t || '할 일')}"><i>${x.on ? '✓' : ''}</i></button>` : `<span>${b.type === 'num' ? i + 1 + '.' : '•'}</span>`}${line('li', x.t, b.type === 'todo' ? '할 일' : '목록', '', ` data-i="${i}" enterkeyhint="enter"`)}</div>`).join('') + '<button type="button" class="mp-add" data-a="b-line">＋ 줄 추가</button>';
    if (b.type === 'table') return `<div class="mp-tb"><table>${b.rows.map((r, i) => `<tr>${r.map((v, j) => `<td>${line('cell', v, '', '', ` data-r="${i}" data-c="${j}"`)}</td>`).join('')}</tr>`).join('')}</table></div><div class="mp-tools"><button type="button" class="mp-add" data-a="b-row">＋ 줄</button><button type="button" class="mp-add" data-a="b-col">＋ 칸</button></div>`;
    if (b.type === 'img') return b.src ? `<img class="mp-img" src="${esc(b.src)}" alt="내가 넣은 사진">` : '<label class="mp-file">🖼️ 사진 고르기<input type="file" accept="image/*" data-bf="file" hidden></label>';
    if (b.type === 'link') return `<div class="mp-lnk">${line('t', b.t, '이름')}${line('url', b.url, '주소 붙여넣기', '', ' inputmode="url" autocapitalize="off"')}${b.url ? `<a href="${esc(href(b.url))}" target="_blank" rel="noopener noreferrer">열기 ↗</a>` : ''}</div>`;
    return '';
  };
  const html = id => { const b = get(id); return b ? `<div class="mp-ub t-${b.type}${b.c ? ' tint k-' + b.c : ''}"><button type="button" class="mp-h" data-a="b-menu" aria-label="칸 옮기기·메뉴">⋮⋮</button>${body(b)}</div>` : ''; };
  const fit = () => root.querySelectorAll('.mp-ub textarea').forEach(t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
  const focus = (id, sel) => { const e = root.querySelector(`[data-box="${id}"] ${sel || 'textarea, [data-box="' + id + '"] input:not([type=file])'}`); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' }); } };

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
    open(head('칸 추가') + `<div class="mp-types">${TYPES.map(([k, i, n]) => `<button type="button" data-p="add" data-v="${k}"><i>${i}</i>${n}</button>`).join('')}</div>`, (p, type) => {
      close(); if (p !== 'add') return;
      const id = 'u' + uid(); all()[id] = make(type); place(id); save(); draw(); focus(id);
    });
  }
  function menu(id) {
    const b = get(id); if (!b) return;
    const group = TEXTY.includes(b.type) ? TEXTY : LISTY.includes(b.type) ? LISTY : null;
    open(head('칸 설정') + (b.type === 'divider' || b.type === 'img' ? '' : `<div class="mp-sw"><button type="button" data-p="color" data-v="" class="none${b.c ? '' : ' on'}" aria-label="색 없음">✕</button>${COLORS.map((c, i) => `<button type="button" data-p="color" data-v="${c}" class="k-${c}${b.c === c ? ' on' : ''}" aria-label="${CNAME[i]}"></button>`).join('')}</div>`) +
      (group ? `<p class="mp-cap">다른 모양으로 바꾸기</p><div class="mp-types">${TYPES.filter(x => group.includes(x[0]) && x[0] !== b.type).map(([k, i, n]) => `<button type="button" data-p="turn" data-v="${k}"><i>${i}</i>${n}</button>`).join('')}</div>` : '') +
      `<div class="mp-acts"><button type="button" data-p="dup">⧉ 복제</button>${b.type === 'table' ? '<button type="button" data-p="delrow">마지막 줄 빼기</button><button type="button" data-p="delcol">마지막 칸 빼기</button>' : ''}<button type="button" data-p="del" class="red">🗑 지우기</button></div>`, (p, v) => {
      if (p === 'color') { b.c = v; }
      else if (p === 'turn') { if (TEXTY.includes(v)) { const t = [b.t, b.body].filter(Boolean).join('\n'); Object.assign(b, { type: v, t: v === 'toggle' ? t.split('\n')[0] : t, body: v === 'toggle' ? t.split('\n').slice(1).join('\n') : '', e: b.e || '💡', open: v === 'toggle' }); } else b.type = v; }
      else if (p === 'dup') { const n = 'u' + uid(); all()[n] = JSON.parse(JSON.stringify(b)); place(n, id); }
      else if (p === 'del') { delete all()[id]; }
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
  const addLine = (id, at) => { const b = get(id); b.items.splice(at, 0, { t: '' }); save(); draw(); const e = root.querySelector(`[data-box="${id}"] input[data-i="${at}"]`); if (e) e.focus(); };
  return {
    has: id => !!get(id), ids: () => Object.keys(all()), html, fit, add, close,
    click(el) {
      const a = el.dataset.a;
      if (a === 'b-add') return add();
      const id = idOf(el), b = get(id);
      if (a === 'b-menu') return menu(id);
      if (a === 'b-line') return addLine(id, b.items.length);
      if (a === 'b-emo') return openPick('be:' + id);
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
        return shrink(file, src => {
          const used = Object.values(all()).reduce((a, x) => a + (x.src ? x.src.length : 0), 0);
          if (used + src.length > 1.5e6) return toast('사진을 더 넣을 자리가 없어요. 다른 사진 칸을 지워 주세요'); // 가계부 저장 자리를 남겨 둬요
          b.src = src; if (!save()) { delete b.src; return; } draw();
        });
      }
      if (f === 'li') b.items[+t.dataset.i].t = t.value;
      else if (f === 'cell') b.rows[+t.dataset.r][+t.dataset.c] = t.value;
      else b[f] = t.value;
      save();
      if (t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
    },
    changed(t) { if (t.dataset.bf === 'url') draw(); },
    // 목록에서 엔터 = 다음 줄, 빈 줄에서 지우기 = 줄 없애기
    key(e) {
      const t = e.target; if (t.dataset.bf !== 'li') return;
      const id = idOf(t), b = get(id), i = +t.dataset.i;
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); addLine(id, i + 1); }
      else if (e.key === 'Backspace' && !t.value && b.items.length > 1) { e.preventDefault(); b.items.splice(i, 1); save(); draw(); const p = root.querySelector(`[data-box="${id}"] input[data-i="${Math.max(0, i - 1)}"]`); if (p) p.focus(); }
    },
  };
};
