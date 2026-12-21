"use client";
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
function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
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
            <li key={p.name} className={p.score > 0 ? "place" + place : ""}>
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
const initial = {
  order: ids,
  index: 0,
  step: 0,
  open: false,
  players: [],
  winner: "",
  duration: 30,
  finished: false,
};
function Icon({ label, children, ...props }) {
  return (
    <button title={label} aria-label={label} {...props}>
      {children}
    </button>
  );
}
import { post } from "../client";
export default function Game({ user, saved: record }) {
  const revision = useRef(record?.revision || 0),
    queue = useRef(Promise.resolve()),
    halted = useRef(false);
  const [warning, warn] = useState("");

  const [g, set] = useState(initial),
    [ready, init] = useState(false),
    [modal, show] = useState(""),
    [name, type] = useState(""),
    [sound, mute] = useState(false),
    [full, expand] = useState(false),
    [vertical, cast] = useState(false);
  const [left, time] = useState(30),
    [running, run] = useState(false),
    [view, see] = useState(0);
  const audio = useRef();
  const { order, index, step, open, players, winner, duration } = g,
    id = order[index],
    points = (3 - step) * 100,
    last = index === order.length - 1;
  function update(data) {
    set((old) => ({ ...old, ...data }));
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
    try {
      const saved =
        record?.state || JSON.parse(localStorage.umbralV1 || "null");
      // Mantén la ronda actual, las jugadas y su puntuación al ampliar el catálogo.
      const previous = saved?.order;
      const valid =
        Array.isArray(previous) &&
        ids.includes(saved.index) &&
        saved.index < previous.length &&
        new Set(previous).size === previous.length &&
        previous.every((id) => ids.includes(id));
      const game = valid
        ? { ...initial, ...saved }
        : { ...initial, order: [0, ...shuffle(ids.slice(1))] };
      if (valid && previous.length < ids.length) {
        const cut = saved.index + 1;
        const remaining = ids.filter((id) => !previous.includes(id));
        game.order = [
          ...previous.slice(0, cut),
          ...shuffle([...previous.slice(cut), ...remaining]),
        ];
      }
      set(game);
      time(game.duration);
      see(game.step);
    } catch {}
    init(true);
    const change = () => expand(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    if (!ready) return;
    queue.current = queue.current
      .then(async () => {
        if (halted.current) return;
        const result = await post("live", {
          game: g,
          uid: user.id,
          revision: revision.current,
        });
        revision.current = result.revision;
      })
      .catch((e) => {
        halted.current = true;
        warn(e.message);
      });
  }, [ready, g]);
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
  function reset(data) {
    update({ finished: false, step: 0, open: false, winner: "", ...data });
    see(0);
    time(data.duration ?? duration);
    run(false);
    show("");
    tone();
  }
  function reveal() {
    update({ open: true });
    run(false);
    tone(220);
  }
  function finish() {
    run(false);
    update({ finished: true });
    show("");
    tone(660);
  }
  function next() {
    if (open) {
      if (last) finish();
      else reset({ index: index + 1 });
    } else if (step < 2) {
      see(step + 1);
      update({ step: step + 1 });
      time(duration);
      tone();
    } else reveal();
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
  function save(n) {
    n = n.trim().replace(/^@+/, "").trim();
    if (!n) return;
    const existing = players.find(
      (p) => p.name.toLowerCase() === n.toLowerCase(),
    );
    const person = existing || { name: n, score: 0 };
    update({
      players: [
        ...players.filter((p) => p !== existing),
        { ...person, score: person.score + (award ? points : 0) },
      ].sort((a, b) => b.score - a.score),
      winner: award ? person.name : winner,
    });
    if (award) {
      show("");
      if (last) finish();
      else tone(540);
    }
    type("");
  }
  function undo() {
    update({
      winner: "",
      players: players
        .map((p) => (p.name === winner ? { ...p, score: p.score - points } : p))
        .sort((a, b) => b.score - a.score),
    });
  }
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
      {warning && (
        <div className="notice" role="alert">
          No se guardaron los últimos cambios. {warning}{" "}
          <a href="/live">Recargar</a>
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
          resume={() => update({ finished: false })}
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
                    <Trophy /> @{winner} +{points}{" "}
                    <Icon label="Deshacer" onClick={undo}>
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
              <button className="skip" onClick={nextRound}>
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
                <a className="panelReturn" href="/admin">
                  Volver al panel de @{user.nick}
                </a>
                <p>Segundos por pista</p>
                <div className="options">
                  {[15, 30, 45, 60].map((n) => (
                    <button
                      key={n}
                      className={duration === n ? "primary" : ""}
                      onClick={() => {
                        update({ duration: n });
                        time(n);
                        run(false);
                      }}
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
                <button
                  onClick={() => reset({ order: shuffle(ids), index: 0 })}
                >
                  Conservar ranking
                </button>
                <button
                  onClick={() =>
                    reset({ order: shuffle(ids), index: 0, players: [] })
                  }
                >
                  Borrar ranking y empezar
                </button>
              </>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(name);
                  }}
                >
                  <input
                    autoFocus
                    placeholder="@usuario de TikTok"
                    value={name}
                    onChange={(e) => type(e.target.value)}
                    maxLength={24}
                  />
                  <button className="primary" disabled={!name.trim()}>
                    {award ? "+" + points : <Plus />}
                  </button>
                </form>
                {!players.length && (
                  <p>
                    {award
                      ? "Escribe el nombre de quien acertó primero."
                      : "Registra a los participantes del chat aquí o al revelar la película."}
                  </p>
                )}
                {players.map((p, i) => (
                  <button
                    className="player"
                    key={p.name}
                    disabled={!award}
                    onClick={() => save(p.name)}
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
  function nextRound() {
    if (last) finish();
    else reset({ index: index + 1 });
  }
}
