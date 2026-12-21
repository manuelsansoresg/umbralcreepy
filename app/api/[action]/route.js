import {
  activeById,
  invitationUrl,
  resolveInvitation,
} from "../../../lib/invites.mjs";
import { db, tx } from "../../../lib/mysql.mjs";
import { hash, matches, token, digest } from "../../../lib/password.mjs";
import { current, session, setCookie, reject } from "../../../lib/session";
import { solo } from "../../../lib/solo";
import { registered } from "../../../lib/registered";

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
    const key = await resolveInvitation(db(), b.invite);
    if (!key) reject("La invitación ya no está disponible.", 403);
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
    return tx(async (c) => {
      const token_hash = digest(token());
      const [r] = await c.execute(
        "INSERT INTO invitations(token_hash,created_by,expires_at) VALUES(?,?,UTC_TIMESTAMP()+INTERVAL 7 DAY)",
        [token_hash, u.id],
      );
      const id = r.insertId;
      return { id, url: invitationUrl({ id, token_hash }) };
    });
  }
  if (
    ["invite-link", "revoke", "delete-invite"].includes(action) &&
    (!Number.isSafeInteger(b.id) || b.id < 1)
  )
    reject("Selecciona una invitación.");
  if (action === "invite-link") {
    const row = await activeById(db(), b.id);
    if (!row) reject("La invitación ya no está disponible.", 409);
    return { id: row.id, url: invitationUrl(row) };
  }
  if (action === "delete-invite") {
    const [r] = await db().execute("DELETE FROM invitations WHERE id=?", [
      b.id,
    ]);
    if (!r.affectedRows) reject("La invitación ya se eliminó.", 409);
    return { id: b.id };
  }
  if (action === "revoke") {
    const [r] = await db().execute(
      "UPDATE invitations SET revoked_at=UTC_TIMESTAMP() WHERE id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP()",
      [Number(b.id)],
    );
    if (!r.affectedRows) reject("La invitación ya no está disponible.", 409);
    return {};
  }
  if (action === "live") return registered(u.id, b);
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
    if (raw.length > 2048) reject("Solicitud demasiado larga.", 413);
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
