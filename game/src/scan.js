import { distanceTo } from "./world.js";

export const SCAN_RADIUS = 330;
export const SCAN_COST = 2;

export function createScan() {
  return { active: false, radius: 0, cooldown: 0 };
}

export function startScan(state) {
  if (state.scan.cooldown > 0 || state.fuel < SCAN_COST || state.ended) return false;
  state.fuel -= SCAN_COST;
  state.scan.active = true;
  state.scan.radius = 8;
  state.scan.cooldown = 1.1;
  return true;
}

export function stepScan(state, dt) {
  if (state.scan.cooldown > 0) state.scan.cooldown -= dt;
  if (!state.scan.active) return;
  state.scan.radius += 260 * dt;
  let found = 0;
  for (const site of state.world.sites) {
    if (state.revealed.has(site.id) || state.mined.has(site.id)) continue;
    if (distanceTo(state.ship, site) <= state.scan.radius) {
      state.revealed.add(site.id);
      found++;
      pushLog(state, "Scan found " + site.name + " — " + site.resource + " signal confirmed.");
    }
  }
  if (found > 0) state.scanPing = 0.6;
  if (state.scan.radius >= SCAN_RADIUS) {
    state.scan.active = false;
    if (found === 0) pushLog(state, "Scan complete: no new sites in range. Push further out.");
  }
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.shift();
}
