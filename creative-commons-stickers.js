/* ─── CC Fest · "Creative Commons" mode — the sticker cluster ──────────
 * Owner: Shristi
*/

(function () {
  const MODE = 'creative-commons';
  const SYMBOL = '#ccSticker';
  const VIEWBOX = '0 0 496 496';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  //      col,     x,        y,         size,     rot,       p
  const STICKERS = [
    [50,       286.721,  773.061,   383.298,  -15,        1],
    [50,       371.522,  438.522,   384.606,  -15,        1],
    [25,       219.0895, 686.4995,  284.957,   -9.78,    -1],
    [100 / 6,  286.3965, 427.2265,  405.34,    18.21,     1],
    [500 / 6,  218.2135, 815.0435,  321.595,   18.07,    -1],
    [200 / 3,  191.8155, 113.3455,  200.018, -131.34,     1],
    [0,         -1.0475, 372.0325,  294.955,   21.94,     1],
    [100 / 6,  114.7555, 757.1355,  172.794,  136.24,     1],
  ];

  const HERO = [50, 0, 540, 496, 0, 1];
  const HERO_DEPTH = 3;

  const FRAME_W = 1920;
  const centreX = (col, x) => (col / 100) * FRAME_W + x;

  function placementOrder(rows) {
    const hx = centreX(HERO[0], HERO[1]);
    const hy = HERO[2];
    const byDistance = rows
      .map((row, i) => ({ i, d: Math.hypot(centreX(row[0], row[1]) - hx, row[2] - hy) }))
      .sort((a, b) => a.d - b.d);
    const order = new Array(rows.length);
    byDistance.forEach((entry, place) => { order[entry.i] = place; });
    return order;
  }

  function build(layer) {
    const slots = [];
    const order = placementOrder(STICKERS);
    // Paint order: the table, with the hero dropped into its Figma slot.
    const rows = STICKERS.map((row, i) => [row, order[i], false]);
    rows.splice(HERO_DEPTH, 0, [HERO, 0, true]);

    const frag = document.createDocumentFragment();

    rows.forEach(function (entry) {
      const [[col, x, y, size, rot, p], place, isHero] = entry;

      const slot = document.createElement('div');
      slot.className = 'cc-cluster-sticker' + (isHero ? ' cc-hero-sticker' : '');
      slot.setAttribute('aria-hidden', 'true');
      slot.style.setProperty('--col', col + '%');
      slot.style.setProperty('--x', x);
      slot.style.setProperty('--y', y);
      slot.style.setProperty('--s', size);
      slot.style.setProperty('--r', rot + 'deg');
      slot.style.setProperty('--i', place);
      slot.style.setProperty('--p', p);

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
      slots.push(slot);
    });

    layer.appendChild(frag);
    return slots;
  }

  /* ── Taking them off, and putting them back ─────────────────────*/
  function wirePeeling(layer, slots) {
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'cc-reset';
    reset.textContent = '\u21BB';
    reset.setAttribute('aria-label', 'Put the stickers back');
    layer.appendChild(reset);

    let gone = 0;

    function putBack() {
      if (!gone) return;
      layer.classList.add('is-resetting');
      layer.classList.remove('is-empty');
      slots.forEach((slot) => slot.classList.remove('is-peeled'));
      void layer.offsetWidth; 
      layer.classList.remove('is-resetting');
      gone = 0;
    }

    slots.forEach(function (slot) {
      slot.addEventListener('pointerdown', function () {
        if (slot.classList.contains('is-peeled')) return;
        slot.classList.add('is-peeled');
        if (++gone === slots.length) layer.classList.add('is-empty');
      });
    });

    reset.addEventListener('click', putBack);
    return putBack;
  }

  /* ── Landing the shrink on the hero ────────────────────────────────*/
  const STICKER_PER_MONO = 1.824959;

  function sizeHero() {
    const stage = document.querySelector('.anim-stage');
    const wrap = document.getElementById('monogramWrap');
    if (!stage || !wrap) return;

    const monoW = wrap.getBoundingClientRect().width;
    const stageW = stage.getBoundingClientRect().width;
    if (!monoW || !stageW) return;

    const heroW = HERO[3] * (stageW / FRAME_W);
    stage.style.setProperty(
      '--hero-scale',
      (heroW / (STICKER_PER_MONO * monoW)).toFixed(6)
    );
  }

  function init() {
    const layer = document.getElementById('stickerCluster');
    if (!layer) return;
    if (!document.querySelector(SYMBOL)) return;  
    if (layer.firstElementChild) return;  

    const putBack = wirePeeling(layer, build(layer));
    const stage = document.querySelector('.anim-stage');
    if (stage && typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        if (stage.dataset.mode !== MODE) putBack();
      }).observe(stage, { attributes: true, attributeFilter: ['data-mode'] });
    }

    sizeHero();
    const remeasure = () => sizeHero();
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
