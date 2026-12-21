"use client";
import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { Link2, Copy, Share2, Trash2, Ban, Check } from "lucide-react";
import { post } from "../client";

export default function Invites({ uid, links, local }) {
  const [selected, select] = useState(null);
  const [message, say] = useState("");
  const [confirm, ask] = useState(null);
  const [loading, wait] = useState(false);
  const [refreshing, transition] = useTransition();
  const router = useRouter();
  const list = useRef(null);
  const busy = loading || refreshing;
  const refresh = () => transition(() => router.refresh());

  async function change(action, id) {
    if (busy) return;
    wait(true);
    say("");
    ask(null);
    try {
      const data = await post(action, { uid, id });
      if (action === "invite") {
        select(data);
        say("Invitación #" + data.id + " creada.");
        if (list.current) list.current.scrollTop = 0;
      } else {
        if (selected?.id === id) select(null);
        say(
          "Invitación #" +
            id +
            (action === "revoke" ? " revocada." : " eliminada."),
        );
      }
      refresh();
    } catch (e) {
      say(e.message);
      refresh();
    } finally {
      wait(false);
    }
  }

  async function openLink(id, copy = false) {
    if (busy) return;
    ask(null);
    say("");
    if (!copy && selected?.id === id) {
      select(null);
      return;
    }
    select(null);
    wait(true);
    try {
      const request = post("invite-link", { uid, id });
      // Safari necesita que la escritura se inicie dentro del clic.
      let writing;
      if (copy && navigator.clipboard?.write && window.ClipboardItem) {
        try {
          writing = navigator.clipboard
            .write([
              new ClipboardItem({
                "text/plain": request.then(
                  ({ url }) => new Blob([url], { type: "text/plain" }),
                ),
              }),
            ])
            .then(
              () => true,
              () => false,
            );
        } catch {}
      }
      const data = await request;
      select(data);
      if (copy) {
        try {
          if (!(await writing)) await navigator.clipboard.writeText(data.url);
          say("Enlace de la invitación #" + id + " copiado.");
        } catch {
          say(
            "Selecciona el enlace de la invitación #" +
              id +
              " y cópialo manualmente.",
          );
        }
      }
    } catch (e) {
      say(e.message);
      refresh();
    } finally {
      wait(false);
    }
  }

  async function share({ id, url }) {
    if (!navigator.share) return openLink(id, true);
    try {
      await navigator.share({
        title: "Umbral Creepy",
        text: "Te invito a jugar Adivina la película",
        url,
      });
    } catch (e) {
      if (e.name !== "AbortError")
        say("Usa Copiar para compartir la invitación #" + id + ".");
    }
  }

  return (
    <section className="glass invitations">
      <h2>Invitaciones</h2>
      <p>
        Cada enlace permite un registro durante 7 días. Elige una invitación
        activa para ver o copiar su enlace.
      </p>
      {local && (
        <p className="notice">
          Modo local · Los enlaces solo funcionan en esta computadora.
        </p>
      )}
      <button
        disabled={busy}
        className="primary"
        onClick={() => change("invite")}
      >
        <Link2 />
        Generar invitación
      </button>
      <div role="status">{message}</div>
      <h3>Historial de invitaciones ({links.length})</h3>
      {!links.length && <p>Aún no hay invitaciones.</p>}
      <div ref={list} className="inviteList">
        {links.map((l) => {
          const active = l.status === "Activa";
          const shown = active && selected?.id === l.id;
          const decision = confirm?.id === l.id && confirm;
          const deleting = decision?.action === "delete-invite";
          return (
            <section
              className={"inviteCard" + (shown ? " selectedInvite" : "")}
              key={l.id}
              aria-label={"Invitación #" + l.id}
            >
              <div className="inviteHead">
                <strong>#{l.id}</strong>
                <span className={active ? "validInvite" : ""}>{l.status}</span>
                <small>
                  {l.nick
                    ? "Usada por @" + l.nick
                    : (l.status === "Vencida" ? "Venció " : "Vence ") +
                      l.expires +
                      " UTC"}
                </small>
              </div>
              <div className="inviteTools">
                {active && (
                  <>
                    <button
                      disabled={busy}
                      aria-expanded={shown}
                      onClick={() => openLink(l.id)}
                    >
                      <Link2 />
                      {shown ? "Ocultar" : "Ver enlace"}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => openLink(l.id, true)}
                    >
                      <Copy />
                      Copiar
                    </button>
                    {shown && (
                      <button disabled={busy} onClick={() => share(selected)}>
                        <Share2 />
                        Compartir
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => ask({ id: l.id, action: "revoke" })}
                    >
                      <Ban />
                      Revocar
                    </button>
                  </>
                )}
                <button
                  className="removeInvite"
                  disabled={busy}
                  onClick={() => ask({ id: l.id, action: "delete-invite" })}
                >
                  <Trash2 />
                  Eliminar
                </button>
              </div>
              {shown && (
                <label className="inviteUrl">
                  Enlace de la invitación #{l.id}
                  <input
                    readOnly
                    onFocus={(e) => e.target.select()}
                    value={selected.url}
                  />
                </label>
              )}
              {decision && (
                <div
                  className="inviteConfirm"
                  role="group"
                  aria-label={"Confirmar acción para #" + l.id}
                >
                  <p>
                    {deleting
                      ? "¿Eliminar la invitación #" +
                        l.id +
                        " del historial? " +
                        (active ? "El enlace dejará de funcionar. " : "") +
                        "Esta acción no se puede deshacer. Las cuentas y los puntos se conservan."
                      : "¿Revocar la invitación #" +
                        l.id +
                        "? El enlace dejará de funcionar y la invitación seguirá en el historial."}
                  </p>
                  <div className="inviteTools">
                    <button onClick={() => ask(null)}>Cancelar</button>
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => change(decision.action, l.id)}
                    >
                      <Check />
                      {deleting ? "Eliminar" : "Revocar"} #{l.id}
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}
