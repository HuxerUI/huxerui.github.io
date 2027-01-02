#include <huxerui/huxerui.h>
#include <huxerui/testing/ui_test.h>

#include <chrono>
#include <fstream>
#include <functional>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

using namespace huxerui;

namespace {

constexpr auto middle = CrossAxisAlignment::Center;
constexpr Align center{HorizontalAlignment::Center, VerticalAlignment::Center};
constexpr Frame field{.width = 264.0F};

VectorAsset Icon(std::string_view name) {
  return VectorAsset::Create({24, 24}, [name](VectorBuilder& builder) {
    Path path;
    if (name == "add") {
      path.MoveTo({4, 12}).LineTo({20, 12}).MoveTo({12, 4}).LineTo({12, 20});
    } else if (name == "folder") {
      path.MoveTo({2, 5}).LineTo({10, 5}).LineTo({12, 8}).LineTo({22, 8}).LineTo({22, 19}).LineTo({2, 19}).Close();
    } else if (name == "home") {
      path.MoveTo({3, 10}).LineTo({12, 3}).LineTo({21, 10}).LineTo({21, 20}).LineTo({3, 20}).Close();
    } else if (name == "menu") {
      for (float y : {5.0F, 12.0F, 19.0F}) path.MoveTo({3, y}).LineTo({21, y});
    } else {
      path.MoveTo({4, 12}).LineTo({10, 18}).LineTo({20, 6});
    }
    builder.StrokePath(path, Color::Black(), StrokeStyle{.width = 2.0F});
  });
}

View Tile(const std::string& label, bool accent = false) {
  const auto& colors = UseTheme().colors;
  return Stack {
    Text(label, TextRole::Label).With(Foreground(accent ? colors.on_primary : colors.on_primary_container)),
  }.With(
      Frame{.width = 74.0F, .height = 36.0F}, center,
      Background(accent ? colors.primary : colors.primary_container), CornerRadius(8.0F)
  );
}

View Files() {
  return Column {
    Text("Project files", TextRole::Title),
    Divider(),
    Text("Design notes"),
    Text("Assets"),
  }.With(Spacing(9.0F), Padding(14.0F));
}

View Content(std::string_view name, std::function<void()>& present) {
  if (name == "text") {
    return Column {
      Text("Typography", TextRole::Title),
      Text("The quick brown fox"),
      Text("Figure 01", TextRole::Label),
    }.With(Spacing(6.0F));
  }
  if (name == "button") {
    return Row {
      Button("Save"), Button("Cancel").Variant(ButtonVariant::Outlined), Button("Retry").With(Enabled(false)),
    }.With(Spacing(10.0F));
  }
  if (name == "icon-button") {
    return Row {
      IconButton(Icon("add"), "Add"), IconButton(Icon("folder"), "Open"), IconButton(Icon("done"), "Done"),
    }.With(Spacing(16.0F));
  }
  if (name == "chip") {
    return Row {Chip("All", true), Chip("Recent", false), Chip("Starred", false)}.With(Spacing(8.0F));
  }
  if (name == "checkbox") {
    return Row {Checkbox("Design", true), Checkbox("Code", false)}.With(Spacing(18.0F));
  }
  if (name == "radio-button") {
    return Row {RadioButton("Local", true), RadioButton("Cloud", false)}.With(Spacing(18.0F));
  }
  if (name == "switch") {
    return Row {Switch("Sync", true), Switch("Alerts", false)}.With(Spacing(20.0F));
  }
  if (name == "slider") return Slider(0.65F).With(field);
  if (name == "range-slider") return RangeSlider(0.2F, 0.75F).With(field);
  if (name == "spin-box") return SpinBox(16.0).Label("Font size").Decimals(0).Suffix("px").With(field);
  if (name == "segmented-button") return SegmentedButton({"Day", "Week", "Month"}, 1);
  if (name == "text-field") {
    return TextField(TextEditingValue::FromText("hello@example.com")).Label("Email").With(field);
  }
  if (name == "select") {
    return Select(std::vector<std::string>{"Name", "Last modified", "Size"}, 1, [](const auto& s) {
      return Text(s).Key(s);
    }).Label("Sort by").With(field);
  }
  if (name == "combo-box") {
    return ComboBox(TextEditingValue::FromText("London"), {"London", "Lisbon", "Lyon"}).Label("City").With(field);
  }
  if (name == "date-picker") return DatePicker(std::chrono::year{2026} / 9 / 7).Label("Delivery date");
  if (name == "time-picker") return TimePicker(9h + 30min).Label("Meeting time");
  if (name == "selection-area") return SelectionArea(Text("Select this paragraph to copy it."));
  if (name == "progress-bar") {
    return Column {Text("Uploading   65%"), ProgressBar(0.65F)}.With(field, Spacing(12.0F));
  }
  if (name == "progress-circle") {
    return Row {ProgressCircle(0.25F), ProgressCircle(0.5F), ProgressCircle(0.8F)}.With(Spacing(24.0F));
  }
  if (name == "divider") return Column {Text("Account"), Divider(), Text("Privacy")}.With(field, Spacing(12.0F));
  if (name == "spacer") {
    return Row {Text("Storage"), Spacer(), Text("8 GB")}.With(field, CrossAlign(middle));
  }
  if (name == "row") return Row {Tile("A"), Tile("B"), Tile("C")}.With(Spacing(8.0F));
  if (name == "column") return Column {Tile("A"), Tile("B"), Tile("C")}.With(Spacing(6.0F));
  if (name == "stack") {
    return Stack {
      Tile("A").With(Frame{.width = 160.0F, .height = 90.0F}),
      Tile("B", true),
    }.With(Align(HorizontalAlignment::End, VerticalAlignment::End));
  }
  if (name == "flow") {
    return Flow {Chip("Design"), Chip("C++"), Chip("UI"), Chip("Desktop"), Chip("Mobile"), Chip("Web")}
        .With(Frame{.width = 230.0F}, Spacing(8.0F));
  }
  if (name == "split-layout") {
    return SplitLayout {
      Files().With(Frame{.width = 160.0F}), Text("Editor").With(Grow(), Padding(16.0F)),
    }.With(Frame{.width = 312.0F, .height = 138.0F});
  }
  if (name == "dock-layout") {
    return DockLayout({
      DockItem("files", "Files", Text("main.cpp").With(Padding(12.0F))).Closable(false),
      DockItem("notes", "Notes", Text("Design brief").With(Padding(12.0F))),
    }, DockTree::Split(Axis::Horizontal, {
      DockTree::Tabs({"files"}).With(Frame{.width = 130.0F}), DockTree::Tabs({"notes"}).With(Grow()),
    })).With(Frame{.width = 320.0F, .height = 136.0F});
  }
  if (name == "tree-view") {
    return TreeView<std::string>(
        {"src"}, [](const std::string& file) { return Text(file).Key(file); },
        [](const std::string& file) {
          return TreeItemInfo{.label = file, .expandable = file == "src", .expanded = file == "src",
                              .selected = file == "app.cpp"};
        }
    ).Children([](const std::string&) { return std::vector<std::string>{"app.cpp", "theme.cpp"}; })
        .ItemExtent(36.0F).With(Frame{.width = 240.0F, .height = 110.0F});
  }
  if (name == "scroll-view") return ScrollView(Files()).With(Frame{.width = 216.0F, .height = 110.0F});
  if (name == "refresh-box") {
    return RefreshBox(ScrollView(Files()), true).With(Frame{.width = 236.0F, .height = 150.0F});
  }
  const std::vector<std::string> labels{"A", "B", "C", "D", "E", "F", "G", "H", "I"};
  if (name == "virtual-grid") {
    return VirtualGrid(labels, [](const std::string& id) { return Scope([id] { return Tile(id); }).Key(id); })
        .Columns(GridColumns::Adaptive(74.0F)).ColumnSpacing(8.0F).RowSpacing(8.0F)
        .With(Frame{.width = 238.0F, .height = 126.0F});
  }
  if (name == "virtual-list") {
    return VirtualList(labels, [](const std::string& id) {
      return Scope([id] {
        return Row {Tile(id), Text("Document " + id)}.With(Spacing(12.0F), CrossAlign(middle), Padding(4.0F));
      }).Key(id);
    }).EstimatedItemExtent(44.0F).With(Frame{.width = 220.0F, .height = 132.0F});
  }
  if (name == "tabs") return Tabs({"Overview", "Activity", "Files"}, 1).With(Frame{.width = 310.0F});
  if (name == "breadcrumb") return Breadcrumb({"Home", "Projects", "HuxerUI"});
  if (name == "top-app-bar") {
    return TopAppBar("Workspace", IconButton(Icon("menu"), "Menu"), {IconButton(Icon("add"), "Add")});
  }
  if (name == "navigation-bar" || name == "navigation-pane") {
    std::vector<NavigationItem> items{
      NavigationItem(Icon("home"), "Home"), NavigationItem(Icon("folder"), "Files"),
      NavigationItem(Icon("done"), "Tasks"),
    };
    if (name == "navigation-bar") return NavigationBar(items, 1);
    return NavigationPane(items, 1, true).With(Frame{.width = 246.0F});
  }
  if (name == "navigation-stack") {
    return NavigationStack([] {
      return Column {
        Breadcrumb({"Projects", "Release"}),
        Text("Release notes", TextRole::Title),
        Button("Open details"),
      }.With(Padding(20.0F), Spacing(10.0F));
    });
  }
  if (name == "indexed-pages") {
    return Column {
      SegmentedButton({"Files", "Notes"}, 1),
      IndexedPages({Text("Project files"), Text("Meeting notes")}, 1),
    }.With(Spacing(14.0F), CrossAlign(middle));
  }
  if (name == "pager") {
    return Pager({Tile("First"), Tile("Second"), Tile("Third")}, 1).With(Frame{.width = 218.0F, .height = 88.0F});
  }
  if (name == "end-drawer") {
    return DrawerLayout(Files(), EndDrawer(Column {
      Text("Appearance", TextRole::Title), Switch("Show grid", true),
    }.With(Padding(24.0F), Spacing(18.0F))).Open(true));
  }
  if (name == "drawer-layout") {
    return DrawerLayout(Files(), StartDrawer(Column {
      Text("Workspace", TextRole::Title), Divider(), Text("Dashboard"), Text("Downloads"),
    }.With(Padding(18.0F), Spacing(12.0F))));
  }
  if (name == "start-drawer") {
    return DrawerLayout(
        Column {Text("Workspace", TextRole::Title), Text("Recent documents")}.With(Padding(14.0F), Spacing(8.0F)),
        StartDrawer(Files()).Open(true)
    );
  }
  if (name == "image") {
    const auto mountains = VectorAsset::Create({200, 108}, [](VectorBuilder& b) {
      b.FillPath(Path::RoundedRect({0, 0, 200, 108}, CornerRadii{10}), Color::Rgb(198, 227, 255));
      b.FillPath(Path::RoundedRect({138, 19, 32, 32}, CornerRadii{16}), Color::Rgb(255, 184, 86));
      b.FillPath(Path().MoveTo({0, 96}).LineTo({71, 22}).LineTo({159, 106}).Close(), Color::Rgb(61, 128, 216));
      b.FillPath(Path().MoveTo({36, 107}).LineTo({125, 48}).LineTo({200, 97}).LineTo({194, 108}).Close(),
                 Color::Rgb(31, 74, 151));
    });
    return Image(mountains);
  }
  if (name == "canvas") {
    return Canvas([](PaintContext& paint, Size size) {
      const Point origin{size.width / 2, size.height / 2};
      paint.DrawArc(origin, 50, -1.57F, 5.2F, Color::Rgb(52, 121, 242), StrokeStyle{.width = 10.0F});
      paint.DrawArc(origin, 34, -1.57F, 4.0F, Color::Rgb(22, 180, 152), StrokeStyle{.width = 10.0F});
      paint.DrawArc(origin, 18, -1.57F, 2.5F, Color::Rgb(243, 148, 54), StrokeStyle{.width = 10.0F});
    }).With(Frame{.width = 128.0F, .height = 128.0F});
  }
  if (name == "menu-bar") {
    return MenuBar({
      MenuItem("File", {MenuItem("Open", [] {})}), MenuItem("Edit", {MenuItem("Copy", [] {})}),
      MenuItem("View", {MenuItem("Zoom", [] {})}),
    });
  }
  if (name == "tooltip") return IconButton(Icon("add"), "Create").With(Tooltip("New document"));
  if (name == "dialog") {
    present = [dialog = UseDialog()] {
      dialog.Show("Save changes?", "Your document has unsaved changes.", "Save", "Cancel");
    };
  } else if (name == "toast") {
    present = [toast = UseToast()] { toast.Show("Link copied"); };
  } else if (name == "snack-bar") {
    present = [bar = UseSnackBar()] { bar.Show("Document archived", "Undo", [] {}); };
  } else if (name == "bottom-sheet") {
    present = [sheet = UseBottomSheet()] {
      sheet.Show([] {
        return Column {
          Text("Share document", TextRole::Title),
          Button("Copy link"),
        }.With(Spacing(12.0F), Padding(18.0F));
      });
    };
  } else if (name == "menu" || name == "popup") {
    const auto target = UseViewHandle();
    if (name == "menu") {
      present = [menu = UseMenu(), target] {
        menu.Show(target, {MenuItem("Rename", [] {}), MenuItem("Duplicate", [] {}), MenuItem("Export", [] {})});
      };
    } else {
      present = [popup = UsePopup(), target] {
        popup.Show(target, [] {
          return Column {Text("Shared with 3 people"), Text("Anyone with the link can read.")}
              .With(Padding(14.0F), Spacing(6.0F), Background(UseTheme().colors.primary_container), CornerRadius(8.0F));
        });
      };
    }
    return Column {
      Button(name == "menu" ? "Actions" : "Sharing").With(target), Spacer(),
    }.With(Padding(12.0F));
  } else {
    throw std::invalid_argument("Unknown preview: " + std::string(name));
  }
  return Stack {};
}

class PreviewResources final : public PlatformResources {
public:
  explicit PreviewResources(const char* directory) : directory_(directory) {}

