"use client";
import { useRef, useEffect, useState } from "react";
import { VolumeX, Volume2 } from "lucide-react";
import styles from "./home.module.css";

function createSound() {
  const ctx = new AudioContext();
  const output = ctx.createGain();
  output.gain.value = 0;
  output.connect(ctx.destination);
  // Drone con pulsaciones lentas y armónicos levemente desafinados.
  for (const [frequency, level, speed] of [
    [55, 0.075, 0.09],
    [55.4, 0.05, 0.06],
    [82.41, 0.04, 0.14],
    [110, 0.027, 0.2],
    [164.9, 0.018, 0.08],
    [222, 0.009, 0.12],
  ]) {
    const osc = ctx.createOscillator(),
      levelNode = ctx.createGain(),
      lfo = ctx.createOscillator(),
      depth = ctx.createGain();
    osc.frequency.value = frequency;
    levelNode.gain.value = level;
    lfo.frequency.value = speed;
    depth.gain.value = level * 0.85;
    lfo.connect(depth).connect(levelNode.gain);
    osc.connect(levelNode).connect(output);
    lfo.start();
    osc.start();
  }
  return { ctx, output };
}
export default function Ambiente() {
  const sound = useRef(null);
  const [on, toggle] = useState(false);
  const [error, fail] = useState(false);
  useEffect(
    () => () => {
      sound.current?.ctx.close();
    },
    [],
  );
  async function handle() {
    try {
      const { ctx, output } = (sound.current ??= createSound());
      await ctx.resume();
      output.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, on ? 0.05 : 0.6);
      toggle(!on);
    } catch {
      fail(true);
    }
  }
  return (
    <button
      className={styles.sound}
      onClick={handle}
      aria-label="Sonido ambiental"
      aria-pressed={on}
      disabled={error}
    >
      {on ? <Volume2 /> : <VolumeX />}
      <span>{error ? "Sin audio" : on ? "Silenciar" : "Activar sonido"}</span>
    </button>
  );
}
