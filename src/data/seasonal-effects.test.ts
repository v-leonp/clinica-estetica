import { describe, expect, it } from "vitest";

import {
  SEASONAL_DESKTOP_MIN_WIDTH,
  isSeasonalMobileWidth,
  seasonalSkyLimits,
  seasonalSnowLimits,
} from "./seasonal-sky";

describe("cantidades de estrellas fugaces y esquirlas por pantalla", () => {
  it("considera móvil por debajo de 768 px", () => {
    expect(SEASONAL_DESKTOP_MIN_WIDTH).toBe(768);
    expect(isSeasonalMobileWidth(390)).toBe(true);
    expect(isSeasonalMobileWidth(767)).toBe(true);
    expect(isSeasonalMobileWidth(768)).toBe(false);
    expect(isSeasonalMobileWidth(1440)).toBe(false);
  });

  it("en móvil muestra casi lo mismo que en escritorio", () => {
    const mobile = seasonalSkyLimits(390);
    const desktop = seasonalSkyLimits(1440);
    expect(mobile.stars).toBe(desktop.stars);
    expect(mobile.shards).toBeGreaterThanOrEqual(desktop.shards - 1);
    expect(mobile.starScale).toBeGreaterThanOrEqual(0.9);
    expect(mobile.shardScale).toBeGreaterThanOrEqual(0.9);
  });

  it("usa el modo completo por defecto", () => {
    expect(seasonalSkyLimits(390)).toEqual(seasonalSkyLimits(390, "full"));
    expect(seasonalSkyLimits(390).stars).toBeGreaterThan(0);
  });

  it("en modo reducido no hay estrellas fugaces pero sí esquirlas", () => {
    for (const width of [390, 1440]) {
      const limits = seasonalSkyLimits(width, "reduced");
      expect(limits.stars).toBe(0);
      expect(limits.shards).toBeGreaterThan(0);
      expect(limits.shards).toBeLessThanOrEqual(
        seasonalSkyLimits(width, "full").shards,
      );
    }
  });
});

describe("cantidad de nieve por pantalla y movimiento", () => {
  it("en móvil cae la misma cantidad de nieve que en escritorio", () => {
    expect(seasonalSnowLimits(390).count).toBe(seasonalSnowLimits(1440).count);
    expect(seasonalSnowLimits(390).durationFactor).toBe(1);
  });

  it("en modo reducido hay menos nieve y cae más despacio, sin desaparecer", () => {
    for (const width of [390, 1440]) {
      const reduced = seasonalSnowLimits(width, "reduced");
      const full = seasonalSnowLimits(width, "full");
      expect(reduced.count).toBeGreaterThan(0);
      expect(reduced.count).toBeLessThan(full.count);
      expect(reduced.durationFactor).toBeGreaterThan(1);
    }
  });
});
