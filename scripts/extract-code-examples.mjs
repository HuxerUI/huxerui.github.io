import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cppFence, exampleStyleErrors } from "./api-contract.mjs";

const docsRoot = path.resolve("src/content/docs");
const outputRoot = path.resolve(process.argv[2] ?? ".cache/docs-examples");
const localeDirectories = new Set(["zh-cn"]);
const failures = [];
const examples = [];
const reviewedMoves = new Map([
  [
    "dsl/events-and-interaction.mdx:std::move(query)",
    "transfers the event payload into the operation that owns the search",
  ],
  ["reference/file.mdx:std::move(text)", "extracts the owned value from an rvalue IoResult"],
  ["guides/files.mdx:std::move(text)", "extracts the owned value from an rvalue IoResult"],
  ["reference/text-and-input.mdx:std::move(write)", "transfers the clipboard Task into its rvalue awaiter"],
  [
    "guides/lifecycle-and-activation.mdx:std::move(subscription)",
    "transfers the subscription into the cleanup that owns it",
  ],
]);
const observedMoves = new Map();

function normalizeLineEndings(text) {
  return text.replace(/\r\n/g, "\n");
}

function splitLocale(relative) {
  const [first, ...rest] = relative.split("/");
  if (localeDirectories.has(first)) {
    return { locale: first, canonical: rest.join("/") };
  }
  return { locale: null, canonical: relative };
}

async function collectDocuments(directory) {
  const documents = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      documents.push(...(await collectDocuments(target)));
    } else if (entry.isFile() && entry.name.endsWith(".mdx")) {
      documents.push(target);
    }
  }
  return documents;
}

const identifiers = new Set();
const canonicalExamples = new Map();
const translatedCompiledBlocks = [];
let fragmentCount = 0;
let translatedFragmentCount = 0;

for (const document of await collectDocuments(docsRoot)) {
  const content = await readFile(document, "utf8");
  const relative = path.relative(docsRoot, document).split(path.sep).join("/");
  const { locale, canonical } = splitLocale(relative);
  let blockIndex = 0;
  for (const match of content.matchAll(cppFence)) {
    ++blockIndex;
    const metadata = match[1].trim();
    const source = match[2];
    for (const error of exampleStyleErrors(source)) {
      failures.push(`${relative} C++ block ${blockIndex}: ${error}`);
    }
    for (const move of source.matchAll(/std::move\([^\n)]+\)/g)) {
      const key = `${canonical}:${move[0]}`;
      if (!reviewedMoves.has(key)) {
        failures.push(
          `${relative} C++ block ${blockIndex} contains unreviewed ownership transfer ${move[0]}; remove teaching noise or add a reasoned audit entry`,
        );
      }
      if (!locale) {
        observedMoves.set(key, (observedMoves.get(key) ?? 0) + 1);
      }
    }
    const compileMatch = metadata.match(/(?:^|\s)compile="([a-z0-9_-]+)"(?:\s|$)/);
    const isFragment = /(?:^|\s)fragment(?:\s|$)/.test(metadata);
    const isModule = /(?:^|\s)module(?:\s|$)/.test(metadata);
    if (Boolean(compileMatch) === isFragment) {
      failures.push(`${relative} C++ block ${blockIndex} must be classified as exactly one of fragment or compile=\"id\"`);
      continue;
    }
    if (isFragment) {
      if (locale) {
        ++translatedFragmentCount;
      } else {
        ++fragmentCount;
      }
      continue;
    }

    const identifier = compileMatch[1];
    if (locale) {
      translatedCompiledBlocks.push({ identifier, document: relative, block: blockIndex, source });
      continue;
    }
    if (identifiers.has(identifier)) {
      failures.push(`Duplicate compiled example identifier: ${identifier}`);
      continue;
    }
    identifiers.add(identifier);
    if (!isModule && !source.includes("#include <huxerui/")) {
      failures.push(`${relative} compiled example ${identifier} must be a visible, self-contained translation unit`);
    }
    if (isModule && !/^import huxerui;$/m.test(source)) {
      failures.push(`${relative} module example ${identifier} must import huxerui`);
    }
    canonicalExamples.set(identifier, normalizeLineEndings(source));
    examples.push({ identifier, document: relative, block: blockIndex, kind: isModule ? "module" : "header", source });
  }
}

const home = normalizeLineEndings(await readFile("src/views/HomePage.astro", "utf8"));
const counter = home.match(/const counter = `([\s\S]*?)`;/)?.[1].replace(/<\/?span\b[^>]*>/g, "").trim();
const compiledCounter = canonicalExamples.get("homepage-counter")?.split("using namespace huxerui;").at(-1).trim();
if (!counter || counter !== compiledCounter) {
  failures.push("Keep the highlighted homepage counter in sync with the compiled homepage-counter example in index.mdx");
}

for (const block of translatedCompiledBlocks) {
  const authoritative = canonicalExamples.get(block.identifier);
  if (!authoritative) {
    failures.push(`${block.document} C++ block ${block.block} references unknown compiled example "${block.identifier}"`);
    continue;
  }
  if (normalizeLineEndings(block.source) !== authoritative) {
    failures.push(
      `${block.document} C++ block ${block.block} ("${block.identifier}") differs from the authoritative English example; keep compiled code identical`,
    );
  }
}

for (const [key, reason] of reviewedMoves) {
  const count = observedMoves.get(key) ?? 0;
  if (count !== 1) {
    failures.push(`Reviewed ownership transfer ${key} must occur exactly once (found ${count}); reason: ${reason}`);
  }
}

if (examples.length === 0) {
  failures.push("No C++ documentation blocks are marked for compilation");
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });
for (const example of examples) {
  const directory = example.kind === "module" ? path.join(outputRoot, "modules") : outputRoot;
  await mkdir(directory, { recursive: true });
  const extension = example.kind === "module" && /^export module /m.test(example.source) ? ".cppm" : ".cpp";
  await writeFile(path.join(directory, `${example.identifier}${extension}`), example.source, "utf8");
}
await writeFile(
  path.join(outputRoot, "manifest.json"),
  `${JSON.stringify(examples.map(({ source: _source, ...entry }) => entry), null, 2)}\n`,
  "utf8"
);

console.log(
  `Classified ${fragmentCount} English fragments (${translatedFragmentCount} localized), extracted ${examples.length} complete C++ examples (${examples.filter(({ kind }) => kind === "module").length} module units, ${translatedCompiledBlocks.length} localized mirrors verified), and reviewed ${reviewedMoves.size} ownership transfers.`,
);
