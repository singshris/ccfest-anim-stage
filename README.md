# CC Fest — interactive monogram (standalone)

The `anim-stage` section from the CC Fest homepage, lifted out so it can run and
deploy on its own. Ten modes on one canvas, selected from the button stack.

Everything here is a **verbatim copy** from the main site — no file was edited
during extraction. The only new file is `index.html`, which is the rendered
section wrapped in a minimal page shell.

## Run it

It needs to be served over HTTP, not opened as a file:

```bash
python3 -m http.server 8000
# then open http://127.0.0.1:8000/
```

Opening `index.html` directly with `file://` works for nine of the ten modes,
but **Creativity's scribbles will not draw** — `creativity-scribble.js` loads the
doodles with `fetch()`, which browsers block on `file://`. The console shows
`TypeError: Failed to fetch`. Any static server fixes it.

## Deploy it

A plain static folder — no build step, no dependencies. Upload the whole
directory to GitHub Pages, Netlify, Vercel, S3, or any static host. All paths
are relative, so it works from a subdirectory too.

## What's here

```
index.html                  the section + page shell (the only new file)

styles.css                  base layout primitives
animations.css              the interactive's style layer — all ten modes
redesign.css                site tokens (colours, type scale, spacing)

animations.js               mode switcher, collision palettes, explainer copy
change-sketch.js            Change — p5 polygon morph
celebration-confetti.js     Celebration — p5 confetti cannons
creativity-scribble.js      Creativity — scribble draw-in
coding-power.js             Coding — power-icon signals
interaction.js              reduced motion, p5 canvas lifecycle

assets/p5.min.js
assets/fonts/               Anybody (roman + italic), Overpass Mono
assets/animation/           scribble-1.svg, scribble-3.svg, creative-commons.png
```

Only the assets this section actually references were copied. The fonts are
variable fonts whose filenames contain square brackets — some dev servers
(notably Ruby's WEBrick, which Jekyll uses) return **400** for those and the
type silently falls back. Python's `http.server` and the usual static hosts
serve them fine.

## Notes

Two modes are deliberately non-deterministic, so they will not look identical
between reloads:

- **Collaboration** picks a random colour palette on every Newton's-cradle
  collision, and resets to the default on any mode change.
- **Celebration** and **Change** are live p5 sketches that track the pointer.

Reduced motion is honoured throughout: with `prefers-reduced-motion: reduce`,
the Creativity scribble appears finished rather than drawing in, its idle
wobble is off, and the p5 canvases suspend.

## Keeping it in sync

This is a point-in-time copy. If the section changes upstream, re-copy the
file list above and re-extract the `<section class="anim-stage">…</section>`
block from the site's built `index.html` (the built one — the source is a
Jekyll template and the section contains Liquid that must be rendered first).

Design by Francisca José Rodrigues · Interactives by Shristi Singh
