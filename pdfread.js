/* 돈셈 간소화 PDF 읽기: 홈택스 「연말정산 간소화」 PDF를 이 기기 안에서만 읽어서 공제 금액을 찾아요.
   PDF는 어디에도 보내지 않아요. 연말정산 계산기(/year-end-tax/)와 Pro 연말정산 탭이 같이 써요. */
(() => {
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const num = s => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
  const load = () => (window.pdfjsLib ? Promise.resolve() : new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = PDFJS + 'pdf.min.js';
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(); };
    sc.onerror = rej; document.head.append(sc);
  }));
  async function text(buf, password) {
    await load();
    const doc = await window.pdfjsLib.getDocument({ data: buf, password }).promise;
    let out = '';
    for (let i = 1; i <= doc.numPages; i++) {
      const tc = await (await doc.getPage(i)).getTextContent(), lines = {};
      tc.items.forEach(it => { const y = Math.round(it.transform[5] / 3); (lines[y] = lines[y] || []).push({ x: it.transform[4], s: it.str }); });
      out += Object.keys(lines).sort((a, b) => b - a).map(y => lines[y].sort((a, b) => a.x - b.x).map(t => t.s).join(' ')).join('\n') + '\n';
    }
    return out;
  }
  const norm = t => String(t).replace(/[\u00a0\u0001-\u0009\u000b-\u001f]/g, ' ').replace(/([가-힣·(])[ ]+(?=[가-힣·)])/g, '$1');
  // 간소화 PDF는 「…증명서류 : 기본내역[의료비]」처럼 칸 이름이 [ ] 안에 있고, 사람마다 「인별합계금액」이 있어요
  function parse(t) {
    // PDF에 따라 「인 별 합 계금 액」처럼 한 글자씩 띄어져 읽혀요 → 한글 사이 띄어쓰기를 붙여서 읽어요 (숫자 사이 칸은 그대로)
    t = norm(t);
    const found = {}, hit = {};
    const keyOf = n => { n = n.replace(/\s/g, '');
      if (/실손/.test(n)) return 'claim'; if (/의료비/.test(n)) return 'med'; if (/교육비/.test(n)) return 'edu'; if (/기부금/.test(n)) return 'don'; if (/월세/.test(n)) return 'rent';
      if (/직불|체크/.test(n)) return 'debit'; if (/현금영수증/.test(n)) return 'cash'; if (/신용카드/.test(n)) return 'credit';
      if (/연금저축|퇴직연금/.test(n)) return 'pension';
      if (/보장성/.test(n) || (/보험료/.test(n) && !/건강|국민|고용|장기요양/.test(n))) return 'ins'; return null; };
    const add = (k, v) => { if (v) found[k] = (found[k] || 0) + v; };
    const marks = [...t.matchAll(/\[\s*([^\]\n]{2,40}?)\s*\]/g)];
    marks.forEach((m, i) => {
      const k = keyOf(m[1]); if (!k) return;
      const body = t.slice(m.index + m[0].length, i + 1 < marks.length ? marks[i + 1].index : t.length);
      // 사람마다 「인별합계금액」 줄이 있어요. 카드·현금영수증은 그 줄에 「일반 · 전통시장 · 대중교통 · 도서공연등 · 합계」 다섯 칸이 나란히 나와요
      const rows = [...body.matchAll(/인별\s*합계\s*금액([^\n]*)/g)].map(x => (x[1].match(/\d[\d,]*/g) || []).map(num));
      if (rows.length) {
        hit[k] = true;
        rows.forEach(ns => {
          if (!ns.length) return;
          if ((k === 'credit' || k === 'debit' || k === 'cash') && ns.length >= 5) {
            const [gen, mkt, trn, book] = ns; add(k, gen + book); add('market', mkt); add('transit', trn);
          } else add(k, ns[ns.length - 1]); // 칸이 하나면 그 금액, 여러 칸이면 맨 끝(합계)
        });
      } else {
        const tot = [...body.matchAll(/합\s*계[^\d\n]{0,12}([\d,]{3,15})/g)].map(x => num(x[1]));
        if (tot.length) { add(k, tot[tot.length - 1]); hit[k] = true; }
      }
    });
    // 숫자가 정말로 안 읽혔는지(=PDF 모양이 다름) 알려 주려고, 찾은 칸 이름 목록도 같이 돌려줘요
    return { found, n: Object.keys(hit).length, labels: marks.map(m => m[1].replace(/\s+/g, '')).filter((x, i, a) => a.indexOf(x) === i).slice(0, 30) };
  }
  // 「잘 안 읽혔어요 알려 주기」: PDF 글자에서 칸 모양만 남겨요. 숫자는 #, 이름·병원 이름 같은 낱말은 ○로 바꿔서 금액·개인정보는 하나도 안 보내요
  const ALLOW = new Set('인별합계금액 인별 합계 금액 합계금액 일반 전통시장 대중교통 도서공연등 도서공연 도서·공연 구분 사용구분 건수 지출액 사용금액 공제대상금액 납입금액 소득·세액공제증명서류 소득세액공제증명서류 증명서류 기본(지출처별)내역 기본내역 지출처별 귀속 년 월 일 상호 사업자번호 종류 성명 주민등록번호 계 소계 총계 의료비 신용카드 직불카드 직불카드등 현금영수증 보험료 연금저축 퇴직연금 실손의료보험금 교육비 기부금 월세액 보장성 보장성보험 사용자 인적사항 내역 페이지 쪽 원'.split(' '));
  const KW = /증명서류|\[|인별|합계|일반|전통시장|대중교통|도서|구분|건수|지출|금액/;
  function shape(t) {
    return norm(t).split('\n').filter(l => KW.test(l)).slice(0, 120).map(l => l.trim().split(/\s+/).map(tok => {
      const t2 = tok.replace(/\d/g, '#'), core = t2.replace(/[#,.\-*()·:/~%]/g, '');
      return (!core || ALLOW.has(core) || ALLOW.has(tok) || /^\[[^\]]{1,40}\]$/.test(tok)) ? t2.replace(/#[#,]*/g, '#') : '○';
    }).join(' ')).join('\n');
  }
  const API = 'https://donsem-counter.hjjung330.workers.dev';
  async function report(txt, r, ok) {
    const s = shape(txt), labels = (r && r.labels || []).join(' ').replace(/\d/g, '#');
    const res = await fetch(API + '/pdfrep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ s, ok: !!ok, n: (r && r.n) || 0, labels }) });
    return res.ok;
  }
  const count = v => { try { fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: 'pro:use', v }) }).catch(() => {}); } catch (e) { /* 괜찮아요 */ } };
  window.donsemPdf = { load, text, parse, shape, report, count };

  // ── 연말정산 계산기: 「간소화 PDF로 자동 채우기」 (무료) ──
  const box = document.getElementById('ys-pdf'); if (!box) return;
  const $ = id => document.getElementById(id);
  const say = m => (typeof toast === 'function' ? toast(m) : alert(m));
  const W = n => Math.round(n).toLocaleString('ko-KR') + '원';
  let buf = null, busy = false, lastTxt = '', lastR = null;
  const REP_BTN = l => `<button type="button" class="ys-rep" id="ys-pdf-rep">${l}<small>금액·이름은 빼고 칸 모양만 보내요</small></button>`;
  box.addEventListener('click', async e => {
    const b = e.target.closest('#ys-pdf-rep'); if (!b || b.disabled) return;
    b.disabled = true; b.firstChild.textContent = '보내는 중…';
    let ok = false; try { ok = await report(lastTxt, lastR, lastR && lastR.n > 0); } catch (er) { ok = false; }
    b.firstChild.textContent = ok ? '고마워요! 확인해서 고칠게요 ✓' : '지금은 못 보냈어요. 잠시 뒤 다시 눌러 주세요';
    if (!ok) b.disabled = false;
  });
  const msg = (h) => { $('ys-pdf-msg').innerHTML = h; };
  const setVal = (k, v) => { const el = document.querySelector(`input[data-k="${k}"]`); if (!el) return; el.value = v ? Math.round(v).toLocaleString('ko-KR') : '0'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  async function run(pw) {
    if (busy || !buf) return; busy = true; msg('PDF를 읽고 있어요… (이 기기 안에서만)');
    try {
      const txt = await text(buf.slice(0), pw), r = parse(txt); busy = false; lastTxt = txt; lastR = r;
      if (!r.n) { count('ypno'); msg('간소화 자료에서 공제 항목을 찾지 못했어요. 홈택스 「연말정산 간소화」에서 받은 PDF가 맞는지 확인해 주세요.' + REP_BTN('이 PDF가 안 읽혔다고 알려 주기')); return; }
      const v = r.found;
      setVal('ys_credit', v.credit || 0); setVal('ys_debit', (v.debit || 0) + (v.cash || 0)); setVal('ys_pension', v.pension || 0);
      if (v.market || v.transit) { setVal('ys_market', v.market || 0); setVal('ys_transit', v.transit || 0); const d = (document.querySelector('input[data-k="ys_market"]') || {}).closest; if (d) { const det = document.querySelector('input[data-k="ys_market"]').closest('details'); if (det) det.open = true; } }
      setVal('ys_rent', v.rent || 0); setVal('ys_med', Math.max(0, (v.med || 0) - (v.claim || 0))); setVal('ys_ins', v.ins || 0);
      if (typeof yearEnd === 'function') yearEnd();
      // Pro 연말정산 탭에서도 바로 이어서 보도록 숫자만 이 기기에 저장해요
      try { const P = JSON.parse(localStorage.getItem('donsem:pro')) || {}; P.yePdf = { v, n: r.n, t: Date.now() }; const pay = num((document.querySelector('input[data-k="ys_pay"]') || {}).value); if (pay) P.ye = Object.assign({}, P.ye, { pay }); localStorage.setItem('donsem:pro', JSON.stringify(P)); } catch (e) { /* 괜찮아요 */ }
      const more = (v.edu || 0) + (v.don || 0);
      msg(`✓ PDF에서 ${r.n}가지 금액을 찾아 아래 칸을 채웠어요. 결과는 맨 아래에 있어요.${more ? `<br>교육비·기부금 ${W(more)}은 이 계산기에 없어서 빠졌어요.` : ''}<a class="ys-pro" href="/budget/?pro=ye#pro"><b>Pro에서 이어서 보기</b><small>교육비·기부금까지 넣은 환급액 · 간소화에 안 나오는 공제 찾기 · 회사에 낼 서류 정리</small><i>›</i></a>` + REP_BTN('채워진 숫자가 PDF와 다르면 알려 주기'));
      say(`간소화 PDF로 ${r.n}가지를 채웠어요 📄`);
      count('ypdf');
    } catch (e) {
      busy = false;
      if (e && e.name === 'PasswordException') { $('ys-pdf-pw').hidden = false; msg(e.code === 2 ? '비밀번호가 맞지 않아요. 다시 넣어 주세요.' : '비밀번호가 걸린 PDF예요. 내려받을 때 정한 비밀번호를 넣어 주세요.'); $('ys-pdf-pwin').focus(); return; }
      msg('PDF를 열지 못했어요. 인터넷 연결을 확인하거나 다른 PDF로 해 주세요.');
    }
  }
  $('ys-pdf-file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 20e6) return msg('PDF가 너무 커요 (20MB까지).'); buf = new Uint8Array(await f.arrayBuffer()); $('ys-pdf-pw').hidden = true; run(); });
  $('ys-pdf-go').addEventListener('click', () => run($('ys-pdf-pwin').value));
  $('ys-pdf-pwin').addEventListener('keydown', e => { if (e.key === 'Enter') run($('ys-pdf-pwin').value); });
})();
