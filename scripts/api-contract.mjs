import { createHash } from "node:crypto";
import { declarationContracts, enumContracts, memberContracts } from "./api-coverage.mjs";

export function normalizeDeclaration(value) {
  return value.replace(/\s+/g, " ").replace(/\s*([<>{}(),;*&=])\s*/g, "$1").trim();
}

export function headerReviewHash(source) {
  return createHash("sha256").update(source.replace(/\r\n/g, "\n")).digest("hex");
}

export const cppFence = /^```(?:cpp|c\+\+)((?:[ \t][^\r\n]*)?)\r?\n([\s\S]*?)^```[ \t]*\r?$/gm;

const cppCommentsAndLiterals = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g;

// Retain line breaks so diagnostics still point to the original MDX source.
function cppCode(source) {
  return source.replace(cppCommentsAndLiterals, (match) => match.replace(/[^\n]/g, " "));
}

export function exampleStyleErrors(source) {
  const code = source.replace(cppCommentsAndLiterals, (match) => match === '""' ? match : " ");
  const errors = [];
  if (/\.\s*Get\s*\(/.test(code)) {
    errors.push("prefer a direct State read or operator-> over State::Get()");
  }
  if (/\bImage\s*\(\s*Use(?:Vector)?Image\s*\(/.test(code)) {
    errors.push("pass the resource ID directly to Image");
  }
  if (/\bTextEditingValue\s*::\s*FromText\s*\(\s*""\s*\)/.test(code)) {
    errors.push("use TextEditingValue{} for an empty editor");
  }
  if (/\bSpacer\s*\(\s*\)\s*\.\s*With\s*\(\s*Grow\s*[({]\s*(?:1(?:\.0*)?[fF]?)?\s*[)}]\s*\)/.test(code)) {
    errors.push("Spacer() already grows with weight 1");
  }
  if (/\bstd::chrono::(?:nanoseconds|microseconds|milliseconds|seconds|minutes|hours)\s*[({]\s*\d+\s*[)}]/.test(code)) {
    errors.push("use a duration literal such as 300ms or 2s");
  }
  return errors;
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
  const clean = cppCode(source);
  const match = new RegExp("\\b(class|struct)\\s+" + name + "\\b[^;{]*\\{").exec(clean);
  if (!match) return "";
  const start = match.index + match[0].length;
  let visible = match[1] === "struct";
  let body = "";
  let depth = 1;
  for (const part of clean.slice(start).split(/(\b(?:public|private|protected)\s*:|[{}])/)) {
    if (part === "}" && --depth === 0) return body;
    if (depth === 1 && /^(public|private|protected)\s*:$/.test(part)) {
      visible = part.startsWith("public");
    } else if (visible) {
      body += part;
    }
    if (part === "{") ++depth;
  }
  return "";
}

// These tables list a single style's data members in the first column, in either locale.
export function fieldTableErrors(body, content, type) {
  const fields = new Set([...body.matchAll(/(?:^|;)\s*[\w:<>]+\s+([a-z]\w*)\s*(?=[{;]|=(?!=))/g)].map(match => match[1]));
  const errors = [];
  const lines = content.split("\n");
  const start = lines.findIndex(line => line.match(/^\|\s*`(\w+)`/)?.[1] === type);
  if (start < 0) return [`missing ${type} field table`];
  for (let index = start + 1; index < lines.length; ++index) {
    const cell = lines[index].match(/^\|\s*([^|]+)\|/)?.[1];
    if (!cell) break;
    for (const [, name] of cell.matchAll(/`([a-z]\w*)`/g)) {
      if (!fields.delete(name)) errors.push(`line ${index + 1}: unknown or repeated field ${name}`);
    }
  }
  for (const name of fields) errors.push(`missing field ${name}`);
  return errors;
}

export function enumCoverageErrors(content, type, values) {
  const text = content.replace(cppFence, cppCode);
  const references = new RegExp("\\b" + type + "\\s*::\\s*(\\w+)", "g");
  const documented = new Set([...text.matchAll(references)].map(match => match[1]));
  const errors = [];
  for (const value of values) {
    if (!documented.has(value)) errors.push(`missing ${type}::${value}`);
  }
  for (const value of documented) {
    if (!values.has(value)) errors.push(`unknown ${type}::${value}`);
  }
  return errors;
}

export async function contractErrors(readHeader, readPage) {
  const errors = [];
  for (const { header, type, declarations = [], fieldTable } of [...declarationContracts, ...memberContracts]) {
    const source = await readHeader(header);
    const body = type ? typeBody(source, type) : cppCode(source);
    const owner = type ? `${header}::${type}` : header;
    if (!body) {
      errors.push(`Missing declaration: ${owner}`);
      continue;
    }
    const normalized = normalizeDeclaration(body);
    for (const declaration of declarations) {
      if (!normalized.includes(normalizeDeclaration(declaration))) errors.push(`${owner}: ${declaration}`);
    }
    if (fieldTable) {
      for (const path of [fieldTable, "zh-cn/" + fieldTable]) {
        for (const issue of fieldTableErrors(body, await readPage(path), type)) {
          errors.push(`${path} (${type}): ${issue}`);
        }
      }
    }
  }

  for (const { header, type, page } of enumContracts) {
    const enums = new Map();
    collectPublicEnums(await readHeader(header), enums);
    const values = enums.get("huxerui::" + type);
    if (!values) {
      errors.push(`${header}: missing public enum ${type}`);
      continue;
    }
    for (const path of [page, "zh-cn/" + page]) {
      for (const issue of enumCoverageErrors(await readPage(path), type, values)) {
        errors.push(`${path}: ${issue}`);
      }
    }
  }
  return errors;
}
