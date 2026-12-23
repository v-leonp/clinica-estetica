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
