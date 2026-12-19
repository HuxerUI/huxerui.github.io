import test from "node:test";
import assert from "node:assert/strict";
import {
  collectPublicEnums, enumReferenceErrors, headerReviewHash, normalizeDeclaration, typeBody,
} from "../scripts/api-contract.mjs";

test("member contracts inspect the declared owner rather than another class in the header", () => {
  const source = "class Handle; class Installer { public: void OnActivation(int); }; class Handle { public: bool IsOpen() const; };";
  assert.match(typeBody(source, "Installer"), /OnActivation/);
  assert.doesNotMatch(typeBody(source, "Handle"), /OnActivation/);
  assert.match(typeBody(source, "Handle"), /IsOpen/);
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
