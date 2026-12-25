import { access, cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { loadSourceConfig, websiteRoot } from "./source-config.mjs";

const IGNORED_BUILD_DIRECTORIES = new Set(["CMakeFiles", "_deps", "hcg", "huxerui-libs"]);

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function findTargetHtml(directory, targetName) {
  const expectedName = `${targetName}.html`;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isFile() && entry.name === expectedName) {
      return path.join(directory, entry.name);
    }
  }
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || IGNORED_BUILD_DIRECTORIES.has(entry.name)) {
      continue;
    }
    const found = await findTargetHtml(path.join(directory, entry.name), targetName);
    if (found) {
      return found;
    }
  }
  return null;
}

export async function stageTargetFromBuild(buildDirectory, targetName, outputDirectory) {
  const sourceRoot = path.resolve(buildDirectory);
  const entry = await findTargetHtml(sourceRoot, targetName);
  if (!entry) {
    throw new Error(`The Web build in ${sourceRoot} does not contain ${targetName}.html.`);
  }

  const sourceDirectory = path.dirname(entry);
  await rm(outputDirectory, { recursive: true, force: true });
  await mkdir(outputDirectory, { recursive: true });

  const siblings = await readdir(sourceDirectory, { withFileTypes: true });
  const staged = [];
  for (const sibling of siblings) {
    if (!sibling.name.startsWith(`${targetName}.`)) {
      continue;
    }
    if (!sibling.isFile() && !sibling.isDirectory()) {
      continue;
    }
    const outputName = sibling.name === `${targetName}.html` ? "index.html" : sibling.name;
    await cp(path.join(sourceDirectory, sibling.name), path.join(outputDirectory, outputName), {
      recursive: sibling.isDirectory(),
    });
    staged.push(outputName);
  }

  for (const required of ["index.html", `${targetName}.js`, `${targetName}.wasm`]) {
    if (!staged.includes(required)) {
      throw new Error(`Staged Web build for ${targetName} is missing required file ${required}.`);
    }
  }
  return staged.sort();
}

async function listStagedEntries(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return entries.map((entry) => entry.name).sort();
}

async function main() {
  const buildDirectory = process.env.HUXERUI_WEB_BUILD_DIR;
  if (!buildDirectory) {
    throw new Error("HUXERUI_WEB_BUILD_DIR must point to an Emscripten HuxerUI build.");
  }

  const config = await loadSourceConfig();
  const outputRoot = path.resolve(websiteRoot, "public", "demos");
  if (!outputRoot.startsWith(path.resolve(websiteRoot, "public") + path.sep)) {
    throw new Error(`Refusing to stage demos outside the website public directory: ${outputRoot}`);
  }

  await rm(outputRoot, { recursive: true, force: true });
  await mkdir(outputRoot, { recursive: true });

  const manifest = [];
  for (const slug of config.webExamples) {
    const targetName = `example_${slug}`;
    const outputDirectory = path.join(outputRoot, slug);
    const files = await stageTargetFromBuild(buildDirectory, targetName, outputDirectory);
    manifest.push({ slug, entry: `/demos/${slug}/index.html`, files });
  }

  const externalRoot = process.env.HUXERUI_EXTERNAL_DEMOS_DIR
    ? path.resolve(process.env.HUXERUI_EXTERNAL_DEMOS_DIR)
    : null;
  const externalBuildMap = process.env.HUXERUI_EXTERNAL_WEB_BUILD_DIRS
    ? JSON.parse(process.env.HUXERUI_EXTERNAL_WEB_BUILD_DIRS)
    : {};
  const requireExternal = process.env.HUXERUI_REQUIRE_EXTERNAL_DEMOS === "1";

  for (const external of config.externalWebExamples ?? []) {
    const outputDirectory = path.join(outputRoot, external.slug);
    const explicitBuildDir = externalBuildMap[external.slug];
    if (explicitBuildDir) {
      const files = await stageTargetFromBuild(explicitBuildDir, external.target, outputDirectory);
      manifest.push({ slug: external.slug, entry: `/demos/${external.slug}/index.html`, files });
      continue;
    }

    const preStagedDir = externalRoot ? path.join(externalRoot, external.slug) : null;
    if (preStagedDir && (await exists(path.join(preStagedDir, "index.html")))) {
      await cp(preStagedDir, outputDirectory, { recursive: true });
      const files = await listStagedEntries(outputDirectory);
      manifest.push({ slug: external.slug, entry: `/demos/${external.slug}/index.html`, files });
      continue;
    }

    if (requireExternal) {
      throw new Error(
        `Missing staged external Web demo "${external.slug}". Set HUXERUI_EXTERNAL_DEMOS_DIR or HUXERUI_EXTERNAL_WEB_BUILD_DIRS.`
      );
    }
  }

  await writeFile(path.join(outputRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`Staged ${manifest.length} independent HuxerUI Web examples.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
