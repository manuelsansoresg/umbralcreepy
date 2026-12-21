import { createHmac, timingSafeEqual } from "node:crypto";
import { digest } from "./password.mjs";

// El enlace reutilizable y el original consumen la misma fila de invitations.
function signature(row) {
  const secret =
    process.env.INVITE_SECRET ||
    (process.env.DATABASE_URL
      ? decodeURIComponent(new URL(process.env.DATABASE_URL).password)
      : process.env.DB_PASSWORD);
  if (!secret) throw new Error("Configura INVITE_SECRET");
  return createHmac("sha256", secret)
    .update("umbral/invitation/v1/" + row.id + "/" + row.token_hash)
    .digest("hex");
}

export function invitationUrl(row) {
  return new URL(
    "/registro#" + row.id + "." + signature(row),
    process.env.APP_URL,
  ).href;
}

const active =
  "used_at IS NULL AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP()";
export async function activeById(connection, id) {
  const [[row]] = await connection.execute(
    "SELECT id,token_hash FROM invitations WHERE id=? AND " + active,
    [id],
  );
  return row;
}

export async function resolveInvitation(connection, value) {
  if (typeof value !== "string") return null;
  if (/^[a-f0-9]{64}$/.test(value)) return digest(value);
  const match = /^([1-9][0-9]{0,9})\.([a-f0-9]{64})$/.exec(value);
  if (!match) return null;
  const row = await activeById(connection, Number(match[1]));
  if (
    !row ||
    !timingSafeEqual(Buffer.from(signature(row)), Buffer.from(match[2]))
  )
    return null;
  return row.token_hash;
}
