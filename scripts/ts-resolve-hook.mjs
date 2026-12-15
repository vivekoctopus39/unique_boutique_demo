// Lets plain Node import the app's TypeScript data files, which use
// extensionless relative imports (`./images`) and the `@/` path alias.
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function resolve(specifier, context, nextResolve) {
  let target = specifier;
  if (specifier.startsWith("@/")) {
    target = pathToFileURL(path.join(root, specifier.slice(2))).href;
  }
  const isRelative = target.startsWith("./") || target.startsWith("../") || target.startsWith("file:");
  if (isRelative && !path.extname(target) && context.parentURL) {
    const candidate = new URL(`${target}.ts`, context.parentURL);
    if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
  }
  return nextResolve(target, context);
}
