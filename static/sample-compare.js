/* Saved public-card comparison. Fetches static local JSON only; no AI or server API. */
(function () {
  const a = document.getElementById('compare-a'), b = document.getElementById('compare-b');
  const form = a.form, output = document.getElementById('compare-output');
  const status = document.getElementById('sample-compare-status');
  const params = new URLSearchParams(location.search);
  const allOptions = new Map(Array.from(a.options).map(o => [o.value, o.cloneNode(true)]));
  for (const [key, select] of [['a', a], ['b', b]]) {
    const value = params.get(key);
    if (value && allOptions.has(value)) select.value = value;
  }
  let version = 0;
  async function show(updateHistory = true) {
    const run = ++version, av = a.value, bv = b.value;
    output.hidden = true;
    if (!av || !bv) {status.textContent = '같은 품목의 서로 다른 제품 두 개를 선택해 주세요.';return;}
    if (av === bv || allOptions.get(av).dataset.category !== allOptions.get(bv).dataset.category) {
      status.textContent = '같은 품목의 서로 다른 제품 두 개를 선택해 주세요.';return;
    }
    status.textContent = '저장된 카드를 불러오고 있습니다.';
    try {
      const cards = await Promise.all([av, bv].map(async id => {
        const response = await fetch('../compare-data/' + encodeURIComponent(id) + '.json');
        if (!response.ok) throw new Error('unavailable');
        return response.json();
      }));
      if (run !== version) return;
      output.replaceChildren(document.getElementById('compare-shell').content.cloneNode(true));
      for (const section of output.querySelectorAll('section.cmp-q')) {
        section.querySelector('h2').textContent = cards[0].titles[section.id];
        section.querySelector('.pair').innerHTML = cards.map(c => c.parts[section.id]).join('');
      }
      output.querySelector('.cmp-labels').innerHTML = cards.map(c => c.label).join('');
      output.hidden = false;
      status.textContent = cards[0].name + ' · ' + cards[1].name + ' 비교 결과';
      if (updateHistory) {
        history.pushState(null, '', '?a=' + av + '&b=' + bv + '#compare-basic');
        document.getElementById('compare-basic').scrollIntoView({block:'start',behavior:'smooth'});
      }
    } catch (e) { if (run === version) status.textContent = '카드 파일을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.'; }
  }
  form.addEventListener('submit', e => {e.preventDefault();show();});
  window.addEventListener('popstate', () => {
    const p = new URLSearchParams(location.search);
    // Reload the local comparison document so category filters and selections agree.
    if (p.get('a') !== a.value || p.get('b') !== b.value) location.reload();
  });
  if (a.value && b.value) show(false);
})();
