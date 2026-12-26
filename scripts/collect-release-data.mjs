import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { websiteRoot } from "./source-config.mjs";

const apiUrl = "https://api.github.com/repos/HuxerUI/HuxerUI/releases/latest";
const releasesUrl = "https://github.com/HuxerUI/HuxerUI/releases";
const cnbMirrorBase = "https://cnb.cool/HuxerUI/HuxerUI/-";
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "HuxerUI-website-build",
  "X-GitHub-Api-Version": "2022-11-28",
};
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

function classifyAsset(name) {
  const match = name.match(/^huxerui-sdk-.+-(windows|macos|linux|android)-([^.]+)\.(zip|tar\.gz)$/);
  if (!match) {
    return undefined;
  }
  return { platform: match[1], architecture: match[2], format: match[3] };
}

async function checksumFor(asset, assets) {
  const digest = asset.digest?.match(/^sha256:([a-f0-9]{64})$/i);
  if (digest) return digest[1].toLowerCase();
  const checksumAsset = assets.find((candidate) => candidate.name === `${asset.name}.sha256`);
  if (!checksumAsset) {
    return undefined;
  }
  const response = await fetch(checksumAsset.browser_download_url, { headers });
  if (!response.ok) {
    throw new Error(`Unable to read ${checksumAsset.name}: ${response.status}`);
  }
  return (await response.text()).trim().split(/\s+/)[0];
}

async function mirrorUrlFor(tag, assetName) {
  const url = `${cnbMirrorBase}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(assetName)}`;
  try {
    const response = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "HuxerUI-website-build" },
    });
    return response.ok ? url : undefined;
  } catch {
    return undefined;
  }
}

const response = await fetch(apiUrl, { headers });
let output;
if (response.status === 404) {
  output = {
    available: false,
    releasesUrl,
    message: "The first public SDK release has not been published yet.",
  };
} else {
  if (!response.ok) {
    throw new Error(`GitHub Releases request failed: ${response.status} ${response.statusText}`);
  }
  const release = await response.json();
  const archives = release.assets.filter((asset) => classifyAsset(asset.name));
  const assets = await Promise.all(
    archives.map(async (asset) => {
      const [sha256, mirrorUrl] = await Promise.all([
        checksumFor(asset, release.assets),
        mirrorUrlFor(release.tag_name, asset.name),
      ]);
      return {
        name: asset.name,
        url: asset.browser_download_url,
        ...(mirrorUrl ? { mirrorUrl } : {}),
        bytes: asset.size,
        sha256,
        ...classifyAsset(asset.name),
      };
    }),
  );
  const hasMirror = assets.some((asset) => asset.mirrorUrl);
  output = {
    available: true,
    releasesUrl,
    tag: release.tag_name,
    name: release.name,
    publishedAt: release.published_at,
    releaseUrl: release.html_url,
    ...(hasMirror ? { mirrorReleaseUrl: `${cnbMirrorBase}/releases/tag/${encodeURIComponent(release.tag_name)}` } : {}),
    assets,
  };
}

async function publishedDownloads(pathname) {
  const response = await fetch(`https://huxerui.org${pathname}`, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`Unable to check ${pathname}: ${response.status}`);
  return response.text();
}

async function downloadsCurrent(release) {
  const [english, chinese] = await Promise.all([
    publishedDownloads("/downloads/"),
    publishedDownloads("/zh-cn/downloads/"),
  ]);
  const listed = (page, url) => page.includes(`href="${url}"`);
  if (!listed(english, release.releaseUrl) || !listed(chinese, release.releaseUrl)) return false;

  // CNB can finish syncing after publication. A failed probe alone should never trigger a rebuild.
  return release.assets.every(({ url, mirrorUrl }) =>
    listed(english, url) && listed(chinese, url) && (!mirrorUrl || listed(chinese, mirrorUrl))
  );
}

if (process.argv.includes("--check-published")) {
  console.log(`current=${!output.available || await downloadsCurrent(output)}`);
} else {
  const generatedRoot = path.join(websiteRoot, "src", "generated");
  await mkdir(generatedRoot, { recursive: true });
  await writeFile(path.join(generatedRoot, "release.json"), `${JSON.stringify(output, null, 2)}\n`, "utf8");
  if (output.available) {
    const mirrorCount = output.assets.filter((asset) => asset.mirrorUrl).length;
    console.log(
      `Collected ${output.assets.length} SDK archives for ${output.tag}` +
        (mirrorCount > 0 ? ` (${mirrorCount} CNB mirror links available).` : "."),
    );
  } else {
    console.log(output.message);
  }
}
