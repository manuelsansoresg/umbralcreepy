import test from "node:test";
import assert from "node:assert/strict";
import { newGame, moveLive } from "../lib/live.mjs";

const player = { id: 34, name: "Cine" };
for (const [step, points] of [300, 200, 100].entries()) {
  test("Pista " + (step + 1) + " puntúa una vez y admite deshacer", () => {
    let game = newGame();
    for (let n = 0; n < step; n++) game = moveLive(game, "hint");
    assert.equal(moveLive(game, "award", player), null);
    game = moveLive(game, "reveal");
    const win = moveLive(game, "award", player);
    assert.equal(win.players[0].score, points);
    assert.equal(moveLive(win, "award", player), null);
    const undo = moveLive(win, "undo");
    assert.equal(undo.players[0].score, 0);
    assert.equal(moveLive(undo, "undo"), null);
    assert.deepEqual(moveLive(undo, "award", player), win);
  });
}
test("La partida rápida agrupa por nombre y se reinicia sin puntos", () => {
  const chat = { id: "cine", name: "Cine" };
  let g = moveLive(newGame(), "add", chat);
  for (let i = 0; i < 2; i++) {
    g = moveLive(moveLive(g, "reveal"), "award", { id: "cine", name: "CINE" });
    if (!i) g = moveLive(g, "next");
  }
  assert.deepEqual(g.players, [{ ...chat, score: 600 }]);
  assert.equal(moveLive(g, "finish").finished, true);
  assert.deepEqual(moveLive(g, "restart").players, []);
  assert.deepEqual(newGame().players, []);
});
test("La última película muestra el ranking con el último premio", () => {
  const g = newGame();
  g.index = g.order.length - 1;
  const end = moveLive(moveLive(g, "reveal"), "award", player);
  assert.equal(end.finished, true);
  assert.equal(end.players[0].score, 300);
  assert.equal(moveLive(end, "award", player), null);
});
