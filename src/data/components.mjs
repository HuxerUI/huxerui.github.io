const groups = [
  {
    id: "content", label: "Content and graphics", shortLabel: "Content", zh: "内容与图形",
    names: ["Text", "Image", "Canvas", "Divider", "Spacer", "ProgressCircle", "ProgressBar"],
  },
  {
    id: "input", label: "Actions, selection, and input", shortLabel: "Input", zh: "动作、选择与输入",
    names: [
      "Button", "IconButton", "Chip", "Checkbox", "RadioButton", "Switch", "SegmentedButton", "Slider",
      "RangeSlider", "SpinBox", "Tabs", "TextField", "Select", "ComboBox", "DatePicker", "TimePicker", "SelectionArea",
    ],
  },
  {
    id: "layout", label: "Layout and scrolling", shortLabel: "Layout", zh: "布局与滚动",
    names: [
      "Column", "Row", "Flow", "Stack", "SplitLayout", "DockLayout", "ScrollView", "RefreshBox",
      "TreeView", "VirtualList", "VirtualGrid", "Scope",
    ],
  },
  {
    id: "navigation", label: "Navigation", zh: "导航",
    names: [
      "TopAppBar", "Breadcrumb", "NavigationBar", "NavigationPane", "DrawerLayout", "StartDrawer", "EndDrawer",
      "NavigationStack", "IndexedPages", "Pager",
    ],
  },
  {
    id: "presentation", label: "Presentation", zh: "浮层与弹窗",
    names: ["Toast", "SnackBar", "Dialog", "BottomSheet", "Popup", "Menu", "MenuBar", "Tooltip"],
  },
  {
    id: "platform", label: "Window and platform content", shortLabel: "Platform", zh: "窗口与平台内容",
    names: ["WindowTitleBar", "PlatformView", "ExternalTexture"],
  },
];

// Scope has no visual output of its own. Platform content needs an actual window or texture producer.
export const componentGroups = groups.map(({ names, ...group }) => ({
  ...group,
  items: names.map((name) => ({
    name,
    slug: name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase(),
    preview: group.id !== "platform" && name !== "Scope",
  })),
}));

export const previewSlugs = componentGroups.flatMap(({ items }) => items.filter((item) => item.preview).map((item) => item.slug));
