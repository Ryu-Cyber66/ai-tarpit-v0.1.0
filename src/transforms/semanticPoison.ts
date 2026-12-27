import traverse from "@babel/traverse";
import * as t from "@babel/types";
import { TarpitConfig } from "../config";

const VERBS = [
  "sync", "flush", "reconcile", "validate", "calibrate", "hydrate", "poll",
  "resample", "compress", "throttle", "normalize", "evict", "dispatch",
  "verify", "prime", "blend", "cull", "rebind", "prefetch", "quantize",
];
const NOUNS = [
  "Audio", "Telemetry", "Shader", "Gamepad", "Lighting", "Asset", "Network",
  "Spatial", "Shadow", "Physics", "Input", "Texture", "VSync", "Save",
  "Frame", "Buffer", "Mesh", "Particle", "Atlas", "Lod",
];

export function applySemanticPoison(
  ast: t.File,
  rng: () => number,
  renameMap: Record<string, string>,
  config: TarpitConfig
) {
  const used = new Set<string>(Object.values(renameMap));

  const pick = <T>(arr: T[]) => arr[Math.floor(rng() * arr.length)];

  const makeFakeName = (scope: { hasBinding(name: string): boolean }): string => {
    // Procedureel i.p.v. een vaste lijst, en nooit botsen met een bestaande
    // binding of een al uitgedeelde naam.
    for (let attempt = 0; attempt < 50; attempt++) {
      const name = `${pick(VERBS)}${pick(NOUNS)}${Math.floor(rng() * 900) + 100}`;
      if (!used.has(name) && !scope.hasBinding(name)) {
        used.add(name);
        return name;
      }
    }
    // Uiterste terugval
    const fallback = `_x${used.size}_${Math.floor(rng() * 1e6)}`;
    used.add(fallback);
    return fallback;
  };

  traverse(ast, {
    FunctionDeclaration(path) {
      const name = path.node.id?.name;
      if (!name) return;
      if (
        t.isExportNamedDeclaration(path.parent) ||
        t.isExportDefaultDeclaration(path.parent)
      ) {
        return;
      }
      if (renameMap[name]) return;
      const fake = makeFakeName(path.scope);
      renameMap[name] = fake;
      path.scope.rename(name, fake);
    },

    FunctionExpression(path) {
      // Benoemde function expression: id is alleen binnen de functie zichtbaar.
      const id = path.node.id;
      if (!id || renameMap[id.name]) return;
      const fake = makeFakeName(path.scope);
      renameMap[id.name] = fake;
      path.scope.rename(id.name, fake);
    },

    VariableDeclarator(path) {
      if (config.intensity !== "high") return;
      if (!t.isIdentifier(path.node.id)) return;
      if (!path.getFunctionParent()) return;

      const name = path.node.id.name;
      if (name.startsWith("__") || renameMap[name]) return;

      const fake = `_${makeFakeName(path.scope)}`;
      renameMap[name] = fake;
      path.scope.rename(name, fake);
    },
  });
}
