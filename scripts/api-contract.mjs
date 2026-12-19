import { createHash } from "node:crypto";

export function normalizeDeclaration(value) {
  return value.replace(/\s+/g, " ").replace(/\s*([<>{}(),;*&=])\s*/g, "$1").trim();
}

export function headerReviewHash(source) {
  return createHash("sha256").update(source.replace(/\r\n/g, "\n")).digest("hex");
}

export const cppFence = /^```(?:cpp|c\+\+)(?:[ \t][^\n]*)?\r?\n([\s\S]*?)^```[ \t]*\r?$/gm;

// Retain line breaks so diagnostics still point to the original MDX source.
function cppCode(source) {
  return source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g,
    (match) => match.replace(/[^\n]/g, " "));
}

// Track public owners so identically named enums in different types or backends stay separate.
export function collectPublicEnums(source, enums) {
  const scopes = [{ name: "", visible: true }];
  const declaration = /\benum\s+(?:class|struct)\s+(\w+)[^;{}]*\{([^{}]*)\}/;
  const ownerBlock = /\b(namespace|class|struct)\s+(\w+(?:::\w+)*)(?:\s+final)?(?:\s*:[^;{}]+)?\s*\{/;
  const boundary = /\b(public|private|protected)\s*:|[{}]/;
  const tokens = new RegExp([declaration.source, ownerBlock.source, boundary.source].join("|"), "g");
  for (const [token, type, body, kind, owner, access] of cppCode(source).matchAll(tokens)) {
    const scope = scopes.at(-1);
    if (type) {
      if (!scope?.visible || !scope.name.startsWith("huxerui::")) continue;
      const values = [...body.matchAll(/(?:^|,)\s*([A-Za-z_]\w*)/g)].map((match) => match[1]);
      enums.set(scope.name + type, new Set(values));
    } else if (access) {
      if (scope) scope.visible = access === "public";
    } else if (token === "}") {
      scopes.pop();
    } else if (owner && scope?.visible && !owner.split("::").includes("detail")) {
      scopes.push({ name: scope.name + owner + "::", visible: kind !== "class" });
    } else {
      scopes.push(null);
    }
  }
}

export function enumReferenceErrors(content, enums) {
  const errors = [];
  const text = content.replace(cppFence, cppCode);
  for (const [index, line] of text.split("\n").entries()) {
    for (const [reference] of line.matchAll(/\b[A-Za-z_]\w*(?:[ \t]*::[ \t]*[A-Za-z_]\w*)+/g)) {
      const parts = reference.split(/\s*::\s*/);
      const value = parts.pop();
      if (parts[0] !== "huxerui") parts.unshift("huxerui");
      const values = enums.get(parts.join("::"));
      if (values && !values.has(value)) errors.push({ line: index + 1, reference });
    }
  }
  return errors;
}

export function typeBody(source, name) {
  if (!/^[A-Za-z_]\w*$/.test(name)) throw new Error("Invalid contract type name: " + name);
  const clean = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  const match = new RegExp("\\b(?:class|struct)\\s+" + name + "\\b[^;{]*\\{").exec(clean);
  if (!match) return "";
  const start = match.index + match[0].length;
  let depth = 1;
  for (let index = start; index < clean.length; ++index) {
    if (clean[index] === "{") ++depth;
    if (clean[index] === "}" && --depth === 0) return clean.slice(start, index);
  }
  return "";
}
