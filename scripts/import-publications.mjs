// Find papers that are not yet in data/publications.json.
//   npm run import            list what is new (changes nothing)
//   npm run import -- --write add the new papers, marked "draft": true
// Sources: OpenAlex (by ORCID iD) with Crossref for the bibliographic record.
// Drafts are left out of the site until you check them and remove the "draft" line.
import { readFile, writeFile } from 'node:fs/promises';
const file = new URL('../data/publications.json', import.meta.url);
const profile = JSON.parse(await readFile(new URL('../data/profile.json', import.meta.url)));
const pubs = JSON.parse(await readFile(file));
const norm = s => (s || '').toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]/g, '');
const doiOf = s => (s || '').toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
const haveDoi = new Set(pubs.map(p => doiOf(p.doi)).filter(Boolean));
const haveTitle = new Set(pubs.map(p => norm(p.title)));
const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'academic-portfolio-importer/1.0', Accept: 'application/json' } }); if (!r.ok) throw new Error(`${r.status} from ${new URL(u).host}`); return r.json(); };

const works = [];
for (let n = 1; ; n++) {
  const page = await get(`https://api.openalex.org/works?filter=author.orcid:${profile.orcid}&per-page=100&page=${n}`);
  works.push(...page.results);
  if (!page.results.length || works.length >= page.meta.count) break;
}
const fresh = works.filter(w => w.title && !haveDoi.has(doiOf(w.doi)) && !haveTitle.has(norm(w.title)));
console.log(`${works.length} works on OpenAlex, ${fresh.length} not in data/publications.json`);
for (const w of fresh) {
  const doi = doiOf(w.doi);
  let c = {};
  if (doi) try { c = (await get(`https://api.crossref.org/works/${encodeURIComponent(doi)}`)).message; } catch (e) { console.warn(`  Crossref: ${e.message} for ${doi}`); }
  const p = {
    id: `${w.publication_year}-${norm(w.title).slice(0, 32)}`,
    draft: true,
    title: (c.title?.[0] || w.title).replace(/\s+/g, ' ').trim(),
    authors: c.author?.length ? c.author.map(a => [a.given, a.family].filter(Boolean).join(' ') || a.name) : w.authorships.map(a => a.author.display_name),
    venue: c['container-title']?.[0] || w.primary_location?.source?.display_name || '',
    year: c.issued?.['date-parts']?.[0]?.[0] || w.publication_year,
    volume: c.volume || w.biblio?.volume || '', issue: c.issue || w.biblio?.issue || '',
    pages: c.page || c['article-number'] || w.biblio?.first_page || '',
    type: /proceedings/.test(c.type || w.type) ? 'conference' : /chapter/.test(c.type || w.type) ? 'chapter' : /preprint|posted/.test(c.type || w.type) ? 'preprint' : 'journal',
    doi, themes: [], takeaway: ''
  };
  console.log(`  ${p.year}  ${p.title}  ${doi ? `(${doi})` : '(no DOI)'}`);
  pubs.push(p);
}
if (process.argv.includes('--write') && fresh.length) {
  await writeFile(file, JSON.stringify(pubs, null, 2) + '\n');
  console.log('Added as drafts. Check each one, set its themes, then delete its "draft" line.');
}
