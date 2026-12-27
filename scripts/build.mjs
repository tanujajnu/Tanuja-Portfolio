// Builds the site from data/*.json into dist/. No packages to install.
import { readFile, writeFile, mkdir, rm, cp, access } from 'node:fs/promises';
import { lattice, sketches, textures } from './art.mjs';
import { illustrate } from './illustrate.mjs';
const at = p => new URL('../' + p, import.meta.url);
const load = async n => { try { return JSON.parse(await readFile(at(`data/${n}.json`))); } catch (e) { throw new Error(`data/${n}.json: ${e.message}`); } };
const [P, all, act, grp, news] = await Promise.all(['profile', 'publications', 'activities', 'group', 'news'].map(load));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Text fields may use <sub>, <sup> and <i>; every other tag is escaped.
const rich = s => esc(s).replace(/&lt;(\/?(?:sub|sup|i))&gt;/g, '<$1>');
const plain = s => String(s ?? '').replace(/<\/?(sub|sup|i)>/g, '');
const url = s => { if (!/^(https?:\/\/|mailto:|[\w./-]+$)/.test(s)) throw new Error(`Unexpected link: ${s}`); return esc(s); };
const TYPES = { journal: 'Journal article', conference: 'Conference paper', chapter: 'Book chapter', preprint: 'Preprint', review: 'Review' };

