/* ─── CC Fest · "Coding" mode — punch-card pixelation ──────────────────
 * Owner: Shristi
 */

(function () {
  const LEVELS = [ 64, 32, 16, 8];
  const STEP_MS = 800;
  // The 8 x 8 Cs hold this long on their own before the card states itself.
  const CARD_MS = 1200;
  const REVEAL_MS = 1100;
  const SHIFT = 53.5;
  const VIEW_W = 1167;
  const VIEW_H = 687;

  // The finished card is set by hand rather than sampled
  const CARD = [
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
  let revealed = false;       // the beat AFTER the 8 x 8 cells land
  let timer = null;

  const isCoding = () => !!wrap && wrap.dataset.mode === 'coding';

  /* ── Where each card sits ──────────────────────────────────────── */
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

  function addIndex(frag, n, top) {
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'cc-index';
      d.textContent = top ? String(i + 1) : String.fromCharCode(65 + i);
      frag.appendChild(d);
    }
  }

  function render() {
    const n = LEVELS[level];
    const last = level === LEVELS.length - 1;
    host.textContent = '';

    for (let ci = 0; ci < cards.length; ci++) {
      const card = cards[ci];
      const on = bits(card, n);
      const el = document.createElement('div');
      el.className = 'cc-card'
        + (last ? ' has-rule' : '')
        + (last && !revealed ? ' is-bare' : '');
      el.style.left = pc(card.box.x, VIEW_W);
      el.style.width = pc(card.box.size, VIEW_W);
      el.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';

      if (last) {
        const pad = 'var(--cc-index-pad)';
        el.style.top = 'calc(' + pc(card.box.y, VIEW_H) + ' - ' + pad + ')';
        el.style.height = 'calc(' + pc(card.box.size, VIEW_H) + ' + 2 * ' + pad + ')';
        el.style.gridTemplateRows = pad + ' repeat(' + n + ', 1fr) ' + pad;
      } else {
        el.style.top = pc(card.box.y, VIEW_H);
        el.style.height = pc(card.box.size, VIEW_H);
        el.style.gridTemplateRows = 'repeat(' + n + ', 1fr)';
      }

      const frag = document.createDocumentFragment();
      if (last) addIndex(frag, n, true);
      for (let i = 0; i < on.length; i++) {
        const cell = document.createElement('div');
        cell.className = on[i] ? 'grid-on' : 'grid-off';
        if (last && on[i]) cell.style.setProperty('--p', ci);
        frag.appendChild(cell);
      }
      if (last) addIndex(frag, n, false);
      el.appendChild(frag);
      if (last && revealed) wire(el);
      host.appendChild(el);
    }
  }

  function checkFull() {
    const all = host.querySelectorAll('.grid-on').length;
    const open = host.querySelectorAll('.grid-on.is-punched').length;
    host.classList.toggle('is-full', all > 0 && open === all);
  }

  function wire(el) {
    el.addEventListener('pointerover', function (e) {
      if (!e.target.classList.contains('grid-on')) return;
      e.target.classList.add('is-punched');
      checkFull();
    });
    el.addEventListener('pointerdown', function () {
      const open = el.querySelectorAll('.is-punched');
      for (let i = 0; i < open.length; i++) open[i].classList.remove('is-punched');
      checkFull();
    });
  }

  /* ── The run ───────────────────────────────────────────────────── */

  // Dropping .is-bare is the whole reveal: instant, like a statement.
  function reveal() {
    revealed = true;
    const bare = host.querySelectorAll('.is-bare');
    for (let i = 0; i < bare.length; i++) {
      bare[i].classList.remove('is-bare');
      wire(bare[i]);
    }
  }

  function step() {
    if (level < LEVELS.length - 1) {
      level++;
      render();
      const last = level === LEVELS.length - 1;
      timer = setTimeout(last ? reveal : step, last ? CARD_MS : STEP_MS);
    }
  }

  function start() {
    stop();
    if (!cards.length) {
      cards = [
        [document.querySelector('.cc-path-left'), -SHIFT, CARD],
        [document.querySelector('.cc-path-right'), SHIFT, CARD],
      ].filter(c => c[0]).map(function (c) {
        return { path: c[0], box: boxFor(c[0], c[1]), rows: c[2], cache: {} };
      });
    }
    // Sit out the outline and the slide, then take the shape over.
    timer = setTimeout(function () {
      wrap.classList.add('is-pixelating');
      level = 0;
      revealed = false;
      render();
      timer = setTimeout(step, STEP_MS);
    }, REVEAL_MS);
  }

  function stop() {
    clearTimeout(timer);
    timer = null;
    if (wrap) wrap.classList.remove('is-pixelating');
    if (host) {
      host.classList.remove('is-full');
      host.textContent = '';
    }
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
