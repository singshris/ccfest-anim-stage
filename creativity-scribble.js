/* ─── CC Fest · "Creativity" mode — the Cs scribbled in ────────────────
 * Owner: Shristi
 *
 * rough.js redraws the two Cs by hand, and both of its passes come out
 * under a pen on every entry to the mode: the outline drawn, then the
 * zigzag scribbled in behind it. Nothing runs in between.
 */

(function () {
  /* The hand, shared by every pass of both Cs. What each pass is filled
   * with is in SIDES below; this is only how the pen behaves. */
  const ROUGH = {
    roughness: 1.8,
    bowing: 3,
    disableMultiStroke: false,
    strokeWidth: 3.6,
    fillWeight: 3.6,
  };

  // Placeholder. The cross-hatch takes var(--muted) from the stylesheet,
  // the way the outline does - rough has to be given some colour to
  // generate a fill at all, and a presentation attribute can't hold a
  // var() token. The value still has to be unique among a side's fills:
  // it is how the fill pass is picked out of what rough hands back.
  const TINT = '#62625e';

  /* Each C, filled in layers from the bottom up, then the outline over
   * the top. The two share a hand and an accent weight and differ in
   * texture: the left scribbled and dotted, the right ruled and crossed. */
  const SIDES = [
    { fills: [
      { fillStyle: 'zigzag', fill: '#f44c2d', hachureGap: 36 },
    ] },
    { fills: [
      { fillStyle: 'hachure', fill: '#FF4AED', hachureGap: 36 },
    ] },
  ];

  const PASS = {
    line: { duration: 800, delay: 0, easing: 'ease-in-out' },
    fill: { duration: 400, delay: 800, easing: 'cubic-bezier(0.3, 0.15, 0.7, 0.85)' },
  };
  const LAG_MS = 220;       // the second C starts this far behind
  const LAYER_LAG_MS = 450; // and each layer this far behind the one under it

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let monogramWrap;
  const pens = [];
  // Every animation this mode owns, so leaving it can stop all of them.
  let anims = [];

  function longestSubpath(el) {
    const probe = document.createElementNS(SVG_NS, 'path');
    el.parentNode.appendChild(probe);
    let max = 0;
    el.getAttribute('d').split(/(?=M)/g).forEach(function (sub) {
      if (!sub.trim()) return;
      probe.setAttribute('d', sub);
      max = Math.max(max, probe.getTotalLength());
    });
    probe.remove();
    return max;
  }

  /* One continuous pen, instead of a start per segment.
   *
   * Rough doesn't trace a path - it perturbs each of the source path's
   * segments on its own and hands each back as a separate subpath. With
   * multi-stroke on it does the whole lot twice, interleaved, so the C's
   * 18 segments come back as 38 pieces in the order segment-1-twice,
   * segment-2-twice, and the pen leaps back the length of a segment to
   * go over it again. Dealt back into laps and joined with a line across
   * the few units rough leaves between one piece and the next, it becomes
   * what it was drawn as: a single stroke travelling the C, once per lap.
   *
   * Only for the outline. The hatching really is separate marks, and
   * joining those would rule lines straight across the glyph. */
  function stitchOutline(el) {
    const subs = el.getAttribute('d').split(/(?=M)/g).filter(function (sub) { return sub.trim(); });
    const lapCount = ROUGH.disableMultiStroke ? 1 : 2;
    const laps = [];
    for (let n = 0; n < lapCount; n++) laps.push([]);
    subs.forEach(function (sub, i) { laps[i % lapCount].push(sub); });
    el.setAttribute('d', [].concat.apply([], laps).join('').replace(/(?!^)M/g, 'L'));
  }

  function isCreativity() {
    return !!monogramWrap && monogramWrap.dataset.mode === 'creativity';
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
    pens.forEach(draw);
  }

  // Cancelling drops the fill, so each pen goes back to its closed dash:
  // nothing of this mode's is still running a frame behind the other nine,
  // and the next visit opens on an unfilled pair of Cs.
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

  // Dashed out to its own length and queued to be swept open. Measured
  // once the path is in the document, so the probe inside longestSubpath
  // has a parent to live in.
  function loadPen(el, spec, delay) {
    const len = longestSubpath(el);
    el.style.strokeDasharray = len;
    el.style.strokeDashoffset = len;
    pens.push({ el: el, len: len, duration: spec.duration, delay: delay, easing: spec.easing });
  }

  function roughenPaths() {
    if (typeof rough === 'undefined') return;        // outline stays clean
    const svg = monogramWrap.querySelector('svg');
    const paths = monogramWrap.querySelectorAll('.cc-path');
    if (!svg || !paths.length) return;

    const rc = rough.svg(svg);
    paths.forEach(function (path, i) {
      const d = path.getAttribute('d');
      const side = SIDES[i];
      if (!d || !side) return;
      // A fixed seed per side: the hand wobbles, but it wobbles the same
      // way every time, so nothing twitches between entries. Every pass of
      // one C shares it, so the layers sit inside the same wobbly edge.
      const seed = 1 + i * 7;
      const node = document.createElementNS(SVG_NS, 'g');
      node.setAttribute('class', 'cc-path-rough');

      /* One rough call per layer. Each hands back a group holding a fill
       * pass and an outline pass; only the fill is kept, picked out by the
       * colour rough wrote on it, so the outline is drawn once rather than
       * once per layer. Appended in order, and SVG paints in order, so the
       * list reads bottom to top. */
      const laid = [];
      side.fills.forEach(function (fill) {
        const made = rc.path(d, Object.assign({ seed: seed }, ROUGH, fill));
        const el = [].slice.call(made.querySelectorAll('path'))
          .filter(function (p) { return p.getAttribute('stroke') === fill.fill; })[0];
        if (!el) return;
        el.setAttribute('class', 'cc-rough-fill' + (fill.tint ? ' cc-rough-tint' : ''));
        node.appendChild(el);
        laid.push(el);
      });

      const outline = rc.path(d, Object.assign({ seed: seed }, ROUGH)).querySelector('path');
      outline.setAttribute('class', 'cc-rough-line');
      stitchOutline(outline);
      node.appendChild(outline);

      // Alongside the real path, inside the same box, so it picks up
      // whatever transform that box is carrying.
      path.parentNode.insertBefore(node, path.nextSibling);

      loadPen(outline, PASS.line, PASS.line.delay + i * LAG_MS);
      laid.forEach(function (el, layer) {
        loadPen(el, PASS.fill, PASS.fill.delay + layer * LAYER_LAG_MS + i * LAG_MS);
      });
    });
    monogramWrap.classList.add('has-rough');
  }

  function setup() {
    monogramWrap = document.getElementById('monogramWrap');
    if (!monogramWrap) return;

    roughenPaths();
    watchMode();
    if (isCreativity()) playDrawIn();
  }

  setup();
})();
