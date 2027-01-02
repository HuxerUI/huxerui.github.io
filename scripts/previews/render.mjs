import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import source from "../../huxerui-source.json" with { type: "json" };
import { previewSlugs } from "../../src/data/components.mjs";

const sdk = process.env.HUXERUI_HOME;
if (!sdk) throw new Error(`Set HUXERUI_HOME to the installed HuxerUI ${source.sdkVersion} SDK.`);
const cli = path.join(sdk, "bin", process.platform === "win32" ? "huxerui.exe" : "huxerui");
const version = execFileSync(cli, ["--version"], { encoding: "utf8" }).trim();
if (version !== `huxerui ${source.sdkVersion}`) throw new Error(`Expected SDK ${source.sdkVersion}, got ${version}.`);

const build = path.resolve(".cache/component-previews");
const output = path.resolve("src/assets/components");
const cmake = process.env.CMAKE_COMMAND || "cmake";
execFileSync(cmake, ["-S", "scripts/previews", "-B", build,
  `-DHuxerUI_DIR=${path.resolve(sdk, "lib/cmake/HuxerUI")}`], { stdio: "inherit" });
execFileSync(cmake, ["--build", build, "--config", "Release"], { stdio: "inherit" });

const binary = path.join(build, process.platform === "win32" ? "component_previews.exe" : "component_previews");
const resources = path.resolve(sdk, "share/huxerui/resources");
const files = execFileSync(binary, [resources, ...previewSlugs], { cwd: build, encoding: "utf8" });
await mkdir(output, { recursive: true });
const expected = new Set(previewSlugs.flatMap((slug) => [slug + "-light", slug + "-dark"]));
for (const line of files.trim().split(/\r?\n/)) {
  const [file, width, height] = line.split(" ");
  const name = path.basename(file, ".rgba");
  if (!expected.delete(name)) throw new Error("Unexpected preview: " + line);
  const pixels = await readFile(path.join(build, file));
  const image = sharp(pixels, { raw: { width: Number(width), height: Number(height), channels: 4 } });
  const { channels } = await image.stats();
  if (channels.every(({ min, max }) => min === max)) throw new Error("Empty preview: " + file);
  await image.webp({ lossless: true }).toFile(path.join(output, name + ".webp"));
}
if (expected.size) throw new Error("Missing previews: " + [...expected].join(", "));
console.log(`Rendered ${previewSlugs.length} light and dark component pairs with ${version}.`);
