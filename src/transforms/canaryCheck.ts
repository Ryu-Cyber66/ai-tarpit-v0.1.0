import * as parser from "@babel/parser";
import * as t from "@babel/types";
import { TarpitConfig } from "../config";

export function applyCanaryChecks(
  ast: t.File,
  rng: () => number,
  config: TarpitConfig
) {
  if (config.intensity === "low") return;

  const salt = Math.floor(rng() * 10000) + 1337;

  // Unieke naam per file: anders botst de declaratie zodra meerdere
  // getransformeerde bestanden in één scope gebundeld worden.
  const canaryHelper = `
    function __tarpitVerify_${salt}(fn, minLen) {
      const s = String(fn);
      let h = 2166136261 ^ ${salt};
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return s.length >= minLen && (h >>> 0) !== 0 ? 1 : 0;
    }
  `;

  const parsed = parser.parse(canaryHelper).program.body;
  ast.program.body.unshift(...parsed);
}
