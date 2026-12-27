import * as fs from "fs";
import * as path from "path";
import { DEFAULT_CONFIG, TarpitConfig, hashString } from "./config";
import { transformSource } from "./engine";

export interface VitePluginLike {
  name: string;
  apply?: "build" | "serve";
  enforce?: "pre" | "post";
  transform?: (code: string, id: string) => { code: string; map: null } | null;
  closeBundle?: () => void;
}

export function aiTarpitPlugin(
  userOptions: Partial<TarpitConfig> = {}
): VitePluginLike {
  const config: TarpitConfig = { ...DEFAULT_CONFIG, ...userOptions };
  const masterMap: Record<string, Record<string, string>> = {};

  return {
    name: "vite-plugin-ai-tarpit",
    apply: "build",
    enforce: "post",

    transform(code: string, id: string) {
      if (!/\.(js|ts|mjs|jsx|tsx)$/.test(id)) return null;
      if (config.exclude.some((pattern) => id.includes(pattern))) return null;

      try {
        const relPath = path.relative(process.cwd(), id);
        const fileSeed = (config.seed ^ hashString(relPath)) >>> 0;
        const result = transformSource(code, { ...config, seed: fileSeed }, relPath);

        if (Object.keys(result.renameMap).length > 0) {
          masterMap[relPath] = result.renameMap;
        }

        return { code: result.code, map: null };
      } catch (err) {
        console.warn(`[ai-tarpit] Overgeslagen (${id}):`, (err as Error).message);
        return null;
      }
    },

    closeBundle() {
      if (Object.keys(masterMap).length > 0) {
        fs.writeFileSync(
          config.mapFile,
          JSON.stringify(masterMap, null, 2),
          "utf-8"
        );
        console.log(`[ai-tarpit] Vite build klaar. Mapping opgeslagen in ${config.mapFile}`);
      }
    },
  };
}
