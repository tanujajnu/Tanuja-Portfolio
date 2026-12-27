const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const form = $('.filters'), cards = $$('.pub'), bars = $$('.years button');
form.hidden = $('.chart').hidden = false;
const fields = ['q', 'theme', 'type', 'year'];
const qs = new URLSearchParams(location.search);
fields.forEach(k => { if (qs.has(k)) form.elements[k].value = qs.get(k); });
function apply() {
  const v = Object.fromEntries(fields.map(k => [k, form.elements[k].value.trim()]));
  const words = v.q.toLowerCase().split(/\s+/).filter(Boolean);
  let n = 0;
  for (const c of cards) {
    const d = c.dataset, ok = (!v.theme || d.themes.split(' ').includes(v.theme)) && (!v.type || d.type === v.type) && (!v.year || d.year === v.year) && words.every(w => d.text.includes(w));
    c.hidden = !ok; n += ok;
  }
  $('.scroll').scrollTop = 0;
  const on = fields.some(k => v[k]);
  $('#count').textContent = on ? `${n} of ${cards.length} papers` : `${cards.length} papers`;
  $('#clear').hidden = !on; $('#none').hidden = n > 0;
  bars.forEach(b => b.setAttribute('aria-pressed', b.dataset.y === v.year));
  const p = new URLSearchParams(Object.entries(v).filter(e => e[1]));
  history.replaceState(null, '', (p.size ? '?' + p : location.pathname) + location.hash);
}
form.addEventListener('input', apply);
form.addEventListener('submit', e => e.preventDefault());
$('#clear').onclick = () => { form.reset(); fields.forEach(k => form.elements[k].value = ''); apply(); form.elements.q.focus(); };
bars.forEach(b => b.onclick = () => { form.elements.year.value = form.elements.year.value === b.dataset.y ? '' : b.dataset.y; apply(); });
$$('[data-theme]').forEach(a => a.onclick = e => { e.preventDefault(); fields.forEach(k => form.elements[k].value = ''); form.elements.theme.value = a.dataset.theme; apply(); $('#all').scrollIntoView(); });
let timer;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), 2200); };
document.addEventListener('click', async e => {
  const b = e.target.closest('.bib'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.bib); toast('BibTeX copied'); }
  catch { prompt('Copy the BibTeX entry:', b.dataset.bib); }
});
const navs = $$('nav a');
const spy = new IntersectionObserver(es => es.forEach(x => {
  if (x.isIntersecting) navs.forEach(a => a.hash === '#' + x.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}), { rootMargin: '-30% 0px -65%' });
$$('section[id]').forEach(s => spy.observe(s));
apply();
