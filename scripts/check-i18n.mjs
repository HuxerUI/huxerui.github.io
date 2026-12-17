import { createHash } from "node:crypto";
import { access, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const docsRoot = path.resolve("src/content/docs");
const syncManifestPath = path.resolve("scripts/i18n-sync.json");
const localeDirectories = ["zh-cn"];
const recordMode = process.argv.includes("--record");

function hashContent(content) {
  return createHash("sha256").update(content.replace(/\r\n/g, "\n")).digest("hex");
}

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function collectMdx(directory) {
  if (!(await exists(directory))) {
    return [];
  }
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectMdx(target)));
    } else if (entry.isFile() && entry.name.endsWith(".mdx")) {
      files.push(target);
    }
  }
  return files;
}

const failures = [];
const recorded = {};
let totalTranslated = 0;

let manifest = { locales: {} };
if (await exists(syncManifestPath)) {
  manifest = JSON.parse(await readFile(syncManifestPath, "utf8"));
}

for (const locale of localeDirectories) {
  const localeRoot = path.join(docsRoot, locale);
  const translatedFiles = (await collectMdx(localeRoot)).sort();
  recorded[locale] = {};
  const expectedHashes = manifest.locales?.[locale] ?? {};

  for (const translatedFile of translatedFiles) {
    const relative = path.relative(localeRoot, translatedFile).split(path.sep).join("/");
    const sourceFile = path.join(docsRoot, relative);
    if (!(await exists(sourceFile))) {
      failures.push(`Orphaned translation without English source: ${locale}/${relative}`);
      continue;
    }
    const sourceHash = hashContent(await readFile(sourceFile, "utf8"));
    recorded[locale][relative] = sourceHash;
    ++totalTranslated;

    if (!recordMode) {
      if (!expectedHashes[relative]) {
        failures.push(`Unrecorded translation sync hash: ${locale}/${relative} (run npm run check:i18n -- --record)`);
      } else if (expectedHashes[relative] !== sourceHash) {
        failures.push(`Translation may be stale because English source changed: ${locale}/${relative}`);
      }
    }
  }

  if (!recordMode) {
    for (const tracked of Object.keys(expectedHashes)) {
      if (!(tracked in recorded[locale])) {
        failures.push(`Sync manifest references removed translation: ${locale}/${tracked}`);
      }
    }
  }
}

if (recordMode) {
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  const nextManifest = { locales: recorded };
  await writeFile(syncManifestPath, `${JSON.stringify(nextManifest, null, 2)}\n`, "utf8");
  console.log(`Recorded i18n sync hashes for ${totalTranslated} translated pages.`);
} else if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Verified ${totalTranslated} translated pages against authoritative English sources.`);
}
