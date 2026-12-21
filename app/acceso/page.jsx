import Auth from "../Auth";
import { current } from "../../lib/session";
import { redirect } from "next/navigation";
export default async function Page() {
  const user = await current();
  if (user) redirect(user.role === "admin" ? "/admin" : "/juego");
  return <Auth />;
}
