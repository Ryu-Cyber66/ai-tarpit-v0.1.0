# Security Policy

## Een kwetsbaarheid melden

Vond je een beveiligingsprobleem in **ai-tarpit** zelf (niet in een game die het
gebruikt)? Meld het privé, niet via een publieke issue:

- Gebruik GitHub's **private vulnerability reporting** (tab *Security* →
  *Report a vulnerability*), of
- mail naar **pentestcity.dev@gmail.com**.

Vermeld: versie/commit, reproductiestappen, en de impact. Je krijgt een reactie
zodra het bekeken is; graag geen publieke disclosure tot er een fix is.

## Belangrijk: wat deze tool wel en niet is

ai-tarpit is een **obfuscatielaag**, geen beveiligingsgrens. Het verhoogt de
kosten om client-side code te lezen; het is geen bescherming tegen vastberaden
reverse-engineering. Vertrouw nooit alleen op obfuscatie — houd beslissende
logica en secrets serverside. Zie `docs/PROTECTION.md`.

## Ondersteunde versies

Zolang het project `0.x` is, worden alleen fixes op de nieuwste release/commit
gegeven.
