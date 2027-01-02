import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import starlight from "@astrojs/starlight";
import { componentGroups } from "./src/data/components.mjs";

const site = "https://huxerui.org";

export default defineConfig({
  site,
  integrations: [
    sitemap(),
    starlight({
      title: "HuxerUI",
      description: "Declarative cross-platform UI in modern C++.",
      defaultLocale: "root",
      locales: {
        root: {
          label: "English",
          lang: "en",
        },
        "zh-cn": {
          label: "简体中文",
          lang: "zh-CN",
        },
      },
      disable404Route: true,
      logo: {
        src: "./src/assets/logo.svg",
        alt: "",
      },
      favicon: "/favicon.svg",
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/HuxerUI/HuxerUI",
        },
      ],
      editLink: {
        baseUrl: "https://github.com/HuxerUI/huxerui.github.io/edit/main/",
      },
      customCss: ["./src/styles/starlight.css"],
      expressiveCode: {
        styleOverrides: {
          borderRadius: "7px",
          borderWidth: "1px",
          borderColor: "var(--sl-color-gray-5)",
        },
      },
      components: {
        Header: "./src/components/DocsHeader.astro",
        PageTitle: "./src/components/DocsPageTitle.astro",
      },
      head: [
        {
          tag: "meta",
          attrs: { property: "og:image", content: new URL("/social-card.png", site).href },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:card", content: "summary" },
        },
      ],
      sidebar: [
        {
          label: "Start here",
          translations: { "zh-CN": "开始使用" },
          items: [
            { label: "Overview", translations: { "zh-CN": "文档概览" }, link: "/docs/" },
            { label: "Installation", translations: { "zh-CN": "安装" }, link: "/docs/get-started/installation/" },
            { label: "Create a project", translations: { "zh-CN": "创建项目" }, link: "/docs/get-started/create-a-project/" },
            { label: "First application", translations: { "zh-CN": "第一个应用" }, link: "/docs/get-started/first-application/" },
          ],
        },
        {
          label: "Fundamentals",
          translations: { "zh-CN": "核心概念" },
          items: [
            { label: "DSL fundamentals", translations: { "zh-CN": "DSL 基础" }, link: "/docs/dsl/fundamentals/" },
            { label: "State and recomposition", translations: { "zh-CN": "状态与重组" }, link: "/docs/dsl/state-and-recomposition/" },
            { label: "Events and interaction", translations: { "zh-CN": "事件与交互" }, link: "/docs/dsl/events-and-interaction/" },
            { label: "Composition and identity", translations: { "zh-CN": "组合与节点身份" }, link: "/docs/dsl/composition-and-identity/" },
            { label: "Scope", link: "/docs/components/scope/" },
            { label: "Modifiers", translations: { "zh-CN": "修饰符" }, link: "/docs/dsl/modifiers/" },
            { label: "Layout and constraints", translations: { "zh-CN": "布局与约束" }, link: "/docs/layout/" },
            { label: "Responsive interfaces", translations: { "zh-CN": "响应式界面" }, link: "/docs/layout/responsive-interfaces/" },
          ],
        },
        {
          label: "Components",
          translations: { "zh-CN": "内置组件" },
          items: [
            { label: "Component overview", translations: { "zh-CN": "组件总览" }, link: "/docs/components/" },
            ...componentGroups.map((group) => ({
              label: group.label,
              translations: { "zh-CN": group.zh },
              collapsed: true,
              items: group.items
                .filter(({ name }) => name !== "Scope")
                .map(({ name, slug }) => ({ label: name, link: `/docs/components/${slug}/` })),
            })),
          ],
        },
        { label: "Official libraries", translations: { "zh-CN": "官方库" }, link: "/docs/libraries/" },
        {
          label: "Application guides",
          translations: { "zh-CN": "应用指南" },
          items: [
            {
              label: "Lifetime and windows",
              translations: { "zh-CN": "生命周期与窗口" },
              collapsed: true,
              items: [
                { label: "Application and windows", translations: { "zh-CN": "应用与窗口" }, link: "/docs/guides/application-and-windows/" },
                { label: "Lifecycle and activation", translations: { "zh-CN": "生命周期与激活" }, link: "/docs/guides/lifecycle-and-activation/" },
                { label: "Navigation and routing", translations: { "zh-CN": "导航与路由" }, link: "/docs/guides/navigation-and-routing/" },
                { label: "Presentation", translations: { "zh-CN": "浮层展示" }, link: "/docs/guides/presentation/" },
                { label: "Window and system UI", translations: { "zh-CN": "窗口与系统界面" }, link: "/docs/guides/window-and-system-ui/" },
                { label: "Local notifications", translations: { "zh-CN": "本地通知" }, link: "/docs/guides/local-notifications/" },
              ],
            },
            {
              label: "Theme and content",
              translations: { "zh-CN": "主题与内容" },
              collapsed: true,
              items: [
                { label: "Theme and styling", translations: { "zh-CN": "主题与样式" }, link: "/docs/guides/theme-and-styling/" },
                { label: "Fonts and typography", translations: { "zh-CN": "字体与排版" }, link: "/docs/guides/fonts-and-typography/" },
                { label: "Resources and localization", translations: { "zh-CN": "资源与本地化" }, link: "/docs/guides/resources-and-localization/" },
                { label: "Accessibility", translations: { "zh-CN": "无障碍支持" }, link: "/docs/guides/accessibility/" },
              ],
            },
            {
              label: "Data and async work",
              translations: { "zh-CN": "数据与异步任务" },
              collapsed: true,
              items: [
                { label: "Tasks", translations: { "zh-CN": "异步任务" }, link: "/docs/guides/tasks/" },
                { label: "HTTP", link: "/docs/guides/http/" },
                { label: "Files", translations: { "zh-CN": "文件操作" }, link: "/docs/guides/files/" },
              ],
            },
          ],
        },
        {
          label: "Graphics and extensibility",
          translations: { "zh-CN": "图形与扩展" },
          items: [
            { label: "Animation and transitions", translations: { "zh-CN": "动画与转场" }, link: "/docs/guides/animation/" },
            { label: "Interaction visuals", translations: { "zh-CN": "交互反馈" }, link: "/docs/guides/interaction-visuals/" },
            { label: "Canvas, paint, path, and vector", translations: { "zh-CN": "画布、绘制与矢量" }, link: "/docs/guides/graphics/" },
            { label: "Gestures and drag-and-drop", translations: { "zh-CN": "手势与拖放" }, link: "/docs/guides/gestures/" },
            { label: "Extension points", translations: { "zh-CN": "扩展机制" }, link: "/docs/guides/extensions/" },
            { label: "PlatformView", link: "/docs/guides/platform-view/" },
            { label: "PlatformModule", link: "/docs/guides/platform-module/" },
            { label: "ExternalTexture", link: "/docs/guides/external-texture/" },
          ],
        },
        {
          label: "Tooling and testing",
          translations: { "zh-CN": "工具与测试" },
          items: [
            { label: "CLI reference", translations: { "zh-CN": "CLI 参考" }, link: "/docs/tooling/cli/" },
            { label: "CMake integration", translations: { "zh-CN": "CMake 集成" }, link: "/docs/tooling/cmake/" },
            { label: "C++ Modules and mcpp", translations: { "zh-CN": "C++ 模块与 mcpp" }, link: "/docs/tooling/cpp-modules-and-mcpp/" },
            { label: "SDK structure", translations: { "zh-CN": "SDK 目录结构" }, link: "/docs/tooling/sdk/" },
            { label: "Testing and delivery", translations: { "zh-CN": "测试与交付" }, link: "/docs/tooling/testing-and-delivery/" },
          ],
        },
        {
          label: "Platform guides",
          translations: { "zh-CN": "平台指南" },
          items: [
            { label: "Platform overview", translations: { "zh-CN": "平台总览" }, link: "/docs/platforms/" },
            { label: "Android", link: "/docs/platforms/android/" },
            { label: "iOS", link: "/docs/platforms/ios/" },
            { label: "macOS", link: "/docs/platforms/macos/" },
            { label: "Windows", link: "/docs/platforms/windows/" },
            { label: "Linux", link: "/docs/platforms/linux/" },
            { label: "Web", link: "/docs/platforms/web/" },
          ],
        },
        {
          label: "API reference",
          translations: { "zh-CN": "API 参考" },
          items: [
            { label: "API overview", translations: { "zh-CN": "API 总览" }, link: "/docs/reference/" },
            {
              label: "Composition and state",
              translations: { "zh-CN": "组合与状态" },
              collapsed: true,
              items: [
                { label: "View", translations: { "zh-CN": "View 与组件" }, link: "/docs/reference/view/" },
                { label: "State and environment", translations: { "zh-CN": "状态与环境" }, link: "/docs/reference/state-and-environment/" },
                { label: "Events", translations: { "zh-CN": "事件" }, link: "/docs/reference/event/" },
                { label: "Lifecycle", translations: { "zh-CN": "生命周期" }, link: "/docs/reference/lifecycle/" },
                { label: "Modifiers and indication", translations: { "zh-CN": "修饰符与交互反馈" }, link: "/docs/reference/modifier/" },
                { label: "Geometry", translations: { "zh-CN": "颜色与几何" }, link: "/docs/reference/geometry/" },
                { label: "Gestures", translations: { "zh-CN": "手势" }, link: "/docs/reference/gesture/" },
              ],
            },
            {
              label: "Application and presentation",
              translations: { "zh-CN": "应用与浮层" },
              collapsed: true,
              items: [
                { label: "Application and services", translations: { "zh-CN": "应用与服务" }, link: "/docs/reference/app/" },
                { label: "Window", translations: { "zh-CN": "窗口" }, link: "/docs/reference/window/" },
                { label: "Tasks", translations: { "zh-CN": "异步任务" }, link: "/docs/reference/task/" },
                { label: "System tasks", translations: { "zh-CN": "系统任务" }, link: "/docs/reference/system-task/" },
                { label: "Navigation", translations: { "zh-CN": "导航" }, link: "/docs/reference/navigation/" },
                { label: "Presentation and layers", translations: { "zh-CN": "浮层与图层" }, link: "/docs/reference/presentation/" },
                { label: "Theme", translations: { "zh-CN": "主题" }, link: "/docs/reference/theme/" },
                { label: "Animation", translations: { "zh-CN": "动画" }, link: "/docs/reference/animation/" },
                { label: "System capabilities", translations: { "zh-CN": "系统能力" }, link: "/docs/reference/system/" },
              ],
            },
            {
              label: "Content and I/O",
              translations: { "zh-CN": "内容与 I/O" },
              collapsed: true,
              items: [
                { label: "Text and input", translations: { "zh-CN": "文本与输入" }, link: "/docs/reference/text-and-input/" },
                { label: "Resources", translations: { "zh-CN": "资源" }, link: "/docs/reference/resource/" },
                { label: "Data", translations: { "zh-CN": "数据类型" }, link: "/docs/reference/data/" },
                { label: "Files", translations: { "zh-CN": "文件" }, link: "/docs/reference/file/" },
                { label: "Streams", translations: { "zh-CN": "流" }, link: "/docs/reference/stream/" },
                { label: "HTTP", link: "/docs/reference/http/" },
              ],
            },
            {
              label: "Graphics and extensions",
              translations: { "zh-CN": "图形与扩展" },
              collapsed: true,
              items: [
                { label: "Layout and virtualization", translations: { "zh-CN": "布局、滚动与虚拟化" }, link: "/docs/reference/layout/" },
                { label: "Paint and render scene", translations: { "zh-CN": "绘制与渲染场景" }, link: "/docs/reference/paint/" },
                { label: "Bitmap", translations: { "zh-CN": "位图" }, link: "/docs/reference/bitmap/" },
                { label: "Path and vector", translations: { "zh-CN": "路径与矢量图" }, link: "/docs/reference/vector/" },
                { label: "Semantics", translations: { "zh-CN": "无障碍语义" }, link: "/docs/reference/semantics/" },
                { label: "PlatformView", link: "/docs/reference/platform-view/" },
                { label: "PlatformModule", link: "/docs/reference/platform-module/" },
                { label: "ExternalTexture", link: "/docs/reference/external-texture/" },
              ],
            },
            {
              label: "Platform and testing",
              translations: { "zh-CN": "平台与测试" },
              collapsed: true,
              items: [
                { label: "Platform-specific API", translations: { "zh-CN": "平台专用 API" }, link: "/docs/reference/platform-specific/" },
                { label: "UI testing", translations: { "zh-CN": "UI 测试" }, link: "/docs/reference/testing/" },
              ],
            },
          ],
        },
      ],
    }),
  ],
});
