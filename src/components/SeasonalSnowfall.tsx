"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";

import { isSeasonalNavidadActive } from "~/data/seasonal";
import {
  seasonalSnowLimits,
  type SeasonalMotionMode,
} from "~/data/seasonal-sky";

type ParticleKind = "snow" | "flake" | "spark";

type Particle = {
  id: number;
  kind: ParticleKind;
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
};

/**
 * Nieve de Navidad en la portada.
 *
 * Con prefers-reduced-motion: reduce (en Android lo activan el ahorro de
 * batería o "Quitar animaciones") antes no caía nieve: solo quedaba un halo
 * claro arriba. Decisión: mostrar una versión suave, con pocos copos que caen
 * muy despacio y sin giro ni destello, para que la portada conserve el ambiente
 * navideño sin movimiento brusco. Los estilos están en globals.css
 * (.seasonal-snow--reduced).
 */

function buildParticles(
  count: number,
  mode: SeasonalMotionMode,
  width: number,
): Particle[] {
  const reduced = mode === "reduced";
  const kinds: ParticleKind[] = ["snow", "snow", "snow", "flake", "spark"];
  const { durationFactor } = seasonalSnowLimits(width, mode);
  return Array.from({ length: count }, (_, id) => {
    const kind = kinds[id % kinds.length]!;
    const size =
      kind === "snow"
        ? 3 + Math.random() * 5
        : kind === "flake"
          ? 10 + Math.random() * 14
          : 4 + Math.random() * 6;
    const duration = (9 + Math.random() * 14) * durationFactor;
    return {
      id,
      kind,
      left: Math.random() * 100,
      size,
      duration,
      // En modo reducido el retraso es negativo: los copos ya están repartidos
      // por la pantalla desde el primer momento, sin esperar a que entren.
      delay: reduced ? -Math.random() * duration : Math.random() * 12,
      drift: (-40 + Math.random() * 80) * (reduced ? 0.4 : 1),
      opacity: reduced ? 0.35 + Math.random() * 0.4 : 0.25 + Math.random() * 0.55,
    };
  });
}

export default function SeasonalSnowfall() {
  const [active, setActive] = useState(false);
  const [mode, setMode] = useState<SeasonalMotionMode>("full");
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMode(motion.matches ? "reduced" : "full");
    sync();
    setWidth(window.innerWidth);
    setActive(isSeasonalNavidadActive());
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  const particles = useMemo(() => {
    if (!active || width === 0) return [];
    const { count } = seasonalSnowLimits(width, mode);
    return buildParticles(count, mode, width);
  }, [active, mode, width]);

  if (!active) return null;

  const reduced = mode === "reduced";

  return (
    <div
      aria-hidden="true"
      data-seasonal-snow={reduced ? "reduced" : "full"}
      className={`pointer-events-none fixed inset-0 z-[15] overflow-hidden${
        reduced ? " seasonal-snow--reduced" : ""
      }`}
    >
      <div className="seasonal-snow-vignette absolute inset-0" />
      {particles.map((p) => (
        <span
          key={p.id}
          className={`seasonal-particle seasonal-particle--${p.kind}`}
          style={
            {
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              opacity: p.opacity,
              "--fall-duration": `${p.duration}s`,
              "--fall-delay": `${p.delay}s`,
              "--fall-drift": `${p.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
