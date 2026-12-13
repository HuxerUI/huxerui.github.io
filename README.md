# HuxerUI website

This repository builds the official HuxerUI website and user documentation at [huxerui.org](https://huxerui.org).
Astro owns the public landing pages and Starlight renders documentation written and maintained in this repository.

## Requirements

- Node.js 22.23.4 or later (Node.js 24 is used in CI)
- Git
- Emscripten 4.0.19, CMake, and Ninja only when building interactive Web examples locally

## Local development

Install exact dependencies:

```bash
npm ci
```

Run the local development server:

```bash
npm run dev
```

## Documentation

User documentation lives under `src/content/docs` and is organized around the HuxerUI DSL, components, application services, platform integration, and complete public API coverage.
Current public headers, executable tests, and examples in [HuxerUI/HuxerUI](https://github.com/HuxerUI/HuxerUI) are the evidence for documented behavior.
Framework architecture and design notes are not copied into the website.

`huxerui-source.json` selects the framework repository, ref, and published Web example set.

## Releases

`scripts/collect-release-data.mjs` requests the latest GitHub Release during the build, reads its archive checksums, and writes ignored static data.
The resulting page does not call GitHub at browser runtime.
The Pages workflow checks twice a day for a new SDK release. Scheduled runs skip the build when Downloads already links to that release. Pushes to `main` and manual deployments always build the site. A release refresh does not advance the reviewed documentation or UI Gallery revision.

## Interactive examples

The Pages deployment builds UI Gallery from the `webExamples` list in `huxerui-source.json`. Other examples remain available as source links in the documentation.

`scripts/stage-web-examples.mjs` copies each HTML, ES module, Wasm binary, and optional resource payload into its own ignored `public/demos/<name>` directory.
The Examples page loads UI Gallery. The home page shows a screenshot of the gallery and does not load the WebAssembly application.
Deployment resolves the revision selected by `huxerui-source.json` into `.cache/huxerui` for API checks, C++ example compilation, and the Web build.

To stage an existing local Web build:

```powershell
$env:HUXERUI_WEB_BUILD_DIR = "D:\path\to\huxerui-web-build"
npm run stage:examples
```

## Validation and deployment

```bash
npm run check
npm run build
npm run check:links
```

`validate.yml` checks every website change.
`deploy.yml` builds the selected HuxerUI Web examples, validates the site, and deploys the `dist` artifact through GitHub Pages Actions.
No `gh-pages` branch content is maintained manually.

## Updating the framework revision

Audit the candidate with npm run audit:revision -- /path/to/HuxerUI. Review changed header owners, public member contracts and selected examples before pinning huxerui-source.json. Update user-facing content and scripts/api-coverage.mjs, then record the reviewed headers with --record-header-review. The tracked scripts/api-review.json catches any later header change, including additions inside an existing header; its hashes are review signals, not an automatic API classification.

Complete C++ fences use compile="id"; explanatory fences use fragment. Add module to a complete import-based unit. Module units are compiled with the pinned modules/huxerui.cppm and the selected MSVC std module, separately from C++20 header examples. Deployment requires both profiles.

Update the version in the installation and CLI examples, the source checkout command, and pinned links in MDX alongside the reviewed revision. The documentation notice shows the source revision and latest released SDK separately. Verify the downloads, source links, and UI Gallery after deployment.
