import * as fs from "fs";
import * as path from "path";

export type IntensityLevel = "low" | "medium" | "high";

export interface TarpitConfig {
  inputDir: string;
  outputDir: string;
  mapFile: string;
  intensity: IntensityLevel;
  maxBloatPercent: number;
  seed: number;
  exclude: string[];
  /** Whitespace strippen. Losgekoppeld van intensity (default false). */
  compact: boolean;
  /** Build laten falen als een bestand boven maxBloatPercent komt. */
  failOnBloat: boolean;
  /** Privé sourcemaps schrijven naast mapFile (best-effort na de rewrites). */
  emitSourceMap: boolean;
}

export const DEFAULT_CONFIG: TarpitConfig = {
  inputDir: "./src",
  outputDir: "./dist-protected",
  mapFile: "./private-tarpit-map.json",
  intensity: "medium",
  maxBloatPercent: 50,
  seed: Date.now(),
  exclude: ["node_modules", ".test.", ".spec."],
  compact: false,
  failOnBloat: false,
  emitSourceMap: false,
};

export function loadConfig(configPath?: string): TarpitConfig {
  const fullPath = path.resolve(process.cwd(), configPath ?? "tarpit.config.json");
  if (!fs.existsSync(fullPath)) {
    // Een expliciet opgegeven pad dat niet bestaat is een fout, geen stille terugval.
    if (configPath) {
      throw new Error(`[ai-tarpit] Config niet gevonden: ${fullPath}`);
    }
    return { ...DEFAULT_CONFIG };
  }
  const config: TarpitConfig = {
    ...DEFAULT_CONFIG,
    ...JSON.parse(fs.readFileSync(fullPath, "utf-8")),
  };
  if (!["low", "medium", "high"].includes(config.intensity)) {
    throw new Error(`[ai-tarpit] Ongeldige intensity: "${config.intensity}" (low|medium|high)`);
  }
  if (typeof config.maxBloatPercent !== "number" || config.maxBloatPercent < 0) {
    throw new Error(`[ai-tarpit] Ongeldige maxBloatPercent: ${config.maxBloatPercent}`);
  }
  return config;
}

/** Stabiele 32-bit hash, om per bestand een eigen seed af te leiden. */
export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
