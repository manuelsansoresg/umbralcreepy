import { readFile } from "node:fs/promises";
import { db } from "../lib/mysql.mjs";
import { hash } from "../lib/password.mjs";
const pool = db();
try {
  const sql = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  for (const statement of sql.split(";"))
    if (statement.trim()) await pool.query(statement);
  const {
    ADMIN_NICK: nick,
    ADMIN_EMAIL: email,
    ADMIN_PASSWORD: password,
  } = process.env;
  if (nick && email && password) {
    const [rows] = await pool.execute(
      "SELECT nick,email,role FROM users WHERE nick=? OR email=?",
      [nick, email],
    );
    if (!rows.length)
      await pool.execute(
        "INSERT INTO users(nick,email,password_hash,role) VALUES(?,?,?,'admin')",
        [nick, email, await hash(password)],
      );
    else if (
      rows.length !== 1 ||
      rows[0].nick !== nick ||
      rows[0].email !== email ||
      rows[0].role !== "admin"
    )
      throw Error("Cuenta existente en conflicto");
  }
  console.log("Tablas preparadas");
} finally {
  await pool.end();
}
