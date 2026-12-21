"use client";
import { useState, useEffect } from "react";
import { ArrowRight, KeyRound } from "lucide-react";
import { post } from "./client";
export default function Auth({ register = false }) {
  const [invite, code] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    if (register) {
      const value = location.hash.slice(1);
      if (/^(?:[1-9][0-9]{0,9}\.)?[a-f0-9]{64}$/.test(value)) code(value);
      else fail("Abre el enlace completo que te envió el administrador.");
    }
  }, [register]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    fail("");
    try {
      const result = await post(register ? "register" : "login", {
        ...data,
        invite,
      });
      location.replace(result.role === "admin" ? "/admin" : "/juego");
    } catch (err) {
      fail(err.message);
      wait(false);
    }
  }
  return (
    <div className="gate">
      <div className="gateBox">
        <a href="/">
          <img src="/umbralcreepy.webp" alt="Umbral Creepy" />
        </a>
        <section className="glass">
          <small>
            <KeyRound size={16} /> Acceso por invitación
          </small>
          <h1>{register ? "Crea tu cuenta" : "Iniciar sesión"}</h1>
          <form onSubmit={submit}>
            {register ? (
              <>
                <label>
                  Correo electrónico
                  <input
                    required
                    type="email"
                    name="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="tu@correo.com"
                  />
                </label>
                <label>
                  Nick
                  <input
                    required
                    name="nick"
                    minLength={3}
                    maxLength={24}
                    autoComplete="username"
                    placeholder="Tu nombre en el ranking"
                  />
                </label>
              </>
            ) : (
              <label>
                Correo o nick
                <input
                  required
                  name="login"
                  autoComplete="username"
                  maxLength={254}
                  placeholder="Correo electrónico o nick"
                />
              </label>
            )}
            <label>
              Contraseña
              <input
                type="password"
                required
                name="password"
                minLength={10}
                maxLength={128}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={
                  register ? "Mínimo 10 caracteres" : "Tu contraseña"
                }
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button
              className="primary"
              disabled={busy || (register && !invite)}
            >
              {busy
                ? "Un momento…"
                : register
                  ? "Registrarme y jugar"
                  : "Entrar"}
              <ArrowRight />
            </button>
          </form>
          {register ? (
            <p>
              ¿Ya tienes cuenta? <a href="/acceso">Inicia sesión</a>
            </p>
          ) : (
            <p>
              ¿Primera vez? Abre tu enlace de invitación para crear tu cuenta.
            </p>
          )}
        </section>
        <a href="/">Volver al inicio</a>
      </div>
    </div>
  );
}
