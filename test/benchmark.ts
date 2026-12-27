import * as vm from "vm";
import { performance } from "perf_hooks";
import { DEFAULT_CONFIG, IntensityLevel } from "../src/config";
import { transformSource } from "../src/engine";

const sampleGame = `
function calcDamage(attack, armor) {
  return Math.max(1, attack - armor * 0.5);
}
function calcCrit(base, luck) {
  return luck > 0.8 ? base * 1.5 : base;
}
function applyHit(hp, attack, armor, luck) {
  const dmg = calcCrit(calcDamage(attack, armor), luck);
  return Math.max(0, hp - dmg);
}
total = 0;
for (let i = 0; i < 10000; i++) {
  total += applyHit(100, 25, 10, (i % 10) / 10);
}
`;

function estimateTokens(code: string): number {
  return Math.ceil(code.length / 3.8);
}

function measureMs(code: string): number {
  const ctx = { total: 0 };
  const t0 = performance.now();
  vm.runInNewContext(code, ctx);
  return performance.now() - t0;
}

const baseTokens = estimateTokens(sampleGame);
const baseMs = measureMs(sampleGame);

console.log(`\n=== AI-Tarpit Benchmark (10.000 iterations) ===`);
console.log(`Origineel : ~${baseTokens} tokens | ${baseMs.toFixed(2)} ms\n`);

for (const intensity of ["low", "medium", "high"] as IntensityLevel[]) {
  const res = transformSource(sampleGame, {
    ...DEFAULT_CONFIG,
    intensity,
    seed: 2026,
  });
  const tokens = estimateTokens(res.code);
  const ms = measureMs(res.code);
  const tokenMult = (tokens / baseTokens).toFixed(2);

  console.log(
    `[${intensity.padEnd(6)}] ~${tokens} tokens (${tokenMult}x) | ${ms.toFixed(2)} ms | bloat +${res.bloatPercent}%`
  );
}
console.log("");
