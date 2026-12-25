import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

import { loadSourceConfig, websiteRoot } from "./source-config.mjs";
import { stageTargetFromBuild } from "./stage-web-examples.mjs";

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      shell: process.platform === "win32",
      ...options,
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(" ")} failed with exit code ${code}`));
      }
    });
  });
}

async function checkoutExternalRepo(entry, destination) {
  if (await exists(path.join(destination, ".git"))) {
    await runCommand("git", ["-C", destination, "remote", "set-url", "origin", entry.repository]);
    await runCommand("git", ["-C", destination, "fetch", "--depth", "1", "origin", entry.ref]);
    await runCommand("git", ["-C", destination, "checkout", "--detach", "FETCH_HEAD"]);
    return;
  }
  await mkdir(path.dirname(destination), { recursive: true });
  await runCommand("git", ["clone", "--filter=blob:none", "--no-checkout", entry.repository, destination]);
  await runCommand("git", ["-C", destination, "fetch", "--depth", "1", "origin", entry.ref]);
  await runCommand("git", ["-C", destination, "checkout", "--detach", "FETCH_HEAD"]);
}

const slug = process.argv[2];
if (!slug) {
  throw new Error("Usage: node scripts/build-external-web-example.mjs <slug> [outputDir]");
}

const config = await loadSourceConfig();
const entry = (config.externalWebExamples ?? []).find((item) => item.slug === slug);
if (!entry) {
  throw new Error(`Unknown external Web example "${slug}".`);
}

const huxeruiHome = process.env.HUXERUI_HOME;
if (!huxeruiHome) {
  throw new Error("HUXERUI_HOME must point to an installed HuxerUI SDK with Web libraries.");
}

const cacheRoot = path.join(websiteRoot, ".cache", "external-web");
const sourceDir = path.join(cacheRoot, "src", entry.slug);
const buildDir = path.join(cacheRoot, "build", entry.slug);
const outputDir = path.resolve(process.argv[3] ?? path.join(websiteRoot, ".cache", "external-demos", entry.slug));

await checkoutExternalRepo(entry, sourceDir);

const projectDir = path.join(sourceDir, entry.projectPath);
await runCommand("emcmake", [
  "cmake",
  "-S",
  projectDir,
  "-B",
  buildDir,
  "-G",
  "Ninja",
  "-DCMAKE_BUILD_TYPE=Release",
  `-DHUXERUI_HOME=${path.resolve(huxeruiHome)}`,
]);

await runCommand("cmake", ["--build", buildDir, "--parallel", "--target", entry.target]);

const files = await stageTargetFromBuild(buildDir, entry.target, outputDir);
console.log(`Built and staged external Web example "${entry.slug}" (${files.length} files) into ${outputDir}.`);
