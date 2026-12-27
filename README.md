# Dr. Tanuja Mohanty: academic website

Website of Dr. Tanuja Mohanty, School of Physical Sciences, Jawaharlal Nehru University.

- **Live address:** https://tanujamohanty.com/ once the domain is connected. Until then, https://tanujajnu.github.io/Tanuja-Portfolio/
- **To check before publishing:** [VERIFY.md](VERIFY.md)

All content is in the `data` folder. You never need to edit the layout to add a paper, talk, student or news item.

| To change | Edit |
| --- | --- |
| Papers | `data/publications.json` |
| Name, title, biography, themes, links, citation figures, selected papers, contact | `data/profile.json` |
| Talks, grants, service, awards | `data/activities.json` |
| Students, collaborations, courses | `data/group.json` |
| News | `data/news.json` |
| Your photo | `src/images/portrait-380.webp`, `portrait-620.webp` and `portrait.jpg` (4:5 shape) |

You can edit any of these on github.com: open the file, click the pencil, then **Commit changes**. The site rebuilds in a minute or two. If something is mistyped, the build stops, the live site stays as it was, and the **Actions** tab shows which entry is wrong.

## Turn the site on (once)

1. In the repository, open **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Build and deploy site**, then **Run workflow** on `main`.

## Add a paper

Copy this into `data/publications.json`, after the opening `[`. Order does not matter, because the site sorts by year.

```json
{
  "id": "2027-short-name",
  "title": "Strain in MoS<sub>2</sub> nanosheets",
  "authors": ["First Author", "Tanuja Mohanty"],
  "venue": "Applied Physics Letters",
  "year": 2027,
  "volume": "130", "issue": "1", "pages": "012345",
  "type": "journal",
  "doi": "10.1063/x.xxxxxxx",
  "themes": ["2d-materials", "ion-beam"],
  "takeaway": "One or two lines on what the paper found."
},
```

- `id` must be unique. `type` is `journal`, `conference`, `chapter`, `review` or `preprint`.
- `themes`: `2d-materials`, `ion-beam`, `surface-electronics`, `nonlinear-optics`, `nanocomposites`, `light-emission`.
- `month` (optional): 1 to 12. Papers are listed newest first by year, then month.
- `art` (optional): what to draw when there is no figure. See below.
- Titles and takeaways may use `<sub>`, `<sup>` and `<i>`.
- Optional: `"pdf": "https://..."` with `"pdfLabel": "Preprint"`, and `"publisher": "https://..."`.
- BibTeX is generated for you.
- To show a paper under Selected papers, add its `id` to `featured` in `data/profile.json`.

### Find new papers automatically

With [Node.js](https://nodejs.org) 20 or later:

```bash
npm run import
```

This lists papers on OpenAlex under your ORCID iD that the site does not have. Add them as drafts with:

```bash
npm run import -- --write
```

Drafts stay off the site until you check them and delete their `"draft": true` line. Expect a few false finds, such as conference abstracts and translated records.

The home page links to one page per theme (such as `2d-materials.html`) and to `publications.html`, which lists everything. A paper appears on the page of each theme in its `themes` list.

## Change a paper's illustration

Papers without a real figure get a drawing made by `scripts/illustrate.mjs` from their `art` list:

```json
"art": ["MoS2", "ion:Ag 100 MeV", "strain:out", "probe"]
```

The first entry is the material: `graphene`, `GO`, `rGO`, `hBN`, `BCN`, `MoS2`, `WS2`, `borophene`, `TiO2`, `SnO2`, `YBCO`, `GaN`, `GaAs`, `GaSb`, `InP`, `Si`, `SiO2`, `sapphire`, `phosphor`, `Alq3`, `PVA`, `protein`, `DNA`, `solution` or `water`. Use a slash for a stack, such as `GO/hBN`. Then add any of:

- `ion:Ag 100 MeV`, `track`, `electrons`, `amorphous`, `implant:N`, `adsorb:O`
- `np:Au x5` (nanoparticles), `qd:Mo#7dffd8`, `grains:Ti`, `coreshell:Fe+B`, `cluster:Ag#ff5a4a`
- `laser:532 nm`, `light`, `light:UV`, `emit:#ff5d73`, `heat:Annealing`, `microwave`, `magnet`, `cold`
- `probe` (Kelvin probe), `strain:out`, `strain:in`, `charge`, `electrode`, `dye:#3f7ff0>#a9d2ff`
- `name:...` for the main label, `text:...` for a corner note

If `art` is missing, the drawing is guessed from the title. A `figure` always replaces the drawing.

## Add a figure

Use a figure only if its licence allows it (for example CC BY) or you have the publisher's permission. Save it in `src/images/figures/`, ideally as WebP about 900 pixels wide, then add this to the paper:

```json
"figure": {
  "file": "2027-strain.webp", "width": 900, "height": 600,
  "alt": "What the figure shows, in words",
  "caption": "The figure's caption from the paper.",
  "credit": "Fig. 2 of A. Author et al., Journal (2027).",
  "license": "CC BY 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
}
```

All of these except `width` and `height` are required, so no figure appears without its credit.

## Preview on your computer

```bash
npm run serve
```

Then open http://localhost:4173. There is nothing to install apart from Node.js.

## How it works

`scripts/build.mjs` turns `data` and `src` into plain HTML in `dist`, and `.github/workflows/deploy.yml` publishes that to GitHub Pages. If the address changes, update `siteUrl` in `data/profile.json`.

Fonts are Source Serif 4 and Source Sans 3 (SIL Open Font License, included in `src/fonts`). Paper figures keep the licences shown beside them.
