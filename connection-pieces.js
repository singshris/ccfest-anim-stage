/* ─── CC Fest · Connection: the opening split ──────────────────────────
 * Owner: Shristi
 *
 * The mark is made of 7 pieces that pull apart on hover and spring back
 * when the pointer leaves (the paths for both states live in
 * animations.css). Hover is a secret, though: nothing about a mark sitting
 * still says "point at me and I come apart". So the mode plays the trick
 * once, by itself, the moment it is picked — the pieces are already apart
 * when the layer appears, hold there for a beat, then join up. Whoever is
 * watching has now seen the two states and knows there is something to
 * point at.
 *
 * All this file does is put .is-split on the layer and take it off again;
 * animations.css owns every path, duration and easing.
 * ─────────────────────────────────────────────────────────────────────── */

(function () {
  const MODE = 'connection';
  const HOLD = 1000;  // a second apart before they join — the brief asked for a beat you can read

  const layer = document.getElementById('connectionCanvas');
  const wrap = document.getElementById('monogramWrap');
  if (!layer || !wrap) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let timer = 0;

  function clear() {
    if (timer) { clearTimeout(timer); timer = 0; }
    layer.classList.remove('is-split', 'is-instant');
  }

  function playIntro() {
    clear();
    // Reduced motion gets the mark whole and still: a shape that bursts apart
    // unasked is exactly the kind of motion that setting is turning down.
    if (reduceMotion.matches) return;

    // .is-instant suppresses the transition for this one placement, so the
    // pieces *start* apart. Without it the first frame would be the assembled
    // mark gliding outward, which gives away the ending before the beat.
    layer.classList.add('is-instant', 'is-split');
    layer.getBoundingClientRect();  // flush the split state into a style recalc
    layer.classList.remove('is-instant');

    // Dropping .is-split hands the pieces back to the transition in
    // animations.css, per-piece delays and all, so they cascade home.
    timer = setTimeout(function () {
      timer = 0;
      layer.classList.remove('is-split');
    }, HOLD);
  }

  function sync() {
    if (wrap.dataset.mode === MODE) playIntro();
    else clear();
  }

  // animations.js writes data-mode with setAttribute on every pick, so this
  // fires even when connection is re-picked while already showing — clicking
  // the button again replays the split, which is the obvious thing to try.
  new MutationObserver(sync).observe(wrap, { attributes: true, attributeFilter: ['data-mode'] });

  // Hold the beat while the tab is in the background. Background timers still
  // run (throttled), so without this the pieces would quietly join up off
  // screen and the one demonstration of the trick would be spent on nobody.
  document.addEventListener('visibilitychange', function () {
    if (wrap.dataset.mode !== MODE || !layer.classList.contains('is-split')) return;
    if (document.hidden) {
      if (timer) { clearTimeout(timer); timer = 0; }
    } else if (!timer) {
      timer = setTimeout(function () {
        timer = 0;
        layer.classList.remove('is-split');
      }, HOLD);
    }
  });

  sync();  // in case the markup already opens on connection
})();
