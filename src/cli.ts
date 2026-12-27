#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import { loadConfig, hashString } from "./config";
import { transformSource } from "./engine";

function isExcluded(fullPath: string, exclude: string[]): boolean {
  const segments = fullPath.split(path.sep);
  const base = path.basename(fullPath);
  // Exacte padsegment-match (bv. "node_modules") of substring binnen de bestandsnaam
  // (bv. ".test.ts"), zodat "test" niet per ongeluk "greatest" raakt.
  return exclude.some((p) => segments.includes(p) || base.includes(p));
}

function collectFiles(dir: string, exclude: string[], list: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (isExcluded(fullPath, exclude)) continue;

    if (entry.isDirectory()) {
      collectFiles(fullPath, exclude, list);
    } else if (/\.(jsx?|tsx?|mjs|cjs)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      list.push(fullPath);
    }
  }
  return list;
}

function run() {
  const config = loadConfig(process.argv[2]);

  if (!fs.existsSync(config.inputDir)) {
    console.error(`[ai-tarpit] Input map bestaat niet: ${config.inputDir}`);
    process.exit(1);
  }

  // Bescherm tegen overschrijven van je eigen broncode.
  const inputAbs = path.resolve(config.inputDir);
  const outputAbs = path.resolve(config.outputDir);
  const rel = path.relative(inputAbs, outputAbs);
  const outputInsideInput = rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  if (outputInsideInput) {
    console.error(`[ai-tarpit] outputDir mag niet gelijk zijn aan of binnen inputDir liggen (${outputAbs})`);
    process.exit(1);
  }
  // Voorkom dat de privé-mapping in de output belandt en meegedistribueerd wordt.
  const mapAbs = path.resolve(config.mapFile);
  const mapRel = path.relative(outputAbs, mapAbs);
  if (mapRel === "" || (!mapRel.startsWith("..") && !path.isAbsolute(mapRel))) {
    console.error(`[ai-tarpit] mapFile mag niet binnen outputDir liggen (${mapAbs})`);
    process.exit(1);
  }

  const files = collectFiles(config.inputDir, config.exclude);
  const masterMap: Record<string, Record<string, string>> = {};
  const mapDir = `${config.mapFile}.sources`;
  const exceeded: string[] = [];

  console.log(`[ai-tarpit] Start build (${files.length} bestanden, intensity=${config.intensity}, seed=${config.seed})`);

  for (const file of files) {
    const relPath = path.relative(config.inputDir, file);
    const outPath = path.join(config.outputDir, relPath);
    const source = fs.readFileSync(file, "utf-8");

    // Eigen seed per bestand, anders krijgt elk bestand dezelfde decoy-volgorde.
    const fileSeed = (config.seed ^ hashString(relPath)) >>> 0;
    const result = transformSource(source, { ...config, seed: fileSeed }, relPath);

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, result.code, "utf-8");

    if (Object.keys(result.renameMap).length > 0) {
      masterMap[relPath] = result.renameMap;
    }

    // Sourcemap privé houden (naast de mapFile, niet in de output).
    if (config.emitSourceMap && result.map) {
      const mapPath = path.join(mapDir, `${relPath}.map`);
      fs.mkdirSync(path.dirname(mapPath), { recursive: true });
      fs.writeFileSync(mapPath, JSON.stringify(result.map), "utf-8");
    }

    const over = result.bloatPercent > config.maxBloatPercent;
    if (over) exceeded.push(relPath);
    const warning = over ? " [WAARSCHUWING: boven maxBloatPercent]" : "";
    console.log(`  ✓ ${relPath} (${result.originalSize}B -> ${result.outputSize}B, ${result.bloatPercent}%)${warning}`);
  }

  fs.writeFileSync(config.mapFile, JSON.stringify(masterMap, null, 2), "utf-8");
  console.log(`[ai-tarpit] Klaar! Privé-mapping opgeslagen in ${config.mapFile}`);

  if (config.failOnBloat && exceeded.length > 0) {
    console.error(
      `[ai-tarpit] ${exceeded.length} bestand(en) boven maxBloatPercent (${config.maxBloatPercent}%): ${exceeded.join(", ")}`
    );
    process.exit(1);
  }
}

run();
