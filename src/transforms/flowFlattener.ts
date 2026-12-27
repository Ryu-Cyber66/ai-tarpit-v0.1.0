import traverse, { Visitor } from "@babel/traverse";
import * as t from "@babel/types";
import { TarpitConfig } from "../config";
import { buildFunctionVisitor, ensureBlockBody, isFlattenSafe, FnPath } from "./util";

/**
 * Probeert top-level `const`/`let` te verheffen tot één `let`-declaratie vóór de
 * lus, zodat die namen in alle switch-cases zichtbaar blijven. Alleen simpele
 * declaraties (één identifier mét init) worden ondersteund; destructuring of
 * meerdere declarators -> we laten de functie met rust (ok=false).
 */
function hoistBlockScoped(body: t.Statement[]): {
  ok: boolean;
  hoisted: t.VariableDeclaration | null;
  stmts: t.Statement[];
} {
  const names: string[] = [];
  const stmts: t.Statement[] = [];

  for (const s of body) {
    if (t.isVariableDeclaration(s) && s.kind !== "var") {
      const simple = s.declarations.every(
        (d) => t.isIdentifier(d.id) && d.init != null
      );
      if (!simple) return { ok: false, hoisted: null, stmts: [] };
      for (const d of s.declarations) {
        const id = d.id as t.Identifier;
        names.push(id.name);
        stmts.push(
          t.expressionStatement(t.assignmentExpression("=", id, d.init!))
        );
      }
    } else {
      stmts.push(s);
    }
  }

  const hoisted =
    names.length > 0
      ? t.variableDeclaration(
          "let",
          names.map((n) => t.variableDeclarator(t.identifier(n)))
        )
      : null;

  return { ok: true, hoisted, stmts };
}

export function applyFlowFlattening(
  ast: t.File,
  rng: () => number,
  config: TarpitConfig
) {
  if (config.intensity === "low") return;

  const handler = (path: FnPath) => {
    if (!isFlattenSafe(path.node)) return;

    const block = ensureBlockBody(path.node);
    if (!block || block.body.length < 2) return;

    const { ok, hoisted, stmts } = hoistBlockScoped(block.body);
    if (!ok || stmts.length < 2) return;

    // Gegarandeerd unieke statewaarden (anders kan de while-lus oneindig draaien).
    const usedStates = new Set<number>();
    const states = stmts.map(() => {
      let v: number;
      do {
        v = Math.floor(rng() * 90000) + 100;
      } while (usedStates.has(v));
      usedStates.add(v);
      return v;
    });

    const stateId = path.scope.generateUidIdentifier("st");

    const cases: t.SwitchCase[] = stmts.map((stmt, i) => {
      const nextState = i + 1 < states.length ? states[i + 1] : -1;
      const consequent: t.Statement[] = [stmt];
      if (!t.isReturnStatement(stmt)) {
        consequent.push(
          t.expressionStatement(
            t.assignmentExpression("=", stateId, t.numericLiteral(nextState))
          ),
          t.breakStatement()
        );
      }
      return t.switchCase(t.numericLiteral(states[i]), consequent);
    });

    // Volgorde-sort is cosmetisch: runtime volgt de state-transities, niet de case-volgorde.
    for (let i = cases.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [cases[i], cases[j]] = [cases[j], cases[i]];
    }

    const initState = t.variableDeclaration("let", [
      t.variableDeclarator(stateId, t.numericLiteral(states[0])),
    ]);

    const loop = t.whileStatement(
      t.binaryExpression("!==", stateId, t.numericLiteral(-1)),
      t.blockStatement([t.switchStatement(stateId, cases)])
    );

    block.body = hoisted ? [hoisted, initState, loop] : [initState, loop];
  };

  traverse(ast, buildFunctionVisitor(handler) as Visitor);
}
