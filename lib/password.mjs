import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
export const token = () => randomBytes(32).toString("hex");
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export async function hash(password, salt = token()) {
  const key = await derive(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 67108864,
  });
  return salt + ":" + key.toString("hex");
}
export async function matches(password, stored) {
  const candidate = await hash(password, stored.split(":")[0]);
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(stored));
}
