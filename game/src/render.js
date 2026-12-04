import { DOCK, WORLD_H, WORLD_W, distanceTo } from "./world.js";

export const VIEW_W = 900;
export const VIEW_H = 480;

export function cameraFor(ship) {
  const x = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2));
  const y = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));
  return { x, y };
}

function toScreen(cam, x, y) {
  return { x: x - cam.x, y: y - cam.y };
}

function drawBackdrop(ctx, state, cam) {
  ctx.fillStyle = "#03050c";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of state.world.nebulae) {
    const s = toScreen(cam, n.x, n.y);
    if (s.x < -n.r || s.y < -n.r || s.x > VIEW_W + n.r || s.y > VIEW_H + n.r) continue;
    const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, n.r);
    grad.addColorStop(0, "hsla(" + n.hue + ", 80%, 45%, 0.20)");
    grad.addColorStop(1, "hsla(" + n.hue + ", 80%, 45%, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#cfe0ff";
  for (const star of state.world.stars) {
    const s = toScreen(cam, star.x, star.y);
    if (s.x < 0 || s.y < 0 || s.x > VIEW_W || s.y > VIEW_H) continue;
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(state.clock * 2 + star.tw);
    ctx.beginPath();
    ctx.arc(s.x, s.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDock(ctx, cam) {
  const s = toScreen(cam, DOCK.x, DOCK.y);
  ctx.strokeStyle = "#57d977";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#57d977";
  ctx.fillRect(s.x - 4, s.y - 16, 8, 32);
  ctx.fillRect(s.x - 16, s.y - 4, 32, 8);
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "center";
  ctx.fillText("ORIGIN DOCK", s.x, s.y + 52);
}

function drawPlanets(ctx, state, cam) {
  ctx.textAlign = "center";
  for (const p of state.world.planets) {
    const s = toScreen(cam, p.x, p.y);
    if (s.x < -90 || s.y < -90 || s.x > VIEW_W + 90 || s.y > VIEW_H + 90) continue;
    if (p.ring) {
      ctx.strokeStyle = "rgba(220,230,255,0.65)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, p.r * 1.7, p.r * 0.5, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const grad = ctx.createRadialGradient(s.x - p.r * 0.35, s.y - p.r * 0.35, p.r * 0.15, s.x, s.y, p.r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.25, p.color);
    grad.addColorStop(1, "#10182e");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    if (p.moon) {
      ctx.fillStyle = "#d8e2f2";
      ctx.beginPath();
      ctx.arc(s.x + p.r * 1.35, s.y - p.r * 0.7, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    const d = Math.round(distanceTo(state.ship, p));
    ctx.font = "bold 16px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(p.name, s.x, s.y - p.r - 16);
    ctx.font = "13px Arial";
    ctx.fillStyle = "#ffd75e";
    ctx.fillText(p.kind + " · " + d + "u", s.x, s.y + p.r + 20);
  }
}

function drawSites(ctx, state, cam) {
  ctx.textAlign = "center";
  for (const site of state.world.sites) {
    if (state.mined.has(site.id)) continue;
    const s = toScreen(cam, site.x, site.y);
    if (s.x < -60 || s.y < -60 || s.x > VIEW_W + 60 || s.y > VIEW_H + 60) continue;
    const revealed = state.revealed.has(site.id);
    if (!revealed && site.hidden) continue;
    ctx.fillStyle = revealed ? "#ffd75e" : "rgba(160,180,220,0.55)";
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
    if (revealed) {
      ctx.font = "bold 12px Arial";
      ctx.fillStyle = "#ffe89a";
      ctx.fillText(site.kind, s.x, s.y - 14);
    }
  }
}

function drawShip(ctx, state, cam) {
  const ship = state.ship;
  ctx.strokeStyle = "rgba(120,200,255,0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ship.trail.forEach((pt, i) => {
    const s = toScreen(cam, pt.x, pt.y);
    if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
  });
  ctx.stroke();
  const s = toScreen(cam, ship.x, ship.y);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = "#ff9a3c";
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-30 - Math.random() * 8, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#eaf2ff";
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-14, -11);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2c6ee0";
  ctx.beginPath();
  ctx.arc(5, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = "#9fd0ff";
  ctx.fillText("SS FARLIGHT", s.x, s.y - 24);
}

export function drawScene(ctx, state) {
  const cam = cameraFor(state.ship);
  state.cam = cam;
  drawBackdrop(ctx, state, cam);
  if (state.course) {
    const a = toScreen(cam, state.ship.x, state.ship.y);
    const b = toScreen(cam, state.course.x, state.course.y);
    ctx.strokeStyle = "rgba(255,215,94,0.8)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#ffd75e";
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawDock(ctx, cam);
  drawPlanets(ctx, state, cam);
  drawSites(ctx, state, cam);
  if (state.scan.active) {
    const s = toScreen(cam, state.ship.x, state.ship.y);
    ctx.strokeStyle = "rgba(87,217,255,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, state.scan.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.mineProgress > 0) {
    const s = toScreen(cam, state.ship.x, state.ship.y);
    ctx.strokeStyle = "#57d977";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 30, -Math.PI / 2, -Math.PI / 2 + state.mineProgress * Math.PI * 2);
    ctx.stroke();
  }
  drawShip(ctx, state, cam);
  if (state.flareT > 0) {
    ctx.fillStyle = "rgba(255,120,60,0.10)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffb08a";
    ctx.fillText("SOLAR FLARE — THRUST WEAKENED", VIEW_W / 2, 30);
  }
}
