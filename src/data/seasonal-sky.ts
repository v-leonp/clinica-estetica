/**
 * Efectos de fiestas: estrellas fugaces y esquirlas luminosas en todas las
 * páginas y secciones del sitio público.
 *
 * Se apagan solos al llegar a endsAt. Fechas en America/Lima (UTC-5; Perú no
 * usa horario de verano). Para apagarlos antes, pon enabled en false.
 */
export const seasonalSky = {
  enabled: true,
  /** Exclusivo: visibles durante todo el 1 de enero de 2027 (hora de Lima). */
  endsAt: "2027-01-02T00:00:00-05:00",
} as const;

export type SeasonalSkyConfig = { enabled: boolean; endsAt: string };

/** Activo si está habilitado y todavía no se alcanzó endsAt. */
export function isSeasonalSkyActive(
  now: Date = new Date(),
  config: SeasonalSkyConfig = seasonalSky,
): boolean {
  if (!config.enabled) return false;
  const ends = Date.parse(config.endsAt);
  if (Number.isNaN(ends)) return false;
  return now.getTime() < ends;
}

/** Milisegundos que faltan para el cierre (0 si ya terminó o la fecha no es válida). */
export function seasonalSkyRemainingMs(
  now: Date = new Date(),
  config: SeasonalSkyConfig = seasonalSky,
): number {
  const ends = Date.parse(config.endsAt);
  if (Number.isNaN(ends)) return 0;
  return Math.max(0, ends - now.getTime());
}

/**
 * Intensidad de los efectos según el ancho de pantalla y la preferencia de
 * movimiento.
 *
 * - "full": animación completa (estrellas fugaces, esquirlas, nieve).
 * - "reduced": el sistema pide reducir movimiento (prefers-reduced-motion:
 *   reduce). En Android eso ocurre, por ejemplo, con el ahorro de batería o la
 *   opción de accesibilidad "Quitar animaciones". Antes no se dibujaba nada,
 *   así que esos teléfonos veían la web sin efectos de fiestas. Decisión:
 *   mostrar una versión suave (esquirlas quietas con destello lento y poca
 *   nieve cayendo despacio, sin estrellas fugaces), visible pero tranquila.
 */
export type SeasonalMotionMode = "full" | "reduced";

/** Ancho (px) desde el que se considera escritorio; igual al breakpoint md. */
export const SEASONAL_DESKTOP_MIN_WIDTH = 768;

export type SeasonalSkyLimits = {
  /** Máximo de estrellas fugaces simultáneas (0 en modo reducido). */
  stars: number;
  /** Máximo de esquirlas simultáneas. */
  shards: number;
  /** Escala de tamaño de estrellas fugaces respecto a escritorio. */
  starScale: number;
  /** Escala de tamaño de esquirlas respecto a escritorio. */
  shardScale: number;
};

export function isSeasonalMobileWidth(width: number): boolean {
  return width < SEASONAL_DESKTOP_MIN_WIDTH;
}

/**
 * Cantidades y tamaños de estrellas fugaces y esquirlas.
 * En móvil la pantalla es más angosta pero alta; se usan casi las mismas
 * cantidades que en escritorio y tamaños apenas menores para que se vea igual
 * de presente sin tapar el contenido.
 */
export function seasonalSkyLimits(
  width: number,
  mode: SeasonalMotionMode = "full",
): SeasonalSkyLimits {
  const mobile = isSeasonalMobileWidth(width);
  if (mode === "reduced") {
    return {
      stars: 0,
      shards: mobile ? 7 : 8,
      starScale: 1,
      shardScale: mobile ? 0.95 : 1,
    };
  }
  return {
    stars: mobile ? 3 : 3,
    shards: mobile ? 8 : 9,
    starScale: mobile ? 0.95 : 1,
    shardScale: mobile ? 0.95 : 1,
  };
}

export type SeasonalSnowLimits = {
  /** Cantidad de copos/destellos de nieve. */
  count: number;
  /** Multiplicador de la duración de caída (mayor = más lento). */
  durationFactor: number;
};

/** Cantidad y velocidad de la nieve de la portada. */
export function seasonalSnowLimits(
  width: number,
  mode: SeasonalMotionMode = "full",
): SeasonalSnowLimits {
  const mobile = isSeasonalMobileWidth(width);
  if (mode === "reduced") {
    // Poca nieve y caída lenta: se percibe el ambiente sin movimiento brusco.
    return { count: mobile ? 16 : 18, durationFactor: 2.4 };
  }
  // En móvil la misma cantidad que en escritorio se ve más densa por área,
  // pero mantiene el mismo ambiente; se deja igual.
  return { count: 48, durationFactor: 1 };
}
