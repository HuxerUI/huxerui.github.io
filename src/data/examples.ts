import sourceConfig from "../../huxerui-source.json";
import { localizePath, type SiteLocale } from "./i18n";
import { site } from "./site";

export type ExampleSlug = "clear_office" | "nib" | "draftspan" | "ui_gallery";

export const defaultExampleSlug: ExampleSlug = "clear_office";

export interface WebExampleItem {
  slug: ExampleSlug;
  title: string;
  badge: string;
  tagline: string;
  description: string;
  href: string;
  sourceLabel: string;
  sourceUrl: string;
  docLabel: string;
  docHref: string;
  docExternal?: boolean;
}

function externalRef(slug: string): string {
  const match = sourceConfig.externalWebExamples.find((entry) => entry.slug === slug);
  if (!match) {
    throw new Error(`Missing externalWebExamples entry for ${slug}`);
  }
  return match.ref;
}

export function getWebExamples(locale: SiteLocale): ReadonlyArray<WebExampleItem> {
  const isZh = locale === "zh-CN";
  const officeRef = externalRef("clear_office");
  const ideRef = externalRef("nib");
  const richEditorRef = externalRef("draftspan");

  return [
    {
      slug: "clear_office",
      title: "ClearOffice",
      badge: "Lib-Office",
      tagline: isZh ? "文字、表格与演示文档" : "Documents, spreadsheets, and slides",
      description: isZh
        ? "在浏览器中直接打开、编辑和预览 DOCX、XLSX 与 PPTX 文档，基于 Lib-Office 以 C++20 构建并编译为 WebAssembly 运行"
        : "Open, edit, and preview DOCX, XLSX, and PPTX documents directly in the browser. Built in C++20 with Lib-Office and compiled to WebAssembly.",
      href: localizePath("/examples/", locale),
      sourceLabel: isZh ? "查看 C++ 源码" : "View C++ source",
      sourceUrl: `https://github.com/HuxerUI/Lib-Office/tree/${officeRef}/examples/clear_office`,
      docLabel: isZh ? "Lib-Office 仓库" : "Lib-Office repository",
      docHref: "https://github.com/HuxerUI/Lib-Office",
      docExternal: true,
    },
    {
      slug: "nib",
      title: "Nib IDE",
      badge: "Lib-IDE",
      tagline: isZh ? "代码工作台、搜索、差异对比与终端" : "Workbench, search, diff, and terminal",
      description: isZh
        ? "体验包含语法高亮编辑器、文件树、工作区搜索、差异对比与内置终端的多面板代码工作台，基于 Lib-IDE 编译为 WebAssembly"
        : "Explore a multi-pane code workbench with syntax highlighting, file explorer, workspace search, diff view, and terminal—compiled from C++20 with Lib-IDE.",
      href: localizePath("/examples/nib/", locale),
      sourceLabel: isZh ? "查看 C++ 源码" : "View C++ source",
      sourceUrl: `https://github.com/HuxerUI/Lib-IDE/tree/${ideRef}/examples/nib`,
      docLabel: isZh ? "Lib-IDE 仓库" : "Lib-IDE repository",
      docHref: "https://github.com/HuxerUI/Lib-IDE",
      docExternal: true,
    },
    {
      slug: "draftspan",
      title: "Draftspan",
      badge: "Lib-RichEditor",
      tagline: isZh ? "结构化富文本与数学公式排版" : "Rich text and math formulas",
      description: isZh
        ? "体验支持 Markdown 快捷输入、TeX/LaTeX 矢量公式、命令面板与文档库的结构化富文本编辑器，基于 Lib-RichEditor 与 Lib-Formula 构建"
        : "Write structured documents with Markdown shortcuts, inline TeX/LaTeX formulas, a command palette, and document library. Built with Lib-RichEditor and Lib-Formula.",
      href: localizePath("/examples/draftspan/", locale),
      sourceLabel: isZh ? "查看 C++ 源码" : "View C++ source",
      sourceUrl: `https://github.com/HuxerUI/Lib-RichEditor/tree/${richEditorRef}/examples/preview`,
      docLabel: isZh ? "Lib-RichEditor 仓库" : "Lib-RichEditor repository",
      docHref: "https://github.com/HuxerUI/Lib-RichEditor",
      docExternal: true,
    },
    {
      slug: "ui_gallery",
      title: "UI Gallery",
      badge: isZh ? "核心组件" : "Core",
      tagline: isZh ? "内置控件、布局与主题切换" : "Controls, layouts, and themes",
      description: isZh
        ? "体验各类内置控件、响应式布局以及 Huxer Design 与 Material 主题切换，由 HuxerUI C++ 源码编译为 WebAssembly 直接运行"
        : "Try the built-in controls, resize the layout, and switch between Huxer Design and Material. Compiled from C++20 to WebAssembly.",
      href: localizePath("/examples/ui_gallery/", locale),
      sourceLabel: isZh ? "查看 C++ 源码" : "View C++ source",
      sourceUrl: `${site.repository}/blob/${sourceConfig.ref}/examples/ui_gallery/main.cpp`,
      docLabel: isZh ? "组件文档" : "Component reference",
      docHref: localizePath("/docs/components/", locale),
      docExternal: false,
    },
  ];
}

export function getWebExampleBySlug(slug: ExampleSlug, locale: SiteLocale): WebExampleItem {
  const found = getWebExamples(locale).find((item) => item.slug === slug);
  if (!found) {
    throw new Error(`Unknown Web example slug: ${slug}`);
  }
  return found;
}
