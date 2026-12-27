# Changelog

Alle noemenswaardige wijzigingen aan dit project worden hier vastgelegd.
Dit project volgt [Semantic Versioning](https://semver.org/lang/nl/).

## [1.0.0] — 2026-12-27

Eerste stabiele release van ai-tarpit — build-time obfuscatielaag voor JS/TS-games.

### Features
- Hernoeming, runtime-opaque predicates en control-flow flattening over alle
  functietypes (declaraties, arrows, class-/object-methods, ook geneste).
- CLI + Vite-plugin; reproduceerbare `seed`, per bestand afgeleid.
- Opties: `compact`, `failOnBloat`, `emitSourceMap` (privé sourcemaps).
- Veilige flattener: gegarandeerd unieke states, `const`/`let`-hoisting;
  generators en constructors worden overgeslagen.
- Config-validatie en guards (`outputDir` niet in/gelijk aan `inputDir`,
  `mapFile` buiten `outputDir`).

### Docs
- `docs/PROTECTION.md` — gelaagde beschermingschecklist per platform.
- `docs/ANTI_CLONING.md` + `docs/DMCA_TEMPLATE.md` — juridische aanpak.
- `examples/server-authority/` — autoritatieve server (Laag 1) in code.

### Opmerkingen
- Obfuscatie is een drempel, geen slot. Werkt op JS/TS-stacks; niet op native
  engines (Unity/Unreal/Godot/Roblox/GameMaker). Houd beslissende logica
  serverside.

[1.0.0]: https://github.com/Ryu-Cyber66/ai-tarpit/releases/tag/v1.0.0
