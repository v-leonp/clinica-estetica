import { describe, expect, it } from "vitest";

import {
  isSeasonalSkyActive,
  seasonalSky,
  seasonalSkyRemainingMs,
} from "./seasonal-sky";

describe("configuración de estrellas fugaces y esquirlas de fiestas", () => {
  it("está habilitada y termina el 2 de enero de 2027 a las 00:00 en Lima", () => {
    expect(seasonalSky.enabled).toBe(true);
    expect(seasonalSky.endsAt).toBe("2027-01-02T00:00:00-05:00");
    expect(Date.parse(seasonalSky.endsAt)).toBe(
      Date.parse("2027-01-02T05:00:00.000Z"),
    );
  });
});

describe("isSeasonalSkyActive", () => {
  const lastMoment = new Date("2027-01-01T23:59:59-05:00");
  const endInstant = new Date("2027-01-02T00:00:00-05:00");

  it("está activa durante las fiestas", () => {
    expect(isSeasonalSkyActive(new Date("2026-12-23T01:00:00-05:00"))).toBe(true);
  });

  it("sigue visible el 1 de enero de 2027 a las 23:59:59 en Lima", () => {
    expect(isSeasonalSkyActive(lastMoment)).toBe(true);
  });

  it("se apaga al llegar el 2 de enero de 2027 a las 00:00 en Lima", () => {
    expect(isSeasonalSkyActive(endInstant)).toBe(false);
    expect(isSeasonalSkyActive(new Date("2027-01-02T00:00:00.001-05:00"))).toBe(
      false,
    );
  });

  it("no se muestra si está desactivada, aunque la fecha siga vigente", () => {
    expect(
      isSeasonalSkyActive(lastMoment, {
        enabled: false,
        endsAt: seasonalSky.endsAt,
      }),
    ).toBe(false);
  });

  it("no se muestra si la fecha de cierre no es válida", () => {
    expect(
      isSeasonalSkyActive(lastMoment, { enabled: true, endsAt: "fecha-invalida" }),
    ).toBe(false);
  });
});

describe("seasonalSkyRemainingMs", () => {
  it("calcula lo que falta para el cierre", () => {
    expect(
      seasonalSkyRemainingMs(new Date("2027-01-01T23:59:00-05:00")),
    ).toBe(60_000);
  });

  it("devuelve 0 después del cierre o con fecha inválida", () => {
    expect(
      seasonalSkyRemainingMs(new Date("2027-01-03T00:00:00-05:00")),
    ).toBe(0);
    expect(
      seasonalSkyRemainingMs(new Date(), { enabled: true, endsAt: "x" }),
    ).toBe(0);
  });
});
