import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const docsRoot = path.resolve("src/content/docs");
const syncManifestPath = path.resolve("scripts/i18n-sync.json");
const localeDirectories = ["zh-cn"];
const recordMode = process.argv.includes("--record");

async function readPage(relative) {
  return (await readFile(path.join(docsRoot, relative), "utf8")).replace(/\r\n/g, "\n");
}

function prose(content) {
  return content.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/```[\s\S]*?```/g, "");
}

function outline(body) {
  return body.match(/^#{1,6}(?=\s)/gm)?.join(" ") ?? "";
}

function cppBlocks(content) {
  return content.match(/^```(?:cpp|c\+\+)(?=\s)[^\n]*\n[\s\S]*?^```[ \t]*$/gm) ?? [];
}

const paths = (await readdir(docsRoot, { recursive: true }))
  .filter((file) => /\.mdx?$/i.test(file))
  .map((file) => file.split(path.sep).join("/"))
  .sort();
const sources = new Set(paths.filter((file) => !localeDirectories.includes(file.split("/")[0])));
const manifest = recordMode ? {} : JSON.parse(await readFile(syncManifestPath, "utf8")).locales;
const failures = [];
const recorded = {};
let totalTranslated = 0;

for (const locale of localeDirectories) {
  const prefix = `${locale}/`;
  const translations = new Set(paths.filter((file) => file.startsWith(prefix)).map((file) => file.slice(prefix.length)));
  const expectedHashes = manifest[locale] ?? {};
  recorded[locale] = {};

  for (const relative of translations) {
    if (!sources.has(relative)) {
      failures.push(`Orphaned translation without English source: ${prefix}${relative}`);
    }
  }

  for (const relative of sources) {
    const target = prefix + relative;
    if (!translations.has(relative)) {
      failures.push(`Missing translation: ${target}`);
      continue;
    }

    const source = await readPage(relative);
    const translation = await readPage(target);
    const body = prose(translation);
    if (outline(prose(source)) !== outline(body)) {
      failures.push(`Heading hierarchy differs from English source: ${target}`);
    }
    if (locale === "zh-cn" && !/\p{Script=Han}/u.test(body.replace(/^#.*$/gm, ""))) {
      failures.push(`Missing Chinese body text: ${target}`);
    }
    if (/(?:\]\(|href=["'])\/docs\//.test(body)) {
      failures.push(`Internal documentation links must use /${locale}/docs/: ${target}`);
    }

    const original = cppBlocks(source);
    const localized = cppBlocks(translation);
    if (original.length !== localized.length) {
      failures.push(`${target} has ${localized.length} C++ blocks, expected ${original.length}`);
    } else {
      original.forEach((block, index) => {
        if (block !== localized[index]) {
          failures.push(`${target} C++ block ${index + 1} must match the English code and fence metadata`);
        }
      });
    }

    const hash = createHash("sha256").update(source).digest("hex");
    recorded[locale][relative] = hash;
    ++totalTranslated;
    if (!recordMode && expectedHashes[relative] !== hash) {
      const reason = expectedHashes[relative] ? "English source changed" : "Unrecorded translation";
      failures.push(`${reason}: ${target}. Review the translation before running npm run check:i18n -- --record.`);
    }
  }

  for (const tracked of Object.keys(expectedHashes)) {
    if (!sources.has(tracked)) {
      failures.push(`Sync manifest references removed page: ${prefix}${tracked}`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else if (recordMode) {
  await writeFile(syncManifestPath, `${JSON.stringify({ locales: recorded }, null, 2)}\n`, "utf8");
  console.log(`Recorded i18n sync hashes for ${totalTranslated} translated pages.`);
} else {
  console.log(`Verified ${totalTranslated} translated pages and their C++ examples against ${sources.size} English sources.`);
}
