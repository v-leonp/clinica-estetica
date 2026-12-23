"use client";

import { useEffect, useRef, useState } from "react";

import {
  isSeasonalSkyActive,
  seasonalSkyLimits,
  seasonalSkyRemainingMs,
  type SeasonalMotionMode,
} from "~/data/seasonal-sky";

/**
 * Capa decorativa de fiestas: estrellas fugaces y esquirlas luminosas.
 *
 * - Un solo <canvas> fijo a toda la pantalla, montado una vez en el layout raíz,
 *   así aparece igual en todas las páginas y secciones.
 * - pointer-events: none y aria-hidden: no bloquea clics ni lectores de pantalla.
 * - z-[14]: sobre los fondos (la nieve de la portada, z-15, queda apenas encima),
 *   debajo del header y la barra móvil (z-40), WhatsApp y cookies (z-50) y el
 *   pop-up (z-60).
 * - Se dibuja solo en el cliente, después de montar, para no romper la hidratación.
 * - Con prefers-reduced-motion: reduce (en Android lo activan el ahorro de
 *   batería o "Quitar animaciones") antes no se dibujaba nada y el teléfono
 *   veía la web sin efectos. Ahora se muestra una versión suave: esquirlas
 *   quietas repartidas por la pantalla con un destello lento, sin estrellas
 *   fugaces. Sigue siendo decorativa y no molesta a quien pidió menos movimiento.
 * - En móvil se usan casi las mismas cantidades y tamaños que en escritorio.
 */

type RGB = readonly [number, number, number];

// Paleta: dorado/champán de marca con halo lila suave. El contorno azul marino
// translúcido hace que se lean sobre fondos claros sin apagar el brillo sobre
// el video oscuro de la portada.
const CHAMPAGNE: RGB = [255, 236, 196];
const GOLD: RGB = [180, 154, 105];
const GOLD_DEEP: RGB = [138, 110, 62];
const LILAC: RGB = [190, 172, 226];

type ShootingStar = {
  x: number;
  y: number;
  /** Ángulo de avance en radianes (hacia abajo). */
  angle: number;
  speed: number; // px/s
  length: number; // px
  width: number; // px
  intensity: number; // 0..1
  age: number; // s
  life: number; // s
};

