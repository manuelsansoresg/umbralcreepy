import Link from "next/link";
import { ArrowLeft, Download, Snowflake } from "lucide-react";
import Gallery from "./Gallery";
import fondos from "./fondos.json";
import s from "./wallpapers.module.css";

export const metadata = {
  title: "Fondos de pantalla de terror | Umbral Creepy",
  description:
    "Descarga fondos de terror navideño para tu celular. Elige tu favorito o descarga la colección completa en PNG.",
};

export default function Wallpapers() {
  return (
    <div className={s.page}>
      <main className={s.wrap}>
        <div className={s.bar}>
          <Link href="/">
            <ArrowLeft />
            Inicio
          </Link>
          <img
            src="/umbralcreepy.webp"
            alt="Umbral Creepy"
            width="96"
            height="96"
          />
        </div>
        <div className={s.intro}>
          <div>
            <div className={s.label}>
              <Snowflake size={16} />
              Navidad de terror
            </div>
            <h1>
              Fondos de <em>pantalla</em>
            </h1>
            <p>{fondos.length} fondos para celular · PNG · 941 × 1672 px</p>
          </div>
          <a
            className={s.download}
            href="/fondos/umbral-creepy-navidad.zip"
            download
          >
            <Download /> Descargar todos <span>ZIP · 23 MB</span>
          </a>
        </div>
        <Gallery />
      </main>
    </div>
  );
}
