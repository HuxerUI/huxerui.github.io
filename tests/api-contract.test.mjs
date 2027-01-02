import test from "node:test";
import assert from "node:assert/strict";
import {
  collectPublicEnums, enumCoverageErrors, enumReferenceErrors, exampleStyleErrors, fieldTableErrors,
  headerReviewHash, normalizeDeclaration, typeBody,
} from "../scripts/api-contract.mjs";

test("example checks flag redundant initialization, modifiers, duration constructors and explicit State reads", () => {
  const errors = exampleStyleErrors(`
    UseState(TextEditingValue::FromText( "" ));
    Delay(std::chrono::milliseconds{300});
    Spacer().With(Grow{1.0F});
    state.Get();
  `);
  assert.equal(errors.length, 4);
  assert.match(exampleStyleErrors("Image(UseImage(images::cover))")[0], /resource ID/);
  assert.match(exampleStyleErrors("Spacer().With(Grow(1.0F))")[0], /Spacer/);
  assert.match(exampleStyleErrors("Delay(std::chrono::seconds(2))")[0], /duration/);
});

test("example checks allow meaningful values, type conversions, comments and string contents", () => {
  assert.deepEqual(exampleStyleErrors(`
    // Delay(std::chrono::milliseconds{300});
    Text("state.Get() or Spacer().With(Grow())");
    Button(StringVariant::Format(strings::open, count));
    Image(images::cover);
    auto image = UseImage(images::cover);
    UseState(TextEditingValue::FromText("Draft"));
    UseState(std::chrono::minutes{9h});
    Delay(std::chrono::milliseconds{delay});
    Delay(300ms);
    Spacer().With(Grow(2.0F));
    Spacer().With(Grow(), Padding(8.0F));
  `), []);
});

test("member contracts inspect the declared owner rather than another class in the header", () => {
  const source = "class Handle; class Installer { public: void OnActivation(int); }; class Handle { public: bool IsOpen() const; };";
  assert.match(typeBody(source, "Installer"), /OnActivation/);
  assert.doesNotMatch(typeBody(source, "Handle"), /OnActivation/);
  assert.match(typeBody(source, "Handle"), /IsOpen/);
});

