import { protect } from "../../lib/session";
import { solo } from "../../lib/solo";
import Solo from "./Solo";
export const metadata = { title: "Adivina la película | Umbral Creepy" };
export default async function Juego() {
  const user = await protect();
  return <Solo user={user} initial={await solo(user.id, { move: "load" })} />;
}
