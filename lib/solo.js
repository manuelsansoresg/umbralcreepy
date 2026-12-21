import { randomInt } from "node:crypto";
import { titles } from "./movies.mjs";
import { reject } from "./session";
import { tx, progressState } from "./mysql.mjs";
export function fresh() {
  const order = titles.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    order,
    index: 0,
    step: 0,
    open: false,
    score: 0,
    hits: 0,
    won: 0,
    finished: false,
  };
}
const aliases = {
  1: ["The Shining"],
  2: ["The Ring", "La llamada"],
  4: ["The Conjuring"],
  5: ["Friday the 13th"],
  7: [
    "Pesadilla en Elm Street",
    "A Nightmare on Elm Street",
    "Pesadilla en la calle Elm",
  ],
  9: ["Jaws"],
  10: ["The Thing"],
  11: ["A Quiet Place", "Un lugar tranquilo"],
  12: ["28 Days Later"],
  13: ["The Blair Witch Project"],
  14: ["The Exorcist"],
  17: ["Hereditary", "Hereditario"],
  18: ["Signs"],
  19: ["The Others"],
  20: ["Train to Busan", "Tren a Busan"],
  22: ["Psycho"],
  24: ["The Witch", "The VVitch"],
  25: ["Sinister"],
  27: ["Paranormal Activity"],
  28: ["Us"],
  29: ["Get Out"],
  30: ["The Babadook", "Babadook"],
  31: ["The Descent"],
  33: ["The Nun"],
  34: ["Pet Sematary", "Cementerio de animales"],
  43: ["Nope"],
};
const normalize = (s) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
function correct(id, guess) {
  const valid = [
    titles[id],
    ...titles[id].split(/[():]/),
    ...(aliases[id] || []),
  ];
  const answer = normalize(guess);
  return answer.length > 0 && valid.some((a) => normalize(a) === answer);
}
export async function solo(uid, input) {
  return tx(async (c) => {
    await c.execute("SELECT id FROM users WHERE id=? FOR UPDATE", [uid]);
    const [[row]] = await c.execute(
      "SELECT state,revision FROM progress WHERE user_id=? AND mode='solo' FOR UPDATE",
      [uid],
    );
    let g = progressState(row?.state) || fresh(),
      revision = row?.revision || 0;
    const { move } = input;
    if (move !== "load") {
      if (input.revision !== revision)
        reject(
          "Partida actualizada en otra pestaña. Recarga para continuar.",
          409,
        );
      const id = g.order[g.index];
      if (g.finished && move === "restart") g = fresh();
      else if (g.finished) reject("La partida terminó.");
      else if (move === "finish") g.finished = true;
      else if (g.open && move === "next") {
        if (g.index === titles.length - 1) g.finished = true;
        else {
          g.index++;
          g.step = 0;
          g.open = false;
          g.won = 0;
        }
      } else if (!g.open && move === "skip") g.open = true;
      else if (!g.open && (move === "guess" || move === "hint")) {
        if (
          move === "guess" &&
          (typeof input.answer !== "string" ||
            !input.answer.trim() ||
            input.answer.length > 160)
        )
          reject("Escribe una respuesta.");
        if (move === "guess" && correct(id, input.answer)) {
          g.open = true;
          g.hits++;
          g.won = (3 - g.step) * 100;
          g.score += g.won;
          await c.execute(
            "INSERT INTO achievements(user_id,movie_id,points) VALUES(?,?,?) ON DUPLICATE KEY UPDATE points=GREATEST(points,?)",
            [uid, id, g.won, g.won],
          );
        } else if (g.step < 2) g.step++;
        else g.open = true;
      } else reject("Acción no disponible.");
    }
    if (!row || move !== "load") {
      revision++;
      await c.execute(
        "INSERT INTO progress(user_id,mode,state,revision) VALUES(?,'solo',?,?) ON DUPLICATE KEY UPDATE state=?,revision=?",
        [uid, JSON.stringify(g), revision, JSON.stringify(g), revision],
      );
    }
    const [badges] = await c.execute(
      "SELECT movie_id,points FROM achievements WHERE user_id=? ORDER BY earned_at DESC,movie_id",
      [uid],
    );
    const ranking = g.finished
      ? (
          await c.query(
            "SELECT nick, SUM(points) AS score, RANK() OVER (ORDER BY SUM(points) DESC) AS position FROM achievements JOIN users ON users.id=achievements.user_id GROUP BY user_id,nick ORDER BY position,nick LIMIT 20",
          )
        )[0]
      : [];
    const { order, ...state } = g,
      id = order[g.index];
    return {
      ...state,
      ranking,
      revision,
      id,
      total: titles.length,
      title: g.open ? titles[id] : null,
      badges: badges.map((b) => ({
        title: titles[b.movie_id],
        points: b.points,
      })),
    };
  });
}
