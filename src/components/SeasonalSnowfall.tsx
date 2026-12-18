"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";

import { isSeasonalNavidadActive } from "~/data/seasonal";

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

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function buildParticles(count: number): Particle[] {
  const kinds: ParticleKind[] = ["snow", "snow", "snow", "flake", "spark"];
  return Array.from({ length: count }, (_, id) => {
    const kind = kinds[id % kinds.length]!;
    const size =
      kind === "snow"
        ? 3 + Math.random() * 5
        : kind === "flake"
          ? 10 + Math.random() * 14
          : 4 + Math.random() * 6;
    return {
      id,
      kind,
      left: Math.random() * 100,
      size,
      duration: 9 + Math.random() * 14,
      delay: Math.random() * 12,
      drift: -40 + Math.random() * 80,
      opacity: 0.25 + Math.random() * 0.55,
    };
  });
}

export default function SeasonalSnowfall() {
  const [active, setActive] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    const motion = prefersReducedMotion();
    setReduceMotion(motion);
    setActive(isSeasonalNavidadActive());
  }, []);

  const particles = useMemo(
  () => (active && !reduceMotion ? buildParticles(48) : []),
    [active, reduceMotion],
  );

  if (!active) return null;

  if (reduceMotion) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.35),transparent_55%)]" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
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