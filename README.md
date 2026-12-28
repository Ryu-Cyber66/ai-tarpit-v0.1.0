# ai-tarpit

**English** · [Nederlands](README.nl.md)

> ### ▶ See it work before you install
> Watch readable game code get scrambled, and see why your server still has to keep the score.
> **[Watch in English](https://youtu.be/RoGlVUSoTgA)** · **[Bekijk in het Nederlands](https://youtu.be/fSHjTCwEmA0)**

A build-time obfuscation layer for JavaScript/TypeScript games, meant to make
**reading and cloning client-side code harder**. Not DRM, not a lock.

## What it does

1. **Semantic misdirection**: renames internal (non-exported) functions, named
   function expressions and (at `high`) local variables to procedurally
   generated, misleading gamedev names. Never collides with existing bindings.
2. **Opaque predicates + decoys**: injects runtime-dependent checks that are
   reliably false, with realistic dead game logic. Because they depend on
   runtime values, a minifier can't statically fold them away.
3. **Control-flow flattening**: wraps function bodies in a `while/switch` state
   dispatcher with guaranteed unique states. Works on function declarations,
   function expressions, arrows and class/object methods; top-level `const`/`let`
   is hoisted safely. Generators and constructors are skipped.
4. **Canary (off)**: places a per-file unique integrity helper. **It is
   deliberately not called**: a live self-check that fails on tampering can
   make your game hang. Wiring it up is an explicit design choice.

## Usage

```bash
npm install
npm run build        # compiles to dist/
npm run dev          # runs the CLI on tarpit.config.json
npm test             # semantics check (original vs transformed)
npm run benchmark    # size/time per intensity
```

Or as a Vite plugin:

```ts
import { aiTarpitPlugin } from "ai-tarpit";
export default { plugins: [aiTarpitPlugin({ intensity: "medium", seed: 4242 })] };
```

## Config (`tarpit.config.json`)

| key | meaning |
|---|---|
| `inputDir` / `outputDir` | source and target (output must not be in or equal to input) |
| `mapFile` | private rename mapping (keep it outside `outputDir`) |
| `intensity` | `low` \| `medium` \| `high` |
| `maxBloatPercent` | threshold for the warning |
| `failOnBloat` | fail the build above the threshold |
| `compact` | strip whitespace (independent of intensity) |
| `emitSourceMap` | private sourcemaps next to `mapFile` (best effort after the rewrites) |
| `seed` | reproducible; derived per file |
| `exclude` | path segments / file name parts to skip |

## Which engines does this work for?

Rule of thumb: **anything that ends up running JavaScript/TypeScript.** Native
engines (C#/C++/Lua) are out of scope; they have their own tooling.

| Engine / stack | Works? | Note |
|---|---|---|
| Vanilla JS/TS, Canvas, WebGL | ✅ | core case |
| Phaser, PixiJS, Three.js, Babylon.js | ✅ | JS/TS bundles |
| PlayCanvas | ✅ | JS |
| Cocos Creator (TypeScript) | ✅ | scripts are TS/JS |
| Electron / NW.js (desktop) | ✅ | mind Electron hardening, see PROTECTION.md |
| Capacitor / Cordova (hybrid) | ⚠️ | JS runs; watch bundler/minify order |
| React Native | ⚠️ | JS logic yes; native modules no |
| Unity (C# / IL2CPP) | ❌ | use IL2CPP + a native obfuscator |
| Unreal (C++) | ❌ | native packing/obfuscation |
| Godot (GDScript / C#) | ❌ | different toolchain |
| Roblox (Luau) | ❌ | keep logic in server scripts + DMCA |
| GameMaker, Defold, native mobile | ❌ | no JS/TS output |

Use `low`/`medium` for production and run the tool after your minifier (or turn
minify off for those modules), otherwise the minifier strips the injections.

Working in a native engine (Unity/Unreal/Godot/Roblox/GameMaker)? See
`docs/NATIVE_ENGINES.md` for the right approach per engine, and the separate
[game-protection-kit](https://github.com/Ryu-Cyber66/game-protection-kit) for
detection, a report server and the legal route. (The docs in `docs/` are still
in Dutch.)

## Example: server + obfuscation together

`examples/server-authority/` shows how to combine this with an authoritative
server (layer 1): the client only sends intentions, the server computes score
and economy. Even a fully deobfuscated client then gains nothing.

## Important limitations (read this)

- **Obfuscation is a hurdle, not protection.** Renaming and flow flattening are
  largely reversed by tools (wakaru, humanify) and LLMs.
- **JS/TS only.** Native builds (Unity/IL2CPP, Unreal/C++, Godot) are not affected.
- **A minifier after this step** can strip dead branches again; check your real
  build output.
- **Cloning is usually not code theft** but copying of idea, art and mechanics.
  Obfuscation doesn't help against that.
- **The only hard protection for logic is keeping it server-side.** Combine this
  with an authoritative server for everything that matters.
