#include <huxerui/huxerui.h>
#include <huxerui/testing/ui_test.h>

#if defined(__ANDROID__)
#include <huxerui/android/external_texture.h>
#include <huxerui/android/jni.h>
#include <huxerui/android/platform_registry.h>
#elif defined(__EMSCRIPTEN__)
#include <huxerui/web/external_texture.h>
#include <huxerui/web/navigation.h>
#include <huxerui/web/platform_registry.h>
#elif defined(_WIN32)
#include <huxerui/windows/external_texture.h>
#include <huxerui/windows/platform_registry.h>

#undef DrawText
#elif defined(__APPLE__)
#include <TargetConditionals.h>
#if TARGET_OS_IPHONE
#include <huxerui/ios/external_texture.h>
#include <huxerui/ios/platform_registry.h>
#else
#include <huxerui/macos/external_texture.h>
#include <huxerui/macos/platform_registry.h>
#endif
#elif defined(__linux__)
#include <huxerui/linux/external_texture.h>
#endif

#include <concepts>
#include <cstddef>
#include <string>
#include <string_view>
#include <type_traits>
#include <utility>
#include <vector>

namespace {

using namespace huxerui;

template <class T, class... Arguments>
concept PubliclyConstructible = requires(Arguments&&... arguments) { T(std::forward<Arguments>(arguments)...); };

static_assert(std::same_as<decltype(UseState(1)), State<int>>);
static_assert(std::same_as<decltype(std::declval<const State<int>&>().Get()), const int&>);
static_assert(std::same_as<decltype(std::declval<const State<int>&>().operator->()), const int*>);
static_assert(requires(const State<int>& state) {
  state = 2;
  state += 1;
  state.Update([](int& value) { ++value; });
});
static_assert(requires(const StateList<std::string>& values) {
  { values.Size() } -> std::same_as<std::size_t>;
  { values.Empty() } -> std::same_as<bool>;
  values.PushBack("value");
  values.Insert(0, "value");
  values.Set(0, "value");
  values.Erase(0);
  values.Move(0, 0);
  values.Clear();
});

static_assert(ViewportClass::Compact != ViewportClass::Medium);
static_assert(ViewportClass::Medium != ViewportClass::Expanded);
static_assert(std::same_as<decltype(UseViewportClass()), ViewportClass>);
static_assert(requires(View view) {
  std::move(view).OnClick([] {});
  std::move(view).On<ViewEvents::FocusChanged>([](bool) {});
  std::move(view).With(Padding(8.0F));
  std::move(view).Key("stable-key");
});

static_assert(PubliclyConstructible<Text, std::string_view, TextRole>);
static_assert(PubliclyConstructible<Button, StringResource>);
static_assert(PubliclyConstructible<Button, ImageResource, StringResource>);
static_assert(PubliclyConstructible<Button, ImageAsset, StringVariant>);
static_assert(PubliclyConstructible<Button, VectorAsset, StringVariant>);
static_assert(std::same_as<ButtonStyle, ButtonStyleFor<ButtonVariant::Filled>>);
static_assert(std::same_as<TonalButtonStyle, ButtonStyleFor<ButtonVariant::Tonal>>);
static_assert(std::same_as<OutlinedButtonStyle, ButtonStyleFor<ButtonVariant::Outlined>>);
static_assert(std::same_as<TextButtonStyle, ButtonStyleFor<ButtonVariant::Text>>);
static_assert(requires(int initial, LayoutResult& result, ViewNode& child) {
  { UseState<int>(initial) } -> std::same_as<State<int>>;
  { Button("Save").With(Enabled(true)).Variant(ButtonVariant::Tonal).OnClick([] {}) } -> std::same_as<Button>;
  { Checkbox(false).Indeterminate() } -> std::same_as<Checkbox>;
  { Offset({1.0F, 2.0F}) } -> std::same_as<Offset>;
  { result.Place(child, Point{}, Size{}) } -> std::same_as<LayoutResult&>;
});
static_assert(PubliclyConstructible<TextField, TextEditingValue>);
static_assert(PubliclyConstructible<TextField, const State<TextEditingValue>&>);
static_assert(PubliclyConstructible<Checkbox, StringVariant, const State<bool>&>);
static_assert(PubliclyConstructible<Slider, const State<float>&>);
static_assert(PubliclyConstructible<Image, ImageResource>);
static_assert(PubliclyConstructible<Image, VectorAsset>);
static_assert(PubliclyConstructible<Image, std::shared_ptr<ExternalTexture>>);
static_assert(PubliclyConstructible<Canvas, CanvasPainter>);
static_assert(PubliclyConstructible<ScrollView, View>);
static_assert(PubliclyConstructible<SelectionArea, View>);
static_assert(requires(TextField field, ValidationResult validation, TextInputConfiguration configuration) {
  { std::move(field).Label("Email") } -> std::same_as<TextField>;
  { std::move(field).LineLimits(TextFieldLineLimits::MultiLine(2, 5)) } -> std::same_as<TextField>;
  { std::move(field).Validation(std::move(validation)) } -> std::same_as<TextField>;
  { std::move(field).InputConfiguration(configuration) } -> std::same_as<TextField>;
  { std::move(field).OnChanged([](const TextEditingValue&) {}) } -> std::same_as<TextField>;
  { std::move(field).OnSubmitted([] {}) } -> std::same_as<TextField>;
});

static_assert(TextAffinity::Upstream != TextAffinity::Downstream);
static_assert(TextInputType::Text != TextInputType::Email);
static_assert(TextInputAction::Done != TextInputAction::Search);
static_assert(ValidationStatus::None != ValidationStatus::Invalid);
static_assert(std::same_as<decltype(TextEditingValue::FromText("text")), TextEditingValue>);
static_assert(std::same_as<decltype(Validate(std::string_view{}, Required(), EmailAddress())), ValidationResult>);

static_assert(PubliclyConstructible<ResourceId, std::string, std::string>);
static_assert(PubliclyConstructible<StringVariant, StringResource>);
static_assert(requires(StringResource label, int count) {
  { UseString(label) } -> std::same_as<std::string>;
  { UseString(label, count) } -> std::same_as<std::string>;
  { Button(label) } -> std::same_as<Button>;
  { Button(StringVariant::Format(label, count)) } -> std::same_as<Button>;
});
static_assert(std::same_as<decltype(UseImage(ImageResource("app", "image"))), ImageAsset>);
static_assert(std::same_as<decltype(UseRawResource(RawResource("app", "raw"))), RawAsset>);
static_assert(requires(const RawAsset& asset) {
  { asset.ReadBytes() } -> std::same_as<Bytes>;
  { asset.OpenRead() } -> std::same_as<InputStream>;
  { asset.OpenReadAsync() } -> std::same_as<Task<AsyncInputStream>>;
  { asset.ReadString() } -> std::same_as<std::string>;
});

static_assert(Easing::Linear != Easing::EaseInOut);
static_assert(RepeatMode::Restart != RepeatMode::Reverse);
static_assert(std::same_as<decltype(AnimationSpec(TweenSpec{})), AnimationSpec>);
static_assert(requires(MotionController& controller, const FrameInfo& frame) {
  controller.Set(0.0F);
  controller.AnimateTo(1.0F, TweenSpec{});
  { controller.Advance(frame) } -> std::same_as<MotionAdvanceResult>;
});
static_assert(requires(View view, Indication indication) {
  std::move(view).With(std::move(indication));
});
static_assert(std::same_as<decltype(FocusRing {.color = Color::Black()}), FocusRing>);

struct ContractRoute {
  int id = 0;
  bool operator==(const ContractRoute&) const = default;
};

static_assert(requires(NavigationPath<ContractRoute> path, ContractRoute route) {
  { path.Empty() } -> std::same_as<bool>;
  { path.Size() } -> std::same_as<std::size_t>;
  { path.Routes() } -> std::same_as<std::span<const ContractRoute>>;
  NavigationPath<ContractRoute>({route});
});
static_assert(requires(RouteNavigationController<ContractRoute> controller, ContractRoute route,
                       NavigationPath<ContractRoute> path) {
  controller.Push(route);
  controller.Pop();
  controller.Replace(route);
  controller.SetPath(path);
  { controller.CanPop() } -> std::same_as<bool>;
  { controller.Depth() } -> std::same_as<std::size_t>;
});

static_assert(requires(ApplicationHandle application) {
  { application.Clipboard() } -> std::same_as<std::shared_ptr<Clipboard>>;
  { application.Directories() } -> std::same_as<const AppDirectories&>;
  { application.CurrentDirectory() } -> std::same_as<File>;
  { application.LocalNotifications() } -> std::same_as<LocalNotificationHandle>;
});
static_assert(std::variant_size_v<ApplicationActivation> == 4);
static_assert(std::same_as<decltype(std::declval<HttpClient>().SendAsync(HttpRequest{})),
                           Task<HttpResult<HttpResponse>>>);
static_assert(!std::copy_constructible<HttpResponse> && std::move_constructible<HttpResponse>);
static_assert(requires(HttpResponse& response, HttpRequest& request, HttpResult<HttpResponse>& result,
                       std::function<Task<IoResult<AsyncInputStream>>()> open_stream) {
  { response.Url() } -> std::same_as<const std::string&>;
  { response.StatusCode() } -> std::same_as<int>;
  { response.Headers() } -> std::same_as<std::span<const HttpHeader>>;
  { response.Body() } -> std::same_as<AsyncInputStream&>;
  { response.ReadBytesAsync() } -> std::same_as<Task<IoResult<Bytes>>>;
  { response.ReadStringAsync() } -> std::same_as<Task<IoResult<std::string>>>;
  { result.operator->() } -> std::same_as<HttpResponse*>;
  request.custom_method = "PROPFIND";
  request.body = HttpBody::FromStream(std::move(open_stream));
  request.redirect_policy = HttpRedirectPolicy::FollowSameOriginOnly;
  request.proxy = HttpProxy{.mode = HttpProxyMode::Direct};
});
static_assert(requires(AsyncInputStream& input, AsyncOutputStream& output, File file) {
  { input.ReadAsync(4096) } -> std::same_as<Task<IoResult<Bytes>>>;
  { input.CopyToAsync(output, 4096) } -> std::same_as<Task<IoResult<std::uint64_t>>>;
  { output.CloseAsync() } -> std::same_as<Task<IoResult<void>>>;
  { file.OpenWriteAsync(FileWriteMode::Append) } -> std::same_as<Task<IoResult<AsyncOutputStream>>>;
});
static_assert(!std::copy_constructible<InputStream> && std::move_constructible<InputStream>);
static_assert(!std::copy_constructible<AsyncInputStream> && std::move_constructible<AsyncInputStream>);
static_assert(PubliclyConstructible<BufferReference, std::span<const std::byte>, std::shared_ptr<const void>>);
static_assert(requires(const BufferReference& buffer) {
  { buffer.AsBytes() } -> std::same_as<std::span<const std::byte>>;
  { buffer.Slice(0, 0) } -> std::same_as<BufferReference>;
});
static_assert(requires(LocalNotificationHandle handle, LocalNotification notification) {
  { handle.Capabilities() } -> std::same_as<LocalNotificationCapabilities>;
  { handle.ShowAsync(notification) } -> std::same_as<Task<LocalNotificationOperationStatus>>;
  { handle.CancelAsync("notice") } -> std::same_as<Task<LocalNotificationOperationStatus>>;
});
static_assert(requires(Transition spec, TransitionContext context) {
  { spec.Evaluate(context) } -> std::same_as<TransitionFrame>;
  { spec.Reversed() } -> std::same_as<Transition>;
});
static_assert(std::same_as<decltype(PageTransition{}.replace), Transition>);
static_assert(ViewModifier<ViewMotion>);
static_assert(requires(PresentationEffect effect) {
  { std::move(effect).Opacity(0.0F).Offset({0.0F, 8.0F}).Scale(0.94F) } -> std::same_as<PresentationEffect>;
});
static_assert(std::same_as<decltype(ScrimMotion{}.enter), AnimationSpec>);
static_assert(PubliclyConstructible<SharedElement, int>);
static_assert(PubliclyConstructible<SharedBounds, std::string>);
static_assert(std::same_as<decltype(UseSharedTransition()), SharedTransitionHandle>);
static_assert(!std::copy_constructible<testing::UiTest>);
static_assert(requires(testing::UiTest& ui) {
  { ui.Find(testing::UiSelector::Text("Save")) } -> std::same_as<testing::UiNodeQuery>;
  { ui.FindSemantics(testing::UiSemanticSelector::Label("Save")) } -> std::same_as<testing::UiSemanticQuery>;
  { ui.CaptureSnapshot() } -> std::same_as<testing::UiSnapshot>;
});
static_assert(requires(Slider slider, Pager pager) {
  std::move(slider).OnStarted([](float) {}).OnCommitted([](float) {}).OnCanceled([] {});
  std::move(pager).OnSettled([](std::size_t) {});
});
static_assert(HttpMethod::Get != HttpMethod::Post);
static_assert(HttpErrorCode::Transport != HttpErrorCode::Timeout);
static_assert(std::same_as<decltype(std::declval<HttpClient>().SendAsync(HttpRequest{})), Task<HttpResult<HttpResponse>>>);
static_assert(IoErrorCode::NotFound != IoErrorCode::Io);
static_assert(std::same_as<decltype(std::declval<File>().ReadBytesAsync()), Task<IoResult<std::vector<std::byte>>>>);
static_assert(std::same_as<decltype(Delay(std::chrono::duration<double>{0.0})), Task<void>>);
static_assert(requires(TaskScope scope, Task<void> task, TaskHandle handle) {
  scope.Launch(std::move(task));
  handle.Cancel();
});

static_assert(MainAxisAlignment::Start != MainAxisAlignment::SpaceBetween);
static_assert(CrossAxisAlignment::Start != CrossAxisAlignment::Stretch);
static_assert(ImageFit::Contain != ImageFit::Cover);
static_assert(requires(PaintContext& context, Rect bounds, Color color, Path path) {
  context.DrawRect(bounds, color);
  context.FillPath(path, color);
  context.PushClip(bounds);
  context.PopClip();
});

static_assert(SemanticRole::Button != SemanticRole::TextField);
static_assert(SemanticActionKind::Activate != SemanticActionKind::SetText);
static_assert(std::same_as<decltype(Semantics{.role = SemanticRole::Button, .label = "Control"}), Semantics>);

static_assert(PubliclyConstructible<Application, RootFactory, AppOptions>);
static_assert(ApplicationLifecycleState::Active != ApplicationLifecycleState::Background);
static_assert(std::same_as<decltype(UseApplication()), ApplicationHandle>);
static_assert(std::same_as<decltype(UseWindow()), WindowHandle>);
static_assert(WindowContentMode::SafeArea != WindowContentMode::EdgeToEdge);
static_assert(WindowChromeMode::System != WindowChromeMode::Custom);

static_assert(PubliclyConstructible<PlatformPayload, std::nullptr_t>);
static_assert(PubliclyConstructible<PlatformView, std::string, PlatformPayload>);
static_assert(std::copy_constructible<PlatformChannel>);
static_assert(!std::copy_constructible<ExternalTexture>);
static_assert(requires(PlatformChannel& instance, PlatformRequestId request) {
  { instance.Cancel(request) } -> std::same_as<bool>;
  instance.Close();
});

static_assert(requires(ApplicationHandle app, WindowHandle window, ViewFactory factory) {
  { app.SupportsMultipleWindows() } -> std::same_as<bool>;
  { app.OpenWindow(factory) } -> std::same_as<WindowHandle>;
  { app.StartupActivation() } -> std::same_as<const std::optional<ApplicationActivation>&>;
  { window.IsOpen() } -> std::same_as<bool>;
  { window.LifecycleState() } -> std::same_as<WindowLifecycleState>;
  window.ShowKeyboard();
  window.HideKeyboard();
});
static_assert(std::same_as<decltype(AppOptions{}.application_hooks), std::vector<ApplicationHook>>);
static_assert(std::same_as<decltype(AppOptions{}.window_hooks), std::vector<WindowHook>>);
static_assert(requires(ApplicationContext& context) {
  context.OnActivation([](ApplicationActivation) {});
  context.OnLifecycleChanged([](ApplicationLifecycleState) {});
});
template <class T>
concept HasActivationObserver = requires(T handle) { handle.OnActivation([](ApplicationActivation) {}); };
static_assert(!HasActivationObserver<ApplicationHandle>);
static_assert(requires(Resources& resources, StringVariant text) {
  { resources.GetString(text) } -> std::same_as<std::string>;
  { resources.Configuration() } -> std::same_as<ResourceConfiguration>;
});
static_assert(requires(FontFamily family, Font font, std::vector<Bytes> faces) {
  { FontFamily::FromBytes(faces) } -> std::same_as<FontFamily>;
  { Font::FromFamily(family) } -> std::same_as<Font>;
  { font.WithFamily(family) } -> std::same_as<Font>;
});
static_assert(FontFamilyKind::Custom != FontFamilyKind::Named);
static_assert(SoftwareKeyboardPolicy::Manual != SoftwareKeyboardPolicy::Automatic);
static_assert(std::same_as<decltype(UseSystemThemeBrightness()), ThemeBrightness>);
static_assert(std::same_as<decltype(UseApplicationTaskScope()), TaskScope>);
static_assert(PubliclyConstructible<SplitLayout, std::vector<View>>);
static_assert(PubliclyConstructible<DockLayout, std::vector<DockItem>, DockTree>);
static_assert(requires(DockTree tree) {
  { tree.Select("editor") } -> std::same_as<DockTree>;
  { tree.Dock("output", "editor", DockPlacement::Bottom) } -> std::same_as<DockTree>;
});
static_assert(requires(testing::UiTest& ui, testing::UiNodeQuery query, testing::UiSnapshot snapshot) {
  ui.PumpAndSettle();
  ui.UpdateWindowLifecycleState(WindowLifecycleState::Inactive);
  { query.ScrollBy({0.0F, 20.0F}) } -> std::same_as<Point>;
  { query.ScrollUntil(testing::UiSelector::Key("row")) } -> std::same_as<testing::UiNodeQuery>;
  { snapshot.Diff(snapshot) } -> std::same_as<std::string>;
});

static_assert(requires(const Clipboard& clipboard, TransferItem item, TransferFormats formats) {
  { clipboard.WriteItemAsync(item) } -> std::same_as<Task<bool>>;
  { clipboard.ReadTextAsync() } -> std::same_as<Task<IoResult<std::string>>>;
  { clipboard.ReadItemAsync() } -> std::same_as<Task<IoResult<TransferItem>>>;
  { clipboard.ReadItemAsync(formats) } -> std::same_as<Task<IoResult<TransferItem>>>;
  { item.ToAttributedText() } -> std::same_as<IoResult<AttributedText>>;
  { clipboard.ReadImageAsync() } -> std::same_as<Task<IoResult<ImageAsset>>>;
  { clipboard.ReadFilesAsync() } -> std::same_as<Task<IoResult<std::vector<FileReference>>>>;
});

static_assert(requires(const FileReference& reference, RandomAccessStream& stream, std::span<std::byte> buffer) {
  { reference.OpenRead() } -> std::same_as<IoResult<InputStream>>;
  { reference.OpenRandomAccess() } -> std::same_as<IoResult<RandomAccessStream>>;
  { stream.ReadAt(0, buffer) } -> std::same_as<IoResult<std::size_t>>;
  { stream.Size() } -> std::same_as<IoResult<std::optional<std::uint64_t>>>;
});

static_assert(requires(TextMeasurer& measurer, PaintContext& paint, const AttributedText& text,
                       const TextLayout& layout) {
  { measurer.CreateTextLayout(text, TextStyle::Default(), 240.0F) } -> std::same_as<TextLayout>;
  { layout.HitTest(Point{}) } -> std::same_as<TextPosition>;
  { layout.InlineObjectRect(0) } -> std::same_as<std::optional<Rect>>;
  paint.DrawText(Point{}, layout);
});

static_assert(requires(ScrollView view, ScrollController controller) {
  { std::move(view).ScrollBothAxes().Controller(Axis::Horizontal, controller) } -> std::same_as<ScrollView>;
});

struct ContractConfigurableModifier {
  void Configure(ModifierContext& context) const {
    const auto& theme = context.GetEnvironment<ThemeSpec>();
    context.Apply(Foreground(theme.colors.on_surface));
  }
};
static_assert(ViewModifier<ContractConfigurableModifier>);
static_assert(std::same_as<decltype(NodeExtension::FrameResult{}.presentation_transform), Transform2D>);
static_assert(std::same_as<decltype(IndicationLayer{}.foreground), std::optional<Color>>);
static_assert(ViewModifier<InheritForeground>);
static_assert(ViewModifier<Backdrop>);
static_assert(ViewModifier<AvoidKeyboard>);
static_assert(std::same_as<decltype(RefreshBoxStyle{}.move_content_on_pull), bool>);

static_assert(requires(PaintContext& paint, Rect rect, BackdropShader shader,
                       std::span<const BackdropShader::Source> sources, std::span<const float> params) {
  { BackdropShader::FromSources(sources, 1) } -> std::same_as<BackdropShader>;
  { BackdropFilter::GaussianBlur(8.0F) } -> std::same_as<BackdropFilter>;
  { BackdropFilter::FromShader(shader, params, BackdropFilter::Sampling{}) } -> std::same_as<BackdropFilter>;
  paint.DrawBackdrop(rect, BackdropFilter::GaussianBlur(4.0F));
});

static_assert(requires(ApplicationHandle app, WindowHandle window, ViewHandle view, ViewFactory factory,
                       Drawing& drawing, OffscreenSession& session, Rect rect) {
  { app.CreateOffscreenSession(factory, Size{320.0F, 240.0F}) } -> std::same_as<OffscreenSession>;
  session.Resize(Size{640.0F, 480.0F});
  { session.RenderBitmap(2.0F) } -> std::same_as<Result<Bitmap, SnapshotError>>;
  { window.SnapshotAsync() } -> std::same_as<Task<Result<Bitmap, SnapshotError>>>;
  { window.SnapshotAsync(rect) } -> std::same_as<Task<Result<Bitmap, SnapshotError>>>;
  { window.SnapshotAsync(view) } -> std::same_as<Task<Result<Bitmap, SnapshotError>>>;
  { window.RenderViewBitmap(view, 2.0F) } -> std::same_as<Result<Bitmap, SnapshotError>>;
  { window.KeyboardBounds() } -> std::same_as<std::optional<Rect>>;
  { drawing.RenderBitmap(Size{120.0F, 80.0F}, 1.0F) } -> std::same_as<Result<Bitmap, SnapshotError>>;
  { TextMeasurer::Create() } -> std::same_as<std::unique_ptr<TextMeasurer>>;
});

static_assert(requires(const CanvasPainter& painter, Size size) {
  { Bitmap::Render(size, painter) } -> std::same_as<Result<Bitmap, SnapshotError>>;
  { Bitmap::Render(size, 2.0F, painter) } -> std::same_as<Result<Bitmap, SnapshotError>>;
});

static_assert(TransformInputEvent{}.device_kind == PointerDeviceKind::Trackpad);
static_assert(requires(UiWindow& window, OffscreenSession& session, testing::UiTest& ui, TransformInputEvent event) {
  { window.HandleTransformInput(event) } -> std::same_as<bool>;
  { session.SendTransformInput(event) } -> std::same_as<bool>;
  { ui.SendTransform(event) } -> std::same_as<bool>;
  event.phase = TransformInputPhase::Cancel;
});

static_assert(KeyboardAvoidance::Resize != KeyboardAvoidance::Overlay);
static_assert(std::same_as<decltype(WindowOptions{}.keyboard_avoidance), KeyboardAvoidance>);
static_assert(std::same_as<decltype(WindowMetrics{}.keyboard_bounds), std::optional<Rect>>);

static_assert(requires(WorkerExecutor executor, WorkerExecutor::Submitter submitter, int (*worker_fn)()) {
  { WorkerExecutor::Default() } -> std::same_as<WorkerExecutor>;
  { WorkerExecutor::ThreadPool(2) } -> std::same_as<WorkerExecutor>;
  { WorkerExecutor::FromSubmitter(std::move(submitter)) } -> std::same_as<WorkerExecutor>;
  { executor.Run(worker_fn) } -> std::same_as<Task<int>>;
  WorkerSequence(executor);
});

static_assert(MenuRole::Application != MenuRole::Window);
static_assert(MenuRole::Window != MenuRole::Help);
static_assert(requires(std::vector<MenuItem> menus, std::function<void()> action) {
  { MenuBar(std::move(menus)) } -> std::same_as<View>;
  { MenuItem(TextEditingAction::Copy) } -> std::same_as<MenuItem>;
  { MenuItem("Help", std::vector<MenuEntry>{}).Role(MenuRole::Help) } -> std::same_as<MenuItem>;
  { MenuItem("Save", std::move(action)).Shortcut(Key::S, KeyModifiers::Primary()) } -> std::same_as<MenuItem>;
});

static_assert(KeyCombination{}.key == Key::Unknown);
static_assert(GlobalShortcutStatus::Bound != GlobalShortcutStatus::Conflict);
static_assert(GlobalShortcutStatus::Denied != GlobalShortcutStatus::Unavailable);
static_assert(requires(ApplicationHandle app, GlobalShortcutHandle shortcuts, std::vector<GlobalShortcut> entries,
                       std::function<void(const GlobalShortcutActivation&)> on_activated) {
  { app.GlobalShortcuts() } -> std::same_as<GlobalShortcutHandle>;
  { shortcuts.Capabilities() } -> std::same_as<GlobalShortcutCapabilities>;
  { shortcuts.Bindings() } -> std::same_as<std::vector<GlobalShortcutBinding>>;
  { shortcuts.SetShortcutsAsync(std::move(entries)) } -> std::same_as<Task<std::vector<GlobalShortcutBinding>>>;
  { shortcuts.ClearAsync() } -> std::same_as<Task<void>>;
  shortcuts.OnActivated(std::move(on_activated));
});

static_assert(std::same_as<decltype(AppOptions{}.single_instance), bool>);
static_assert(ViewModifier<PreventFocusChange>);
static_assert(std::same_as<decltype(PopupStyle::Default()), PopupStyle>);
static_assert(std::same_as<decltype(SpinBoxStyle::Default()), SpinBoxStyle>);
static_assert(std::same_as<decltype(BreadcrumbStyle::Default()), BreadcrumbStyle>);
static_assert(SpinBoxButtonPlacement::Compact != SpinBoxButtonPlacement::Split);
static_assert(PubliclyConstructible<StartDrawer>);
static_assert(PubliclyConstructible<EndDrawer>);
static_assert(requires(ApplicationHandle app, WindowHandle window, Uri uri, File file, FileReference file_ref,
                       Size size, Point point) {
  { app.Displays() } -> std::same_as<std::vector<DisplayInfo>>;
  { app.ExternalOpenSupport() } -> std::same_as<ExternalOpenCapabilities>;
  { app.OpenUriAsync(uri) } -> std::same_as<Task<bool>>;
  { app.OpenFileAsync(file) } -> std::same_as<Task<bool>>;
  { app.OpenFileAsync(file_ref) } -> std::same_as<Task<bool>>;
  { app.RevealInFileManagerAsync(file) } -> std::same_as<Task<bool>>;
  { app.RevealInFileManagerAsync(file_ref) } -> std::same_as<Task<bool>>;
  { window.Title() } -> std::same_as<std::string>;
  { window.IsMaximized() } -> std::same_as<bool>;
  { window.IsMinimized() } -> std::same_as<bool>;
  { window.ClientSize() } -> std::same_as<Size>;
  { window.Position() } -> std::same_as<std::optional<Point>>;
  { window.CurrentDisplay() } -> std::same_as<std::optional<DisplayInfo>>;
  { window.SetTitle("Title") } -> std::same_as<bool>;
  { window.SetClientSize(size) } -> std::same_as<bool>;
  { window.SetMinimumSize(size) } -> std::same_as<bool>;
  { window.SetMaximumSize(size) } -> std::same_as<bool>;
  { window.SetResizable(true) } -> std::same_as<bool>;
  { window.SetPosition(point) } -> std::same_as<bool>;
  { window.Center() } -> std::same_as<bool>;
});
static_assert(requires(std::vector<BreadcrumbItem> items, std::function<void(std::size_t)> on_selected,
                       std::function<void(float, float)> on_range, std::function<void(double)> on_spin) {
  { Breadcrumb(std::move(items)).MaxVisibleItems(3).Separator("/").OnSelected(std::move(on_selected)) }
      -> std::same_as<Breadcrumb>;
  { RangeSlider(0.2F, 0.8F).Range(0.0F, 1.0F).Step(0.1F).MinSeparation(0.1F).OnChanged(std::move(on_range)) }
      -> std::same_as<RangeSlider>;
  { SpinBox(16.0).Range(0.0, 100.0).Step(1.0).Decimals(1).ButtonPlacement(SpinBoxButtonPlacement::Split)
        .OnChanged(std::move(on_spin)) } -> std::same_as<SpinBox>;
});

static_assert(ViewModifier<SurfaceStyle>);
static_assert(PubliclyConstructible<HuxerTheme, View>);
static_assert(PubliclyConstructible<HuxerDarkTheme, View>);
static_assert(std::same_as<decltype(HuxerThemeDefinition(HuxerLightThemeSpec(), HuxerThemeOptions{.glass = false})),
                           ThemeDefinition>);
static_assert(TextFieldLabelPlacement::Above != TextFieldLabelPlacement::Floating);
static_assert(TabIndicatorStyle::Underline != TabIndicatorStyle::Pill);
static_assert(ScrollInputKind::Wheel != ScrollInputKind::Gesture);
static_assert(OverscrollMode::Disabled != OverscrollMode::Bounce);
static_assert(std::same_as<decltype(ScrollDecay::Spline()), ScrollDecay>);
static_assert(NodeExtension::PaintScope::None != NodeExtension::PaintScope::Subtree);
static_assert(requires(const File& file, const FileReference& reference, const FilePicker& picker,
                       const ExternalTexture& texture, std::function<void()> on_frame) {
  { file.MapReadOnly() } -> std::same_as<IoResult<BufferReference>>;
  { reference.MapReadOnly() } -> std::same_as<IoResult<BufferReference>>;
  { picker.SaveFileAsync(file) } -> std::same_as<Task<SaveFileResult>>;
  { texture.SubscribeFrameAvailable(std::move(on_frame)) } -> std::same_as<ExternalTexture::FrameSubscription>;
});
static_assert(requires(TransferItem item, std::vector<File> files, std::vector<FilePromise> promises) {
  { DragSource::FromContent(std::move(item)) } -> std::same_as<DragSource>;
  { DragSource::FromFiles(std::move(files)) } -> std::same_as<DragSource>;
  { DragSource::FromFiles(std::move(promises)) } -> std::same_as<DragSource>;
  { ContentDropTarget::Accepts(ContentDropOptions{}) } -> std::same_as<ContentDropTarget>;
});
static_assert(requires(SplitLayout split, DockLayout dock) {
  { std::move(split).ShowSeparators(false) } -> std::same_as<SplitLayout>;
  { std::move(dock).ShowSeparators(false) } -> std::same_as<DockLayout>;
});
static_assert(std::same_as<decltype(MenuStyle{}.maximum_height), std::optional<float>>);
static_assert(std::same_as<decltype(MenuOptions{}.max_height), std::optional<float>>);

} // namespace
