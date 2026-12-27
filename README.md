# Haris Shakeel — portfolio

Personal portfolio of M. Haris Shakeel, Salesforce developer and solution architect. Live at **https://harisshakeel.netlify.app** (Netlify deploys `main`; GitHub Pages also builds from `main`).

## What's here

| Path | What it is |
|---|---|
| `index.html`, `style.css`, `main.js` | The site (v3, Dec 2026): animated network hero (canvas), GSAP ScrollTrigger for the horizontal case studies and pinned release pipeline; no build step |
| `MY_Resume.pdf` | The résumé linked from the site, built from `resume/` |
| `resume/haris-shakeel-resume.tex` | Résumé source in LaTeX (two pages; the site links this one) |
| `resume/haris-shakeel-resume-1page.tex` | One-page version for applications that ask for it |
| `haris-headshot.jpg`, `haris-signature-photo.png` | Photos (site and email signature) |

## Run locally

```bash
python -m http.server 4173
```

Then open http://localhost:4173.

## Update the résumé

```bash
cd resume
pdflatex haris-shakeel-resume.tex
cp haris-shakeel-resume.pdf ../MY_Resume.pdf
```

## Earlier versions

- Tag `v1-design`: the original Three.js/GSAP design.
- Tag `v1.1-content`: the original design with the 2026 content and numbers.
- Tag `v2-editorial`: the light editorial redesign.

Check out a tag to see or restore it, e.g. `git checkout v1-design`.

## Publishing

Work on a branch and open a pull request: Netlify builds a deploy preview for it. Merging into `main` publishes the site.
