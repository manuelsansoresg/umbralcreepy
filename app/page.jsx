import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Gamepad2,
  Heart,
  Images,
} from "lucide-react";
import Ambiente from "./Ambiente";
import s from "./home.module.css";

const networks = [
  [
    "TikTok",
    "https://www.tiktok.com/@umbralcreepy",
    <path
      key="tt"
      d="M14 2h3a5.5 5.5 0 0 0 5 5v4a10 10 0 0 1-5-1.7V16a7.1 7.1 0 1 1-7-7v4a3.1 3.1 0 1 0 3 3V2Z"
    />,
  ],
  [
    "YouTube",
    "https://www.youtube.com/@umbralcreepy",
    <path
      key="yt"
      fillRule="evenodd"
      d="M23.4 6.4a3 3 0 0 0-2.1-2.1C19.4 3.8 12 3.8 12 3.8s-7.4 0-9.3.5A3 3 0 0 0 .6 6.4 32 32 0 0 0 0 12c0 1.9.2 3.8.6 5.6a3 3 0 0 0 2.1 2.1c1.9.5 9.3.5 9.3.5s7.4 0 9.3-.5a3 3 0 0 0 2.1-2.1c.4-1.8.6-3.7.6-5.6s-.2-3.8-.6-5.6ZM9.6 15.6V8.4l6.3 3.6Z"
    />,
  ],
  [
    "Instagram",
    "https://www.instagram.com/umbralcreepy",
    <g key="ig" stroke="currentColor" strokeWidth="2.1" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="6" />
      <circle cx="12" cy="12" r="4.65" />
      <circle cx="18.1" cy="5.9" r="1.35" fill="currentColor" stroke="none" />
    </g>,
  ],
  [
    "Facebook",
    "https://www.facebook.com/profile.php?id=61572204750829",
    <path
      key="fb"
      d="M23.5 12a11.5 11.5 0 1 0-13.3 11.36v-8H7.3V12h2.9V9.45c0-2.88 1.71-4.47 4.33-4.47 1.26 0 2.57.23 2.57.23V8h-1.45c-1.42 0-1.86.88-1.86 1.8V12h3.17l-.5 3.36H13.8v8A11.5 11.5 0 0 0 23.5 12Z"
    />,
  ],
];
export default function Home() {
  return (
    <div className={s.home}>
      <div aria-hidden="true" className={s.night} />
      <div className="embers" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              animationDelay: -i * 1.34 + "s",
              animationDuration: 9 + (i % 10) + "s",
            }}
          />
        ))}
      </div>
      <Ambiente />
      <main className={s.content}>
        <h1 className={s.logo}>
          <img
            src="/umbralcreepy.webp"
            alt="Umbral Creepy"
            width="1024"
            height="1024"
          />
        </h1>
        <div className={s.tagline}>
          Películas, series y misterios paranormales
        </div>
        <Link href="/juego" className={s.feature}>
          <span className={s.kicker}>
            <Gamepad2 />
            Juego interactivo
          </span>
          <h2>
            Adivina la <em>película</em>
          </h2>
          <span className={s.play}>
            Jugar ahora <ArrowRight />
          </span>
        </Link>
        <Link href="/wallpapers" className={s.wallpapers}>
          <span className={s.stack} aria-hidden="true">
            {["09", "04", "01"].map((id) => (
              <img key={id} src={"/fondos/mini/" + id + ".webp"} alt="" />
            ))}
          </span>
          <span>
            <span className={s.kicker}>
              <Images />
              Galería gratis
            </span>
            <h2>Fondos de pantalla</h2>
          </span>
          <ArrowRight />
        </Link>
        <div className={s.line}>Sígueme en redes</div>
        <nav aria-label="Redes sociales" className={s.networks}>
          {networks.map(([label, href, icon]) => (
            <a
              key={label}
              target="_blank"
              rel="noopener noreferrer"
              href={href}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                {icon}
              </svg>
              {label}
              <ArrowUpRight />
            </a>
          ))}
        </nav>
        <a
          className={s.support}
          target="_blank"
          rel="noopener noreferrer"
          href="https://paypal.me/umbralcreepy?country.x=MX&locale.x=es_XC"
        >
          <Heart fill="currentColor" /> Apoya al canal <span>PayPal</span>
          <ArrowUpRight />
        </a>
      </main>
    </div>
  );
}
