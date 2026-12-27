# Voorbeeld: autoritatieve server + ai-tarpit

Laat zien hoe **Laag 1 (server)** en **Laag 2 (client-obfuscatie)** samenwerken.

- `server.mjs` — houdt de waarheid (hp, score, gold) en rekent elke uitkomst
  zelf uit. De client kan aanleveren wat hij wil; de server vertrouwt het niet.
- `client.mjs` — stuurt alleen *intenties* ("aanval") + context. Bevat geen
  schade-, score- of economie-logica. Dit is het bestand dat je met ai-tarpit
  obfusqueert.

## Draaien (Node 18+, geen dependencies)

```bash
node examples/server-authority/server.mjs   # terminal 1
node examples/server-authority/client.mjs   # terminal 2
```

Let op de laatste regel: de client probeert `score: 999999` mee te sturen, en
de server negeert dat — hij rekent zelf.

## Waarom dit het verschil maakt

Obfuscatie (ai-tarpit) vertraagt het *lezen* van je client. Maar als alle
belangrijke logica serverside staat, levert het kopiëren of deobfusqueren van
de client **niets bruikbaars** op: de aanvaller heeft jouw server niet.

> Dit is een minimaal voorbeeld. Productie heeft nog nodig: authenticatie,
> persistente opslag, HTTPS, en server-side validatie van álle acties
> (hier alleen geschetst met een rate-limit en input-clamping).
