import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./mysql.mjs";
import { token, digest } from "./password.mjs";
const name = "umbral_session";
export function reject(message, status = 400) {
  throw Object.assign(new Error(message), { httpStatus: status });
}
export async function current() {
  const value = (await cookies()).get(name)?.value;
  if (!value) return null;
  const [[u]] = await db().execute(
    "SELECT u.id,u.nick,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=? AND expires_at>UTC_TIMESTAMP()",
    [digest(value)],
  );
  return u || null;
}
export async function protect(admin = false) {
  const user = await current();
  if (!user) redirect("/acceso");
  if (admin && user.role !== "admin") redirect("/juego");
  return user;
}
export async function session(c, id) {
  const value = token();
  const old = (await cookies()).get(name)?.value;
  if (old)
    await c.execute("DELETE FROM sessions WHERE token_hash=?", [digest(old)]);
  await c.execute(
    "INSERT INTO sessions VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 30 DAY))",
    [digest(value), id],
  );
  await c.execute("UPDATE users SET last_login=UTC_TIMESTAMP() WHERE id=?", [
    id,
  ]);
  return value;
}
export async function setCookie(value) {
  const jar = await cookies();
  if (!value) {
    await db().execute("DELETE FROM sessions WHERE token_hash=?", [
      digest(jar.get(name)?.value || ""),
    ]);
  }
  jar.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.APP_URL?.startsWith("https://"),
    path: "/",
    maxAge: value ? 2592000 : 0,
  });
}
