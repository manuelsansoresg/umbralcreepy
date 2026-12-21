import { protect } from "../../lib/session";
import { db } from "../../lib/mysql.mjs";
import { registered } from "../../lib/registered";
import { newGame } from "../../lib/live.mjs";
import Game from "../juego/Game";
import Account from "../Account";
import Modes from "./Modes";
export const metadata = { title: "Modo LIVE | Umbral Creepy" };
export default async function Live({ searchParams }) {
  const user = await protect(true);
  const { modo } = await searchParams;
  if (modo === "rapido")
    return <Game key="quick" user={user} initial={newGame()} />;
  if (modo === "registrados") {
    const record = await registered(user.id);
    const [accounts] = await db().query(
      "SELECT id,nick AS name FROM users ORDER BY nick",
    );
    return (
      <Game
        key="registered"
        user={user}
        initial={record.state}
        revision={record.revision}
        accounts={accounts}
      />
    );
  }
  return (
    <div className="gate">
      <div className="dashboard">
        <Account user={user} section="live" />
        <h1>
          Elige tu <em>modo LIVE</em>
        </h1>
        <Modes />
      </div>
    </div>
  );
}
