"use client";
import { useState } from "react";
import { ArrowRight, Trophy, Flag, Eye, Zap, LockKeyhole } from "lucide-react";
import Account from "../Account";
import Picture from "../Picture";
import { post } from "../client";
export default function Solo({ user, initial, livePoints }) {
  const [game, set] = useState(initial),
    [answer, type] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [view, see] = useState(initial.step),
    [feedback, say] = useState("");
  const {
    id,
    step,
    index,
    open,
    score,
    won,
    title,
    total,
    finished,
    hits,
    badges,
  } = game;
  async function play(move) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      const next = await post("solo", {
        uid: user.id,
        revision: game.revision,
        answer,
        move,
      });
      say(
        move === "guess" && !next.open
          ? "No era esa. Prueba con la siguiente pista."
          : "",
      );
      type("");
      see(next.step);
      set(next);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="screen solo">
      <Account user={user} section="solo" />
      <main>
        <h1>
          {finished ? (
            <>
              Tus <em>resultados</em>
            </>
          ) : (
            <>
              Adivina la <em>película</em>
            </>
          )}
        </h1>
        <div className="stats">
          <span>
            Ronda {index + 1} / {total}
          </span>
          <span>
            <Trophy />
            {hits} aciertos
          </span>
          <b>{score} pts</b>
        </div>
        {!finished ? (
          <>
            <section className="stage">
              <div className="film" key={id + "-" + view}>
                <Picture id={id} clue={view} />
              </div>
              <div className="shade" />
              {!open ? (
                <>
                  <span className="badge">Pista {view + 1} / 3</span>
                  <div className="points">
                    <Zap />
                    {(3 - step) * 100} PTS
                  </div>
                </>
              ) : (
                <div className="answer">
                  <small>
                    {won ? "¡Acertaste! +" + won + " puntos" : "La película es"}
                  </small>
                  <strong>{title}</strong>
                </div>
              )}
            </section>
            {!open ? (
              <>
                <div className="reel">
                  {[0, 1, 2].map((i) => (
                    <button
                      key={i}
                      className={view === i ? "active" : ""}
                      disabled={i > step}
                      onClick={() => see(i)}
                    >
                      {i > step ? (
                        <LockKeyhole />
                      ) : (
                        <Picture id={id} clue={i} />
                      )}
                      PISTA {i + 1}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    play("guess");
                  }}
                >
                  <input
                    required
                    autoComplete="off"
                    aria-label="Tu respuesta"
                    value={answer}
                    onChange={(e) => type(e.target.value)}
                    maxLength={160}
                    placeholder="Escribe el nombre de la película"
                  />
                  <button disabled={busy || !answer.trim()} className="primary">
                    Responder
                  </button>
                </form>
                <p aria-live="polite">
                  {feedback ||
                    "Cada error descubre otra pista y reduce el premio. Tienes tres intentos."}
                </p>
                <div className="soloActions">
                  {step < 2 && (
                    <button disabled={busy} onClick={() => play("hint")}>
                      Otra pista <ArrowRight />
                    </button>
                  )}
                  <button disabled={busy} onClick={() => play("skip")}>
                    <Eye />
                    Revelar
                  </button>
                </div>
              </>
            ) : (
              <button
                className="primary advance"
                disabled={busy}
                onClick={() => play("next")}
              >
                {index === total - 1 ? "Ver resultados" : "Siguiente película"}
                <ArrowRight />
              </button>
            )}
            <button
              className="skip"
              onClick={() => play("finish")}
              disabled={busy}
            >
              <Flag />
              Finalizar partida
            </button>
          </>
        ) : (
          <button
            className="primary advance"
            disabled={busy}
            onClick={() => play("restart")}
          >
            Nueva partida
          </button>
        )}
        {error && (
          <p role="alert">
            {error} <a href="/juego">Recargar</a>
          </p>
        )}
        {finished && (
          <section className="gameBadges">
            <h2>Ranking por nick</h2>
            <p>
              {game.ranking.length
                ? "Los 20 mejores puntajes acumulados, contando el mejor acierto por película."
                : "Todavía no hay aciertos registrados."}
            </p>
            {game.ranking.map((p) => (
              <div className="inviteRecord" key={p.nick}>
                <span>
                  {p.position}. @{p.nick}
                </span>
                <b>{p.score} pts</b>
              </div>
            ))}
          </section>
        )}
        <details className="gameBadges" open={finished}>
          <summary>
            <Trophy />
            Logros de @{user.nick} · {badges.length} / {total}
          </summary>
          <p>Puntos LIVE acumulados · {livePoints} pts</p>
          <p>Tu mejor resultado por película se conserva entre partidas.</p>
          {badges.map((b) => (
            <div className="inviteRecord" key={b.title}>
              <span>{b.title}</span>
              <b>{b.points} pts</b>
            </div>
          ))}
        </details>
      </main>
    </div>
  );
}
