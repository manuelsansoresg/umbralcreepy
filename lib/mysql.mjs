import mysql from "mysql2/promise";
// Hostinger inyecta una URL. En desarrollo se usan DB_*.
function connection() {
  if (process.env.DATABASE_URL) {
    const uri = new URL(process.env.DATABASE_URL);
    return {
      host: uri.hostname === "localhost" ? "127.0.0.1" : uri.hostname,
      port: Number(uri.port || 3306),
      user: decodeURIComponent(uri.username),
      password: decodeURIComponent(uri.password),
      database: decodeURIComponent(uri.pathname.slice(1)),
    };
  }
  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  };
}
export function progressState(state) {
  return typeof state === "string" ? JSON.parse(state) : state;
}
export function db() {
  return (globalThis.umbralPool ??= mysql.createPool({
    ...connection(),
    connectionLimit: 8,
    timezone: "Z",
    charset: "utf8mb4",
  }));
}
export async function tx(work) {
  const c = await db().getConnection();
  try {
    await c.beginTransaction();
    const result = await work(c);
    await c.commit();
    return result;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
