// 12-18 연말정산 마감 준비: 맨 위 「마감 전 할 일」 진행 막대 + 「지금 넣으면 돌려받는 돈」(연금저축·IRP)
(() => {
  const $ = id => document.getElementById(id);
  const man = v => { v = Math.round(v / 1000) * 1000; const m = Math.floor(v / 1e4), c = Math.round((v % 1e4) / 1000); return (m ? m.toLocaleString('ko-KR') + '만' : '') + (c ? (m ? ' ' : '') + c + '천' : '') + '원'; };
  // 남은 날 (12월 31일 23:59까지, 1월이 되면 내년 연말까지)
  const now = new Date(), end = new Date(now.getFullYear(), 11, 31), left = Math.round((end - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  // 진행 막대: 아래 체크리스트를 세어요 (저장은 원래 체크리스트가 해요)
  const boxes = [...document.querySelectorAll('#ye-check input[type=checkbox]')], prog = $('ye-prog');
  const drawProg = () => { if (!prog || !boxes.length) return; const n = boxes.filter(b => b.checked).length; prog.hidden = false; $('ye-prog-n').textContent = n === boxes.length ? '다 했어요 🎉' : `${boxes.length}개 중 ${n}개 했어요`; $('ye-prog-b').style.width = (n / boxes.length * 100) + '%'; };
  boxes.forEach(b => b.addEventListener('change', drawProg));
  // 돌려받는 돈: 총급여 5,500만 원 이하 16.5%, 넘으면 13.2% (지방소득세 포함), 연금저축+IRP 1년 900만 원까지
  let amt = 300;
  const pay = () => { const v = Number(String(($('ye-pay') || {}).value || '').replace(/[^0-9]/g, '')); return v >= 1e6 ? v : 0; };
  const draw = () => {
    const p = pay(), base = p || 4e7, r = base <= 5.5e7 ? .165 : .132;
    $('yp-won').textContent = man(amt * 1e4 * r);
    $('yp-s').textContent = `총급여 ${Math.round(base / 1e4).toLocaleString('ko-KR')}만 원${p ? '' : ' 예시'} · ${amt}만 원 넣으면 ${(r * 100).toFixed(1)}%${amt > 600 ? ' (600만 원 넘는 돈은 IRP로)' : ''}`;
    $('yp-max').textContent = man(900e4 * r);
    $('yp-left').textContent = left > 0 ? `${left}일 (12월 31일까지)` : '오늘이 마지막 날이에요';
    document.querySelectorAll('[data-yp]').forEach(b => { const on = +b.dataset.yp === amt; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-yp]'); if (b) { amt = +b.dataset.yp; draw(); } });
  document.addEventListener('input', e => { if (e.target.id === 'ye-pay') draw(); });
  if (!$('yp-won')) return;
  draw(); setTimeout(() => { drawProg(); draw(); }, 0); // 체크리스트·입력칸 복원 뒤에 한 번 더
})();
