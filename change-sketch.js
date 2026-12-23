/* ─── CC Fest · "Change" mode — p5.js polygon morph ────────────────────
 * Owner: Shristi
 * hides the static .cc-path Cs and reveals #changeCanvas (an .fx-layer*/
// Fractions of #monogramWrap, which carries aspect-ratio 1167/687
// while .cc-mono is width:100%, so the viewBox maps onto that box 1:1
// and these are the base path's own numbers over 1167 (687 for the y):
// centres (343.5, 343.5) and (923.5, 343.5), outer radius 343.5.
const CC_LEFT_X = 0.294344;
const CC_RIGHT_X = 0.791345;
const CC_CENTER_Y = 0.5;
const CC_RADIUS = 0.294344;
const GAP_ANGLE = Math.PI / 2;
const EDGE_SAFE_ZONE = 80;

const R_MIN = 50;
// The ceiling belongs to the OUTERMOST layer, not the core - past 500
// the two Cs start overlapping each other oddly. R_MAX below is what
// that leaves the core, once the stack of bands outside it is paid for.
const R_OUTER_MAX = 400;
const RING_RATIO = 0.644997;

// Layering. The core C, then copies sitting progressively further out
// and running progressively further behind it, each in its own colour.
// Drawn back to front, so the core stays on top and each
// copy shows as a LAYER_STEP-wide band outside the one in front.
const LAYERS = 4;
const LAYER_STEP = 12;    // px each copy sits outside the one in front
const LAYER_LAG = 2;     // frames each copy runs behind it

const LAYER_COLORS = ['#f44c2d', '#FF4AED',  '#9423FA', '#f9d531',];

// Declared here, below the layer constants it reads: how far the core
// can grow before the outermost band hits R_OUTER_MAX.
const R_MAX = R_OUTER_MAX - (LAYERS - 1) * LAYER_STEP;

// Mouse lean. mouseY already drives the polygon resolution, so the
// pointer's x is what is left to steer the stack with.
const SKEW_MAX = 60;      // px the outermost copy leans at the window edge

const HOLD_MS = 500;

let stageEl;
let monogramWrap;
let changeHost;
let trackingMouse = false;

let modeEnteredAt = 0;
let swingStart = 0;

let stageW = 1;
let stageH = 1;
let monoW = 1;
let monoH = 1;
let monoOffsetX = 0;
let monoOffsetY = 0;

// One [x, y] nudge per drawn copy: the left C's layers first, then the
// right C's. Rolled ONCE, not per frame - re-rolling inside draw()
// would read as the layers shaking rather than sitting slightly off.
let layerNudge = [];

// One eased x offset per layer, carried between frames - this is the
// state the easing in draw() converges on, so it cannot be a local.
let layerShift = [];

function setup() {
  stageEl = document.querySelector('.anim-stage-main');
  monogramWrap = document.getElementById('monogramWrap');
  changeHost = document.getElementById('changeCanvas');
  if (!stageEl || !monogramWrap || !changeHost) return;

  measure();
  const canvas = createCanvas(stageW, stageH);
  canvas.parent(changeHost);
  colorMode(HSB, 360, 100, 100, 100);
  noFill();

  rollNudges();
  watchMode();
}

// 5-8px along one axis or the other, either direction. Both cores stay
// on zero so the shape still mounts exactly on the base path - it is
// only the trailing copies that go off-register.
function rollNudges() {
  layerNudge = [];
  for (let n = 0; n < LAYERS * 2; n++) {
    const d = (5 + random(3)) * (random() < 0.5 ? -1 : 1);
    layerNudge.push(random() < 0.5 ? [d, 0] : [0, d]);
  }
  layerNudge[0] = [0, 0];
  layerNudge[LAYERS] = [0, 0];
}
function measure() {
  const stageBox = stageEl.getBoundingClientRect();
  const monoBox = monogramWrap.getBoundingClientRect();
  stageW = stageBox.width || 1;
  stageH = stageBox.height || 1;
  monoOffsetX = monoBox.left - stageBox.left;
  monoOffsetY = monoBox.top - stageBox.top;
  monoW = monoBox.width || 1;
  monoH = monoBox.height || 1;
}

