import { CARGO_MAX, bearingLabel, distanceTo, rankFor } from "./world.js";
import { cargoUnits, cargoValue } from "./discoveries.js";

function el(id) {
  return document.getElementById(id);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m + ":" + String(s).padStart(2, "0");
}

export function updateHud(state) {
  const fuelEl = el("fuelValue");
  fuelEl.textContent = String(Math.max(0, Math.ceil(state.fuel)));
  fuelEl.className = "stat-value" + (state.fuel < 25 ? " low" : "");
  el("cargoValue").textContent = cargoUnits(state) + "/" + CARGO_MAX;
  el("creditValue").textContent = String(state.credits);
  el("timeValue").textContent = formatTime(state.clock);

  const targets = state.world.sites
    .filter((s) => !state.mined.has(s.id) && state.revealed.has(s.id))
    .sort((a, b) => distanceTo(state.ship, a) - distanceTo(state.ship, b))
    .slice(0, 3);
  const nearestEl = el("nearest");
  nearestEl.innerHTML = "";
  if (targets.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No sites charted — press Space to scan";
    nearestEl.appendChild(li);
  }
  for (const site of targets) {
    const li = document.createElement("li");
    const d = Math.round(distanceTo(state.ship, site));
    li.innerHTML = site.name + " <span class=\"dist\">" + d + "u " + bearingLabel(state.ship, site) + "</span>";
    nearestEl.appendChild(li);
  }
  const dockLi = document.createElement("li");
  dockLi.innerHTML = "Origin Dock <span class=\"dist\">" + Math.round(distanceTo(state.ship, { x: 240, y: 800 })) + "u " + bearingLabel(state.ship, { x: 240, y: 800 }) + "</span>";
  nearestEl.appendChild(dockLi);

  const cargoEl = el("cargoList");
  cargoEl.innerHTML = "";
  const names = Object.keys(state.cargo);
  if (names.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Hold empty — mine a charted site";
    cargoEl.appendChild(li);
  }
  for (const name of names) {
    const li = document.createElement("li");
    li.textContent = name + " × " + state.cargo[name];
    cargoEl.appendChild(li);
  }
  const valueLi = document.createElement("li");
  valueLi.textContent = "Hold value: " + cargoValue(state) + " credits";
  cargoEl.appendChild(valueLi);

  const rank = rankFor(state.credits);
  el("rankName").textContent = rank.current.name;
  if (rank.next) {
    const span = rank.next.need - rank.current.need;
    const done = state.credits - rank.current.need;
    el("rankFill").style.width = Math.min(100, Math.round((done / span) * 100)) + "%";
    el("rankNext").textContent = "Bank " + rank.next.need + " credits for " + rank.next.name;
  } else {
    el("rankFill").style.width = "100%";
    el("rankNext").textContent = "Top rank reached";
  }

  const logEl = el("log");
  logEl.innerHTML = "";
  for (const line of state.log.slice(-4)) {
    const li = document.createElement("li");
    li.textContent = "› " + line;
    logEl.appendChild(li);
  }

  const banner = el("banner");
  if (state.bannerT > 0 && state.banner) {
    banner.hidden = false;
    banner.textContent = state.banner;
  } else {
    banner.hidden = true;
  }

  const summary = el("summary");
  if (state.ended && state.summary) {
    summary.hidden = false;
    el("summaryTitle").textContent = state.summary.won ? "Expedition Complete" : "Expedition Over";
    el("summaryBody").innerHTML =
      state.summary.reason + "<br>" +
      "Final rank: <b>" + state.summary.rank + "</b><br>" +
      "Credits banked: <b>" + state.summary.credits + "</b> · Discoveries: <b>" + state.summary.discoveries + "</b><br>" +
      "Expedition time: <b>" + formatTime(state.summary.time) + "</b> · 12 worlds · 36 sites charted";
  } else {
    summary.hidden = true;
  }
}
