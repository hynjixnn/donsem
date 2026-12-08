// 돈셈 가계부: 은행·카드 내역 파일(엑셀·CSV) 올리기. 파일은 이 기기 안에서만 읽어요. 서버로 보내지 않아요.
(() => {
  const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  const LAST = 'donsem:bf-last'; // 방금 올린 기록 (되돌리기용)
  const $ = id => document.getElementById(id);
  const api = () => window.donsemBudgetApi;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const pad = n => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  // ── 읽기 ──
  const num = s => { const t = String(s == null ? '' : s).replace(/[^\d.\-]/g, ''); const v = Math.round(parseFloat(t)); return isFinite(v) ? v : 0; };
  const okDate = (y, m, d) => { const dt = new Date(y, m - 1, d); return y >= 2000 && y <= 2100 && dt.getMonth() === m - 1 && dt.getDate() === d ? `${y}-${pad(m)}-${pad(d)}` : ''; };
  function parseDate(c) {
    if (c instanceof Date && !isNaN(c)) return okDate(c.getFullYear(), c.getMonth() + 1, c.getDate());
    const s = String(c == null ? '' : c).trim(); if (!s) return '';
    let m = s.match(/^(\d{4})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/); if (m) return okDate(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{4})(\d{2})(\d{2})/); if (m) return okDate(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{2})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})(?!\d)/); if (m) return okDate(2000 + +m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})\s*[.\/월]\s*(\d{1,2})(?!\d)/);
    if (m) { const now = new Date(); let y = now.getFullYear(); const v = okDate(y, +m[1], +m[2]); return v && v > todayISO() ? okDate(y - 1, +m[1], +m[2]) : v; }
    if (/^\d{5}(\.\d+)?$/.test(s)) { const n = parseFloat(s); if (n > 36000 && n < 73000) { const dt = new Date((Math.floor(n) - 25569) * 864e5); // 엑셀 날짜 숫자
      return okDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()); } }
    return '';
  }
  function parseCSV(text) {
    const first = text.split(/\r?\n/).slice(0, 30).join('\n');
    const cnt = ch => first.split(ch).length - 1;
    const delim = cnt('\t') > cnt(',') && cnt('\t') > cnt(';') ? '\t' : cnt(';') > cnt(',') ? ';' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (ch !== '\r') cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  const needXlsx = () => (window.XLSX ? Promise.resolve() : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = XLSX_URL; sc.onload = res; sc.onerror = () => rej(new Error('net')); document.head.append(sc); }));
  async function readRows(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const isZip = buf[0] === 0x50 && buf[1] === 0x4b, isOle = buf[0] === 0xd0 && buf[1] === 0xcf;
    let text = '';
    if (!isZip && !isOle) {
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder('euc-kr').decode(buf); }
      text = text.replace(/^﻿/, '');
      if (!/^\s*</.test(text)) return parseCSV(text);
    }
    await needXlsx();
    const wb = text ? window.XLSX.read(text, { type: 'string', raw: true }) : window.XLSX.read(buf, { type: 'array', codepage: 949 });
    let best = [];
    wb.SheetNames.forEach(n => { const r = window.XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }); if (r.length > best.length) best = r; });
    return best;
  }

  // ── 표에서 날짜·금액·내용 칸 찾기 ──
  const nz = s => String(s == null ? '' : s).replace(/\s+/g, '');
  const BAD_AMT = /잔액|수수료|할인|포인트|적립|혜택|원금|이자|해외|현지|환율|한도|누적|USD|부가세|봉사료/i;
  const MEMO_ORDER = [/가맹점/, /이용하신곳|이용처|사용처|상호/, /기재내용|거래내용|내통장표시|^내용$|내용/, /받는분|보낸분|의뢰인|수취인/, /적요/, /메모|비고/];
  function findCols(h) {
    const c = h.map(nz), find = (re, bad) => c.findIndex(x => x && re.test(x) && !(bad && bad.test(x)));
    let date = find(/이용일|거래일|승인일|매출일|사용일/, /결제일|결제예정|입금일|매입/);
    if (date < 0) date = find(/일시|일자|날짜|^date$/i, /결제일|결제예정|입금일|매입|만기/);
    const out = find(/출금|찾으신|지급액|내신금액/, /구분|유형|가능|일$|일자|계좌/), inn = find(/입금|맡기신|받으신/, /구분|유형|가능|일$|일자|계좌/);
    let amt = find(/이용금액|승인금액|사용금액|매출금액|거래금액|결제금액/, BAD_AMT);
    if (amt < 0) amt = find(/금액/, BAD_AMT);
    const kind = find(/^구분$|거래구분|입출금|입\/출|거래유형|거래종류/), state = find(/취소|상태|승인구분|매입구분/), bal = find(/잔액/);
    const memos = []; MEMO_ORDER.forEach(re => c.forEach((x, i) => { if (x && re.test(x) && !memos.includes(i) && i !== date) memos.push(i); }));
    return date >= 0 && (amt >= 0 || out >= 0 || inn >= 0) ? { date, out, inn, amt, kind, state, bal, memos } : null;
  }
  function parseRows(rows) {
    let col = null, hi = -1;
    for (let i = 0; i < Math.min(rows.length, 40) && !col; i++) { col = findCols(rows[i] || []); hi = i; }
    if (!col) return null;
    const isBank = col.bal >= 0 || col.out >= 0 || col.inn >= 0;
    const list = []; let canceled = 0;
    for (let i = hi + 1; i < rows.length && list.length < 3000; i++) {
      const r = rows[i] || []; const date = parseDate(r[col.date]); if (!date || date > todayISO()) continue;
      let memo = ''; for (const k of col.memos) { const v = String(r[k] == null ? '' : r[k]).replace(/\s+/g, ' ').trim(); if (v) { memo = v; break; } }
      let type = 'out', amt = 0, cancel = col.state >= 0 && /취소/.test(String(r[col.state] || ''));
      if (col.out >= 0 || col.inn >= 0) {
        const o = col.out >= 0 ? Math.abs(num(r[col.out])) : 0, n = col.inn >= 0 ? Math.abs(num(r[col.inn])) : 0;
        if (o > 0) amt = o; else if (n > 0) { amt = n; type = 'in'; }
      } else {
        const v = num(r[col.amt]), k = col.kind >= 0 ? nz(r[col.kind]) : '';
        amt = Math.abs(v);
        if (/입금|수입/.test(k)) type = 'in';
        else if (/출금|지출/.test(k)) type = 'out';
        else if (isBank) type = v < 0 ? 'out' : 'in';
        else if (v < 0) cancel = true;
      }
      if (!amt) continue;
      if (cancel) { // 취소 건은 빼고, 짝이 되는 원래 결제도 같이 빼요
        canceled++;
        for (let j = list.length - 1; j >= 0; j--) if (list[j].type === 'out' && list[j].amt === amt && list[j].memo === memo) { list.splice(j, 1); break; }
        continue;
      }
      list.push({ date, type, amt, memo: memo.slice(0, 40) });
    }
    return { list, canceled, isBank };
  }

  // ── 미리 보기 창: 찾은 건수와 큰 버튼 하나만 먼저 보여 주고, 하나씩 고치기는 접어 둬요 ──
  let el = null, items = [], payId = '', withIn = true, showList = false, skipNote = '';
  const sheet = () => { if (!el) { el = document.createElement('div'); el.className = 'pe bf'; el.hidden = true; document.body.append(el); el.addEventListener('click', onClick); el.addEventListener('change', onChange); } return el; };
  const show = html => { sheet().innerHTML = html; el.hidden = false; document.documentElement.classList.add('qa-open'); requestAnimationFrame(() => el.classList.add('show')); };
  const close = () => { if (!el) return; el.classList.remove('show'); document.documentElement.classList.remove('qa-open'); setTimeout(() => { el.hidden = true; }, 220); };
  const picked = () => items.filter(x => x.on && (withIn || x.type === 'out'));
  function drawSum() {
    const p = picked(), o = p.filter(x => x.type === 'out'), n = p.filter(x => x.type === 'in');
    $('bf-h').textContent = `${p.length}건을 넣을게요`;
    $('bf-sum').innerHTML = `지출 ${o.length}건 <b>${won(o.reduce((s, x) => s + x.amt, 0))}</b>${n.length ? ` · 수입 ${n.length}건 <b>${won(n.reduce((s, x) => s + x.amt, 0))}</b>` : ''}`;
    const by = {}; o.forEach(x => { by[x.cat] = (by[x.cat] || 0) + x.amt; });
    $('bf-cats').innerHTML = Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([c, v]) => `<span>${esc(c)} ${won(v)}</span>`).join('');
    $('bf-save').textContent = p.length ? `${p.length}건 가계부에 넣기` : '넣을 기록을 골라 주세요';
    $('bf-save').disabled = !p.length;
  }
  function drawList() {
    const cats = api().cats;
    $('bf-list').hidden = !showList;
    $('bf-more').innerHTML = showList ? '접기 <i>⌃</i>' : '하나씩 확인하고 고치기 <i>›</i>';
    if (!showList) { $('bf-list').innerHTML = ''; return; }
    $('bf-list').innerHTML = items.map((x, i) => (!withIn && x.type === 'in') ? '' : `<li class="${x.on ? '' : 'off'}">
      <label class="bf-ck"><input type="checkbox" data-i="${i}"${x.on ? ' checked' : ''} aria-label="이 기록 넣기"></label>
      <div class="bf-mid"><b>${esc(x.memo || (x.type === 'in' ? '입금' : '지출'))}</b>
        <span>${Number(x.date.slice(5, 7))}.${Number(x.date.slice(8))} · <select data-c="${i}" aria-label="분류">${cats[x.type].map(c => `<option${c === x.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>${x.tag ? ` <em>${x.tag}</em>` : ''}</span></div>
      <strong class="${x.type}">${x.type === 'in' ? '+' : '-'}${won(x.amt)}</strong></li>`).join('');
  }
  function open(res, name) {
    const a = api(), have = new Set(a.entries().map(e => `${e.date}|${e.type}|${e.amt}`));
    let dupN = 0, cardN = 0;
    items = res.list.map(x => {
      const dup = have.has(`${x.date}|${x.type}|${x.amt}`), card = !dup && res.isBank && x.type === 'out' && /카드대금|카드결제|결제대금|카드값|카드출금/.test(x.memo.replace(/\s/g, ''));
      if (dup) dupN++; if (card) cardN++;
      return { ...x, cat: (x.cat && a.cats[x.type].includes(x.cat)) ? x.cat : window.donsemGuessCat ? window.donsemGuessCat(x.memo, x.type) : '기타', on: !dup && !card, tag: dup ? '이미 있어요' : card ? '카드값 · 겹침 주의' : '' };
    }).sort((p, q) => q.date.localeCompare(p.date));
    payId = ''; withIn = true; showList = false;
    const pays = a.pays(), hasIn = items.some(x => x.type === 'in'), dates = items.map(x => x.date).sort();
    const skipped = [res.canceled ? `취소된 결제 ${res.canceled}건` : '', dupN ? `이미 적어 둔 ${dupN}건` : '', cardN ? `카드값 ${cardN}건` : ''].filter(Boolean);
    skipNote = skipped.length ? `${skipped.join(', ')}은 빼 뒀어요.` : '';
    show(`<div class="pe-dim" data-bfx></div><div class="pe-panel" role="dialog" aria-modal="true" aria-label="내역 파일 확인">
      <div class="pe-top"><button type="button" class="pe-ib" data-bfx aria-label="닫기">✕</button><b>내역 확인</b><span class="pe-ib" aria-hidden="true"></span></div>
      <div class="pe-body">
        <h3 class="bf-h" id="bf-h"></h3>
        <p class="bf-sum" id="bf-sum"></p>
        <p class="bf-file">${esc(name)} · ${dates[0].slice(5).replace('-', '.')}~${dates[dates.length - 1].slice(5).replace('-', '.')}</p>
        <div class="bf-cats" id="bf-cats"></div>
        ${skipNote ? `<p class="bf-note">✓ ${skipNote}</p>` : ''}
        ${pays.length ? `<div class="bf-opt"><span>어떤 카드·계좌 내역인가요? (안 골라도 돼요)</span><div class="chips" id="bf-pays">${pays.map(p => `<button type="button" data-bfpay="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div></div>` : ''}
        ${hasIn ? '<label class="bf-opt bf-in"><input type="checkbox" id="bf-within" checked> 수입(입금)도 같이 넣기</label>' : ''}
        <button type="button" class="bf-more" id="bf-more"></button>
        <ul class="bf-list" id="bf-list" hidden></ul>
      </div>
      <div class="bf-foot"><button type="button" class="btn fill wide" id="bf-save"></button><p>분류는 자동으로 붙였어요. 넣은 뒤에도 고치거나 되돌릴 수 있어요.</p></div></div>`);
    drawList(); drawSum();
  }
  // ── 캡처 사진 읽기: 카드·은행 앱 내역 화면을 캡처해서 고르면 AI가 읽어요 (사진은 저장하지 않아요) ──
  const AI = 'https://donsem-counter.hjjung330.workers.dev', CK = 'donsem:ai-ok';
  const agreed = () => { try { return localStorage.getItem(CK) === '1'; } catch (e) { return false; } };
  const passTok = () => { for (const k of ['donsem:pro-pass', 'donsem:semi-pass', 'donsem:redevplus-pass']) { try { const t = (JSON.parse(localStorage.getItem(k)) || {}).token; if (t) return t; } catch (e) { /* 괜찮아요 */ } } return ''; };
  const shrink = file => new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 1568 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.85).split(',')[1]); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; });
  const busy = t => show(`<div class="pe-dim"></div><div class="pe-panel bf-gp" role="dialog" aria-modal="true" aria-label="읽는 중"><div class="pe-body bf-busy"><img src="/img/semi-searching.png" width="72" height="72" alt=""><b id="bf-busy-t">${esc(t)}</b><span>한 장에 10초쯤 걸려요. 창을 닫지 말아 주세요.</span></div></div>`);
  const fail = (title, text, pro) => show(`<div class="pe-dim" data-bfx></div><div class="pe-panel bf-gp" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="pe-top"><button type="button" class="pe-ib" data-bfx aria-label="닫기">✕</button><b>내역 한 번에 넣기</b><span class="pe-ib" aria-hidden="true"></span></div>
      <div class="pe-body bf-fail"><b>${esc(title)}</b><p>${esc(text)}</p>${pro ? '<a class="btn line wide" href="/budget/#pro">이용권 보기</a>' : ''}<button type="button" class="btn fill wide" data-bfback>다른 방법으로 넣기</button></div></div>`);
  window.donsemBankShots = async files => {
    files = [...files].filter(f => /^image\//.test(f.type) || /\.(png|jpe?g|heic|webp)$/i.test(f.name)).slice(0, 5);
    if (!files.length) return;
    const got = []; let err = '', code = 0;
    for (let i = 0; i < files.length; i++) {
      busy(`셈이가 캡처를 읽고 있어요 (${i + 1}/${files.length})`);
      try {
        const img = await shrink(files[i]);
        const r = await fetch(AI + '/ai/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ img, type: 'image/jpeg', t: passTok() }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { err = j.message || '사진을 읽지 못했어요.'; code = r.status; if (r.status === 429 || r.status === 403 || r.status === 503) break; continue; }
        (j.items || []).forEach(x => got.push(x));
      } catch (e) { err = '사진을 읽지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'; }
    }
    const seen = new Set(), list = got.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') && x.amt > 0 && (x.type === 'in' || x.type === 'out')).filter(x => { const k = `${x.date}|${x.type}|${x.amt}|${x.shop}`; if (seen.has(k)) return false; seen.add(k); return true; }).map(x => ({ date: x.date, type: x.type, amt: Math.round(x.amt), memo: String(x.shop || '').slice(0, 40), cat: x.cat }));
    if (!list.length) { const lim = /무료|이용권/.test(err) || code === 429; return fail(lim ? '이번 달 무료 사진 읽기를 다 썼어요' : '거래를 찾지 못했어요', err || '금액과 날짜가 잘 보이게 내역 화면을 다시 캡처해 주세요.', lim); }
    open({ list, canceled: 0, isBank: true }, `캡처 ${files.length}장`);
    if (err && window.toast) window.toast(err);
  };

  // ── 결제 문자 붙여넣기: 기기 안에서만 읽어요 (무료·제한 없음) ──
  function parseSms(text) {
    const now = new Date(), y = now.getFullYear(), todayS = `${y}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim());
    const AMT = /(-?[\d,]{3,}|\d+)\s*원/, HEAD = /승인|취소|출금|입금|결제|사용/;
    const hasAmt = l => AMT.test(l.replace(/(누적|잔액|잔여|한도|가능)[^\n]*/g, ''));
    const groups = []; let cur = [];
    const push = () => { if (cur.length) groups.push(cur); cur = []; };
    lines.forEach(l => {
      if (!l) return push();
      if (/\[Web발신\]|\[국외발신\]|\[국제발신\]/.test(l)) push();
      else if (HEAD.test(l) && cur.some(hasAmt)) push();
      cur.push(l);
    });
    push();
    const out = []; let canceled = 0;
    groups.forEach(g => {
      const raw = g.join(' \n '), body = raw.replace(/(누적|잔액|잔여|한도|가능)[^\n]*/g, ' ');
      const m = body.match(AMT); if (!m) return;
      const amt = Math.abs(num(m[1])); if (!(amt > 0)) return;
      let date = todayS;
      const d = body.match(/(?:(\d{4})[./-])?(\d{1,2})[/.월-]\s?(\d{1,2})일?(?=\D|$)/);
      if (d) { let yy = d[1] ? +d[1] : y; const mm = +d[2], dd = +d[3]; let c = okDate(yy, mm, dd); if (c && !d[1] && c > todayS) c = okDate(yy - 1, mm, dd); if (c) date = c; }
      const memo = body.replace(/\[[^\]]*\]/g, ' ').replace(AMT, ' ').replace(/(?:\d{4}[./-])?\d{1,2}[/.월-]\s?\d{1,2}일?/, ' ').replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ')
        .replace(/[가-힣]\*+[가-힣]*님?|[가-힣]{2,4}님/g, ' ').replace(/\(?\d\*\d\*\)?|\(\d{3,4}\)|\d{4}(?=승인|취소)/g, ' ')
        .replace(/[가-힣A-Za-z]*(카드|뱅크|은행|페이)(?=\s|승인|취소|출금|입금|$|\()/g, ' ').replace(/해외|체크|신용|승인|취소|출금|입금|결제|사용|일시불|\d+개월|할부|거절/g, ' ')
        .replace(/[\n()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (/취소/.test(raw)) { canceled++; const i = out.findIndex(x => x.type === 'out' && x.amt === amt); if (i >= 0) out.splice(i, 1); return; }
      if (/거절/.test(raw)) return;
      out.push({ date, type: /입금/.test(raw) && !/출금|승인/.test(raw) ? 'in' : 'out', amt, memo });
    });
    return out.length ? { list: out, canceled, isBank: true } : null;
  }
  window.donsemSmsParse = parseSms; // 검사용
  function pasteSheet(note) {
    show(`<div class="pe-dim" data-bfx></div><div class="pe-panel bf-gp" role="dialog" aria-modal="true" aria-label="결제 문자 붙여넣기">
      <div class="pe-top"><button type="button" class="pe-ib" data-bfback aria-label="뒤로">‹</button><b>결제 문자 붙여넣기</b><button type="button" class="pe-ib" data-bfx aria-label="닫기">✕</button></div>
      <div class="pe-body">
        <p class="bf-lead">${note ? esc(note) : '카드 결제 문자나 알림을 복사해서 아래에 붙여 넣어 주세요. 여러 개를 한꺼번에 붙여도 돼요.'}</p>
        <textarea id="bf-sms" class="bf-ta" rows="6" placeholder="예) 신한카드 승인 12,500원 12/08 12:30 스타벅스"></textarea>
        <button type="button" class="btn fill wide" id="bf-sms-go">읽기</button>
        <p class="bf-safe">🔒 붙여 넣은 글은 이 기기 안에서만 읽어요. 서버로 보내지 않아요.</p>
      </div></div>`);
  }
  async function pasteNow() {
    let t = '';
    try { if (navigator.clipboard && navigator.clipboard.readText) t = await navigator.clipboard.readText(); } catch (e) { t = ''; }
    const res = t && parseSms(t);
    if (res) return open(res, '붙여 넣은 문자');
    pasteSheet(t ? '복사해 둔 글에서 결제 내용을 찾지 못했어요. 결제 문자를 복사해서 아래에 붙여 넣어 주세요.' : '');
  }
  // 안내 창: 휴대폰에서 바로 되는 두 가지를 먼저, 파일은 맨 아래 작게
  const IMG_ACC = 'image/*';
  function guide() {
    const ok = agreed();
    show(`<div class="pe-dim" data-bfx></div><div class="pe-panel bf-gp" role="dialog" aria-modal="true" aria-label="카드·은행 내역 한 번에 넣기">
      <div class="pe-top"><button type="button" class="pe-ib" data-bfx aria-label="닫기">✕</button><b>내역 한 번에 넣기</b><span class="pe-ib" aria-hidden="true"></span></div>
      <div class="pe-body">
        ${ok ? `<label class="bf-way main file-btn"><span class="bf-wi" aria-hidden="true">📸</span><span class="bf-wt"><b>캡처 사진으로 넣기 <em>추천</em></b><small>카드·은행·토스 앱의 내역 화면을 캡처해서 고르면 끝나요</small></span><i>›</i><input type="file" id="bf-shot" multiple accept="${IMG_ACC}"></label>`
          : `<button type="button" class="bf-way main" data-bfagree><span class="bf-wi" aria-hidden="true">📸</span><span class="bf-wt"><b>캡처 사진으로 넣기 <em>추천</em></b><small>카드·은행·토스 앱의 내역 화면을 캡처해서 고르면 끝나요</small></span><i>›</i></button>`}
        <button type="button" class="bf-way" data-bfpaste><span class="bf-wi" aria-hidden="true">💬</span><span class="bf-wt"><b>결제 문자 붙여넣기</b><small>카드 결제 문자를 복사한 뒤 누르면 바로 읽어요</small></span><i>›</i></button>
        <label class="bf-filelink file-btn">엑셀·CSV 파일이 있다면 여기로 <input type="file" id="bf-gfile" multiple accept=".xls,.xlsx,.csv,.txt,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"></label>
      </div></div>`);
  }
  function agreeSheet() {
    show(`<div class="pe-dim" data-bfx></div><div class="pe-panel bf-gp" role="dialog" aria-modal="true" aria-label="캡처 사진으로 넣기">
      <div class="pe-top"><button type="button" class="pe-ib" data-bfback aria-label="뒤로">‹</button><b>캡처 사진으로 넣기</b><button type="button" class="pe-ib" data-bfx aria-label="닫기">✕</button></div>
      <div class="pe-body">
        <p class="bf-lead">카드·은행·토스 앱에서 <b>내역 화면을 캡처</b>한 뒤, 그 사진만 고르면 셈이가 읽어서 가계부에 적어 드려요.</p>
        <p class="bf-small">사진은 내용을 읽는 데만 쓰고 돈셈은 저장하지 않아요. 읽기는 미국 Anthropic의 AI(Claude)가 하며 사진이 그 서버로 보내져요. <a href="/privacy/#ai">자세히</a></p>
        <label class="btn fill wide file-btn bf-pick">동의하고 사진 고르기<input type="file" id="bf-shot" data-agree multiple accept="${IMG_ACC}"></label>
      </div></div>`);
  }
  function onClick(e) {
    const t = e.target.closest('[data-bfx],[data-bfpay],[data-bfagree],[data-bfpaste],[data-bfback],#bf-sms-go,#bf-save,#bf-more'); if (!t) return;
    if (t.dataset.bfx !== undefined) return close();
    if (t.dataset.bfagree !== undefined) return agreeSheet();
    if (t.dataset.bfback !== undefined) return guide();
    if (t.dataset.bfpaste !== undefined) return pasteNow();
    if (t.id === 'bf-sms-go') { const res = parseSms($('bf-sms').value); if (res) return open(res, '붙여 넣은 문자'); if (window.toast) window.toast('결제 금액을 찾지 못했어요. 문자를 통째로 붙여 넣어 주세요.'); return; }
    if (t.id === 'bf-more') { showList = !showList; drawList(); return; }
    if (t.dataset.bfpay !== undefined) { const on = payId !== t.dataset.bfpay; payId = on ? t.dataset.bfpay : ''; el.querySelectorAll('[data-bfpay]').forEach(b => b.classList.toggle('on', on && b === t)); return; }
    const p = picked(); if (!p.length) return;
    const base = 'bf' + Date.now().toString(36);
    const list = p.map((x, i) => ({ id: base + i.toString(36), type: x.type, amt: x.amt, cat: x.cat, date: x.date, memo: x.memo, ...(payId && x.type === 'out' ? { pay: payId } : {}) }));
    api().add(list);
    try { localStorage.setItem(LAST, JSON.stringify({ ids: list.map(x => x.id), at: Date.now() })); } catch (err) { /* 괜찮아요 */ }
    close(); drawUndo();
    const top = $('budget'); if (top) window.scrollTo({ top: Math.max(0, top.getBoundingClientRect().top + window.scrollY - 120), behavior: 'smooth' });
    if (window.toast) window.toast(`${list.length}건을 가계부에 넣었어요.`);
  }
  function onChange(e) {
    const t = e.target;
    if (t.id === 'bf-gfile') { const fs = [...t.files]; t.value = ''; if (fs.length) window.donsemBankFiles(fs); }
    else if (t.id === 'bf-shot') { const fs = [...t.files]; if (t.dataset.agree !== undefined) { try { localStorage.setItem(CK, '1'); } catch (er) { /* 괜찮아요 */ } } t.value = ''; if (fs.length) window.donsemBankShots(fs); }
    else if (t.id === 'bf-within') { withIn = t.checked; drawList(); drawSum(); }
    else if (t.dataset.i !== undefined) { items[t.dataset.i].on = t.checked; t.closest('li').classList.toggle('off', !t.checked); drawSum(); }
    else if (t.dataset.c !== undefined) { items[t.dataset.c].cat = t.value; drawSum(); }
  }

  // ── 되돌리기 ──
  function drawUndo() {
    const box = $('bf-undo'); if (!box) return;
    let last = null; try { last = JSON.parse(localStorage.getItem(LAST)); } catch (e) { /* 없음 */ }
    const have = new Set(api().entries().map(e => e.id)), ids = last && Array.isArray(last.ids) ? last.ids.filter(id => have.has(id)) : [];
    if (!ids.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<p class="bf-undo">방금 올린 기록 ${ids.length}건 <button type="button" class="link" id="bf-undo-btn">되돌리기</button></p>`;
    $('bf-undo-btn').addEventListener('click', () => {
      if (!confirm(`파일로 올린 기록 ${ids.length}건을 가계부에서 뺄까요?`)) return;
      api().remove(ids); try { localStorage.removeItem(LAST); } catch (e) { /* 괜찮아요 */ }
      drawUndo(); if (window.toast) window.toast(`${ids.length}건을 뺐어요.`);
    });
  }

  // 파일 여러 개를 한 번에 읽어 합쳐요
  window.donsemBankFiles = async files => {
    const say = m => { if (window.toast) window.toast(m); };
    const all = { list: [], canceled: 0, isBank: false }; let err = '', okN = 0;
    for (const file of [...files].slice(0, 10)) {
      if (file.size > 15 * 1024 * 1024) { err = '파일이 너무 커요. 기간을 줄여서 다시 받아 주세요.'; continue; }
      let rows;
      try { rows = await readRows(file); }
      catch (e) { err = e && e.message === 'net' ? '엑셀 파일을 읽을 준비를 못 했어요. 인터넷 연결을 확인해 주세요.' : /password|encrypt/i.test(String(e && e.message)) ? '비밀번호가 걸린 파일이에요. 비밀번호 없이 다시 저장한 뒤 올려 주세요.' : '이 파일은 읽을 수 없어요. 엑셀(xls·xlsx)이나 CSV 파일인지 확인해 주세요.'; continue; }
      const res = parseRows(rows);
      if (!res) { err = '날짜와 금액 칸을 찾지 못했어요. 거래 내역 파일이 맞는지 확인해 주세요.'; continue; }
      okN++; all.canceled += res.canceled; all.isBank = all.isBank || res.isBank;
      const seen = new Set(all.list.map(x => `${x.date}|${x.type}|${x.amt}|${x.memo}`)); // 같은 파일을 두 번 골라도 한 번만
      res.list.forEach(x => { const k = `${x.date}|${x.type}|${x.amt}|${x.memo}`; if (okN === 1 || !seen.has(k)) all.list.push(x); });
    }
    if (!all.list.length) return say(err || '넣을 수 있는 거래가 없어요.');
    open(all, okN > 1 ? `파일 ${okN}개` : files[0].name);
  };
  window.donsemBankFile = file => window.donsemBankFiles([file]);
  window.donsemBankGuide = guide;
  window.donsemBankParse = parseRows; // 검사용
  // PC에서는 파일을 가계부 화면에 끌어다 놓아도 돼요
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', e => { if (!hasFiles(e) || e.target.closest('input[type=file]')) return; e.preventDefault(); const fs = [...e.dataTransfer.files].filter(f => /\.(xlsx?|csv|txt)$/i.test(f.name)); if (fs.length) window.donsemBankFiles(fs); else { const im = [...e.dataTransfer.files].filter(f => /^image\//.test(f.type)); if (im.length) { if (agreed()) window.donsemBankShots(im); else agreeSheet(); } } });
  if ($('bf-open')) $('bf-open').addEventListener('click', guide);
  drawUndo();
})();
