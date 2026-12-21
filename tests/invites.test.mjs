import test from "node:test";
import assert from "node:assert/strict";
import { invitationUrl, resolveInvitation } from "../lib/invites.mjs";
import { digest, token } from "../lib/password.mjs";

process.env.INVITE_SECRET = token();
process.env.APP_URL = "https://example.test";
const original = token();
const rows = new Map([
  [5, { id: 5, token_hash: digest(original) }],
  [8, { id: 8, token_hash: digest(token()) }],
]);
const db = { execute: async (_, [id]) => [[rows.get(id)]] };
const link = (id) => new URL(invitationUrl(rows.get(id))).hash.slice(1);
test("Cada número recupera un enlace estable que corresponde a su fila", async () => {
  const a = link(5),
    b = link(8);
  assert.equal(link(5), a);
  assert.notEqual(a, b);
  assert.equal(await resolveInvitation(db, a), rows.get(5).token_hash);
  assert.equal(await resolveInvitation(db, b), rows.get(8).token_hash);
  assert.equal(await resolveInvitation(db, original), rows.get(5).token_hash);
});
test("No se acepta un enlace de otra fila o de una invitación inactiva", async () => {
  assert.equal(await resolveInvitation(db, "8." + link(5).split(".")[1]), null);
  assert.equal(
    await resolveInvitation({ execute: async () => [[]] }, link(5)),
    null,
  );
  assert.equal(await resolveInvitation(db, ""), null);
});
