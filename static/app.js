/* 쉬운 말 · 큰 글씨 · 읽어주기 · 공유 · 제품 찾기. 보기 설정은 이 브라우저에만 남는다. */
(function () {
  const root = document.documentElement;
  const safeGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) root.dataset.touch = '1';
  if (safeGet('aicard.easy') === 'on') root.dataset.easy = 'on';
  if (safeGet('aicard.size') === 'large') root.dataset.size = 'large';

  function sync() {
    document.querySelectorAll('[data-toggle="easy"]').forEach(b => b.setAttribute('aria-pressed', root.dataset.easy === 'on'));
    document.querySelectorAll('[data-toggle="size"]').forEach(b => b.setAttribute('aria-pressed', root.dataset.size === 'large'));
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-toggle], [data-share], [data-maker]');
    if (!b) return;
    if (b.dataset.toggle === 'easy') {
      root.dataset.easy = root.dataset.easy === 'on' ? '' : 'on';
      safeSet('aicard.easy', root.dataset.easy || 'off');
    } else if (b.dataset.toggle === 'size') {
      root.dataset.size = root.dataset.size === 'large' ? '' : 'large';
      safeSet('aicard.size', root.dataset.size || 'normal');
    } else if (b.dataset.toggle === 'speak') {
      speak(b);
    } else if ('share' in b.dataset) {
      share(b);
    } else if ('maker' in b.dataset) {
      document.querySelectorAll('[data-maker]').forEach(x => x.setAttribute('aria-pressed', x === b));
      filter();
    }
    sync();
  });

  function speak(btn) {
    if (!('speechSynthesis' in window)) { btn.textContent = '이 브라우저는 읽어주기를 지원하지 않습니다'; return; }
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); btn.setAttribute('aria-pressed', 'false'); btn.textContent = '읽어주기'; return; }
    const target = document.querySelector(btn.dataset.target || '.label');
    if (!target) return;
    const easy = root.dataset.easy === 'on';
    const nodes = target.querySelectorAll(easy ? '.lb-name, .lb-big, .lb-heads li, .qa h3, .easy-only' : '.lb-name, .lb-big, .lb-heads li, .qa h3, .qa .lead.plain-only, .claims q, .claims .cond, .block h4, .block p.plain-only, .pub b, .pub p');
    let text = Array.from(nodes).map(n => n.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join('. ');
    if (!text) text = target.innerText;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = easy ? 0.85 : 0.95;
    u.onend = () => { btn.setAttribute('aria-pressed', 'false'); btn.textContent = '읽어주기'; };
    u.onerror = () => { btn.setAttribute('aria-pressed', 'false'); btn.textContent = '읽어주기'; };
    btn.setAttribute('aria-pressed', 'true'); btn.textContent = '읽기 멈추기';
    speechSynthesis.speak(u);
  }

  async function share(btn) {
    const url = location.href.split('#')[0];
    const title = btn.dataset.share || document.title;
    const done = (msg) => { const old = btn.textContent; btn.textContent = msg; setTimeout(() => { btn.textContent = old; }, 1800); };
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); done('주소를 복사했습니다'); }
    catch (e) { window.prompt('이 주소를 복사하세요', url); }
  }

  // 제품 찾기: 이름·브랜드·모델명으로 거른다
  const q = document.getElementById('q');
  const grid = document.getElementById('grid');
  const catalog = document.querySelector('#find[data-identities]');
  const reveal = document.getElementById('catalog-reveal');
  const brands = document.getElementById('catalog-brands');
  let namesRequested = false;
  function syncIdentities() {
    if (!catalog) return;
    const searching = Boolean(q && q.value.trim());
    const visible = namesRequested || searching;
    catalog.dataset.identities = visible ? 'visible' : 'masked';
    catalog.querySelectorAll('[data-identity-text]').forEach(el => {
      el.textContent = visible ? el.dataset.identityText : el.dataset.maskedText;
    });
    if (brands) brands.hidden = !visible;
    if (reveal) {
      reveal.setAttribute('aria-pressed', String(visible));
      reveal.textContent = visible ? '제품명 다시 가리기' : '실제 제품명 보기';
    }
  }
  if (reveal) reveal.addEventListener('click', () => {
    namesRequested = catalog.dataset.identities !== 'visible';
    if (!namesRequested) {
      if (q) q.value = '';
      if (brands) brands.querySelectorAll('[data-maker]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.maker === '')));
    }
    filter();
  });
  function filter() {
    if (!grid) return;
    syncIdentities();
    const text = (q ? q.value : '').trim().toLowerCase().replace(/\s+/g, '');
    const pressed = document.querySelector('[data-maker][aria-pressed="true"]');
    const maker = pressed ? pressed.dataset.maker : '';
    let shown = 0;
    grid.querySelectorAll('.mini').forEach(a => {
      const hay = (a.dataset.name || '').toLowerCase().replace(/\s+/g, '');
      const ok = (!text || hay.includes(text)) && (!maker || a.dataset.maker === maker);
      a.hidden = !ok; if (ok) shown++;
    });
    const count = document.getElementById('count'); if (count) count.textContent = shown + '개';
    const none = document.getElementById('noresult'); if (none) none.hidden = shown > 0;
    const nq = document.getElementById('noresult-q'); if (nq) nq.textContent = q && q.value.trim() ? '‘' + q.value.trim() + '’' : '이';
    const nl = document.getElementById('noresult-link'); if (nl) nl.href = '/aicard-sample/check/' + (q && q.value.trim() ? '?q=' + encodeURIComponent(q.value.trim()) : '');
  }
  if (q) { q.addEventListener('input', filter); }
  if (catalog) { filter(); window.addEventListener('pageshow', filter); }

  // 상단 바: 스크롤하면 그림자
  const topbar = document.querySelector('.topbar');
  if (topbar) { const onS = () => topbar.classList.toggle('scrolled', window.scrollY > 8); onS(); window.addEventListener('scroll', onS, { passive: true }); }

  // 큰 숫자는 차오르듯 센다 (움직임 줄이기면 그대로)
  const motionOK = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (false && motionOK) { // 숫자 차오르기 효과는 뺐다(캡처·인쇄 순간 0으로 찍힘, 2026-10-13)
    document.querySelectorAll('.lb-big em, .shop .pop .n em').forEach((el, idx) => {
      const target = parseInt(el.textContent, 10); if (isNaN(target) || target === 0) return;
      const start = performance.now() + (el.closest('.pop') ? 2300 : 250) + idx * 80, dur = 700;
      el.textContent = '0';
      const tick = (t) => { const p = Math.min(1, Math.max(0, (t - start) / dur)); const e = 1 - Math.pow(1 - p, 3); el.textContent = String(Math.round(target * e)); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }

  // 전체 메뉴
  const mb = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  function setMenu(open) {
    if (!mb || !menu) return;
    menu.hidden = !open; mb.setAttribute('aria-expanded', String(open)); mb.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.classList.toggle('menu-open', open);
    if (open) { const f = menu.querySelector('a'); if (f) f.focus(); }
  }
  if (mb) mb.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); mb.focus(); } });

  // 스크롤 등장: 한 번만, 짧게. 움직임 줄이기 설정이면 CSS에서 바로 보인다.
  const rv = document.querySelectorAll('.rv');
  if (rv.length && motionOK && 'IntersectionObserver' in window) {
    root.classList.add('rv-on'); // 이 뒤에만 CSS가 숨긴다. 스크립트가 늦거나 없으면 처음부터 보인다.
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    rv.forEach((el, i) => { if (el.classList.contains('mini')) el.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(el); });
  } else { root.classList.add('rv-all'); rv.forEach(el => el.classList.add('in')); }

  // 공개 집계는 첫 화면부터 실제 값을 유지한다.

  // 기호를 눌러 문구로 갈 때, 해당 줄을 잠깐 밝힌다
  function flash() {
    const id = location.hash.slice(1); if (!id) return;
    const el = document.getElementById(id); if (!el) return;
    if (el.tagName === 'DETAILS') el.open = true;
    el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 1600);
  }
  window.addEventListener('hashchange', flash); flash();

  // Replacing an upload document can retain its old scroll position. Start a
  // newly received result at its heading, not at the request form below it.
  const previewCard = document.querySelector('article.quick:not(.recovery-card), #existing-title');
  if (previewCard && !location.hash) {
    requestAnimationFrame(() => {
      previewCard.tabIndex = -1;
      previewCard.focus({preventScroll:true});
      window.scrollTo({top:0, behavior:'instant'});
    });
  }

  sync();
})();
