/* ─── CC Fest · "Creativity" mode — scribble doodle draw-in ────────────
 * Owner: Shristi
 *
 * Two layers, both drawn in with a pen and nothing else moving:
 * the rough.js hand of the two Cs underneath, the orange doodle on top.
 */

(function () {
  const DRAW_MS = 4000;                                  // the doodle, pen down to pen up
  const DRAW_EASE = 'cubic-bezier(0.3, 0.15, 0.7, 0.85)';
  const REVEAL_STROKE_WIDTH = 14;

  const ROUGH = {
    roughness: 2.8,
    bowing: 1.6,
    fillStyle: 'zigzag',
    fill: '#000',
    fillWeight: 1.6,
    hachureGap: 14,
  };
  const ROUGH_DRAW_MS = 1600;   // one C, pen down to pen up
  const ROUGH_LAG_MS = 220;     // the second C starts this far behind
  const ROUGH_EASE = 'ease-in-out';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SOURCES = {
    left: { url: 'assets/animation/scribble-4.svg', pathId: 'scribbleLeftPath', revealClass: 'cc-scribble-reveal-left' },
    right: { url: 'assets/animation/scribble-2.svg', pathId: 'scribbleRightPath', revealClass: 'cc-scribble-reveal-right' },
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let monogramWrap;
  const sides = [];
  const roughPaths = [];
  // Every animation this mode owns, so leaving it can stop all of them.
  let anims = [];

  function isCreativity() {
    return !!monogramWrap && monogramWrap.dataset.mode === 'creativity';
  }

  async function fetchPathD(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch ' + url + ': ' + res.status);
    const text = await res.text();
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const path = doc.querySelector('path');
    return path.getAttribute('d');
  }

  function injectPath(defs, source, d) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('id', source.pathId);
    path.setAttribute('d', d);
    defs.appendChild(path);
  }

  function setupSide(source) {
    const path = document.getElementById(source.pathId);
    const reveal = document.querySelector('.' + source.revealClass);
    if (!path || !reveal) return null;

    reveal.setAttribute('stroke-width', String(REVEAL_STROKE_WIDTH));
    const len = path.getTotalLength();
    reveal.setAttribute('stroke-dasharray', String(len));
    reveal.style.strokeDashoffset = len;
    return { el: reveal, len: len, delay: 0, duration: DRAW_MS, easing: DRAW_EASE };
  }

  // One pen stroke: the dash closed, then opened. Reduced motion skips
  // the trace and leaves the finished mark.
  function draw(p) {
    if (reduceMotion.matches) {
      p.el.style.strokeDashoffset = 0;
      return;
    }
    p.el.style.strokeDashoffset = p.len;
    anims.push(p.el.animate(
      [{ strokeDashoffset: p.len }, { strokeDashoffset: 0 }],
      { duration: p.duration, delay: p.delay, easing: p.easing, fill: 'both' }
    ));
  }

  function playDrawIn() {
    stop();
    roughPaths.forEach(draw);
    sides.forEach(function (side) { if (side) draw(side); });
  }

  // Cancelling drops the fill, so each pen goes back to its closed dash:
  // nothing of this mode's is still running a frame behind the other nine,
  // and the next visit opens on an unmarked page.
  function stop() {
    anims.forEach(function (a) { a.cancel(); });
    anims = [];
  }

  function watchMode() {
    let was = isCreativity();
    const observer = new MutationObserver(function () {
      const now = isCreativity();
      if (now && !was) playDrawIn();
      else if (!now && was) stop();
      was = now;
    });
    observer.observe(monogramWrap, { attributes: true, attributeFilter: ['data-mode'] });
  }

  function roughenPaths() {
    if (typeof rough === 'undefined') return;        // outline stays clean
    const svg = monogramWrap.querySelector('svg');
    const paths = monogramWrap.querySelectorAll('.cc-path');
    if (!svg || !paths.length) return;

    const rc = rough.svg(svg);
    paths.forEach(function (path, i) {
      const d = path.getAttribute('d');
      if (!d) return;
      // A fixed seed per side: the hand wobbles, but it wobbles the
      // same way every time, so nothing twitches between entries.
      const node = rc.path(d, Object.assign({ seed: 1 + i * 7 }, ROUGH));
      node.setAttribute('class', 'cc-path-rough');
      // Dashed out to its own length, so the mode opens on an unmarked
      // page. rough gives each C a fill pass and an outline pass, and
      // each comes out under its own pen.
      node.querySelectorAll('path').forEach(function (sub) {
        const len = sub.getTotalLength();
        sub.style.strokeDasharray = len;
        sub.style.strokeDashoffset = len;
        roughPaths.push({ el: sub, len: len, delay: i * ROUGH_LAG_MS, duration: ROUGH_DRAW_MS, easing: ROUGH_EASE });
      });
      // Alongside the real path, inside the same box, so it picks up
      // whatever transform that box is carrying.
      path.parentNode.insertBefore(node, path.nextSibling);
    });
    monogramWrap.classList.add('has-rough');
  }

  async function setup() {
    monogramWrap = document.getElementById('monogramWrap');
    const defs = document.getElementById('ccDefs');
    if (!monogramWrap || !defs) return;

    roughenPaths();

    const entries = Object.values(SOURCES);
    const dList = await Promise.all(entries.map((source) => fetchPathD(source.url)));
    entries.forEach((source, i) => injectPath(defs, source, dList[i]));

    sides.push(setupSide(SOURCES.left));
    sides.push(setupSide(SOURCES.right));

    watchMode();
    if (isCreativity()) playDrawIn();
  }

  setup();
})();
