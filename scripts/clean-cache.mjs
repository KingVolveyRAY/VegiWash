import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const targets = [
  ".next/cache",
  ".turbo",
  "tsconfig.tsbuildinfo",
  "__pycache__",
  "scripts/__pycache__",
];

let cleaned = 0;

function removeTarget(relPath) {
  const full = path.join(root, relPath);
  if (fs.existsSync(full)) {
    fs.rmSync(full, { recursive: true, force: true });
    console.log(`Cleaned: ${relPath}`);
    cleaned += 1;
  }
}

for (const rel of targets) {
  removeTarget(rel);
}

// Clean any temporary brag work directories while keeping final rendered MP4/JPG/plans intact
const bragRoot = path.join(root, "brag-output");
if (fs.existsSync(bragRoot)) {
  for (const entry of fs.readdirSync(bragRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const tempSub of ["work", "composition/node_modules", "composition/.cache"]) {
      removeTarget(path.join("brag-output", entry.name, tempSub));
    }
  }
}

console.log(`Cache cleanup finished (${cleaned} paths removed).`);
