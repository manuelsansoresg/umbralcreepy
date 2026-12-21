import { liveTotals } from "../../lib/registered";
import { protect } from "../../lib/session";
import { solo } from "../../lib/solo";
import Solo from "./Solo";
export const metadata = { title: "Adivina la película | Umbral Creepy" };
export default async function Juego() {
  const user = await protect();
  return (
    <Solo
      livePoints={(await liveTotals())[user.id] || 0}
      user={user}
      initial={await solo(user.id, { move: "load" })}
    />
  );
}