function windowResized() {
  if (!stageEl) return;
  measure();
  resizeCanvas(stageW, stageH);
}

function mouseMoved() {
  trackingMouse = true;
}

function watchMode() {
  let wasChange = monogramWrap.dataset.mode === 'change';
  const observer = new MutationObserver(function () {
    const nowChange = monogramWrap.dataset.mode === 'change';
    if (nowChange && !wasChange) {
      trackingMouse = false;
      modeEnteredAt = millis();
      rollNudges();   // a fresh scatter on every visit
      layerShift = [];   // and the lean starts from centred again
    }
    wasChange = nowChange;
  });
  observer.observe(monogramWrap, { attributes: true, attributeFilter: ['data-mode'] });
}

function draw() {
  if (!monogramWrap || monogramWrap.dataset.mode !== 'change') return;
  background(60, 1 ,96);
  // Before the first mouse move there is nothing to map to, so rest at
  // the top of the range: a smooth C that reads as the monogram. The
  // bottom of the range is a pair of horizontal bars - true to the
  // morph, but meaningless as an opening state.
  const mx = trackingMouse ? mouseY : EDGE_SAFE_ZONE;
  const increment = map(mx, EDGE_SAFE_ZONE, height - EDGE_SAFE_ZONE, 0.01, PI,  true);
  // During the hold swingStart chases frameCount, so the clock below
  // stays at 0 and the Cs sit on the base shape. The swing itself is
  // per layer now - each one reads the clock a little further back.
  if (millis() - modeEnteredAt < HOLD_MS) swingStart = frameCount;
  const rest = constrain(monoW * CC_RADIUS, R_MIN, R_MAX);
  const up = R_MAX - rest;
  const down = rest - R_MIN;

  strokeCap(SQUARE);
  const start = GAP_ANGLE / 2;
  const end = TWO_PI - GAP_ANGLE / 2;

  // Lean toward the pointer, x only - every copy travels the same way,
  // just by a different amount. The core stays on zero so it keeps its
  // seat on the base shape; each copy outside it leans further. The
  // / (i + 5) is the paper.js easing rate - the outer bands are slowest,
  // so the stack fans out behind a moving mouse and settles when it stops.
  // constrain because mouseX is not bounded by the canvas - the pointer
  // can sit beside the stage and would otherwise lean past SKEW_MAX.
  const lean = trackingMouse ? constrain((mouseX / width) * 2 - 1, -1, 1) * SKEW_MAX : 0;
  for (let i = 0; i < LAYERS; i++) {
    const want = lean * i / (LAYERS - 1);
    layerShift[i] = (layerShift[i] || 0) + (want - (layerShift[i] || 0)) / (i + 5);
  }

  const leftCx = monoOffsetX + monoW * CC_LEFT_X;
  const rightCx = monoOffsetX + monoW * CC_RIGHT_X;
  const cy = monoOffsetY + monoH * CC_CENTER_Y;

  for (let i = LAYERS - 1; i >= 0; i--) {
    const s = sin(radians(0.4 * max(0, frameCount - swingStart - i * LAYER_LAG)));
    const out = i * LAYER_STEP;
    const nL = layerNudge[i];
    const nR = layerNudge[LAYERS + i];
    stroke(LAYER_COLORS[i % LAYER_COLORS.length]);
    ccArc(leftCx + nL[0] + layerShift[i], cy + nL[1], rest + (s > 0 ? up : down) * s + out, start, end, increment);
    ccArc(rightCx + nR[0] + layerShift[i], cy + nR[1], rest - (s > 0 ? down : up) * s + out, start, end, increment);
  }
}
function ccArc(cx, cy, outer, start, end, step) {
  const w = outer * RING_RATIO;
  const r = outer - w / 2;
  strokeWeight(w);
  beginShape();
  for (let a = start; a < end; a += step) {
    vertex(cx + r * cos(a), cy + r * sin(a));
  }
  endShape();
}
