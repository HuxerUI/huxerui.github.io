# HuxerUI website

This repository builds [huxerui.org](https://huxerui.org/), the [documentation](https://huxerui.org/docs/), the [WebAssembly examples](https://huxerui.org/examples/), and the [SDK downloads page](https://huxerui.org/downloads/). Astro builds the site and Starlight renders the MDX documentation. The [HuxerUI framework](https://github.com/HuxerUI/HuxerUI) lives in a separate repository.

## Preview the site

Install Git and Node.js 22.23.4 or later with npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro. You can edit pages and documentation without installing a C++ compiler or Emscripten. If no demos have been built locally, the home page shows a gallery screenshot and the example pages display a placeholder.

Development and production builds fetch SDK release metadata from GitHub. If you hit the anonymous API rate limit, set `GITHUB_TOKEN` in the shell that runs npm. The build also checks which SDK archives have a CNB mirror for the Simplified Chinese downloads page.

## Find the files to edit

| Change | Start here |
| --- | --- |
| Home page, downloads, and other public pages | [Shared views](src/views/) and [page routes](src/pages/) |
| Guides, component pages, and API reference | [English MDX](src/content/docs/) and [Simplified Chinese MDX](src/content/docs/zh-cn/) |
| Documentation navigation and site labels | [Starlight configuration](astro.config.mjs), [site labels](src/data/i18n.ts), and [Chinese search and accessibility labels](src/content/i18n/zh-CN.json) |
| Live examples and source links | [Example catalog](src/data/examples.ts) and [build inputs](huxerui-source.json) |

Write for application developers. Check API behavior against the selected framework revision's public headers, tests, and examples. Keep component instructions on the component page and shared contracts in the API reference.

### Code examples and translations

After the opening backticks of each C++ block, use one of these forms.

| Fence metadata | Use for |
| --- | --- |
| `cpp fragment` | An excerpt that needs surrounding declarations or application state |
| `cpp compile="counter"` | A self-contained translation unit with a public HuxerUI include |
| `cpp compile="counter_module" module` | A complete module example using `import huxerui;` |

Give each complete English example a unique ID. Use the same ID and identical code in its translation. Run `npm run check:examples` to extract the examples into `.cache/docs-examples/`. CI compiles the header examples on Linux and the module examples with MSVC during deployment.

Keep the highlighted counter in `src/views/HomePage.astro` identical to the function in the `homepage-counter` example in `src/content/docs/index.mdx`. The extractor compares them and checks every C++ block for direct State reads, image resource use, empty editor initialization, spacer weights, and duration literals. It also checks each `std::move` against the documented ownership transfers in the script.

Every English MDX page needs a Simplified Chinese counterpart at the same relative path under `zh-cn/`. Write the instructions in natural Chinese and keep API names unchanged. Use the [Chinese API overview](src/content/docs/zh-cn/reference/index.mdx) for terminology. Keep the heading hierarchy aligned, link to localized pages, and check translated heading anchors. Mirror all C++ blocks in order, including fragments, comments, and fence metadata.

Run `npm run check:i18n` to find missing, orphaned, and outdated translations or mismatched examples. Review each changed English page alongside its translation before running `npm run check:i18n -- --record`. This records the current English hashes for all pages. Review the [manifest diff](scripts/i18n-sync.json) and rerun the check.

## Render component previews

[Component groups](src/data/components.mjs) drive the public catalog, documentation links, and preview inventory. Add a small, deterministic scene to [main.cpp](scripts/previews/main.cpp) for each visual component. Use the real control, provide its state, and advance the test clock for interaction or presentation. `Scope` has no appearance of its own. `WindowTitleBar`, `PlatformView`, and `ExternalTexture` need a window or a platform content producer.

To refresh the images, install the desktop SDK version pinned in [huxerui-source.json](huxerui-source.json), including the static and testing libraries. Use Windows x64 with MSVC for consistent font rendering. Point `HUXERUI_HOME` at the SDK root and run the following command after `npm ci`. Set `CMAKE_COMMAND` to the path of a compatible CMake executable if needed.

```sh
npm run render:components
```

The renderer builds under `.cache/component-previews/` and captures each scene at 2× with `OffscreenSession::RenderBitmap`. Review the light and dark WebP pairs in [src/assets/components](src/assets/components/) when updating the SDK or changing a scene. Both languages use these files. Normal site builds check coverage and use the reviewed assets without a local SDK.

## Run the WebAssembly examples locally

The home page loads the first available WebAssembly app asynchronously on entry. Switching tabs unloads the previous app and starts the selected one. Each dedicated page starts its app immediately and links to the source and full-screen view.

| Example | Built from |
| --- | --- |
| [ClearOffice](https://huxerui.org/examples/) | Lib-Office |
| [Nib IDE](https://huxerui.org/examples/nib/) | Lib-IDE |
| [Draftspan](https://huxerui.org/examples/draftspan/) | Lib-RichEditor |
| [UI Gallery](https://huxerui.org/examples/ui_gallery/) | HuxerUI framework sources |

Use CMake, Ninja, and the Emscripten version pinned in [huxerui-source.json](huxerui-source.json) to reproduce CI. The official HuxerUI 0.10.0 SDK and all four demos use Emscripten **6.0.13**. If you build only UI Gallery from framework sources, the [minimum version](src/content/docs/platforms/web.mdx) is **4.0.19**.

### Build UI Gallery

The following commands match the x86-64 Linux build in CI. Run them in Bash with Emscripten active. Leave `HUXERUI_SOURCE_DIR` unset so the documentation check prepares the pinned checkout in `.cache/huxerui`.

```bash
npm run check:docs
chmod +x .cache/huxerui/tools/prebuilt/linux/x86_64/{hcg,hrc}
export HUXERUI_WEB_BUILD_DIR="$PWD/.cache/huxerui-web-build"
emcmake cmake -S .cache/huxerui -B "$HUXERUI_WEB_BUILD_DIR" -G Ninja \
  -DCMAKE_BUILD_TYPE=Release -DHUXERUI_BUILD_SHARED=OFF -DHUXERUI_BUILD_STATIC=ON \
  -DHUXERUI_BUILD_CLI=OFF -DHUXERUI_BUILD_TESTS=OFF -DHUXERUI_BUILD_EXAMPLES=ON
cmake --build "$HUXERUI_WEB_BUILD_DIR" --parallel --target example_ui_gallery
npm run stage:examples
```

If you already have a Web build, point `HUXERUI_WEB_BUILD_DIR` at its build directory and run just `npm run stage:examples`. For example, in PowerShell you can set `$env:HUXERUI_WEB_BUILD_DIR = "D:\build\huxerui-web"`.

Staging replaces the generated `public/demos/` directory. Restart the development server or rebuild the site to pick up the staged apps.

### Include the three library apps

Keep `HUXERUI_WEB_BUILD_DIR` set. Set `HUXERUI_HOME` to the root of the installed SDK matching `sdkVersion` in [huxerui-source.json](huxerui-source.json). The [external build script](scripts/build-external-web-example.mjs) checks out each library at its own pinned revision.

```bash
export HUXERUI_EXTERNAL_DEMOS_DIR="$PWD/.cache/external-demos"
for app in clear_office nib draftspan; do
  node scripts/build-external-web-example.mjs "$app"
done
HUXERUI_REQUIRE_EXTERNAL_DEMOS=1 npm run stage:examples
npm run dev
```

## Update the documented framework version

[Downloads](https://huxerui.org/downloads/) follows the latest published SDK. The documentation and demos stay on the versions in [huxerui-source.json](huxerui-source.json) until a maintainer updates them.

1. Run `npm run audit:revision -- /path/to/HuxerUI` against a clean checkout of the proposed revision. Review header changes, affected pages, and changes to the framework examples.
2. Update the [API contracts](scripts/api-coverage.mjs), documentation, translations, installation commands, and source links. Set `ref` to the reviewed commit and check `sdkVersion`, `emscriptenVersion`, and each external library revision.
3. Run `npm run audit:revision -- /path/to/HuxerUI --record-header-review` to record the reviewed header hashes in [api-review.json](scripts/api-review.json). Review the diff and run the site checks below.

The audit and `check:docs` share the same declaration, enum, and style checks. For each entry in `enumContracts`, name every value as `Type::Value` on the linked page in both languages. Start a tracked style table's first heading cell with the public type in backticks and put each field name in backticks in the first column. Compile the snippets as well to check overload resolution and return types.

## Validate and publish

```sh
npm run check
npm run build
npm run check:links
npm run check:external-links
npm run preview
```

`npm run check` validates API contracts, translations, C++ fences, and Astro types. The production build repeats those checks and writes `dist/`. Both link checks read the generated HTML. Inspect the affected pages in light and dark themes at desktop and mobile widths.

[Validation](.github/workflows/validate.yml) runs on pull requests and pushes to `main`. [GitHub Pages](.github/workflows/deploy.yml) builds and publishes the site on pushes to `main` and manual runs. Twice a day it compares the published English and Chinese download links with the latest GitHub release and the available CNB mirrors. If CNB finishes syncing later, the next check picks up the missing Chinese download links. Run `node scripts/collect-release-data.mjs --check-published` to check the live site without writing release metadata.
