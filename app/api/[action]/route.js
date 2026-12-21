import { db, tx } from "../../../lib/mysql.mjs";
import { hash, matches, token, digest } from "../../../lib/password.mjs";
import { current, session, setCookie, reject } from "../../../lib/session";
import { solo } from "../../../lib/solo";
import { titles } from "../../../lib/movies.mjs";

async function limit(key) {
  const pool = db(),
    bucket = digest(key);
  await pool.execute(
    "INSERT INTO login_limits VALUES(?,1,UTC_TIMESTAMP()+INTERVAL 15 MINUTE) ON DUPLICATE KEY UPDATE attempts=IF(expires_at<=UTC_TIMESTAMP(),1,attempts+1),expires_at=IF(expires_at<=UTC_TIMESTAMP(),UTC_TIMESTAMP()+INTERVAL 15 MINUTE,expires_at)",
    [bucket],
  );
  const [[r]] = await pool.execute(
    "SELECT attempts FROM login_limits WHERE bucket=?",
    [bucket],
  );
  if (r.attempts > 10) reject("Demasiados intentos. Espera 15 minutos.", 429);
}
const validInvite =
  "SELECT id FROM invitations WHERE token_hash=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP()";
async function access(action, b) {
  const password = b.password;
  if (
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 128
  )
    reject("La contraseña debe tener entre 10 y 128 caracteres.");
  let value,
    role = "player";
  if (action === "login") {
    const login = String(b.login || "")
      .trim()
      .toLowerCase();
    if (!login || login.length > 254) reject("Indica tu correo o nick.");
    await limit(login);
    const [[u]] = await db().execute(
      "SELECT id,password_hash,role FROM users WHERE email=? OR nick=?",
      [login, login],
    );
    const ok = await matches(
      password,
      u?.password_hash || "0".repeat(64) + ":" + "0".repeat(128),
    );
    if (!u || !ok) reject("Datos de acceso incorrectos.", 401);
    role = u.role;
    value = await tx(async (c) => {
      await c.execute("DELETE FROM login_limits WHERE bucket=?", [
        digest(login),
      ]);
      return session(c, u.id);
    });
  } else {
    const email = String(b.email || "")
        .trim()
        .toLowerCase(),
      nick = String(b.nick || "").trim();
    if (
      email.length > 254 ||
      !/^\S+@[^@\s]+\.[^@\s]+$/.test(email) ||
      email.split("@").length !== 2
    )
      reject("Revisa tu correo.");
    if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(nick))
      reject("Usa de 3 a 24 letras, números, puntos o guiones para tu nick.");
    const key = digest(String(b.invite || ""));
    if (!(await db().execute(validInvite, [key]))[0].length)
      reject("La invitación ya no está disponible.", 403);
    const encrypted = await hash(password);
    value = await tx(async (c) => {
      const [[invite]] = await c.execute(validInvite + " FOR UPDATE", [key]);
      if (!invite) reject("La invitación ya no está disponible.", 403);
      const [r] = await c.execute(
        "INSERT INTO users(email,nick,password_hash) VALUES(?,?,?)",
        [email, nick, encrypted],
      );
      await c.execute(
        "UPDATE invitations SET used_by=?, used_at=UTC_TIMESTAMP() WHERE id=?",
        [r.insertId, invite.id],
      );
      return session(c, r.insertId);
    });
  }
  await setCookie(value);
  return { role };
}
async function handle(action, b) {
  if (action === "login" || action === "register") return access(action, b);
  if (action === "logout") {
    await setCookie("");
    return {};
  }
  const u = await current();
  if (!u) reject("Sesión vencida. Vuelve a ingresar.", 401);
  if (b.uid !== u.id) reject("La cuenta cambió. Recarga la página.", 409);
  if (action === "solo") return solo(u.id, b);
  if (u.role !== "admin") reject("Acceso exclusivo del administrador.", 403);
  if (action === "invite") {
    const raw = token();
    await db().execute(
      "INSERT INTO invitations(token_hash,created_by,expires_at) VALUES(?,?,UTC_TIMESTAMP()+INTERVAL 7 DAY)",
      [digest(raw), u.id],
    );
    return { url: new URL("/registro#" + raw, process.env.APP_URL).href };
  }
  if (action === "revoke") {
    const [r] = await db().execute(
      "UPDATE invitations SET revoked_at=UTC_TIMESTAMP() WHERE id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP()",
      [Number(b.id)],
    );
    if (!r.affectedRows) reject("La invitación ya no está disponible.", 409);
    return {};
  }
  if (action === "live") {
    const g = b.game;
    if (
      !g ||
      !Array.isArray(g.order) ||
      g.order.length !== titles.length ||
      new Set(g.order).size !== titles.length ||
      !g.order.every((i) => Number.isInteger(i) && titles[i]) ||
      !Number.isInteger(g.index) ||
      !titles[g.index] ||
      ![0, 1, 2].includes(g.step) ||
      ![15, 30, 45, 60].includes(g.duration) ||
      !Array.isArray(g.players) ||
      !g.players.every(
        (p) => typeof p.name === "string" && Number.isSafeInteger(p.score),
      )
    )
      reject("Partida no válida.");
    const json = JSON.stringify(g);
    if (!b.revision)
      await db().execute(
        "INSERT INTO progress(user_id,mode,state) VALUES(?,'live',?)",
        [u.id, json],
      );
    else {
      const [r] = await db().execute(
        "UPDATE progress SET state=?,revision=revision+1 WHERE user_id=? AND mode='live' AND revision=?",
        [json, u.id, b.revision],
      );
      if (!r.affectedRows)
        reject("Hay otra partida abierta. Recarga para sincronizar.", 409);
    }
    return { revision: b.revision + 1 };
  }
  reject("Acción desconocida.", 404);
}
export async function POST(req, { params }) {
  try {
    if (
      req.headers.get("origin") !== new URL(process.env.APP_URL).origin ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      reject("Origen inválido.", 403);
    const { action } = await params;
    const raw = await req.text();
    if (raw.length > (action === "live" ? 60000 : 2048))
      reject("Solicitud demasiado larga.", 413);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object") reject("Datos inválidos.");
    return Response.json(await handle(action, body), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY")
      return Response.json(
        {
          error: "El correo o el nick ya está registrado, o la partida cambió.",
        },
        { status: 409 },
      );
    if (e instanceof SyntaxError)
      return Response.json({ error: "Datos inválidos." }, { status: 400 });
    if (!e.httpStatus) console.error("Error en la API", e.code);
    return Response.json(
      { error: e.httpStatus ? e.message : "No se pudo procesar la solicitud." },
      { status: e.httpStatus || 500 },
    );
  }
}
