import { createWorld, distanceTo } from "./world.js";
import { createShip, nearDock, stepShip } from "./ship.js";
import { createScan, pushLog, startScan, stepScan } from "./scan.js";
import { bankCargo, endExpedition, mineSite, showBanner } from "./discoveries.js";
import { drawScene } from "./render.js";
import { updateHud } from "./hud.js";
import { attachInput, createInput } from "./input.js";
import { playTone } from "./audio.js";

const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");
const input = createInput();

function freshState() {
  const world = createWorld();
  const state = {
    world,
    ship: createShip(),
    scan: createScan(),
    fuel: 100,
    cargo: {},
    credits: 0,
    clock: 0,
    log: [],
    revealed: new Set(),
    mined: new Set(),
    discoveries: 0,
    course: null,
    banner: "",
    bannerT: 0,
    flareT: 0,
    richNext: false,
    mineProgress: 0,
    mineTarget: null,
    scanPing: 0,
    ended: false,
    summary: null,
    cam: { x: 0, y: 0 },
    shotMode: false,
  };
  pushLog(state, "Expedition launched from Origin Dock. The belt is uncharted.");
  pushLog(state, "Chart loaded: 12 named worlds, 36 sites, 9 resources to find.");
  pushLog(state, "Press SPACE to scan. Bank cargo at Origin Dock to earn credits.");
  for (const site of world.sites) {
    if (distanceTo(state.ship, site) < 300 && !site.hidden) state.revealed.add(site.id);
  }
  return state;
}

let state = freshState();

function nearestMineable() {
  let best = null;
  let bestDist = 52;
  for (const site of state.world.sites) {
    if (state.mined.has(site.id) || !state.revealed.has(site.id)) continue;
    const d = distanceTo(state.ship, site);
    if (d < bestDist) { best = site; bestDist = d; }
  }
  return best;
}

function interact() {
  if (state.ended) return;
  if (nearDock(state.ship)) { bankCargo(state); playTone("discovery"); return; }
  const site = nearestMineable();
  if (site) {
    state.mineTarget = site;
    state.mineProgress = 0.001;
    pushLog(state, "Mining " + site.name + "… hold position.");
  } else {
    pushLog(state, "Nothing to mine here. Scan, then fly to a gold site marker.");
  }
}

function setCourse(sx, sy) {
  state.course = { x: sx + state.cam.x, y: sy + state.cam.y };
  input.course = state.course;
  pushLog(state, "Course set. The Farlight burns toward the marker.");
}

function restart() {
  state = freshState();
  input.course = null;
  applyShotPreset();
}

attachInput(input, canvas, {
  scan() { if (startScan(state)) playTone("scan"); },
  interact,
  restart,
  setCourse,
});

function step(dt) {
  if (state.shotMode) return;
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.flareT > 0) state.flareT -= dt;
  if (state.ended) return;
  state.clock += dt;
  const fuelUsed = stepShip(state.ship, input, dt, state.flareT > 0);
  state.fuel -= fuelUsed;
  if (state.course && distanceTo(state.ship, state.course) < 30) {
    state.course = null;
    input.course = null;
  }
  stepScan(state, dt);
  if (state.mineTarget) {
    if (distanceTo(state.ship, state.mineTarget) > 70) {
      state.mineTarget = null;
      state.mineProgress = 0;
      pushLog(state, "Mining interrupted — the site drifted out of range.");
    } else {
      state.mineProgress += dt / 1.1;
      if (state.mineProgress >= 1) {
        const kind = mineSite(state, state.mineTarget);
        playTone(kind === "cache" ? "scan" : "discovery");
        if (state.mineTarget.far && Math.random() < 0.3) {
          state.flareT = 7;
          pushLog(state, "Solar flare! Thrust is weakened for a few seconds.");
        }
        state.mineTarget = null;
        state.mineProgress = 0;
      }
    }
  }
  if (state.fuel <= 0) {
    state.fuel = 0;
    if (nearDock(state.ship)) {
      bankCargo(state);
    } else {
      state.cargo = {};
      endExpedition(state, false, "Fuel exhausted. A rescue tug towed the Farlight home; unbanked cargo was lost.");
      showBanner(state, "TOWED HOME — FUEL EXHAUSTED");
    }
  }
}

function revealNear(radius) {
  for (const site of state.world.sites) {
    if (distanceTo(state.ship, site) < radius && !site.hidden) state.revealed.add(site.id);
  }
}

function applyShotPreset() {
  const shot = new URLSearchParams(window.location.search).get("shot");
  if (!shot) return;
  state.shotMode = true;
  if (shot === "1") {
    state.ship.x = 330; state.ship.y = 790; state.ship.angle = -0.2;
    state.fuel = 100; state.clock = 12;
    revealNear(420);
  } else if (shot === "2") {
    state.ship.x = 980; state.ship.y = 700; state.ship.angle = 0.4; state.ship.thrusting = true;
    state.fuel = 63; state.clock = 118; state.credits = 120;
    state.cargo = { Titanium: 9, "Water Ice": 9 };
    state.discoveries = 3;
    revealNear(520);
    state.scan.active = true; state.scan.radius = 190;
    state.course = { x: 1150, y: 380 };
    pushLog(state, "Mined 9 Titanium at Veyra Ore Vein (+36 value).");
    pushLog(state, "Scan found Selune Crystal Grove — Star Crystal signal confirmed.");
  } else if (shot === "3") {
    state.ship.x = 2120; state.ship.y = 980; state.ship.angle = 2.6;
    state.fuel = 34; state.clock = 226; state.credits = 310;
    state.cargo = { "Relic Shards": 12, "Star Crystal": 14, "Helium-3": 11, Titanium: 10 };
    state.discoveries = 8;
    revealNear(560);
    showBanner(state, "MAJOR DISCOVERY: VESPER ANCIENT RUIN  +40 CREDITS");
    state.bannerT = 99;
    pushLog(state, "Opened Vesper Ancient Ruin: 12 Relic Shards and a 40-credit relic bounty.");
    pushLog(state, "Outer-belt bonus: far sites pay more. Fuel home is the real price.");
  } else if (shot === "4") {
    state.ship.x = 252; state.ship.y = 800; state.ship.angle = 3.1;
    state.fuel = 100; state.clock = 252; state.credits = 640;
    state.discoveries = 11;
    revealNear(420);
    pushLog(state, "Docked at Origin Dock. Cargo banked for 330 credits. Tank refilled.");
    endExpedition(state, true, "Goal reached: 640 credits banked.");
    state.summary.rank = "Farlight Captain";
  }
}

applyShotPreset();

let lastTime = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  let elapsed = (now - lastTime) / 1000;
  lastTime = now;
  if (elapsed > 0.25) elapsed = 0.25;
  accumulator += elapsed;
  let steps = 0;
  while (accumulator >= STEP && steps < 4) {
    step(STEP);
    accumulator -= STEP;
    steps++;
  }
  if (steps === 4) accumulator = 0;
  drawScene(ctx, state);
  updateHud(state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
