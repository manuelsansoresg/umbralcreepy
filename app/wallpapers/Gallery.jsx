"use client";
import { useState, useRef } from "react";
import { Download, Expand, ChevronLeft, ChevronRight, X } from "lucide-react";
import fondos from "./fondos.json";
import s from "./wallpapers.module.css";

export default function Gallery() {
  const dialog = useRef(null);
  const touch = useRef(null);
  const [index, setIndex] = useState(null);
  const current = fondos[index];
  const move = (delta) =>
    setIndex((i) => (i + delta + fondos.length) % fondos.length);
  return (
    <>
      <div className={s.grid}>
        {fondos.map(({ file, name }, i) => (
          <div key={file} className={s.card}>
            <button
              className={s.preview}
              aria-label={"Ampliar " + name}
              onClick={() => {
                setIndex(i);
                dialog.current.showModal();
              }}
            >
              <img
                src={"/fondos/mini/" + file.slice(0, 2) + ".webp"}
                alt=""
                width="480"
                height="853"
                loading={i < 5 ? "eager" : "lazy"}
              />
              <span>
                <Expand />
              </span>
            </button>
            <div className={s.caption}>
              <h2>{name}</h2>
              <a
                href={"/fondos/" + file}
                download
                aria-label={"Descargar " + name}
              >
                <Download />
              </a>
            </div>
          </div>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={s.viewer}
        aria-label="Vista previa del fondo"
        onClose={() => setIndex(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
      >
        <div className={s.frame}>
          <button
            className={s.close}
            aria-label="Cerrar"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
          {current && (
            <>
              <img
                key={current.file}
                className={s.full}
                src={"/fondos/" + current.file}
                alt={current.name}
                style={{
                  backgroundImage:
                    "url(/fondos/mini/" + current.file.slice(0, 2) + ".webp)",
                }}
                onTouchStart={(e) => {
                  touch.current = e.touches[0];
                }}
                onTouchEnd={(e) => {
                  if (!touch.current) return;
                  const dx =
                    e.changedTouches[0].clientX - touch.current.clientX;
                  const dy =
                    e.changedTouches[0].clientY - touch.current.clientY;
                  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy))
                    move(dx < 0 ? 1 : -1);
                  touch.current = null;
                }}
              />
              <div className={s.steps}>
                <button aria-label="Anterior" onClick={() => move(-1)}>
                  <ChevronLeft />
                </button>
                <div aria-live="polite">
                  {current.name}
                  <span>
                    {index + 1} / {fondos.length}
                  </span>
                </div>
                <button aria-label="Siguiente" onClick={() => move(1)}>
                  <ChevronRight />
                </button>
              </div>
              <a
                className={s.download}
                href={"/fondos/" + current.file}
                download
              >
                <Download />
                Descargar PNG
              </a>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
