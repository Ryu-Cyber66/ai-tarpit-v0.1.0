import * as parser from "@babel/parser";
import generate from "@babel/generator";
import { TarpitConfig, createRng } from "./config";
import { applySemanticPoison } from "./transforms/semanticPoison";
import { applyOpaquePredicates } from "./transforms/opaquePredicates";
import { applyFlowFlattening } from "./transforms/flowFlattener";
import { applyCanaryChecks } from "./transforms/canaryCheck";

export interface TransformResult {
  code: string;
  map: unknown | null;
  renameMap: Record<string, string>;
  originalSize: number;
  outputSize: number;
  bloatPercent: number;
}

export function transformSource(
  sourceCode: string,
  config: TarpitConfig,
  fileName = "source"
): TransformResult {
  const rng = createRng(config.seed);
  const renameMap: Record<string, string> = {};

  const ast = parser.parse(sourceCode, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  });

  applySemanticPoison(ast, rng, renameMap, config);
  applyOpaquePredicates(ast, rng, config);
  applyFlowFlattening(ast, rng, config);
  applyCanaryChecks(ast, rng, config);

  const generated = generate(
    ast,
    {
      compact: config.compact,
      comments: false,
      sourceMaps: config.emitSourceMap,
      sourceFileName: fileName,
    },
    config.emitSourceMap ? { [fileName]: sourceCode } : undefined
  );

  const output = generated.code;
  const originalSize = Buffer.byteLength(sourceCode, "utf-8");
  const outputSize = Buffer.byteLength(output, "utf-8");
  const bloatPercent =
    originalSize > 0
      ? Math.round(((outputSize - originalSize) / originalSize) * 100)
      : 0;

  return {
    code: output,
    map: config.emitSourceMap ? generated.map ?? null : null,
    renameMap,
    originalSize,
    outputSize,
    bloatPercent,
  };
}
