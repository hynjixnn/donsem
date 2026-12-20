// 「답 먼저」 계산기 (12-20): 조건은 작은 버튼으로 접어 두고, 누르면 그 칸을 열어요. 틀은 tools/cs_layout.py 가 만들어요 (연봉 계산기는 자기 코드가 따로 있어요)
(() => {
  const $ = s => document.querySelector(s), box = $('.cs'), cond = $('#cs-cond'); if (!box) return;
  // 방식마다 칸이 다른 화면(날짜, 유류비, 해야 할까 말까…): 고른 방식의 칸만 보여요
  const modes = [...box.querySelectorAll('[data-mode]')].filter(m => !m.matches('.qs')), pick = modes.length && [...box.querySelectorAll('.seg')].find(g => g.querySelector(`[data-v="${modes[0].dataset.mode}"]`));
  const mode = () => { const on = pick && pick.querySelector('.on'); if (on) modes.forEach(m => { const off = m.dataset.mode !== on.dataset.v; if (m.hidden !== off) m.hidden = off; }); };
  if (pick) { box.addEventListener('click', () => { mode(); setTimeout(mode); }); new MutationObserver(mode).observe(box.querySelector('.result'), { childList: true }); mode(); addEventListener('load', mode); }
  if (!cond) return;
  const card = box.closest('.card'), res = box.querySelector('.result'), more = $('#cs-more'), slip = $('#cs-slip'), chips = [...$('#cs-chips').children];
  const el = c => cond.querySelector(c.dataset.c[0] === '#' ? c.dataset.c : `[data-k="${c.dataset.c}"]`);
  const val = e => {
    if (e.tagName !== 'INPUT') { const b = e.querySelector('button.on'); return b ? [...b.childNodes].filter(n => n.nodeName !== 'SMALL').map(n => n.textContent).join('').replace(/\s*\([^)]*\)|^(네|아니요), /g, '').trim() : ''; }
    if (e.type === 'date') return e.value ? e.value.split('-').map(Number).join('.') : '안 넣음';
    const u = e.nextElementSibling ? e.nextElementSibling.textContent : '', n = Number(e.value.replace(/,/g, ''));
    if (u === '원') return !n ? '없음' : n % 10000 ? n.toLocaleString('ko-KR') + '원' : (n / 10000).toLocaleString('ko-KR') + '만 원';
    return e.value ? e.value + u : '안 넣음';
  };
  const keep = slip ? slip.dataset.keep.split('|').filter(Boolean) : [], rent = $('[data-k=bf_rent]');
  const draw = () => {
    if (pick) mode();
    chips.forEach(c => { const e = el(c), t = (c.dataset.n + ' ' + val(e)).trim(), m = e.closest('[data-mode]'), off = !!(m && m.hidden); if (c.textContent !== t) c.textContent = t; if (c.hidden !== off) c.hidden = off; });
    const none = chips.every(c => c.hidden); if (cond.hidden !== none) cond.hidden = none; // 이 방식에는 접어 둔 조건이 없을 때
    if (slip) res.querySelectorAll('.rows').forEach(r => { let on = false; [...r.children].forEach(x => { const k = keep.some(t => x.textContent.trim().startsWith(t)); x.classList.toggle('cs-keep', k); on = on || k; }); r.classList.toggle('cs-some', on); });
    if (rent) { const off = !$('[data-k=bf_kind] .on[data-v=rent]'), f = rent.closest('.field'); if (f.hidden !== off) f.hidden = f.previousElementSibling.hidden = off; } // 월세 칸은 월세일 때만
  };
  const open = on => { cond.classList.toggle('open', on); more.setAttribute('aria-expanded', on); more.lastElementChild.textContent = on ? '접기' : '바꾸기'; };
  more.addEventListener('click', () => open(!cond.classList.contains('open')));
  chips.forEach(c => c.addEventListener('click', () => { open(true); const e = el(c), d = e.closest('details'); if (d) d.open = true; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (e.tagName === 'INPUT' && e.type !== 'date') e.focus({ preventScroll: true }); }));
  if (slip) slip.addEventListener('click', () => { const on = card.classList.toggle('slip-open'); slip.setAttribute('aria-expanded', on); slip.lastElementChild.textContent = on ? '접기' : '펼치기'; });
  new MutationObserver(draw).observe(res, { childList: true, subtree: true });
  cond.addEventListener('input', draw); box.addEventListener('click', () => setTimeout(draw)); draw(); addEventListener('load', draw);
})();
