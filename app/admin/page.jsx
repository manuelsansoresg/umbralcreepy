import Modes from "../live/Modes";
import { liveTotals } from "../../lib/registered";
import { protect } from "../../lib/session";
import { db } from "../../lib/mysql.mjs";
import Account from "../Account";
import Invites from "./Invites";
export const metadata = { title: "Administración | Umbral Creepy" };
export default async function Admin() {
  const user = await protect(true);
  const totals = await liveTotals();
  const [users] = await db().query(
    "SELECT u.id,u.nick,u.email,u.role,DATE_FORMAT(u.created_at,'%d/%m/%Y') AS joined, COUNT(a.movie_id) AS wins, COALESCE(SUM(a.points),0) AS score FROM users u LEFT JOIN achievements a ON u.id=a.user_id GROUP BY u.id ORDER BY score DESC,u.id DESC",
  );
  const [links] = await db().query(
    "SELECT i.id,u.nick,DATE_FORMAT(i.expires_at,'%d/%m/%Y %H:%i') AS expires, CASE WHEN used_at IS NOT NULL THEN 'Usada' WHEN revoked_at IS NOT NULL THEN 'Revocada' WHEN expires_at<=UTC_TIMESTAMP() THEN 'Vencida' ELSE 'Activa' END AS status FROM invitations i LEFT JOIN users u ON u.id=i.used_by ORDER BY i.id DESC",
  );
  return (
    <div className="gate">
      <div className="dashboard">
        <Account user={user} section="admin" />
        <h1>
          Panel de <em>administración</em>
        </h1>
        <Modes />
        <Invites
          uid={user.id}
          links={links}
          local={["localhost", "127.0.0.1"].includes(
            new URL(process.env.APP_URL).hostname,
          )}
        />
        <section className="glass">
          <h2>Usuarios registrados · {users.length}</h2>
          <div className="scrollTable">
            <table>
              <thead>
                <tr>
                  {[
                    "Nick",
                    "Correo",
                    "Rol",
                    "Registro",
                    "Películas acertadas",
                    "Puntos individuales",
                    "Puntos LIVE",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.nick}>
                    <td>@{u.nick}</td>
                    <td>{u.email}</td>
                    <td>{u.role === "admin" ? "Administrador" : "Jugador"}</td>
                    <td>{u.joined}</td>
                    <td>{u.wins}</td>
                    <td>{u.score} pts</td>
                    <td>{totals[u.id] || 0} pts</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