test("only public constructors and methods satisfy member contracts", () => {
  const body = typeBody(`class Button {
    Button(ImageVariant, StringVariant);
  public:
    explicit Button(StringVariant label);
    // Button Variant(ButtonVariant value) &&;
  protected:
    void Update();
  };`, "Button");
  assert.match(body, /explicit Button\(StringVariant label\)/);
  assert.doesNotMatch(body, /ImageVariant|Variant\(|Update/);
});

test("style tables report both a removed field and its missing replacement", () => {
  const body = typeBody(`struct NavigationBarStyle {
    std::optional<Border> indicator_border{};
    NavigationBarLabelMode label_mode = NavigationBarLabelMode::All;
    bool operator==(const NavigationBarStyle&) const = default;
  private:
    bool show_unselected_labels;
  };`, "NavigationBarStyle");
  const header = "| `NavigationBarStyle` field | Effect |\n| --- | --- |\n";
  assert.deepEqual(fieldTableErrors(body, header + "| `indicator_border`、`label_mode` | 样式 |", "NavigationBarStyle"), []);
  const old = header + "| `indicator_border` | Border |\n| `show_unselected_labels` | Legacy |";
  assert.deepEqual(fieldTableErrors(body, old, "NavigationBarStyle"), [
    "line 4: unknown or repeated field show_unselected_labels",
    "missing field label_mode",
  ]);
});

test("only the named style table can satisfy a field contract", () => {
  const content = [
    "| Parameter | Meaning |", "| --- | --- |", "| `height` | Item |", "",
    "| `BarStyle` 字段 | 用途 |", "| --- | --- |", "| `width` | Width |", "",
    "| Other | Name |", "| --- | --- |", "| `size` | Size |",
  ].join("\n");
  assert.deepEqual(fieldTableErrors("float width; float height;", content, "BarStyle"), ["missing field height"]);
  assert.deepEqual(fieldTableErrors("float width;", content, "OtherStyle"), ["missing OtherStyle field table"]);
});

test("a variant page must name every current value outside C++ comments and strings", () => {
  const page = [
    "Use `ButtonVariant::Text` or `ButtonVariant::Removed`.",
    "```cpp fragment",
    'Button("ButtonVariant::Tonal"); // ButtonVariant::Filled',
    "```",
  ].join("\n");
  assert.deepEqual(enumCoverageErrors(page, "ButtonVariant", new Set(["Text", "Filled", "Tonal"])), [
    "missing ButtonVariant::Filled", "missing ButtonVariant::Tonal", "unknown ButtonVariant::Removed",
  ]);
});

test("header review detects additions within an existing public header", () => {
  const before = "class Handle { public: void Close(); };\n";
  const after = "class Handle { public: void Close(); void HideKeyboard(); };\n";
  assert.notEqual(headerReviewHash(before), headerReviewHash(after));
  assert.equal(headerReviewHash(before), headerReviewHash(before.replace(/\n/g, "\r\n")));
});

test("signature normalization preserves names and types while ignoring layout", () => {
  assert.equal(normalizeDeclaration("Task< Result<int> > Read( int count );"),
      normalizeDeclaration("Task<Result<int>> Read(int count);"));
  assert.notEqual(normalizeDeclaration("int Read(int count);"), normalizeDeclaration("void Read(int count);"));
});

test("public enums exclude forward declarations, internal scopes and private members", () => {
  const enums = new Map();
  collectPublicEnums(`
    namespace huxerui {
      enum class Pending;
      namespace detail { enum class Hidden { Value }; }
      class Control: public Base {
        enum class Mode { Fixed, Adaptive };
      public:
        enum class Action : std::uint8_t { Open = 1 << 0, /* Close, */ Save = 2 };
        void Run() { enum class Local { Start }; }
      };
    }
    namespace huxerui::detail { enum class Internal { Value }; }
  `, enums);
  assert.deepEqual([...enums.keys()], ["huxerui::Control::Action"]);
  assert.deepEqual([...enums.get("huxerui::Control::Action")], ["Open", "Save"]);
  assert.deepEqual(enumReferenceErrors("Control::Action::Open or Control::Action::Close", enums), [
    { line: 1, reference: "Control::Action::Close" },
  ]);
});

test("public enum references in prose and C++ fences report the original line", () => {
  const enums = new Map();
  collectPublicEnums("namespace huxerui { enum class SemanticDescendantPolicy { Preserve, Exclude }; }", enums);
  const content = [
    "Use `SemanticDescendantPolicy::Preserve` or huxerui::SemanticDescendantPolicy::Exclude.",
    "Invalid: `SemanticDescendantPolicy::Merge`.",
    "```cpp fragment",
    'Text("SemanticDescendantPolicy::Literal"); // SemanticDescendantPolicy::Comment',
    "auto policy = huxerui::SemanticDescendantPolicy::Hidden;",
    "```",
  ].join("\r\n");
  assert.deepEqual(enumReferenceErrors(content, enums), [
    { line: 2, reference: "SemanticDescendantPolicy::Merge" },
    { line: 5, reference: "huxerui::SemanticDescendantPolicy::Hidden" },
  ]);
});

test("enum members belong to their qualified owner and leave application types alone", () => {
  const enums = new Map();
  collectPublicEnums("namespace huxerui::windows { enum class PixelFormat { Rgba }; }", enums);
  collectPublicEnums("namespace huxerui { namespace linux { enum class PixelFormat { Bgra }; } }", enums);
  const content = [
    "windows::PixelFormat::Rgba and ::huxerui::linux::PixelFormat::Bgra",
    "PixelFormat::Custom, app::windows::PixelFormat::Custom, Route::Kind::Article",
    "windows::PixelFormat::Bgra",
  ].join("\n");
  assert.deepEqual(enumReferenceErrors(content, enums), [{ line: 3, reference: "windows::PixelFormat::Bgra" }]);
});
