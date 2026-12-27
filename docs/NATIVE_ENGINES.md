# Native engines (Unity, Unreal, Godot, Roblox, GameMaker)

ai-tarpit werkt alleen op **JavaScript/TypeScript**. Native engines gebruiken
andere talen en compilers, dus ai-tarpit raakt ze niet. Hieronder per engine de
juiste aanpak — plus waar het ophoudt.

> Voor detectie, een clone-report-server en de juridische aanpak (cross-platform,
> inclusief een Roblox-beacon): zie de losse repo
> **[game-protection-kit](https://github.com/Ryu-Cyber66/game-protection-kit)**.

## Per engine

| Engine | Taal | Aanpak |
|---|---|---|
| **Unity** | C# | Bouw met **IL2CPP** (C# → native C++), eventueel + een .NET/IL-obfuscator (Obfuscar) of commerciële anti-tamper. |
| **Unreal** | C++ | Compileert al naar native; gebruik native packing/obfuscatie of anti-tamper. |
| **Godot** | GDScript / C# | **Script-encryptie** bij export (bytecode + build-key); .NET-obfuscatie bij de C#-variant. |
| **Roblox** | Luau | Obfuscatie heeft weinig zin (client-Luau is blootgesteld). Houd logica in server-scripts; detecteer + DMCA via de kit. |
| **GameMaker** | GML | Beperkte derde-partij-obfuscatie; leun er niet op. |

## De rode draad

Voor native engines is **serverside-logica + juridisch (DMCA/merk)** de
bescherming die standhoudt; engine-eigen obfuscatie is hooguit een extra laagje.
Dat geldt net zo goed voor JS/TS: ai-tarpit vertraagt het lezen van je client,
de server beschermt je logica. Zie `PROTECTION.md`.
