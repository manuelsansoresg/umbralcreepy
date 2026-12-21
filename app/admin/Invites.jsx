"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Copy, Share2 } from "lucide-react";
import { post } from "../client";
export default function Invites({ uid, links, local }) {
  const [url, set] = useState(""),
    [status, say] = useState(""),
    [busy, wait] = useState(false);
  const router = useRouter();
  async function change(id) {
    wait(true);
    say("");
    try {
      const data = await post(id ? "revoke" : "invite", { uid, id });
      set(data.url || "");
      router.refresh();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  async function share(native) {
    try {
      if (native && navigator.share)
        await navigator.share({
          title: "Umbral Creepy",
          text: "Te invito a jugar Adivina la película",
          url,
        });
      else {
        await navigator.clipboard.writeText(url);
        say("Enlace copiado.");
      }
    } catch (e) {
      if (e.name !== "AbortError")
        say("Selecciona el enlace y cópialo manualmente.");
    }
  }
  return (
    <section className="glass">
      <h2>Invitaciones</h2>
      <p>
        Cada enlace permite un registro durante 7 días. Guarda el enlace al
        generarlo. Solo se muestra una vez.
      </p>
      {local && (
        <p className="notice">
          Modo local · Los enlaces solo funcionan en esta computadora.
        </p>
      )}
      <button disabled={busy} className="primary" onClick={() => change()}>
        <Link2 />
        Generar invitación
      </button>
      {url && (
        <div className="inviteRow">
          <input
            readOnly
            aria-label="Enlace de invitación"
            onFocus={(e) => e.target.select()}
            value={url}
          />
          <button onClick={() => share(false)}>
            <Copy />
            Copiar
          </button>
          <button onClick={() => share(true)}>
            <Share2 />
            Compartir
          </button>
        </div>
      )}
      <div role="status">{status}</div>
      {links.length > 0 && (
        <details open>
          <summary>Historial de invitaciones ({links.length})</summary>
          <div className="scrollTable">
            {links.map((l) => (
              <div className="inviteRecord" key={l.id}>
                <b>
                  #{l.id} · {l.status}
                </b>
                <span>
                  {l.nick ? "@" + l.nick : "Vence el " + l.expires + " UTC"}
                </span>
                {l.status === "Activa" && (
                  <button disabled={busy} onClick={() => change(l.id)}>
                    Revocar
                  </button>
                )}
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
