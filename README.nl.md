# ai-tarpit

**[English](README.md)** · Nederlands

> ### ▶ Bekijk het werken voordat je installeert
> Zie hoe leesbare gamecode door elkaar wordt gehaald, en waarom je server de score toch zelf moet bijhouden.
> **[Bekijk in het Nederlands](https://youtu.be/fSHjTCwEmA0)** · **[Watch in English](https://youtu.be/RoGlVUSoTgA)**

Build-time obfuscatielaag voor JavaScript/TypeScript-games, bedoeld om het
**lezen en klonen van client-side code lastiger te maken**. Geen DRM, geen slot.

## Wat het doet

1. **Semantische misleiding** — hernoemt interne (niet-geëxporteerde) functies,
   benoemde function-expressions en (bij `high`) lokale variabelen naar
   procedureel gegenereerde, misleidende gamedev-namen. Botst nooit met
   bestaande bindings.
2. **Opaque predicates + decoys** — injecteert runtime-afhankelijke,
   betrouwbaar-false checks met realistische dode spellogica. Omdat ze van
   runtime-waarden afhangen, vouwt een minifier ze niet statisch weg.
3. **Control-flow flattening** — wikkelt functie-bodies in een `while/switch`
   state-dispatcher met gegarandeerd unieke states. Werkt op functie-declaraties,
   function-expressions, arrows en class-/object-methods; top-level `const`/`let`
   wordt veilig gehoist. Generators en constructors worden overgeslagen.
4. **Canary (uit)** — plaatst een per-file unieke integriteits-helper. **Wordt
   bewust niet aangeroepen**: een live zelf-check die faalt bij manipulatie kan
   je game laten vastlopen. Aansluiten is een expliciete ontwerpkeuze.

## Gebruik

```bash
npm install
npm run build        # compileert naar dist/
npm run dev          # draait de CLI op tarpit.config.json
npm test             # semantiek-check (origineel vs getransformeerd)
npm run benchmark    # grootte/tijd per intensiteit
```

Of als Vite-plugin:

```ts
import { aiTarpitPlugin } from "ai-tarpit";
export default { plugins: [aiTarpitPlugin({ intensity: "medium", seed: 4242 })] };
```

## Config (`tarpit.config.json`)

| sleutel | betekenis |
|---|---|
| `inputDir` / `outputDir` | bron en doel (output mag niet in/gelijk aan input) |
| `mapFile` | privé rename-mapping (buiten `outputDir` houden) |
| `intensity` | `low` \| `medium` \| `high` |
| `maxBloatPercent` | drempel voor de waarschuwing |
| `failOnBloat` | build laten falen boven de drempel |
| `compact` | whitespace strippen (losgekoppeld van intensity) |
| `emitSourceMap` | privé sourcemaps naast `mapFile` (best-effort na de rewrites) |
| `seed` | reproduceerbaar; per bestand afgeleid |
| `exclude` | padsegmenten / bestandsnaam-delen om over te slaan |

## Voor welke engines werkt dit?

Vuistregel: **alles wat uiteindelijk JavaScript/TypeScript draait.** Native
engines (C#/C++/Lua) vallen buiten bereik — die hebben hun eigen tooling.

| Engine / stack | Werkt? | Opmerking |
|---|---|---|
| Vanilla JS/TS, Canvas, WebGL | ✅ | kerngeval |
| Phaser, PixiJS, Three.js, Babylon.js | ✅ | JS/TS-bundles |
| PlayCanvas | ✅ | JS |
| Cocos Creator (TypeScript) | ✅ | scripts zijn TS/JS |
| Electron / NW.js (desktop) | ✅ | let op Electron-hardening, zie PROTECTION.md |
| Capacitor / Cordova (hybride) | ⚠️ | JS draait; let op bundler-/minify-volgorde |
| React Native | ⚠️ | JS-logica wel; native modules niet |
| Unity (C# / IL2CPP) | ❌ | gebruik IL2CPP + native obfuscator |
| Unreal (C++) | ❌ | native packing/obfuscatie |
| Godot (GDScript / C#) | ❌ | andere toolchain |
| Roblox (Luau) | ❌ | logica in serverscripts + DMCA |
| GameMaker, Defold, native mobile | ❌ | geen JS/TS-output |

Gebruik `low`/`medium` voor productie en draai de tool ná je minifier (of zet
minify uit voor die modules), anders strippt die de injecties weg.

Werk je in een native engine (Unity/Unreal/Godot/Roblox/GameMaker)? Zie
`docs/NATIVE_ENGINES.md` voor de juiste aanpak per engine en de losse
[game-protection-kit](https://github.com/Ryu-Cyber66/game-protection-kit) voor
detectie, een report-server en de juridische aanpak.

## Voorbeeld: server + obfuscatie samen

`examples/server-authority/` toont hoe je dit combineert met een autoritatieve
server (Laag 1): de client stuurt alleen intenties, de server rekent score en
economie. Zelfs een volledig gedeobfusqueerde client levert dan niets op.

## Belangrijke beperkingen (lees dit)

- **Obfuscatie is een drempel, geen bescherming.** Renaming en flow-flattening
  worden door tools (wakaru, humanify) en LLM's grotendeels teruggedraaid.
- **Alleen JS/TS.** Native builds (Unity/IL2CPP, Unreal/C++, Godot) raakt dit niet.
- **Een minifier ná deze stap** kan dode takken weer wegstrippen; controleer je
  echte buildoutput.
- **Kloning is meestal geen codediefstal** maar namaak van idee/art/mechanics —
  daar helpt obfuscatie niet tegen.
- **De enige harde bescherming van logica is serverside houden.** Combineer dit
  met een autoritatieve server voor alles wat telt.
