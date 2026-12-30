(() => {
  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const sections = all('section'), links = all('.nav a');
  const curves = document.querySelector('.curves');
  const play = () => { curves.classList.remove('go'); void curves.offsetWidth; curves.classList.add('go'); };
  document.querySelector('#play').addEventListener('click', play);

  // each section rises into place once
  if (!calm.matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('anim');
    const seen = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); seen.unobserve(e.target);
      if (e.target.id === 'curves') setTimeout(play, 500);
    }), { rootMargin: '0px 0px -25%' });
    sections.forEach(s => seen.observe(s));
  }

  // the statement, split into letters. Screen readers get the whole sentence
  const fill = document.querySelector('.fill'), words = fill.textContent.trim();
  fill.innerHTML = `<span class="vh">${words}</span><span aria-hidden="true">${words.split(' ').map(w => `<span class="w">${[...w].map(c => `<i>${c}</i>`).join('')}</span>`).join(' ')}</span>`;
  const letters = all('i', fill), say = document.querySelector('.say'), drawn = all('[data-draw]'), isle = document.querySelector('.isle');

  let queued = false;
  const update = () => {
    queued = false;
    const h = innerHeight, still = calm.matches;
    let now = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < h / 2) now = i; });
    if (scrollY + h >= document.documentElement.scrollHeight - 2) now = sections.length - 1;
    links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const lit = still ? 1 : (h * .3 - say.getBoundingClientRect().top) / (h * 1.1);
    letters.forEach((l, i) => { l.style.opacity = Math.min(1, Math.max(.12, lit * (letters.length + 12) - i)); });
    drawn.forEach(el => el.style.setProperty('--p', still ? 1 : Math.min(1, Math.max(0, 1 - el.closest('section').getBoundingClientRect().top / (h * .7))).toFixed(3)));
    isle.style.setProperty('--y', still ? '0px' : -Math.min(h, scrollY) * .12 + 'px');
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); calm.addEventListener('change', update); update();

  const size = mobile => {
    all('[data-sizes]').forEach(el => el.classList.toggle('mobile', mobile));
    all('.pick button').forEach(b => b.setAttribute('aria-pressed', String((b.value === 'm') === mobile)));
    all('[data-d]').forEach(el => { el.textContent = mobile ? el.dataset.m : el.dataset.d; });
  };
  all('.pick button').forEach(b => b.addEventListener('click', () => size(b.value === 'm')));
  size(matchMedia('(max-width:820px)').matches);
  all('#demo button').forEach((b, i, bs) => b.addEventListener('click', () => bs.forEach(x => x.setAttribute('aria-pressed', String(x === b)))));

  const said = document.querySelector('#said');
  all('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const hex = b.querySelector('.hex'); let ok = true;
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch { ok = false; }
    hex.textContent = ok ? 'Copied' : b.dataset.copy; said.textContent = ok ? b.dataset.copy + ' copied' : 'Copying is blocked in this browser';
    clearTimeout(b.t); b.t = setTimeout(() => { hex.textContent = b.dataset.copy; }, 1500);
  }));

  // drag the islands sideways with a mouse. Touch and trackpads scroll on their own
  const vil = document.querySelector('.vil'); let from = null;
  vil.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { from = [e.clientX, vil.scrollLeft]; vil.setPointerCapture(e.pointerId); vil.classList.add('drag'); } });
  vil.addEventListener('pointermove', e => { if (from) vil.scrollLeft = from[1] - (e.clientX - from[0]); });
  ['pointerup', 'pointercancel'].forEach(t => vil.addEventListener(t, () => { from = null; vil.classList.remove('drag'); }));
})();
