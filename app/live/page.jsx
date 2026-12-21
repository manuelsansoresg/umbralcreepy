import { protect } from "../../lib/session";
import { db } from "../../lib/mysql.mjs";
import Game from "../juego/Game";
export const metadata = { title: "Modo LIVE | Umbral Creepy" };
export default async function Live() {
  const user = await protect(true);
  const [[saved]] = await db().execute(
    "SELECT state,revision FROM progress WHERE user_id=? AND mode='live'",
    [user.id],
  );
  return <Game user={user} saved={saved || null} />;
}
