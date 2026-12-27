import * as parser from "@babel/parser";
import traverse, { Visitor } from "@babel/traverse";
import * as t from "@babel/types";
import { TarpitConfig } from "../config";
import { buildFunctionVisitor, ensureBlockBody, firstParamName, FnPath } from "./util";

/**
 * Runtime-afhankelijke, betrouwbaar-false predicaten. Anders dan een constante
 * als `(n*2+1)%2===0` kan een minifier deze niet statisch wegvouwen, omdat ze
 * van runtime-waarden afhangen. (Een mens herkent ze nog wel — echte opaque
 * predicates blijven een open probleem.)
 */
function opaqueFalseSources(paramName: string): string[] {
  const hasParam = paramName !== "0";
  const variants: string[] = [`(Date.now() < 0)`, `(Math.random() < 0)`];
  if (hasParam) {
    variants.push(`((${paramName} | 0) === (${paramName} | 0) + 1)`);
    variants.push(`(typeof ${paramName} === "symbol" && (${paramName} | 0) > 0)`);
  }
  return variants;
}

function createOpaqueFalse(rng: () => number, paramName: string): t.Expression {
  const srcs = opaqueFalseSources(paramName);
  const src = srcs[Math.floor(rng() * srcs.length)];
  return parser.parseExpression(src);
}

const DECOY_TEMPLATES = [
  (p: string) => `
    let __drift = (${p} || 0) * 0.8421;
    const __chk = [14, 29, 43, 61].reduce((a, v) => a ^ (v + Math.floor(__drift)), 0);
    if (__chk === -1) { return __drift; }
  `,
  (p: string) => `
    const __vec = [1.0, 0.5, (${p} ? 1 : 0)];
    let __norm = __vec[0] * __vec[0] + __vec[1] * __vec[1];
    if (__norm < 0) { __vec[2] = Math.sqrt(Math.abs(__norm)); }
  `,
  (p: string) => `
    const __state = { frame: 0, delta: Number(${p}) || 16 };
    while (__state.frame > 9999) { __state.delta ^= __state.frame--; }
  `,
];

export function applyOpaquePredicates(
  ast: t.File,
  rng: () => number,
  config: TarpitConfig
) {
  const chance = config.intensity === "low" ? 0.5 : 1.0;

  const handler = (path: FnPath) => {
    if (rng() > chance) return;

    const block = ensureBlockBody(path.node);
    if (!block) return;

    const paramName = firstParamName(path.node);

    const template = DECOY_TEMPLATES[Math.floor(rng() * DECOY_TEMPLATES.length)];
    const decoyStmts = parser.parse(template(paramName), {
      allowReturnOutsideFunction: true,
    }).program.body;

    const ifStmt = t.ifStatement(
      createOpaqueFalse(rng, paramName),
      t.blockStatement(decoyStmts)
    );

    block.body.unshift(ifStmt);
  };

  traverse(ast, buildFunctionVisitor(handler) as Visitor);
}
