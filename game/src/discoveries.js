import { CARGO_MAX, GOAL_CREDITS, rankFor, resourceValue } from "./world.js";
import { pushLog } from "./scan.js";

export function cargoUnits(state) {
  return Object.values(state.cargo).reduce((sum, n) => sum + n, 0);
}

export function cargoValue(state) {
  let total = 0;
  for (const name of Object.keys(state.cargo)) total += state.cargo[name] * resourceValue(name);
  return total;
}

export function mineSite(state, site) {
  state.mined.add(site.id);
  state.discoveries++;
  if (site.kind === "Fuel Cache") {
    state.fuel = Math.min(100, state.fuel + 22);
    showBanner(state, "FUEL CACHE RECOVERED  +22 FUEL");
    pushLog(state, "Recovered a fuel cache at " + site.name + ". Tank +22.");
    return "cache";
  }
  let units = site.yieldUnits;
  if (state.richNext) { units *= 2; state.richNext = false; }
  const room = CARGO_MAX - cargoUnits(state);
  const taken = Math.max(0, Math.min(units, room));
  if (taken > 0) state.cargo[site.resource] = (state.cargo[site.resource] || 0) + taken;
  const value = taken * resourceValue(site.resource);
  if (site.kind === "Ancient Ruin") {
    state.credits += 40;
    showBanner(state, "MAJOR DISCOVERY: " + site.name.toUpperCase() + "  +40 CREDITS");
    pushLog(state, "Opened " + site.name + ": " + taken + " " + site.resource + " and a 40-credit relic bounty.");
  } else if (site.kind === "Signal Array") {
    const hiddenSite = state.world.sites.find((s) => s.hidden && !state.revealed.has(s.id) && !state.mined.has(s.id));
    if (hiddenSite) {
      state.revealed.add(hiddenSite.id);
      showBanner(state, "SIGNAL TRIANGULATED: " + hiddenSite.name.toUpperCase());
      pushLog(state, site.name + " triangulated a hidden site: " + hiddenSite.name + ". New course plotted.");
    } else {
      pushLog(state, site.name + " decoded: " + taken + " " + site.resource + " secured.");
    }
  } else if (site.kind === "Crystal Grove") {
    state.richNext = true;
    showBanner(state, "RICH VEIN CHARTED — NEXT MINE DOUBLES");
    pushLog(state, "Charted " + site.name + ": " + taken + " " + site.resource + ". Next mine yields double.");
  } else {
    pushLog(state, "Mined " + taken + " " + site.resource + " at " + site.name + " (+" + value + " value).");
  }
  if (site.far && site.kind !== "Ancient Ruin") {
    pushLog(state, "Outer-belt bonus: far sites pay more. Fuel home is the real price.");
  }
  return "mined";
}

export function bankCargo(state) {
  const value = cargoValue(state);
  state.credits += value;
  state.cargo = {};
  state.fuel = 100;
  pushLog(state, "Docked at Origin Dock. Cargo banked for " + value + " credits. Tank refilled.");
  if (state.credits >= GOAL_CREDITS) {
    endExpedition(state, true, "Goal reached: " + state.credits + " credits banked.");
  } else {
    showBanner(state, "BANKED +" + value + " CREDITS — TANK FULL");
  }
}

export function endExpedition(state, won, reason) {
  state.ended = true;
  const rank = rankFor(state.credits).current.name;
  state.summary = {
    won,
    reason,
    credits: state.credits,
    discoveries: state.discoveries,
    rank,
    time: state.clock,
  };
  pushLog(state, "Expedition ended. Final rank: " + rank + " with " + state.credits + " credits.");
}

export function showBanner(state, text) {
  state.banner = text;
  state.bannerT = 3.2;
}
