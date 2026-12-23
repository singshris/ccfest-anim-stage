/* ─── CC Fest · "Coding" mode — punch-card pixelation ──────────────────
 * Owner: Shristi
 *
 * Each C sits in a square box in this mode (animations.css turns on the
 * .cc-path-pad spacer that squares it up). On entering the mode the box
 * is divided into an N x N grid and coarsened every STEP_MS - 128, 64,
 * 32, 16, 8 - so the C aliases down into the punch card.
 *
 * A level is just divs in a CSS grid, .grid-on or .grid-off, so the
 * colours and the rule live in the stylesheet and a later hover is a
 * plain :hover. Whether a cell is on is one isPointInFill call against
 * the path itself - no canvas, no pixel buffer. */

(function () {
  const LEVELS = [ 64, 32, 16, 8];
  const STEP_MS = 800;        // between one grid and the next
  const REVEAL_MS = 1100;
  const SHIFT = 53.5;
  const VIEW_W = 1167;
  const VIEW_H = 687;

  const LEFT_CARD = [
    '00111110',
    '01111110',
    '11111100',
    '11100000',
    '11100000',
    '11111100',
    '01111110',
    '00111110',
  ];

  let wrap, host;
  let cards = [];
  let level = 0;
  let timer = null;

  const isCoding = () => !!wrap && wrap.dataset.mode === 'coding';

  /* ── Where each card sits ──────────────────────────────────────── */

  // sx/sy is where the C actually is, which is where it gets sampled.
  // x/y is where the card is placed, once the slide has moved it. The
  // C travels with its box, so its place inside the square is the same
  // either way - sampling through the moved box would cancel the move.
  function boxFor(pathEl, shift) {
    const bb = pathEl.getBBox();
    const size = Math.max(bb.width, bb.height);
    const sx = bb.x - (size - bb.width) / 2;
    const sy = bb.y - (size - bb.height) / 2;
    return { sx, sy, x: sx + shift, y: sy, size };
  }

  /* ── Which cells are punched ───────────────────────────────────── */

  function sample(pathEl, box, n) {
    const bits = new Uint8Array(n * n);
    const step = box.size / n;
    const pt = { x: 0, y: 0 };
    for (let r = 0; r < n; r++) {
      pt.y = box.sy + (r + 0.5) * step;
      for (let c = 0; c < n; c++) {
        pt.x = box.sx + (c + 0.5) * step;
        bits[r * n + c] = pathEl.isPointInFill(pt) ? 1 : 0;
      }
    }
    return bits;
  }

  function fromRows(rows) {
    const n = rows.length;
    const bits = new Uint8Array(n * n);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) bits[r * n + c] = rows[r][c] === '1' ? 1 : 0;
    }
    return bits;
  }

  function bits(card, n) {
    if (card.rows && card.rows.length === n) return fromRows(card.rows);
    if (!card.cache[n]) card.cache[n] = sample(card.path, card.box, n);
    return card.cache[n];
  }

  /* ── Building a level ──────────────────────────────────────────── */

  const pc = (v, of) => (v / of * 100) + '%';

  function render() {
    const n = LEVELS[level];
    const last = level === LEVELS.length - 1;
    host.textContent = '';

    for (const card of cards) {
      const on = bits(card, n);
      const el = document.createElement('div');
      el.className = 'cc-card' + (last ? ' has-rule' : '');
      el.style.left = pc(card.box.x, VIEW_W);
      el.style.top = pc(card.box.y, VIEW_H);
      el.style.width = pc(card.box.size, VIEW_W);
      el.style.height = pc(card.box.size, VIEW_H);
      el.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';
      el.style.gridTemplateRows = 'repeat(' + n + ', 1fr)';

      const frag = document.createDocumentFragment();
      for (let i = 0; i < on.length; i++) {
        const cell = document.createElement('div');
        cell.className = on[i] ? 'grid-on' : 'grid-off';
        frag.appendChild(cell);
      }
      el.appendChild(frag);
      host.appendChild(el);
    }
  }

  /* ── The run ───────────────────────────────────────────────────── */

  function step() {
    if (level < LEVELS.length - 1) {
      level++;
      render();
      timer = setTimeout(step, STEP_MS);
    }
  }

  function start() {
    stop();
    if (!cards.length) {
      cards = [
        [document.querySelector('.cc-path-left'), -SHIFT, LEFT_CARD],
        [document.querySelector('.cc-path-right'), SHIFT, null],
      ].filter(c => c[0]).map(function (c) {
        return { path: c[0], box: boxFor(c[0], c[1]), rows: c[2], cache: {} };
      });
    }
    // Sit out the outline and the slide, then take the shape over.
    timer = setTimeout(function () {
      wrap.classList.add('is-pixelating');
      level = 0;
      render();
      timer = setTimeout(step, STEP_MS);
    }, REVEAL_MS);
  }

  function stop() {
    clearTimeout(timer);
    timer = null;
    if (wrap) wrap.classList.remove('is-pixelating');
    if (host) host.textContent = '';
  }

  function setup() {
    wrap = document.getElementById('monogramWrap');
    host = document.getElementById('codingGrid');
    if (!wrap || !host) return;

    let was = isCoding();
    new MutationObserver(function () {
      const now = isCoding();
      if (now && !was) start();
      else if (!now && was) stop();
      was = now;
    }).observe(wrap, { attributes: true, attributeFilter: ['data-mode'] });

    if (was) start();
  }

  setup();
})();
