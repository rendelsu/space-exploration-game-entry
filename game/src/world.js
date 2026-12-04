export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const DOCK = { x: 240, y: 800, name: "Origin Dock" };
export const CARGO_MAX = 60;
export const GOAL_CREDITS = 500;

export const RESOURCES = [
  { name: "Titanium", value: 4 },
  { name: "Water Ice", value: 2 },
  { name: "Plasma Cells", value: 7 },
  { name: "Relic Shards", value: 12 },
  { name: "Helium-3", value: 8 },
  { name: "Star Crystal", value: 10 },
  { name: "Alloy Ore", value: 5 },
  { name: "Data Cores", value: 9 },
  { name: "Fuel Gel", value: 3 },
];

export const RANKS = [
  { name: "Novice Cartographer", need: 0 },
  { name: "Route Finder", need: 150 },
  { name: "Belt Runner", need: 300 },
  { name: "Farlight Captain", need: 500 },
  { name: "Farlight Legend", need: 800 },
];

const PLANET_DEFS = [
  ["Veyra", 520, 620, 30, "#e08a4c", "Desert World"],
  ["Ondine", 700, 980, 34, "#4ca3e0", "Ocean World"],
  ["Kharum", 560, 360, 26, "#c65b4e", "Ember World"],
  ["Selune", 1050, 760, 32, "#b8c7e8", "Ice World"],
  ["Pyrrha", 1150, 380, 28, "#e0c04c", "Storm World"],
  ["Ostrel", 1250, 1150, 30, "#7ac74f", "Jungle World"],
  ["Miren", 1450, 650, 27, "#9a6ee0", "Crystal World"],
  ["Jovane", 1750, 300, 40, "#e0a86e", "Gas Giant"],
  ["Tessik", 1800, 900, 29, "#4ce0c3", "Lagoon World"],
  ["Aurune", 1950, 1250, 33, "#e0e6f0", "Frost World"],
  ["Brindle", 2100, 600, 31, "#8a9a5b", "Savanna World"],
  ["Vesper", 2200, 1050, 36, "#e04c9a", "Relic World"],
];

const SITE_KINDS = ["Ore Vein", "Ice Field", "Ancient Ruin", "Fuel Cache", "Signal Array", "Crystal Grove"];

function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld() {
  const rand = mulberry(20261204);
  const planets = PLANET_DEFS.map((d, i) => ({
    id: i, name: d[0], x: d[1], y: d[2], r: d[3], color: d[4], kind: d[5],
    ring: i % 4 === 1, moon: i % 3 === 0,
  }));
  const sites = [];
  planets.forEach((p, pi) => {
    for (let k = 0; k < 3; k++) {
      const ang = rand() * Math.PI * 2;
      const dist = p.r + 55 + rand() * 70;
      const kind = SITE_KINDS[(pi * 3 + k) % SITE_KINDS.length];
      const far = Math.hypot(p.x - DOCK.x, p.y - DOCK.y) > 1300;
      sites.push({
        id: sites.length,
        planet: p.name,
        name: p.name + " " + kind,
        kind,
        x: Math.round(p.x + Math.cos(ang) * dist),
        y: Math.round(p.y + Math.sin(ang) * dist),
        resource: RESOURCES[(pi * 3 + k) % RESOURCES.length].name,
        yieldUnits: far ? 8 + Math.floor(rand() * 7) : 4 + Math.floor(rand() * 4),
        hidden: (pi * 3 + k) % 6 === 5,
        far,
      });
    }
  });
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rand() * WORLD_W, y: rand() * WORLD_H, r: 0.6 + rand() * 1.7, tw: rand() * Math.PI * 2 });
  }
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({ x: rand() * WORLD_W, y: rand() * WORLD_H, r: 130 + rand() * 190, hue: [222, 268, 190, 320][i % 4] });
  }
  return { planets, sites, stars, nebulae };
}

export function distanceTo(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function bearingLabel(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const names = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
  const idx = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return names[((idx % 8) + 8) % 8];
}

export function rankFor(credits) {
  let current = RANKS[0];
  let next = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (credits >= RANKS[i].need) current = RANKS[i];
    else { next = RANKS[i]; break; }
  }
  return { current, next };
}

export function resourceValue(name) {
  const found = RESOURCES.find((r) => r.name === name);
  return found ? found.value : 1;
}
