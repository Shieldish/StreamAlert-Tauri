import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const arg = process.argv[2];

if (!arg) {
  console.error("Usage: node scripts/bump-version.mjs <patch|minor|major|X.Y.Z>");
  process.exit(1);
}

const pkgPath = path.join(root, "package.json");
const tauriConfPath = path.join(root, "src-tauri", "tauri.conf.json");
const cargoTomlPath = path.join(root, "src-tauri", "Cargo.toml");

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const current = pkg.version;

function computeNextVersion(curr, bump) {
  if (/^\d+\.\d+\.\d+$/.test(bump)) return bump;
  const [maj, min, pat] = curr.split(".").map(Number);
  if (bump === "major") return `${maj + 1}.0.0`;
  if (bump === "minor") return `${maj}.${min + 1}.0`;
  if (bump === "patch") return `${maj}.${min}.${pat + 1}`;
  throw new Error(`Invalid version argument: ${bump}`);
}

const nextVersion = computeNextVersion(current, arg);

// 1. Update package.json
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");

// 2. Update src-tauri/tauri.conf.json
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
tauriConf.version = nextVersion;
fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + "\n", "utf8");

// 3. Update src-tauri/Cargo.toml
let cargoToml = fs.readFileSync(cargoTomlPath, "utf8");
cargoToml = cargoToml.replace(
  /^version\s*=\s*"[^"]+"/m,
  `version = "${nextVersion}"`
);
fs.writeFileSync(cargoTomlPath, cargoToml, "utf8");

// 4. Update download links and version text in README.md if present
const readmePath = path.join(root, "README.md");
if (fs.existsSync(readmePath)) {
  let readme = fs.readFileSync(readmePath, "utf8");
  readme = readme.replaceAll(`StreamAlert_${current}_`, `StreamAlert_${nextVersion}_`);
  readme = readme.replaceAll(`v${current}`, `v${nextVersion}`);
  readme = readme.replace(
    /\*\*Version actuelle :\*\*\s*`v[^`]+`/,
    `**Version actuelle :** \`v${nextVersion}\``
  );
  fs.writeFileSync(readmePath, readme, "utf8");
}

console.log(`Version bumped: ${current} -> ${nextVersion}`);
console.log("Updated: package.json, src-tauri/tauri.conf.json, src-tauri/Cargo.toml, README.md");