type Shard = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number; // radio en px
  rotation: number;
  spin: number;
  intensity: number;
  age: number;
  life: number;
  phase: number;
  driftAmp: number;
  driftFreq: number;
  tint: RGB;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const rgba = (c: RGB, a: number) =>
  `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;

/** Curva suave de aparición y desvanecimiento (seno). */
function envelope(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  return Math.sin(Math.PI * t);
}

export default function SeasonalSky() {
  const [active, setActive] = useState(false);
  const [mode, setMode] = useState<SeasonalMotionMode>("full");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Decide en el cliente si la campaña está vigente y programa el apagado.
  useEffect(() => {
    if (!isSeasonalSkyActive()) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMode(motion.matches ? "reduced" : "full");
    setActive(true);

    const timers: number[] = [];
    const scheduleEnd = () => {
      const remaining = seasonalSkyRemainingMs();
      if (remaining <= 0) {
        setActive(false);
        return;
      }
      // setTimeout admite como máximo ~24,8 días; se reprograma si hiciera falta.
      timers.push(
        window.setTimeout(scheduleEnd, Math.min(remaining, 2_000_000_000)),
      );
    };
    scheduleEnd();

    // Si cambia la preferencia (p. ej. se activa el ahorro de batería), se
    // pasa de la versión completa a la suave o al revés, sin desaparecer.
    const onMotionChange = () => {
      setMode(motion.matches ? "reduced" : "full");
    };
    motion.addEventListener("change", onMotionChange);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      motion.removeEventListener("change", onMotionChange);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const reduced = mode === "reduced";

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const stars: ShootingStar[] = [];
    const shards: Shard[] = [];

    const limits = () => seasonalSkyLimits(width, mode);

    const spawnStar = () => {
      // Entra desde arriba o desde el lado derecho, cae en diagonal hacia la izquierda.
      const fromTop = Math.random() < 0.7;
      const x = fromTop ? rand(width * 0.15, width * 1.05) : width + rand(0, 40);
      const y = fromTop ? rand(-40, height * 0.35) : rand(0, height * 0.4);
      // ~108° a ~142°: diagonal descendente hacia la izquierda, con variación natural.
      const angle = rand(Math.PI * 0.6, Math.PI * 0.79);
      const scale = limits().starScale;
      stars.push({
        x,
        y,
        angle,
        speed: rand(380, 820) * scale,
        length: rand(110, 260) * scale,
        width: rand(1.4, 2.8) * scale,
        intensity: rand(0.55, 0.95),
        age: 0,
        life: rand(0.9, 1.9),
      });
    };

    const spawnShard = (initial = false) => {
      const scale = limits().shardScale;
      shards.push({
        x: rand(0, width),
        y: initial || reduced ? rand(0, height) : rand(-30, height * 0.2),
        // En modo reducido las esquirlas se quedan quietas en su sitio.
        vx: reduced ? 0 : rand(-14, 14),
        vy: reduced ? 0 : rand(10, 32),
        size: rand(9, 22) * scale,
        rotation: rand(0, Math.PI),
        spin: reduced ? 0 : rand(-0.5, 0.5),
        intensity: rand(0.5, 0.95),
        age: initial ? rand(0, 4) : 0,
        life: reduced ? rand(9, 14) : rand(6, 12),
        phase: rand(0, Math.PI * 2),
        driftAmp: reduced ? 0 : rand(8, 26),
        driftFreq: rand(0.3, 0.8),
        tint: Math.random() < 0.5 ? GOLD : LILAC,
      });
    };

    for (let i = 0; i < limits().shards; i++) spawnShard(true);

    // Próximas apariciones con intervalos aleatorios (sin patrón fijo).
    let nextStar = rand(0.4, 1.6);
    let nextShard = rand(0.5, 1.5);
    let elapsed = 0;

    const drawStar = (s: ShootingStar) => {
      const t = s.age / s.life;
      const a = envelope(t) * s.intensity;
      if (a <= 0.01) return;
      const dx = Math.cos(s.angle);
      const dy = Math.sin(s.angle);
      const tailX = s.x - dx * s.length;
      const tailY = s.y - dy * s.length;

      ctx.save();
      ctx.lineCap = "round";

      // Contorno oscuro suave: da contraste sobre fondos claros.
      ctx.strokeStyle = rgba(GOLD_DEEP, a * 0.3);
      ctx.lineWidth = s.width * 3.4;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      // Estela con degradado de transparente a champán.
      const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
      grad.addColorStop(0, rgba(GOLD, 0));
      grad.addColorStop(0.55, rgba(GOLD_DEEP, a * 0.6));
      grad.addColorStop(1, rgba(CHAMPAGNE, a * 0.95));
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      // Cabeza con halo lila y núcleo brillante.
      const haloR = s.width * 7;
      const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, haloR);
      halo.addColorStop(0, rgba(CHAMPAGNE, a * 0.95));
      halo.addColorStop(0.35, rgba(LILAC, a * 0.45));
      halo.addColorStop(0.7, rgba(GOLD_DEEP, a * 0.22));
      halo.addColorStop(1, rgba(GOLD, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(s.x, s.y, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawShard = (p: Shard) => {
      const t = p.age / p.life;
      const fade = envelope(t);
      // Destello: parpadeo suave con un pico ocasional de brillo.
      // En modo reducido el destello es más lento y sin picos.
      const twinkle = reduced
        ? 0.75 + 0.25 * Math.sin(p.age * 1.1 + p.phase)
        : 0.65 + 0.35 * Math.sin(p.age * 3.1 + p.phase);
      const flash = reduced
        ? 0
        : Math.pow(Math.max(0, Math.sin(p.age * 1.3 + p.phase)), 8);
      const a = fade * p.intensity * Math.min(1, twinkle + flash * 0.5);
      if (a <= 0.01) return;
      const sway =
        Math.sin(p.age * p.driftFreq * Math.PI * 2 + p.phase) * p.driftAmp;
      const cx = p.x + sway;
      const cy = p.y;
      const r = p.size * (1 + flash * 0.25);

      ctx.save();
      ctx.translate(cx, cy);

      // Halo difuso.
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.9);
      halo.addColorStop(0, rgba(p.tint, a * 0.38));
      halo.addColorStop(0.5, rgba(LILAC, a * 0.16));
      halo.addColorStop(1, rgba(p.tint, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(p.rotation);

      // Esquirla: estrella de cuatro puntas alargadas.
      const path = () => {
        ctx.beginPath();
        const inner = r * 0.22;
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? r : inner;
          const ang = (Math.PI / 4) * i - Math.PI / 2;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      // Borde azul marino translúcido para que destaque sobre fondos claros.
      path();
      ctx.strokeStyle = rgba(GOLD_DEEP, a * 0.55);
      ctx.lineWidth = 1.6;
      ctx.stroke();

      path();
      const body = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      body.addColorStop(0, rgba([255, 250, 238], a * 0.95));
      body.addColorStop(0.45, rgba(CHAMPAGNE, a * 0.85));
      body.addColorStop(1, rgba(p.tint, a * 0.6));
      ctx.fillStyle = body;
      ctx.fill();
      ctx.restore();
    };

    let raf = 0;
    let last = performance.now();
    let running = false;

    const frame = (now: number) => {
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      const lim = limits();
      if (elapsed >= nextStar) {
        if (!reduced && stars.length < lim.stars) spawnStar();
        nextStar = elapsed + rand(1.1, 3.8);
      }
      if (elapsed >= nextShard) {
        if (shards.length < lim.shards) spawnShard();
        nextShard = elapsed + rand(0.6, 2.2);
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = shards.length - 1; i >= 0; i--) {
        const p = shards[i]!;
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;
        if (p.age >= p.life || p.y - p.size * 2 > height) shards.splice(i, 1);
        else drawShard(p);
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i]!;
        s.age += dt;
        s.x += Math.cos(s.angle) * s.speed * dt;
        s.y += Math.sin(s.angle) * s.speed * dt;
        const off =
          s.x < -s.length || s.y - s.length > height || s.x - s.length > width;
        if (s.age >= s.life || off) stars.splice(i, 1);
        else drawStar(s);
      }

      raf = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || document.hidden) return;
      running = true;
      last = performance.now();
      raf = window.requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      window.cancelAnimationFrame(raf);
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, mode]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-seasonal-sky=""
      className="pointer-events-none fixed inset-0 z-[14]"
    />
  );
}
