// Autoritatieve game-server (Laag 1) — zero dependencies, Node 18+.
//
// Kernidee: de CLIENT doet NIETS wat telt. Hij stuurt alleen INTENTIES
// ("ik val vijand X aan"); de SERVER rekent uitkomst, score en economie uit
// en bewaart de waarheid. Zo is je clientcode kopiëren (zelfs volledig
// gedeobfusqueerd) waardeloos: de logica zit hier, niet daar.
//
// Draaien:  node examples/server-authority/server.mjs
// Dan:      node examples/server-authority/client.mjs

import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const PORT = process.env.PORT || 8787;

// --- Autoritatieve state (hoort in productie in een database) ---
const sessions = new Map(); // sessionId -> { hp, score, gold, lastActionAt }

function newSession() {
  const id = randomUUID();
  sessions.set(id, { hp: 100, score: 0, gold: 0, lastActionAt: 0 });
  return id;
}

// --- Autoritatieve regels: de enige plek waar uitkomsten bepaald worden ---
const RULES = {
  attackBaseDamage: 25,
  critMultiplier: 1.5,
  minActionIntervalMs: 50, // simpele rate-limit tegen botspam
  goldPerKill: 10,
};

function resolveAttack(state, payload) {
  const now = Date.now();
  // Server vertrouwt GEEN enkele door de client aangeleverde schade/score.
  if (now - state.lastActionAt < RULES.minActionIntervalMs) {
    return { ok: false, reason: "rate_limited" };
  }
  state.lastActionAt = now;

  const armor = clampNumber(payload?.enemyArmor, 0, 100);
  const luck = clampNumber(payload?.luck, 0, 1);

  // Server rekent zelf — de client mag "luck" aanleveren, maar nooit de schade.
  let dmg = Math.max(1, RULES.attackBaseDamage - armor * 0.5);
  if (luck > 0.8) dmg *= RULES.critMultiplier;

  const killed = dmg >= state.hp ? false : true; // vijand-hp zou ook serverside staan
  state.score += Math.round(dmg);
  if (luck > 0.95) state.gold += RULES.goldPerKill; // economie: alleen server kent dit

  return { ok: true, damage: Math.round(dmg), score: state.score, gold: state.gold };
}

function clampNumber(v, lo, hi) {
  const n = typeof v === "number" && Number.isFinite(v) ? v : lo;
  return Math.min(hi, Math.max(lo, n));
}

// --- HTTP-plumbing (bewust minimaal) ---
const server = createServer((req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, { "content-type": "application/json" });
    res.end(JSON.stringify(obj));
  };

  if (req.method === "POST" && req.url === "/session") {
    return send(200, { sessionId: newSession() });
  }

  if (req.method === "POST" && req.url === "/action") {
    let body = "";
    req.on("data", (c) => {
      body += c;
      if (body.length > 1e4) req.destroy(); // simpele payload-cap
    });
    req.on("end", () => {
      let msg;
      try {
        msg = JSON.parse(body || "{}");
      } catch {
        return send(400, { error: "bad_json" });
      }
      const state = sessions.get(msg.sessionId);
      if (!state) return send(401, { error: "unknown_session" });

      if (msg.type === "attack") {
        const result = resolveAttack(state, msg.payload);
        return send(result.ok ? 200 : 429, result);
      }
      return send(400, { error: "unknown_action" });
    });
    return;
  }

  send(404, { error: "not_found" });
});

server.listen(PORT, () => {
  console.log(`[server-authority] luistert op http://localhost:${PORT}`);
});
