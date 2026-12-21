import { db, tx, progressState } from "./mysql.mjs";
import { reject } from "./session";
import { newGame, moveLive } from "./live.mjs";

// Each host keeps their current match and lifetime counters in the same locked row.
export async function registered(uid, input) {
  return tx(async (c) => {
    await c.execute("SELECT id FROM users WHERE id=? FOR UPDATE", [uid]);
    const [[row]] = await c.execute(
      "SELECT state,revision FROM progress WHERE user_id=? AND mode='live' FOR UPDATE",
      [uid],
    );
    const stored = progressState(row?.state);
    const data = stored?.registered
      ? stored
      : { registered: newGame(), totals: {}, legacy: stored };
    let revision = row?.revision || 0;
    if (input) {
      if (input.revision !== revision)
        reject(
          "La partida cambió en otra pestaña. Recarga para continuar.",
          409,
        );
      let player;
      if (["add", "award"].includes(input.move)) {
        if (!Number.isSafeInteger(input.id)) reject("Selecciona una cuenta.");
        [[player]] = await c.execute(
          "SELECT id,nick AS name FROM users WHERE id=?",
          [input.id],
        );
        if (!player) reject("Usuario no disponible.");
      }
      const before = data.registered;
      const next = moveLive(before, input.move, player, input.value);
      if (!next) reject("Acción no disponible.");
      if (input.move === "award" || input.move === "undo") {
        const id = before.winner || next.winner;
        const delta = (3 - before.step) * (input.move === "award" ? 100 : -100);
        data.totals[id] = (data.totals[id] || 0) + delta;
      }
      data.registered = next;
    }
    if (!stored?.registered || input) {
      revision++;
      const json = JSON.stringify(data);
      await c.execute(
        "INSERT INTO progress(user_id,mode,state,revision) VALUES(?,'live',?,?) ON DUPLICATE KEY UPDATE state=?,revision=?",
        [uid, json, revision, json, revision],
      );
    }
    return { state: data.registered, revision };
  });
}

export async function liveTotals() {
  const [rows] = await db().query(
    "SELECT JSON_EXTRACT(state,'$.totals') AS totals FROM progress WHERE mode='live'",
  );
  const scores = {};
  for (const row of rows) {
    for (const [id, points] of Object.entries(progressState(row.totals) || {}))
      scores[id] = (scores[id] || 0) + points;
  }
  return scores;
}
