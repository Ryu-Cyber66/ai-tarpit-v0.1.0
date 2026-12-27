import * as vm from "vm";
import { DEFAULT_CONFIG } from "../src/config";
import { transformSource } from "../src/engine";

const sampleGameCode = `
function calcDamage(attack, armor) {
  return Math.max(1, attack - armor * 0.5);
}

function applyHit(hp, attack, armor) {
  return Math.max(0, hp - calcDamage(attack, armor));
}

result = applyHit(100, 25, 10);
`;

const origCtx = { result: 0 };
vm.runInNewContext(sampleGameCode, origCtx);

const transformed = transformSource(sampleGameCode, {
  ...DEFAULT_CONFIG,
  intensity: "high",
  seed: 4242,
});

const tarpitCtx = { result: 0 };
vm.runInNewContext(transformed.code, tarpitCtx);

if (origCtx.result !== tarpitCtx.result) {
  console.error(
    `[FOUT] Output wijkt af! Origineel=${origCtx.result}, Tarpit=${tarpitCtx.result}`
  );
  process.exit(1);
}

console.log(`[OK] Runtime 100% identiek (result=${tarpitCtx.result})`);
console.log(
  `[OK] Grootte: ${transformed.originalSize}B -> ${transformed.outputSize}B (+${transformed.bloatPercent}%)`
);
console.log(`[OK] Hernoemde functies:`, transformed.renameMap);
