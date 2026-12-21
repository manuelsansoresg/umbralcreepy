import { Users, Zap, ArrowRight } from "lucide-react";
export default function Modes() {
  return (
    <div className="liveModes">
      <a className="glass" href="/live?modo=registrados">
        <Users />
        <span>
          <strong>LIVE con registrados</strong>Busca por nick y guarda los
          puntos en cada cuenta.
        </span>
        <ArrowRight />
      </a>
      <a className="glass" href="/live?modo=rapido">
        <Zap />
        <span>
          <strong>Partida rápida</strong>Escribe nombres del chat. El ranking se
          borra al salir o recargar.
        </span>
        <ArrowRight />
      </a>
    </div>
  );
}
