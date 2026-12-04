import { DOCK, WORLD_H, WORLD_W } from "./world.js";

export function createShip() {
  return {
    x: DOCK.x + 70, y: DOCK.y, vx: 0, vy: 0, angle: 0,
    thrusting: false, trail: [],
  };
}

const ACCEL = 210;
const MAX_SPEED = 230;
const DRAG = 0.55;

export function stepShip(ship, input, dt, flareWeak) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.course) {
    const dx = input.course.x - ship.x;
    const dy = input.course.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) { ax = dx / d; ay = dy / d; }
  }
  const mag = Math.hypot(ax, ay);
  ship.thrusting = mag > 0;
  let fuelUsed = 0.12 * dt;
  if (ship.thrusting) {
    const power = flareWeak ? ACCEL * 0.45 : ACCEL;
    ship.vx += (ax / mag) * power * dt;
    ship.vy += (ay / mag) * power * dt;
    ship.angle = Math.atan2(ay, ax);
    fuelUsed += 1.7 * dt;
  }
  if (input.brake) {
    ship.vx *= Math.pow(0.02, dt);
    ship.vy *= Math.pow(0.02, dt);
    fuelUsed += 0.4 * dt;
  }
  const dragFactor = Math.pow(DRAG, dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  if (speed > 4 && !ship.thrusting) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 24) { ship.x = 24; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD_W - 24) { ship.x = WORLD_W - 24; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 24) { ship.y = 24; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD_H - 24) { ship.y = WORLD_H - 24; ship.vy = -Math.abs(ship.vy) * 0.4; }
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
  return fuelUsed;
}

export function nearDock(ship) {
  return Math.hypot(ship.x - DOCK.x, ship.y - DOCK.y) < 58;
}
