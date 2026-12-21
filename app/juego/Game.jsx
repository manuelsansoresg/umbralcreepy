"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  Trophy,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings2,
  Eye,
  LockKeyhole,
  ArrowRight,
  Play,
  Pause,
  Timer,
  MessageCircleMore,
  Zap,
  X,
  Clapperboard,
  Smartphone,
  ChevronRight,
  RotateCcw,
  Plus,
  Check,
  SkipForward,
  Flag,
  Crown,
} from "lucide-react";

import { titles } from "../../lib/movies.mjs";
const ids = titles.map((_, i) => i);
import { moveLive } from "../../lib/live.mjs";
const pad = (n) => String(n).padStart(2, "0");
import Picture from "../Picture";
function Results({ players, replay, resume }) {
  const top = players[0]?.score || 0;
  const tied = top > 0 && players[1]?.score === top;
  let place = 1;
  return (
    <main className="results">
      <h1>
        RANKING <em>FINAL</em>
      </h1>
      <div className="chat">
        <Flag />
        Partida finalizada · {players.length}{" "}
        {players.length === 1 ? "participante" : "participantes"}
      </div>
      {top > 0 ? (
        <section className="champion">
          <Crown />
          <small>{tied ? "EMPATE EN PRIMER LUGAR" : "PRIMER LUGAR"}</small>
          <strong>
            {tied
              ? players.filter((p) => p.score === top).length + " líderes"
              : "@" + players[0].name}
          </strong>
          <span>
            {top} puntos{tied ? " por persona" : ""}
          </span>
        </section>
      ) : (
        <p>
          {players.length
            ? "Nadie sumó puntos en esta partida."
            : "La partida terminó sin participantes."}
        </p>
      )}
      <ol aria-label="Clasificación por puntos">
        {players.map((p, i) => {
          if (i && players[i - 1].score !== p.score) place = i + 1;
          return (
            <li key={p.id} className={p.score > 0 ? "place" + place : ""}>
              <span>{pad(place)}</span>
              <b>@{p.name}</b>
              {place <= 3 && p.score > 0 && <Trophy />}
              <span>{p.score} pts</span>
            </li>
          );
        })}
      </ol>
      <button className="primary" onClick={replay}>
        <RotateCcw />
        Nueva partida
      </button>
      <button className="skip" onClick={resume}>
        Volver a la ronda
      </button>
    </main>
  );
}
function Icon({ label, children, ...props }) {
  return (
    <button title={label} aria-label={label} {...props}>
      {children}
    </button>
  );
}
import { post } from "../client";
export default function Game({ user, initial, revision, accounts }) {
  const router = useRouter();
  const quick = !accounts;
  const pending = useRef(false);
  const [busy, wait] = useState(false);
  const [warning, warn] = useState("");
  const [version, versionSet] = useState(revision);
  const [g, set] = useState(initial),
    [modal, show] = useState(""),
    [name, type] = useState(""),
    [sound, mute] = useState(false),
    [full, expand] = useState(false),
    [vertical, cast] = useState(false);
  const [left, time] = useState(initial.duration),
    [running, run] = useState(false),
    [view, see] = useState(initial.step);
  const audio = useRef();
  const { order, index, step, open, players, winner, duration } = g,
    id = order[index],
    points = (3 - step) * 100,
    last = index === order.length - 1;
  async function act(move, player, value) {
    if (pending.current || warning) return;
    pending.current = true;
    try {
      let next;
      if (quick) next = moveLive(g, move, player, value);
      else {
        wait(true);
        const response = await post("live", {
          uid: user.id,
          revision: version,
          move,
          id: player?.id,
          value,
        });
        versionSet(response.revision);
        next = response.state;
      }
      if (!next) return;
      set(next);
      if (["next", "restart", "hint", "duration"].includes(move)) {
        time(next.duration);
        see(next.step);
      }
      if (move !== "hint" && move !== "add") run(false);
      if (!["add", "duration"].includes(move)) show("");
      if (move === "add" || move === "award") type("");
      if (next.finished) tone(660);
      else if (move === "award") tone(540);
      else if (move === "reveal") tone(220);
      else if (["next", "restart", "hint"].includes(move)) tone();
    } catch (e) {
      show("");
      run(false);
      warn(e.message);
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  function tone(f = 100, force = false) {
    if ((!sound && !force) || !window.AudioContext) return;
    const ctx = (audio.current ??= new AudioContext());
    ctx.resume();
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime;
    osc.frequency.value = f;
    osc.frequency.exponentialRampToValueAtTime(f * 0.35, now + 0.55);
    gain.gain.value = 0.25;
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(now + 0.72);
  }
  useEffect(() => {
    function restore(event) {
      if (event.persisted) location.reload();
    }
    window.addEventListener("pageshow", restore);
    const change = () => expand(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  useEffect(() => {
    if (!running || modal) return;
    const t = setTimeout(() => {
      time(left - 1);
      if (left <= 4) tone(left === 1 ? 75 : 440);
      if (left <= 1) run(false);
    }, 1000);
    return () => clearTimeout(t);
  }, [left, running, modal, sound]);
  function clock() {
    if (open) return;
    if (!left) time(duration);
    run(!running);
  }
  const reveal = () => act("reveal");
  const finish = () => act("finish");
  function next() {
    if (open) act(last ? "finish" : "next");
    else act(step < 2 ? "hint" : "reveal");
  }
  function panel(title) {
    type("");
    show(title);
  }
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        if (modal) show("");
        else cast(false);
        return;
      }
      if (modal || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key.toLowerCase() === "v") {
        cast(!vertical);
        return;
      }
      if (g.finished) return;
      if (e.key.toLowerCase() === "f") finish();
      if (e.code === "Space") {
        e.preventDefault();
        clock();
      }
      if (e.key === "ArrowRight") next();
      if (e.key.toLowerCase() === "r" && !open) reveal();

      if (e.key.toLowerCase() === "g" && open && !winner) panel("Ganador");
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const award = modal === "Ganador";
  const clean = name.trim().replace(/^@+/, "").trim();
  const search = clean.toLowerCase();
  const matches =
    (modal === "Ranking" || award ? accounts : null)?.filter(
      (a) =>
        a.name.toLowerCase().includes(search) &&
        (award || !players.some((p) => p.id === a.id)),
    ) || [];
  const exact = matches.find((a) => a.name.toLowerCase() === search);
  function save(person) {
    if (!person) return;
    act(award ? "award" : "add", person);
  }
  const submitPlayer = quick
    ? clean
      ? { id: search, name: clean }
      : null
    : exact;
  const winningName = players.find((p) => p.id === winner)?.name;
  return (
    <div className={vertical ? "screen vertical" : "screen"}>
      <div className="embers">
        {Array.from({ length: 44 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              animationDelay: -i * 0.81 + "s",
              animationDuration: 6 + (i % 9) + "s",
            }}
          />
        ))}
      </div>
      {busy && (
        <div className="livePending" role="status">
          Guardando…
        </div>
      )}
      {warning && (
        <div className="notice" role="alert">
          No se pudo confirmar el cambio. {warning}{" "}
          <a href="/live?modo=registrados">Recargar</a>
        </div>
      )}
      <header>
        <a
          className="homeLink"
          href="/"
          aria-label="Volver al inicio"
          title="Volver al inicio"
        >
          <img src="/umbralcreepy.webp" alt="Umbral Creepy" />
        </a>
        <span className="divider" />
        <div className="round">
          <Clapperboard /> RONDA <b>{pad(index + 1)}</b>
          <span>/ {order.length}</span>
        </div>
        <a className="liveModeTag" href="/live" title="Cambiar modo LIVE">
          {quick ? "Rápida" : "Registrados"}
        </a>
        <nav>
          {!g.finished && (
            <button
              className="ranking"
              aria-label="Ranking"
              onClick={() => panel("Ranking")}
            >
              <Trophy />
              <span>Ranking</span>
            </button>
          )}
          <Icon
            label={sound ? "Silenciar" : "Activar sonido"}
            onClick={() => {
              if (!sound) tone(180, true);
              mute(!sound);
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </Icon>
          <Icon label="Configuración" onClick={() => panel("Configuración")}>
            <Settings2 />
          </Icon>
          <Icon
            label="Pantalla completa"
            onClick={async () => {
              try {
                if (full) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                panel("Configuración");
              }
            }}
          >
            {full ? <Minimize /> : <Maximize />}
          </Icon>
        </nav>
      </header>
      {g.finished ? (
        <Results
          players={players}
          replay={() => panel("Nueva partida")}
          resume={() => act("resume")}
        />
      ) : (
        <main>
          <h1>
            ADIVINA LA <em>PELÍCULA</em>
          </h1>
          <div className="chat">
            <MessageCircleMore /> Escribe tu respuesta en el chat
          </div>
          <section className="stage">
            <div className="film" key={id + "-" + view}>
              <Picture id={id} clue={view} />
            </div>
            <div className="shade" />
            <span className="badge">
              <i /> PISTA {pad(view + 1)} <span>/ 03</span>
            </span>
            {!open && (
              <button
                className={"timer " + (left <= 5 ? "warn" : "")}
                onClick={clock}
                title="Iniciar o pausar (espacio)"
              >
                <Timer /> {pad(Math.floor(left / 60))}:{pad(left % 60)}{" "}
                {running ? <Pause /> : <Play />}
              </button>
            )}
            {!open && (
              <div className="points">
                <Zap fill="currentColor" /> {points} PTS
              </div>
            )}
            {open && (
              <div className="answer">
                <small>LA PELÍCULA ES</small>
                <strong>{titles[id]}</strong>
                {winner ? (
                  <div className="won">
                    <Trophy /> @{winningName} +{points}{" "}
                    <Icon label="Deshacer" onClick={() => act("undo")}>
                      <RotateCcw />
                    </Icon>
                  </div>
                ) : (
                  <button onClick={() => panel("Ganador")}>
                    <Trophy />
                    Asignar {points} puntos
                  </button>
                )}
              </div>
            )}
            {!open && !left && <div className="timeout">Tiempo agotado</div>}
            {!open && (
              <div
                className="progress"
                style={{ width: (left / duration) * 100 + "%" }}
              />
            )}
          </section>
          <div className="reel">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                className={i === view ? "active" : ""}
                disabled={i > step && !open}
                onClick={() => see(i)}
              >
                {i <= step || open ? (
                  <>
                    <Picture id={id} clue={i} />
                    <Check />
                  </>
                ) : (
                  <LockKeyhole />
                )}{" "}
                PISTA {pad(i + 1)}
              </button>
            ))}
          </div>
          <div className="controls">
            {!open && step < 2 && (
              <button className="primary" onClick={next}>
                Siguiente pista <ArrowRight />
              </button>
            )}
            {!open && (
              <button className={step === 2 ? "primary" : ""} onClick={reveal}>
                <Eye /> Revelar película
              </button>
            )}
            {open && (
              <button className="primary" onClick={next}>
                {last ? "Finalizar partida" : "Siguiente película"}
                <ArrowRight />
              </button>
            )}
          </div>
          <div className="endActions">
            {!open && !last && (
              <button className="skip" onClick={() => act("next")}>
                <SkipForward /> Saltar película
              </button>
            )}
            {!(open && last) && (
              <button
                className="skip finish"
                title="Finalizar partida (F)"
                onClick={finish}
              >
                <Flag />
                Finalizar partida
              </button>
            )}
          </div>
        </main>
      )}
      {vertical && (
        <button className="exit" onClick={() => cast(false)}>
          Salir de vertical
        </button>
      )}
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <article role="dialog" aria-modal="true">
            <Icon className="close" label="Cerrar" onClick={() => show("")}>
              <X />
            </Icon>
            <h2>{modal}</h2>
            {modal === "Configuración" ? (
              <>
                <a className="panelReturn" href="/live">
                  Cambiar modo LIVE
                </a>
                <a className="panelReturn" href="/admin">
                  Volver al panel de @{user.nick}
                </a>
                <p>Segundos por pista</p>
                <div className="options">
                  {[15, 30, 45, 60].map((n) => (
                    <button
                      key={n}
                      className={duration === n ? "primary" : ""}
                      onClick={() => act("duration", null, n)}
                    >
                      {n}s
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    cast(true);
                    show("");
                  }}
                >
                  <Smartphone /> Vista TikTok 9:16
                </button>
                <p>
                  Espacio inicia o pausa el reloj. Usa → para avanzar, R para
                  revelar, G para asignar puntos tras revelar y V para entrar o
                  salir de la vista vertical. Pulsa F para finalizar y mostrar
                  el ranking.
                </p>
                <p>
                  Da 300, 200 o 100 puntos al primer acierto del chat. El reloj
                  es una guía. Tú decides cuándo avanzar.
                </p>
                <button onClick={() => panel("Nueva partida")}>
                  <RotateCcw /> Nueva partida
                </button>
              </>
            ) : modal === "Nueva partida" ? (
              <>
                <p>
                  Se mezclarán las {ids.length} películas y volverás a la ronda
                  1.
                </p>
                <p>
                  {quick
                    ? "Se borrarán los nombres y puntos de esta partida."
                    : "El ranking de la partida volverá a cero. Cada cuenta conservará sus puntos LIVE."}
                </p>
                <button className="primary" onClick={() => act("restart")}>
                  Empezar de cero
                </button>
              </>
            ) : (
              <>
                <p>
                  {quick
                    ? "Partida rápida · Los puntos se borran al salir o recargar."
                    : "Solo cuentas registradas · Puntos guardados por nick."}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(submitPlayer);
                  }}
                >
                  <input
                    autoComplete="off"
                    autoFocus
                    aria-label={quick ? "Nombre del chat" : "Buscar nick"}
                    placeholder={
                      quick ? "@usuario de TikTok" : "Buscar nick registrado"
                    }
                    value={name}
                    onChange={(e) => type(e.target.value)}
                    maxLength={24}
                  />
                  <button
                    aria-label={
                      award ? "Asignar puntos" : "Añadir participante"
                    }
                    className="primary"
                    disabled={!submitPlayer || busy}
                  >
                    {award ? "+" + points : <Plus />}
                  </button>
                </form>
                {!quick && (
                  <>
                    <button
                      className="refreshRoster"
                      onClick={() => router.refresh()}
                      disabled={busy}
                    >
                      <RotateCcw size={15} />
                      Actualizar usuarios
                    </button>
                    <div className="roster">
                      {matches.slice(0, 20).map((p) => (
                        <button
                          key={p.id}
                          disabled={busy}
                          onClick={() => save(p)}
                        >
                          @{p.name}{" "}
                          {award ? <b>+{points}</b> : <Plus size={16} />}
                        </button>
                      ))}
                    </div>
                    {!matches.length && (
                      <p>
                        {search
                          ? "No hay coincidencias disponibles."
                          : "Todos los usuarios están en la partida."}
                      </p>
                    )}
                    {matches.length > 20 && (
                      <p>Escribe más letras para filtrar los resultados.</p>
                    )}
                  </>
                )}
                {quick && !players.length && (
                  <p>
                    {award
                      ? "Escribe el nombre de quien acertó primero."
                      : "Añade nombres del chat aquí o al revelar la película."}
                  </p>
                )}
                {players.length > 0 && <h3>Ranking de esta partida</h3>}
                {players.map((p, i) => (
                  <button
                    className="player"
                    key={p.id}
                    disabled={!award || busy}
                    onClick={() => save(p)}
                  >
                    {i === 0 && p.score > 0 ? <Trophy /> : pad(i + 1)} @{p.name}{" "}
                    <b>{p.score} pts</b>
                    {award && <ChevronRight />}
                  </button>
                ))}
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
