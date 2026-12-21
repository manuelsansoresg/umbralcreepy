import { titles } from "./movies.mjs";

export function newGame() {
  const order = titles.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    order,
    index: 0,
    step: 0,
    open: false,
    players: [],
    winner: "",
    duration: 30,
    finished: false,
  };
}

// The registered game runs on the server. Only the quick game runs in the browser.
export function moveLive(game, move, player, value) {
  const g = { ...game };
  const points = (3 - g.step) * 100;
  const last = g.index === g.order.length - 1;
  const adjust = (id, delta) => {
    g.players = g.players
      .map((p) => (p.id === id ? { ...p, score: p.score + delta } : p))
      .sort((a, b) => b.score - a.score);
  };
  if (move === "restart") return { ...newGame(), duration: g.duration };
  if (move === "duration" && [15, 30, 45, 60].includes(value))
    g.duration = value;
  else if (move === "resume" && g.finished) g.finished = false;
  else if (g.finished) return null;
  else if (move === "finish") g.finished = true;
  else if (move === "hint" && !g.open && g.step < 2) g.step++;
  else if (move === "reveal" && !g.open) g.open = true;
  else if (move === "next" && !last) {
    g.index++;
    g.open = false;
    g.step = 0;
    g.winner = "";
  } else if (move === "undo" && g.winner) {
    adjust(g.winner, -points);
    g.winner = "";
  } else if (
    player &&
    (move === "add" || (move === "award" && g.open && !g.winner))
  ) {
    if (!g.players.some((p) => p.id === player.id))
      g.players = [...g.players, { ...player, score: 0 }];
    if (move === "award") {
      adjust(player.id, points);
      g.winner = player.id;
      if (last) g.finished = true;
    }
  } else return null;
  return g;
}
