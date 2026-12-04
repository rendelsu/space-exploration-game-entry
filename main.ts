import { chmodSync, cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

process.umask(0o022);

const rootDir = process.cwd();
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outDir, { recursive: true, mode: 0o755 });

cpSync(join(rootDir, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(rootDir, "screenshots"), join(outDir, "screenshots"), { recursive: true });

// The caps mirror the scorer's gate, so a hand-in the gate would refuse
// fails here first instead of after submission.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

const dossierPath = join(outDir, "dossier.json");
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);
