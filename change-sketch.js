/* ─── CC Fest · "Change" mode — p5.js polygon morph ────────────────────
 * Owner: Shristi
 * hides the static .cc-path Cs and reveals #changeCanvas (an .fx-layer*/
// Fractions of #monogramWrap, which carries aspect-ratio 1167/687
const CC_LEFT_X = 0.294344;
const CC_RIGHT_X = 0.791345;
const CC_CENTER_Y = 0.5;
const CC_RADIUS = 0.294344;
const GAP_ANGLE = Math.PI / 2;
const EDGE_SAFE_ZONE = 80;

const R_MIN = 50;
const R_OUTER_MAX = 400;
const RING_RATIO = 0.644997;

const LAYERS = 4;
const LAYER_STEP = 12;    // px each copy sits outside the one in front
const LAYER_LAG = 2;     // frames each copy runs behind it

const LAYER_COLORS = ['#f44c2d', '#FF4AED',  '#9423FA', '#f9d531',];
const R_MAX = R_OUTER_MAX - (LAYERS - 1) * LAYER_STEP;
const SKEW_MAX = 60;     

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
let layerNudge = [];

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
  // p5 starts its loop the moment setup() returns, and this sketch is
  // on screen for one mode out of ten. Parked here and woken in
  // watchMode, so the other nine modes cost no frames at all — the
  // guard at the top of draw() stays as a backstop.
  if (monogramWrap.dataset.mode !== 'change') noLoop();
}

// 5-8px along one axis or the other, either direction. 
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
      loop();   // state is fresh before the first frame runs
    } else if (!nowChange && wasChange) {
      noLoop();
    }
    wasChange = nowChange;
  });
  observer.observe(monogramWrap, { attributes: true, attributeFilter: ['data-mode'] });
}

function draw() {
  if (!monogramWrap || monogramWrap.dataset.mode !== 'change') return;
  background(60, 1 ,96);
  const mx = trackingMouse ? mouseY : EDGE_SAFE_ZONE;
  const increment = map(mx, EDGE_SAFE_ZONE, height - EDGE_SAFE_ZONE, 0.01, PI,  true);
  if (millis() - modeEnteredAt < HOLD_MS) swingStart = frameCount;
  const rest = constrain(monoW * CC_RADIUS, R_MIN, R_MAX);
  const up = R_MAX - rest;
  const down = rest - R_MIN;

  strokeCap(SQUARE);
  const start = GAP_ANGLE / 2;
  const end = TWO_PI - GAP_ANGLE / 2;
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