// ---- checks -------------------------------------------------------------
const pubs = all.filter(p => !p.draft).sort((a, b) => b.year - a.year || (b.month || 0) - (a.month || 0) || plain(a.title).localeCompare(plain(b.title)));
const themeName = Object.fromEntries(P.themes.map(t => [t.id, t.name]));
const problems = P.themes.filter(t => !/^[\w-]+$/.test(t.id) || ['index', 'publications'].includes(t.id)).map(t => `profile.json: theme id "${t.id}" cannot be used as a page name`), ids = new Set(), dois = new Set();
for (const p of pubs) {
  const w = `publications.json "${p.id || p.title}"`;
  for (const k of ['id', 'title', 'authors', 'year', 'type']) if (!p[k] || (Array.isArray(p[k]) && !p[k].length)) problems.push(`${w}: missing "${k}"`);
  if (p.id && !/^[\w-]+$/.test(p.id)) problems.push(`${w}: use only letters, numbers and hyphens in the id`);
  if (ids.has(p.id)) problems.push(`${w}: id used twice`); ids.add(p.id);
  if (p.doi) { const d = p.doi.toLowerCase(); if (dois.has(d)) problems.push(`${w}: DOI used twice`); dois.add(d); if (!d.startsWith('10.')) problems.push(`${w}: write the DOI as 10.xxxx/..., without https://doi.org/`); }
  if (!TYPES[p.type]) problems.push(`${w}: type must be one of ${Object.keys(TYPES).join(', ')}`);
  for (const t of p.themes || []) if (!themeName[t]) problems.push(`${w}: unknown theme "${t}"`);
  if (!p.authors?.some(a => /mohanty/i.test(a) && /^(t|dr)/i.test(a))) problems.push(`${w}: your name is not in the authors`);
  if (p.figure) {
    for (const k of ['file', 'alt', 'caption', 'credit', 'license']) if (!p.figure[k]) problems.push(`${w}: figure needs "${k}"`);
    await access(at(`src/images/figures/${p.figure.file}`)).catch(() => problems.push(`${w}: image src/images/figures/${p.figure.file} not found`));
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
if (process.argv.includes('--check')) { console.log(`Data is valid: ${pubs.length} publications.`); process.exit(0); }

// ---- pieces ---------------------------------------------------------------
const me = a => /^(t\.?|tanuja)\s+mohanty$/i.test(a.trim());
// Long author lists show the first three names, yours, and the total.
const authors = p => {
  const show = a => me(a) ? `<b class="me">${esc(a)}</b>` : esc(a), n = p.authors.length;
  if (n <= 14) return p.authors.map(show).join(', ');
  const i = p.authors.findIndex(me);
  return `${p.authors.slice(0, 3).map(show).join(', ')}, … ${i > 2 ? show(p.authors[i]) + ', … ' : ''}(${n} authors)`;
};
const cite = p => [p.venue && `<i>${esc(p.venue)}</i>`, p.volume && `<b>${esc(p.volume)}</b>${p.issue ? ` (${esc(p.issue)})` : ''}`, p.pages && esc(p.pages)].filter(Boolean).join(', ') + ` · ${p.year}`;
const texEsc = s => plain(s).replace(/[&%#_$]/g, '\\$&');
const texTitle = s => String(s).replace(/<sub>(.*?)<\/sub>/g, '\u0001$1\u0002').replace(/<sup>(.*?)<\/sup>/g, '\u0003$1\u0002').replace(/<\/?i>/g, '').replace(/[&%#_$]/g, '\\$&').replace(/\u0001(.*?)\u0002/g, '$_{$1}$').replace(/\u0003(.*?)\u0002/g, '$^{$1}$');
const bib = p => {
  const kind = { conference: 'inproceedings', chapter: 'incollection', preprint: 'misc' }[p.type] || 'article';
  const first = p.authors[0].split(/\s+/).pop().replace(/[^A-Za-z]/g, '');
  const word = (plain(p.title).match(/[A-Za-z]{4,}/) || ['paper'])[0].toLowerCase();
  const fields = { title: `{${texTitle(p.title)}}`, author: p.authors.map(texEsc).join(' and '), [kind === 'article' ? 'journal' : kind === 'misc' ? 'howpublished' : 'booktitle']: texEsc(p.venue), year: p.year, volume: p.volume, number: p.issue, pages: (p.pages || '').replace(/(\d)[-–](\d)/, '$1--$2'), doi: p.doi };
  return `@${kind}{${first}${p.year}${word},\n` + Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(',\n') + '\n}';
};
const links = p => [
  p.doi && `<a href="https://doi.org/${esc(p.doi)}">${p.publisher ? 'DOI' : 'DOI / publisher page'}</a>`,
  p.pdf && `<a href="${url(p.pdf)}">${esc(p.pdfLabel || 'PDF')}</a>`,
  p.publisher && `<a href="${url(p.publisher)}">Publisher page</a>`,
  `<button type="button" class="bib" data-bib="${esc(bib(p))}">Copy BibTeX</button>`
].filter(Boolean).join('');
const thumb = (p, big) => {
  if (p.figure) return `<figure class="thumb real"><a href="images/figures/${esc(p.figure.file)}"><img src="images/figures/${esc(p.figure.file)}" alt="${esc(p.figure.alt)}" loading="lazy" decoding="async" width="${p.figure.width || 900}" height="${p.figure.height || 680}"></a><figcaption>${big ? rich(p.figure.caption) : ''} <span>${rich(p.figure.credit)} <a href="${url(p.figure.licenseUrl)}">${esc(p.figure.license)}</a></span></figcaption></figure>`;
  return `<figure class="thumb"><img src="images/art/${esc(p.id)}.svg" alt="" loading="lazy" decoding="async" width="480" height="288">${big ? '<figcaption>Illustration, not a figure from the paper.</figcaption>' : ''}</figure>`;
};
const card = p => `<li class="pub" id="p-${esc(p.id)}" data-year="${p.year}" data-type="${p.type}" data-text="${esc(plain([p.title, p.authors.join(' '), p.venue, p.year, p.takeaway].join(' ')).toLowerCase())}">
${thumb(p)}<div><h3>${rich(p.title)}</h3><p class="au">${authors(p)}</p><p class="ve">${cite(p)}</p>${p.takeaway ? `<p class="tk">${rich(p.takeaway)}</p>` : ''}<p class="ln">${links(p)}</p></div></li>`;
const feature = p => `<article class="feat">${thumb(p, true)}<div><p class="ve">${cite(p)}</p><h3>${rich(p.title)}</h3><p class="au">${authors(p)}</p><p class="tk">${rich(p.takeaway)}</p><p class="ln">${links(p)}</p></div></article>`;
const rows = (xs, f) => xs?.length ? `<ul class="rows">${xs.map(f).join('')}</ul>` : '';
const row = (when, what, note, link) => `<li><span class="when">${esc(when)}</span><span><strong>${link ? `<a href="${url(link)}">${rich(what)}</a>` : rich(what)}</strong>${note ? `<br>${rich(note)}` : ''}</span></li>`;
const members = xs => rows(xs, s => row(s.when || '', s.name, s.topic));
const list = xs => rows(xs, s => row(s.when, s.title, s.where, s.url));
// Shows the first few entries and folds the rest
const fold = (xs, n, more) => list(xs.slice(0, n)) + (xs.length > n ? `<details><summary>${more} (${xs.length - n})</summary>${list(xs.slice(n))}</details>` : '');
const block = (title, body) => body ? `<div class="block"><h3>${title}</h3>${body}</div>` : '';

// Bar chart by year. Bars filter the paper list when `filter` is set.
const bars = (data, one, many, filter) => {
  const ys = Object.keys(data).map(Number), y0 = Math.min(...ys), y1 = Math.max(...ys), top = Math.max(...Object.values(data));
  const bar = (_, i) => {
    const y = y0 + i, n = data[y] || 0, tip = `${y}: ${n} ${n === 1 ? one : many}`, fill = `<span style="height:${+(n / top * 100).toFixed(1)}%"></span>`;
    return filter ? `<button type="button" data-y="${y}" aria-pressed="false" ${n ? '' : 'disabled'} aria-label="${tip}" data-tip="${tip}">${fill}</button>` : `<i data-tip="${tip}">${fill}</i>`;
  };
  return `<div class="years" ${filter ? 'role="group" aria-label="Papers per year. Select a year to filter the list."' : `role="img" aria-label="${ys.map(y => `${y}: ${data[y]}`).join(', ')}"`}>${Array.from({ length: y1 - y0 + 1 }, bar).join('')}</div><div class="axis"><span>${y0}</span><span>${y1}</span></div>`;
};
const feats = P.featured.map(id => pubs.find(p => p.id === id) || (() => { throw new Error(`profile.json: featured paper "${id}" is not in publications.json`); })()).sort((a, b) => pubs.indexOf(a) - pubs.indexOf(b));
const inTheme = id => pubs.filter(p => p.themes?.includes(id));
const themes = P.themes.map(t => ({ ...t, papers: inTheme(t.id), file: `${t.id}.html` })).filter(t => t.papers.length);
const papers = n => `${n} ${n === 1 ? 'paper' : 'papers'}`;
const person = { '@type': 'Person', '@id': P.siteUrl + '#me', name: 'Tanuja Mohanty', honorificPrefix: 'Dr.', jobTitle: P.title, url: P.siteUrl, image: P.siteUrl + 'images/portrait.jpg', affiliation: { '@type': 'CollegeOrUniversity', name: P.university, department: { '@type': 'Organization', name: P.school } }, knowsAbout: P.themes.map(t => t.name), sameAs: P.links.filter(l => /^http/.test(l.url)).map(l => l.url) };
const article = p => ({ '@type': 'ScholarlyArticle', headline: plain(p.title), datePublished: String(p.year), author: p.authors.map(a => me(a) ? { '@id': P.siteUrl + '#me' } : { '@type': 'Person', name: a }), isPartOf: p.venue || undefined, sameAs: p.doi ? 'https://doi.org/' + p.doi : undefined });
const nav = [['about', 'About'], ['research', 'Research'], ['group', 'Group'], ['teaching', 'Teaching'], ['service', 'Talks & service'], ['news', 'News'], ['contact', 'Contact']];

// ---- pages ------------------------------------------------------------------
// `file` is '' for the home page. Every page sits at the top level, so relative links work on all of them.
const page = ({ file, title, description, graph, body, note = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url(P.siteUrl + file)}">
<meta property="og:type" content="${file ? 'website' : 'profile'}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url(P.siteUrl + file)}"><meta property="og:image" content="${url(P.siteUrl)}images/portrait.jpg"><meta name="twitter:card" content="summary">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/source-serif-4-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
<script src="site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap"><a class="brand" href="${file ? './' : '#main'}">${esc(P.name)}</a><nav aria-label="Sections">${nav.map(([i, n]) => `<a href="${file ? './' : ''}#${i}"${file && i === 'research' ? ' aria-current="true"' : ''}>${esc(n)}</a>`).join('')}</nav></div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap"><p>Updated ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}.${note}</p></div></footer>
<div id="toast" role="status"></div>
</body></html>`;

const home = `<section class="hero">${lattice()}<div class="wrap"><div class="intro"><h1>${esc(P.name)}</h1><p class="role">${esc(P.title)}, ${esc(P.school)}<br>${esc(P.university)}, New Delhi</p><p class="vision">${rich(P.vision)}</p><p class="quick">${P.links.map(l => `<a href="${url(l.url)}">${esc(l.label)}</a>`).join('')}</p></div>
<img class="portrait" src="images/portrait-620.webp" srcset="images/portrait-380.webp 380w, images/portrait-620.webp 620w" sizes="(max-width:760px) 180px, 300px" width="620" height="620" alt="${esc(P.name)}" fetchpriority="high"></div></section>

<section id="about"><div class="wrap"><h2>About</h2><div class="about"><div class="prose">${P.about.map(x => `<p>${rich(x)}</p>`).join('')}</div>${rows(P.career, c => row(c.when, c.what, c.where))}</div></div></section>

<section id="research"><div class="wrap"><h2>Research themes</h2><ul class="themes">${P.themes.map(t => { const m = themes.find(x => x.id === t.id); return `<li>${sketches[t.id] || ''}<h3>${esc(t.name)}</h3><p>${rich(t.text)}</p>${m ? `<a href="${m.file}" aria-label="${esc(t.name)}: ${papers(m.papers.length)}">${papers(m.papers.length)}</a>` : ''}</li>`; }).join('')}</ul><p class="quick more"><a href="publications.html">See all ${pubs.length} publications</a></p></div></section>

<section id="group"><div class="wrap"><h2>Research group</h2><div class="cols">
<div class="stack">${block('Current scholars', members(grp.current))}
${block('Collaborations', members(grp.collaborations))}</div>
<div>${block('PhD graduates', members(grp.past))}${grp.join ? `<p class="join">${rich(grp.join)}</p>` : ''}</div>
</div></div></section>

<section id="teaching"><div class="wrap"><h2>Teaching</h2>${members(grp.courses).replace('class="rows"', 'class="rows two"')}</div></section>

<section id="service"><div class="wrap"><h2>Talks, grants and service</h2><div class="cols">
<div>${block('Invited talks', fold(act.talks, 5, 'Earlier talks'))}</div>
<div class="stack">${block('Funded projects', fold(act.grants, 3, 'Earlier projects'))}
${block('Academic service', fold(act.service, 3, 'More service'))}
${block('Awards', list(act.awards))}</div>
</div></div></section>

<section id="news"><div class="wrap"><h2>News</h2>${rows(news, n => row(n.when, n.title, n.text, n.url))}</div></section>

<section id="contact"><div class="wrap"><h2>Contact</h2><address>${P.contact.address.map(esc).join('<br>')}</address>${P.contact.email ? `<p><a href="mailto:${esc(P.contact.email)}">${esc(P.contact.email)}</a></p>` : ''}${P.contact.phone ? `<p>${esc(P.contact.phone)}</p>` : ''}</div></section>`;

// Links between the theme pages, with the open one marked
const tabs = file => `<ul class="tabs">${[...themes.map(t => [t.file, t.name, t.papers.length]), ['publications.html', 'All publications', pubs.length]].map(([f, n, c]) => `<li><a href="${f}"${f === file ? ' aria-current="page"' : ''}>${esc(n)} <span>${c}</span></a></li>`).join('')}</ul>`;
const paperList = xs => {
  const count = {};
  xs.forEach(p => count[p.year] = (count[p.year] || 0) + 1);
  return `<form class="filters" role="search" hidden><label>Search<input type="search" name="q" placeholder="Title, author, journal" autocomplete="off"></label><label>Type<select name="type"><option value="">All types</option>${Object.entries(TYPES).filter(([k]) => xs.some(p => p.type === k)).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Year<select name="year"><option value="">All years</option>${Object.keys(count).sort((a, b) => b - a).map(y => `<option>${y}</option>`).join('')}</select></label></form>
<div class="chart" hidden><p>Papers per year. Select a bar to show that year.</p>${bars(count, 'paper', 'papers', true)}</div>
<p class="status"><span id="count" role="status">${papers(xs.length)}</span> <button type="button" id="clear" hidden>Clear filters</button> <a href="publications.bib" download>Download all ${pubs.length} as BibTeX</a></p>
<ol class="pubs" reversed>${xs.map(card).join('\n')}</ol><p id="none" hidden>No papers match these filters. Try a broader search or clear the filters.</p>
<p class="src">Illustrations are drawn for this site to show the material and method. They are not data from the papers.</p>
<p class="quick more"><a href="./#research">Back to research themes</a></p>`;
};
const NOTE = ' Figures are reproduced under the licences shown beside them.';
const pages = [
  { file: '', title: `${P.name} | ${P.school}, JNU`, description: P.description, graph: [person], body: home },
  ...themes.map(t => ({ file: t.file, title: `${t.name} | ${P.name}`, description: plain(t.text), graph: [person, ...t.papers.map(article)], note: NOTE,
    body: `<section class="papers"><div class="wrap"><p class="crumb"><a href="./#research">Research themes</a></p><h1>${esc(t.name)}</h1><p class="lead">${rich(t.text)}</p>${tabs(t.file)}${paperList(t.papers)}</div></section>` })),
  { file: 'publications.html', title: `Publications | ${P.name}`, description: `All ${pubs.length} publications by ${P.name}, newest first.`, graph: [person, ...pubs.map(article)], note: NOTE,
    body: `<section class="papers"><div class="wrap"><p class="crumb"><a href="./#research">Research themes</a></p><h1>Publications</h1>${tabs('publications.html')}
${P.metrics?.length ? `<dl class="metrics">${P.metrics.map(m => `<div><dt>${esc(m.label)}</dt><dd>${esc(m.value)}</dd></div>`).join('')}</dl>${P.citationsPerYear ? `<div class="cites"><p>Citations per year, highest ${Math.max(...Object.values(P.citationsPerYear))}</p>${bars(P.citationsPerYear, 'citation', 'citations')}</div>` : ''}<p class="src">${rich(P.metricsNote)}</p>` : ''}
<h2 class="sub">Selected papers</h2><div class="feats" tabindex="0" role="region" aria-label="Selected papers, scrolls sideways">${feats.map(feature).join('')}</div>
<h2 class="sub">All papers</h2>${paperList(pubs)}</div></section>` }
];

await rm(at('dist'), { recursive: true, force: true });
await mkdir(at('dist'), { recursive: true });
await cp(at('src'), at('dist'), { recursive: true });
await Promise.all(pages.map(p => writeFile(at(`dist/${p.file || 'index.html'}`), page(p))));
await mkdir(at('dist/images/texture'), { recursive: true });
await Promise.all(Object.entries(textures()).map(([n, svg]) => writeFile(at(`dist/images/texture/${n}.svg`), svg)));
await mkdir(at('dist/images/art'), { recursive: true });
await Promise.all(pubs.filter(p => !p.figure).map(p => writeFile(at(`dist/images/art/${p.id}.svg`), illustrate(p))));
await writeFile(at('dist/publications.bib'), pubs.map(bib).join('\n\n') + '\n');
await writeFile(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p => `<url><loc>${esc(P.siteUrl + p.file)}</loc></url>`).join('')}</urlset>`);
await writeFile(at('dist/robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${P.siteUrl}sitemap.xml\n`);
await writeFile(at('dist/.nojekyll'), '');
const skipped = all.length - pubs.length;
console.log(`Built dist/ with ${pubs.length} publications${skipped ? ` (${skipped} drafts left out)` : ''}.`);
