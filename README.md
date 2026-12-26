# Portfolio: Manish Jaju

Static site, no build step.

## Deploy
Easiest: open https://vercel.com/drop and drag this zip (or the unzipped folder) onto the page.
Or push the folder to a GitHub repo and import it in Vercel (Framework preset: Other, no build command).

## Preview locally
    python3 -m http.server 8000     # then open http://localhost:8000

## Edit
- The page is generated, but you can edit index.html directly: text, projects, certificates
- Colours: the variables at the top of style.css (the :root block)
- Demo logic: lib.js (check with `node test.js`), page behaviour: app.js
- New certificate: add the image to assets/certs and copy one <li> block in index.html
- Résumé: replace assets/Manish-Jaju-Resume.pdf

## Before you go live
- Share image: in index.html, change `content="og.jpg"` (og:image) to the full address, e.g. `https://yourname.vercel.app/og.jpg`. LinkedIn and WhatsApp need the full address.
- Videos and screenshots under assets/media came from the real tools running locally.

## Your photo
Save your photo as `assets/me.jpg` (portrait, about 680 x 850 px or larger, under 300 KB). It replaces the "MJ" placeholder automatically. No code change needed.

## Themes
The site follows the visitor's light or dark setting, and the button in the header switches it (the choice is remembered).
All colours are at the top of `style.css`. The page text lives in the generator, so ask for edits or change `index.html` directly.
