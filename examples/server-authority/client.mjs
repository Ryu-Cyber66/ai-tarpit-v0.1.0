// Voorbeeld-client (Laag 2). Dit is de code die je met ai-tarpit obfusqueert.
// Merk op: hij bevat GEEN schade-/score-/economie-logica — die staat op de
// server. Zelfs als iemand deze client volledig deobfusqueert, wint hij niets.
//
// Draai eerst de server, dan: node examples/server-authority/client.mjs

const BASE = process.env.BASE || "http://localhost:8787";

async function post(path, body) {
  const r = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  return r.json();
}

async function main() {
  const { sessionId } = await post("/session");
  console.log("sessie:", sessionId);

  for (let i = 0; i < 5; i++) {
    // Client stuurt alleen INTENTIE + context; server beslist de uitkomst.
    const res = await post("/action", {
      sessionId,
      type: "attack",
      payload: { enemyArmor: 10, luck: Math.random() },
    });
    console.log(`aanval ${i + 1}:`, res);
    await new Promise((r) => setTimeout(r, 60)); // respecteer de server-rate-limit
  }

  // Een kwaadwillende client die "score: 999999" probeert te sturen?
  // De server negeert dat volledig — hij rekent zelf.
  const cheat = await post("/action", {
    sessionId,
    type: "attack",
    payload: { enemyArmor: 10, luck: 1, damage: 999999, score: 999999 },
  });
  console.log("cheat-poging genegeerd, echte score:", cheat.score);
}

main().catch((e) => {
  console.error("fout:", e.message, "(draait de server?)");
  process.exit(1);
});