  ResourceConfiguration Configuration() const override { return {}; }

  std::optional<InputStream> OpenRead(std::string_view path) override {
    auto stream = File(directory_ + "/" + std::string(path)).OpenRead();
    if (!stream.Succeeded()) return std::nullopt;
    return std::move(stream).Value();
  }

private:
  std::string directory_;
};

View Empty() { return Stack {}; }

Size Viewport(std::string_view name) {
  if (name == "date-picker" || name == "time-picker") return {340, 416};
  if (name == "dialog") return {470, 258};
  if (name == "menu" || name == "bottom-sheet") return {340, 228};
  if (name == "navigation-pane") return {340, 200};
  if (name == "start-drawer" || name == "end-drawer") return {510, 252};
  if (name == "drawer-layout") return {720, 280};
  return {340, 170};
}

void Render(testing::UiTest& clock, const ApplicationHandle& app, const std::string& name, bool dark) {
  std::function<void()> present;
  auto session = app.CreateOffscreenSession([&]() -> View {
    auto content = Scope([&] {
      return Stack {Content(name, present)}.With(center, Background(UseTheme().colors.surface));
    });
    if (dark) return HuxerDarkTheme {content};
    return HuxerTheme {content};
  }, Viewport(name));

  // Resolve anchors before opening menus, then let the real presentation animations finish on the test clock.
  session.WithFrame([](const RenderFrame&) {});
  if (present) present();
  if (name == "selection-area") {
    session.SendPointerEvent({PointerEventType::Down, 1, {108, 85}, PointerDeviceKind::Mouse, PointerButton::Primary,
                              PointerButton::Primary});
    session.SendPointerEvent({PointerEventType::Move, 1, {224, 85}, PointerDeviceKind::Mouse, PointerButton::None,
                              PointerButton::Primary});
    session.SendPointerEvent({PointerEventType::Up, 1, {224, 85}, PointerDeviceKind::Mouse, PointerButton::Primary});
  } else if (name == "tooltip") {
    session.SendPointerEvent({PointerEventType::Move, 1, {170, 85}, PointerDeviceKind::Mouse});
  }
  for (int frame = 0; frame < 12; ++frame) {
    clock.Pump(80ms);
    session.WithFrame([](const RenderFrame&) {});
  }
  const auto bitmap = session.RenderBitmap(2.0F);
  if (!bitmap.Succeeded()) throw std::runtime_error("Render failed for " + name);
  const auto pixels = bitmap->Pixels();
  const auto file = name + (dark ? "-dark" : "-light") + ".rgba";
  std::ofstream out;
  out.exceptions(std::ios::failbit | std::ios::badbit);
  out.open(file, std::ios::binary);
  out.write(reinterpret_cast<const char*>(pixels.data()), pixels.size());
  out.close();
  std::cout << file << " " << bitmap->PixelWidth() << " " << bitmap->PixelHeight() << "\n";
}

} // namespace

int main(int argc, char** argv) try {
  // UiTest supplies the windowless application and clock. OffscreenSession uses the platform renderer for text and pixels.
  std::optional<ApplicationHandle> handle;
  Application app(Empty, {.show_debug_overlay = false, .application_hooks = {
    [&](ApplicationContext&) { handle = UseApplication(); },
  }});
  if (argc < 3) throw std::invalid_argument("Expected an SDK resource directory and component slugs");
  testing::UiTest clock(app, {.resource_provider = std::make_shared<PreviewResources>(argv[1])});
  for (int i = 2; i < argc; ++i) {
    Render(clock, handle.value(), argv[i], false);
    Render(clock, handle.value(), argv[i], true);
  }
} catch (const std::exception& error) {
  std::cerr << error.what() << "\n";
  return 1;
}
