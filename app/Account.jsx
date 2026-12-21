"use client";
import { LogOut, Shield, Radio, Gamepad2 } from "lucide-react";
import { post } from "./client";
export default function Account({ user, section }) {
  return (
    <div className="account">
      <a href="/" title="Inicio">
        <img src="/umbralcreepy.webp" alt="Umbral Creepy" />
      </a>
      <b>@{user.nick}</b>
      {section !== "solo" && (
        <a href="/juego">
          <Gamepad2 />
          Jugar
        </a>
      )}
      {user.role === "admin" && section !== "live" && (
        <a href="/live">
          <Radio />
          LIVE
        </a>
      )}
      {user.role === "admin" && section !== "admin" && (
        <a href="/admin">
          <Shield />
          Panel
        </a>
      )}
      <button
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        onClick={async () => {
          try {
            await post("logout");
            location.replace("/acceso");
          } catch {
            alert("No se pudo cerrar la sesión. Intenta de nuevo.");
          }
        }}
      >
        <LogOut />
      </button>
    </div>
  );
}
