/* ─── CC Fest · "Creative Commons" mode — the sticker cluster ──────────
 * Owner: Shristi
 *
 * Each row is one sticker, in PAINT order (first = furthest back):
 *
 *   col   percentage of the layer the centre sits at
 *   x     nudge off that column, in --u
 *   y     centre, in --u, down from the top of the 1920x1080 frame
 *   size  width of the sticker, in --u
 *   rot   degrees
 *
 * Hovering a sticker folds it up and peels it off the stage; that lives
 * in animations.css, and the only thing set per sticker here is --p,
 * the direction it peels in.
 *
 * The order stickers get PLACED in is derived, not written down: they
 * appear nearest-to-hero first, so the cluster grows outward. Reorder
 * the table to change what overlaps what; that leaves the timing alone. */

(function () {
  const MODE = 'creative-commons';
  const SYMBOL = '#ccSticker';
  const VIEWBOX = '0 0 496 496';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  //      col,     x,        y,         size,     rot
  const STICKERS = [
    [50,       286.721,  773.061,   383.298,  -15],
    [50,       371.522,  438.522,   384.606,  -15],
    [25,       219.0895, 686.4995,  284.957,   -9.78],
    [100 / 3,  348,      540,       496,        0],      // the hero
    [100 / 6,  286.3965, 427.2265,  405.34,    18.21],
    [500 / 6,  218.2135, 815.0435,  321.595,   18.07],
    [200 / 3,  191.8155, 113.3455,  200.018, -131.34],
    [0,         -1.0475, 372.0325,  294.955,   21.94],
    [100 / 6,  114.7555, 757.1355,  172.794,  136.24],
  ];

  const FRAME_W = 1920;
  const centreX = (col, x) => (col / 100) * FRAME_W + x;

  // The hero is the one that is not turned at all; everything is placed
  // outward from it.
  function placementOrder(rows) {
    const hero = rows.find((r) => r[4] === 0) || rows[0];
    const hx = centreX(hero[0], hero[1]);
    const hy = hero[2];
    const byDistance = rows
      .map((row, i) => ({ i, d: Math.hypot(centreX(row[0], row[1]) - hx, row[2] - hy) }))
      .sort((a, b) => a.d - b.d);
    const order = new Array(rows.length);
    byDistance.forEach((entry, place) => { order[entry.i] = place; });
    return order;
  }

  function build(layer) {
    const order = placementOrder(STICKERS);
    const frag = document.createDocumentFragment();

    STICKERS.forEach(function (row, i) {
      const [col, x, y, size, rot] = row;

      const slot = document.createElement('div');
      slot.className = 'cc-cluster-sticker';
      slot.style.setProperty('--col', col + '%');
      slot.style.setProperty('--x', x);
      slot.style.setProperty('--y', y);
      slot.style.setProperty('--s', size);
      slot.style.setProperty('--r', rot + 'deg');
      slot.style.setProperty('--i', order[i]);

      // Which way this one peels on hover. Alternating gives the
      // cluster some variety; any rule that lands on 1 or -1 will do.
      slot.style.setProperty('--p', i % 2 ? -1 : 1);

      const peel = document.createElement('div');
      peel.className = 'cc-peel';

      const inner = document.createElement('div');
      inner.className = 'cc-peel-inner';

      const face = document.createElement('div');
      face.className = 'cc-peel-face';

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'cc-cluster-art');
      svg.setAttribute('viewBox', VIEWBOX);
      svg.setAttribute('aria-hidden', 'true');

      const use = document.createElementNS(SVG_NS, 'use');
      use.setAttribute('href', SYMBOL);

      svg.appendChild(use);
      face.appendChild(svg);

      // Painted after the face, so the turned-over part covers the part
      // still stuck down.
      const back = document.createElement('div');
      back.className = 'cc-peel-back';

      inner.appendChild(face);
      inner.appendChild(back);
      peel.appendChild(inner);
      slot.appendChild(peel);

      const hit = document.createElement('div');
      hit.className = 'cc-peel-hit';
      slot.appendChild(hit);

      frag.appendChild(slot);
    });

    layer.appendChild(frag);
  }

  /* ── Landing the shrink on the hero ────────────────────────────────
   * The monogram shrinks into the cluster's hero and then hands over to
   * it. For that swap to be invisible the two have to agree on size AND
   * centre, which CSS alone cannot arrange: the monogram is sized from
   * --mono-w (vmin-based) and the cluster from its own width, and
   * calc() will not divide one length by another.
   *
   * So measure instead. .cc-sticker is a <use> 496 units wide placed at
   * scale(4.293767) inside a 1167-wide viewBox, giving its untransformed
   * width; the hero's box is read straight off the DOM, so re-ordering
   * or resizing the table above needs no change here.
   *
   * The disc's centre sits slightly below the viewBox centre (the Cs are
   * higher in the artwork than the ring is), and .cc-mono scales about
   * its own centre, so that offset scales too and is folded in below. */
  const STICKER_IN_VIEWBOX = (496 * 4.293767) / 1167; // 1.82494
  const DISC_OFFSET_X = 0.45;   // viewBox units, disc centre vs box centre
  const DISC_OFFSET_Y = 10.74;
  const VIEWBOX_W = 1167;

  function matchShrinkToHero() {
    const stage = document.querySelector('.anim-stage');
    const wrap = document.getElementById('monogramWrap');
    const hero = STICKERS.find((row) => row[4] === 0);
    if (!stage || !wrap || !hero) return;

    const w = wrap.getBoundingClientRect();
    const st = stage.getBoundingClientRect();
    if (!w.width || !st.width) return;

    // Where the hero WILL be. 
    const [col, x, y, size] = hero;
    const u = st.width / FRAME_W;
    const heroW = size * u;
    const heroCx = st.x + (col / 100) * st.width + x * u;
    const heroCy = st.y + st.height / 2 + (y - 540) * u;

    const natural = STICKER_IN_VIEWBOX * w.width; // sticker width at scale 1
    const scale = heroW / natural;
    const perUnit = (w.width / VIEWBOX_W) * scale;

    stage.style.setProperty('--hero-scale', scale.toFixed(6));
    stage.style.setProperty(
      '--hero-dx',
      (heroCx - (w.x + w.width / 2) - DISC_OFFSET_X * perUnit).toFixed(3) + 'px'
    );
    stage.style.setProperty(
      '--hero-dy',
      (heroCy - (w.y + w.height / 2) - DISC_OFFSET_Y * perUnit).toFixed(3) + 'px'
    );
  }

  function init() {
    const layer = document.getElementById('stickerCluster');
    if (!layer) return;
    if (!document.querySelector(SYMBOL)) return; // nothing to point at
    if (!layer.firstElementChild) build(layer);

    matchShrinkToHero();
    const remeasure = () => matchShrinkToHero();
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(remeasure).observe(document.documentElement);
    } else {
      addEventListener('resize', remeasure);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
