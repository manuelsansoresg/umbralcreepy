import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "./style.css";
import "./account.css";
export const metadata = {
  title: "Umbral Creepy • Películas, series y misterios paranormales",
  description:
    "Explora películas de terror, series y misterios paranormales con Umbral Creepy. Adivina la película con tres pistas visuales y encuentra nuestras redes.",
  icons: { icon: "/umbralcreepy.webp" },
};
export default function Root({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
