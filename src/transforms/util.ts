import type { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

export type AnyFn =
  | t.FunctionDeclaration
  | t.FunctionExpression
  | t.ArrowFunctionExpression
  | t.ClassMethod
  | t.ObjectMethod;

export type FnPath = NodePath<AnyFn>;

/** Alle functie-achtige knopen, zodat transforms niet alleen FunctionDeclaration raken. */
export const FUNCTION_VISITOR_KEYS = [
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "ClassMethod",
  "ObjectMethod",
] as const;

/** Registreert dezelfde handler voor elk functie-type. */
export function buildFunctionVisitor(handler: (path: FnPath) => void): Record<string, unknown> {
  const visitor: Record<string, unknown> = {};
  for (const key of FUNCTION_VISITOR_KEYS) visitor[key] = handler;
  return visitor;
}

/** Arrow met expressie-body -> block-body, zodat we er statements in kunnen zetten. */
export function ensureBlockBody(node: AnyFn): t.BlockStatement | null {
  if (t.isBlockStatement(node.body)) return node.body;
  if (t.isArrowFunctionExpression(node) && t.isExpression(node.body)) {
    node.body = t.blockStatement([t.returnStatement(node.body)]);
    return node.body;
  }
  return null;
}

export function firstParamName(node: AnyFn): string {
  const p = node.params[0];
  return t.isIdentifier(p) ? p.name : "0";
}

/**
 * Functies waar control-flow-flattening riskant is slaan we over:
 * generators (yield-semantiek) en constructors (super()/this-volgorde).
 */
export function isFlattenSafe(node: AnyFn): boolean {
  if ((node as t.FunctionDeclaration).generator) return false;
  if (t.isClassMethod(node) && node.kind === "constructor") return false;
  return true;
}
