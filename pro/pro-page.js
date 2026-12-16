/* 돈셈 Pro 안내: 기간 고르기 → 결제, 구매 복원, 이용 중 표시 */
(() => {
  const API = 'https://donsem-counter.hjjung330.workers.dev', PRO = 'donsem:pro-pass', PLUS = 'donsem:redevplus-pass';
  const $ = id => document.getElementById(id);
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 기기 */ } };
  const say = t => (window.toast ? window.toast(t) : alert(t));
  const ALL = ['pro1m', 'pro12m', 'prolife'];
  // 기간 고르기
  const go = $('pv-go');
  document.querySelectorAll('.pv-pl').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.pv-pl').forEach(x => x.setAttribute('aria-checked', x === b ? 'true' : 'false'));
    go.href = '/shop/pay/?p=' + b.dataset.p; go.querySelector('b').textContent = b.dataset.l + ' Pro 시작하기'; go.querySelector('small').textContent = b.dataset.m; $('pv-auto').textContent = b.dataset.n;
  }));
  // 핵심 기능 카드: 넘기면 아래 점이 따라가요
  const car = $('pv-car'), dots = [...document.querySelectorAll('#pv-dots i')];
  if (car && dots.length) car.addEventListener('scroll', () => { const w = car.firstElementChild.offsetWidth + 12, n = Math.min(dots.length - 1, Math.round(car.scrollLeft / w)); dots.forEach((d, i) => d.classList.toggle('on', i === n)); }, { passive: true });
  dots.forEach((d, i) => d.addEventListener('click', () => car.scrollTo({ left: i * (car.firstElementChild.offsetWidth + 12), behavior: 'smooth' })));
  // 이용 중이면 위에 알려 줘요 (돈셈 Pro는 같은 열쇠를 두 자리에 저장해요)
  const draw = () => {
    const a = rd(PRO), b = rd(PLUS), el = $('pv-on');
    if (!a || !a.token || !b || b.token !== a.token || (a.exp && a.exp < Date.now())) { el.hidden = true; return; }
    const d = a.exp ? new Date(a.exp) : null, life = d && d.getFullYear() > 2100;
    el.innerHTML = `<b>돈셈 Pro 이용 중</b><span>${life ? '평생 이용권' : d ? `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.까지` : '이용권이 켜져 있어요'}${a.live === false ? ' · 테스트 결제' : ''}</span>`;
    el.hidden = false;
  };
  const check = () => {
    const a = rd(PRO); if (!a || !a.token) return Promise.resolve();
    return fetch(API + '/pay/pro?t=' + encodeURIComponent(a.token)).then(r => r.json()).then(j => {
      if (j && j.exp) { a.exp = j.exp; a.chk = Date.now(); } else if (j && j.ok === false) { a.exp = 1; a.chk = Date.now(); }
      wr(PRO, a); const b = rd(PLUS); if (b && b.token === a.token) wr(PLUS, Object.assign(b, { exp: a.exp, chk: a.chk }));
    }).catch(() => {});
  };
  draw(); check().then(draw);
  // 12-16 무료 체험 안내: 캘린더 Pro 무료 체험이 끝나는 날(2027-01-31)까지만 보여요
  const tr = $('pv-try'), left = Math.ceil((new Date('2027-02-01T00:00:00+09:00') - Date.now()) / 864e5);
  if (tr && left > 0) { $('pv-try-d').textContent = `2027년 1월 31일까지 무료 체험 · ${left}일 남음`; tr.hidden = false; }
  // 구매 복원
  const rs = $('pv-rs'), f = $('pv-find');
  rs.addEventListener('click', () => { f.hidden = !f.hidden; rs.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) $('pv-oid').focus(); });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const orderId = $('pv-oid').value.trim(), mail = $('pv-mail').value.trim();
    if (!orderId || !mail) return say('주문번호와 이메일을 적어 주세요.');
    fetch(API + '/pay/find', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId, email: mail }) }).then(r => r.json().then(j => (r.ok ? j : Promise.reject(j))))
      .then(j => {
        const v = { token: j.token, orderId: j.orderId, live: j.live, t: j.created };
        if (ALL.includes(j.product)) { wr(PRO, v); wr(PLUS, v); }
        else if (j.product === 'pro1y') wr(PRO, v);
        else if (j.product === 'redevplus1y') wr(PLUS, v);
        else if (j.product === 'redev1y') wr('donsem:redev-pass', v);
        else return say('이용권 주문이 아니에요.');
        return check().then(() => { draw(); f.hidden = true; say(ALL.includes(j.product) ? '돈셈 Pro를 이 기기로 불러왔어요 ✨' : '예전 이용권을 불러왔어요.'); });
      })
      .catch(j => say((j && j.message) || '찾지 못했어요. 잠시 뒤 다시 해 주세요.'));
  });
})();
