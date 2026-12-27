# Je game beschermen tegen cloning — een realistische checklist

ai-tarpit is **één laag**: het verhoogt de kosten om client-side JS/TS-logica te
lezen en na te maken. Het is geen slot. Dit document zet het in een eerlijk,
gelaagd plan en laat per platform zien wat wél en niet kan.

## Eerst: wat probeer je tegen te houden?

| Dreiging | Werkt obfuscatie? | Echte verdediging |
|---|---|---|
| Code lezen / cheaten | deels (vertraagt) | autoritatieve server |
| Assets stelen | nee | watermerk + juridisch (DMCA) |
| Volledige rehost van je build | nee | server-gate + kill-switch |
| Concept-clone (idee/stijl namaken) | nee | juridisch / merk / snelheid naar markt |

De kern: **obfuscatie vertraagt, de server beschermt.**

## Laag 1 — Autoritatieve server (het echte slot)

Alles wat waarde of uitkomst bepaalt, draait serverside; de client is onbetrouwbaar.

- [ ] Economie, score, progressie, loot, matchmaking, unlocks: **server beslist**, client toont.
- [ ] Valideer elke client-actie opnieuw op de server (schade, snelheid, aankopen).
- [ ] Secrets/keys staan **nooit** in de client.
- [ ] Doe je dit goed, dan is je clientcode kopiëren grotendeels waardeloos.

## Laag 2 — Client hardening (hier zit ai-tarpit)

- [ ] ai-tarpit op de clientbundle, `intensity: "low"` of `"medium"`.
- [ ] **Volgorde t.o.v. je minifier**: draai ai-tarpit ná minify, of zet minify uit
      voor deze modules — anders strippt de minifier de dode takken weg.
- [ ] Productie-sourcemaps uit; strings/endpoints verbergen.
- [ ] HTTPS + Subresource Integrity, zodat je bundle niet ongemerkt vervangen wordt.

## Laag 3 — Anti-rehost / anti-clone

- [ ] Server geeft game-data alleen vrij aan geautoriseerde origins
      (origin/referrer + kort geldig, server-ondertekend token).
- [ ] Kill-switch: server weigert te serveren aan onbekende domeinen.
- [ ] Build-watermerk per release om kopieën te traceren.

> Let op: een origin-check werkt alleen als de server échte functionaliteit gate.
> Zit de logica client-side, dan is de check te omzeilen.

## Laag 4 — Juridisch (allemaal legaal)

- [ ] Copyright op code én art (registreer waar mogelijk).
- [ ] DMCA-takedowns richting Steam, itch.io, webhosts, Roblox.
- [ ] Merk (naam/logo) registreren.
- [ ] EULA / ToS bij je game.

---

## Per platform

### Web (HTML5 / canvas / WebGL)
- ai-tarpit past hier het best (JS/TS-bundle).
- Combineer met Laag 1: game-state en validatie serverside.
- Zet sourcemaps uit in productie; gebruik SRI.

### Electron (desktop)
- `asar` is **geen** bescherming — triviaal uit te pakken. Reken er niet op.
- Zet Electron **fuses** aan: devtools uit, `nodeIntegration` uit.
- `contextIsolation: true`, `sandbox: true` waar kan.
- `asarIntegrity` tegen ruwe bestandsmanipulatie.
- Belangrijke logica alsnog serverside; de desktop-client blijft leesbaar.

### Steam — native (Unity / Unreal / Godot)
- **ai-tarpit raakt dit niet**: geen JS/TS.
- Unity: IL2CPP-builds + een native obfuscator; overweeg anti-tamper.
- Unreal/C++: native obfuscatie/packing.
- Steamworks-DRM is zwak (makkelijk gekraakt) — niet op leunen.
- Echte bescherming: serverside autoriteit + DMCA via Steam.

### Roblox
- **ai-tarpit is niet van toepassing**: Roblox draait Luau in zijn eigen engine.
- Client-Luau is sowieso leesbaar/decompileerbaar voor exploiters → houd logica
  in server-scripts, stuur niets gevoeligs naar de client.
- Tegen namaak-games: Roblox' DMCA/IP-takedownproces.

---

## Wat je NIET moet doen (schijnveiligheid)
- Client-only obfuscatie als énige verdediging.
- `asar` als "bescherming" zien.
- Client-side "licentiechecks" die niets echt afschermen.
- Een integriteits-/canary-check die de game laat crashen bij twijfel — die
  misvuurt en bricked legitieme spelers. (Daarom staat de canary in ai-tarpit
  standaard uit; een betrouwbare versie vereist een post-build snapshot van de
  verwachte waarde, buiten het bereik van een losse build-transform.)
