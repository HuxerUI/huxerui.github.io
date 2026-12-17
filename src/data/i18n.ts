import { componentGroups, type ComponentGroup } from "./components";
import { platforms, type Platform } from "./platforms";
import { site } from "./site";

export type SiteLocale = "en" | "zh-CN";

export const supportedLocales: ReadonlyArray<{ code: SiteLocale; label: string }> = [
  { code: "en", label: "English" },
  { code: "zh-CN", label: "简体中文" },
];

export function localeFromPath(pathname: string): SiteLocale {
  return pathname === "/zh-cn" || pathname.startsWith("/zh-cn/") ? "zh-CN" : "en";
}

export function localizePath(pathname: string, locale: SiteLocale): string {
  if (locale === "en") {
    return pathname;
  }
  if (pathname === "/") {
    return "/zh-cn/";
  }
  return pathname.startsWith("/zh-cn/") ? pathname : `/zh-cn${pathname}`;
}

export function switchLocalePath(pathname: string, targetLocale: SiteLocale): string {
  if (pathname === "/404" || pathname === "/404/" || pathname === "/404.html") {
    return localizePath("/", targetLocale);
  }
  const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const withoutLocale =
    normalized === "/zh-cn/" ? "/" : normalized.startsWith("/zh-cn/") ? normalized.slice("/zh-cn".length) : normalized;
  return localizePath(withoutLocale, targetLocale);
}

export function getNavigation(locale: SiteLocale) {
  if (locale === "zh-CN") {
    return [
      { label: "文档", href: "/zh-cn/docs/" },
      { label: "组件", href: "/zh-cn/components/" },
      { label: "官方库", href: "/zh-cn/docs/libraries/" },
      { label: "示例", href: "/zh-cn/examples/" },
      { label: "平台", href: "/zh-cn/platforms/" },
      { label: "下载", href: "/zh-cn/downloads/" },
    ];
  }
  return [
    { label: "Docs", href: "/docs/" },
    { label: "Components", href: "/components/" },
    { label: "Libraries", href: "/docs/libraries/" },
    { label: "Examples", href: "/examples/" },
    { label: "Platforms", href: "/platforms/" },
    { label: "Downloads", href: "/downloads/" },
  ];
}

export function getSiteMeta(locale: SiteLocale) {
  if (locale === "zh-CN") {
    return {
      name: site.name,
      defaultTitle: `${site.name} · 声明式 C++ UI 框架`,
      description: "HuxerUI 是一个面向桌面、移动端与 Web 的开源 C++20 声明式 UI 框架。",
      skipToContent: "跳到正文",
      homeAriaLabel: "HuxerUI 首页",
      openNav: "打开导航",
      closeNav: "关闭导航",
      primaryNavLabel: "主导航",
      websiteNavLabel: "网站导航",
      footerNavLabel: "页脚导航",
      toggleTheme: "切换浅色或深色主题",
      selectLanguageAria: "选择语言",
      footerDocs: "文档",
      footerExamples: "在线示例",
      footerDownloads: "SDK 下载",
      footerSource: "源码仓库",
      copyright: "MIT 许可 · © 2026 HuxerUI",
    };
  }
  return {
    name: site.name,
    defaultTitle: `${site.name} · Declarative C++ UI`,
    description: site.description,
    skipToContent: "Skip to content",
    homeAriaLabel: "HuxerUI home",
    openNav: "Open navigation",
    closeNav: "Close navigation",
    primaryNavLabel: "Primary navigation",
    websiteNavLabel: "Website navigation",
    footerNavLabel: "Footer navigation",
    toggleTheme: "Toggle color theme",
    selectLanguageAria: "Select language",
    footerDocs: "Documentation",
    footerExamples: "Examples",
    footerDownloads: "SDK downloads",
    footerSource: "Source",
    copyright: "MIT licensed · © 2026 HuxerUI",
  };
}

const zhPlatformDetails: Record<string, string> = {
  Windows: "原生窗口、渲染、文本排版、IME、无障碍、文件、HTTP、PlatformView 与 ExternalTexture 集成。",
  macOS: "AppKit 生命周期、原生文本输入、无障碍、平台服务与应用自定义窗口标题栏。",
  Linux: "GTK 窗口与输入集成、Pango 文本、GSK 纹理合成、平台服务、文件与 libsoup HTTP。",
  Web: "ES 模块会话、浏览器输入与 IME、URL 路由、资源、存储与 DOM PlatformView。",
  Android: "原生宿主 View、Canvas 渲染、IME、无障碍、资源、PlatformView 与系统能力集成。",
  iOS: "UIKit 生命周期、触摸与文本服务、无障碍、文件、PlatformView 与 ExternalTexture 集成。",
  OHOS: "计划中的后端。",
};

export function getPlatforms(locale: SiteLocale): Platform[] {
  if (locale === "en") {
    return platforms;
  }
  return platforms.map((platform) => ({
    ...platform,
    detail: zhPlatformDetails[platform.name] ?? platform.detail,
  }));
}

const zhComponentGroups: Record<string, { name: string; description: string; href: string }> = {
  Controls: {
    name: "基础控件",
    description: "受控、跟随主题解析的交互原语，统一提供指针、键盘、焦点与语义无障碍支持。",
    href: "/zh-cn/docs/components/",
  },
  "Text and input": {
    name: "文本与输入",
    description: "文本测量、可编辑值、校验、选区、IME 输入法集成与提交动作。",
    href: "/zh-cn/docs/components/text-field/",
  },
  Layout: {
    name: "布局与滚动",
    description: "基于约束的组合布局、受控分栏与停靠工作区、响应式界面与大数据虚拟化列表。",
    href: "/zh-cn/docs/layout/",
  },
  Navigation: {
    name: "导航",
    description: "导航控件、状态保留的页面栈、类型安全路由、嵌套导航与浏览器历史集成。",
    href: "/zh-cn/docs/guides/navigation-and-routing/",
  },
  "Feedback and presentation": {
    name: "反馈与浮层",
    description: "窗口级轻提示、模态浮层、锚点弹窗、进度指示与分层展示。",
    href: "/zh-cn/docs/guides/theme-and-styling/",
  },
  "Graphics and media": {
    name: "图形与媒体",
    description: "类型化图像资源、矢量资产、自定义路径、保留式绘制与外部纹理流。",
    href: "/zh-cn/docs/guides/graphics/",
  },
};

export function getComponentGroups(locale: SiteLocale): ComponentGroup[] {
  if (locale === "en") {
    return componentGroups;
  }
  return componentGroups.map((group) => {
    const translated = zhComponentGroups[group.name];
    return translated ? { ...group, ...translated } : group;
  });
}
