import { describe, expect, it } from "vitest";

import { whatsappContact } from "~/data/content";

import {
  isPromoPopupActive,
  NAVIDAD_CAMPAIGN_ENDS_AT,
  promoPopup,
  promoPopupSlides,
  activeSlides,
  promoPopupWhatsAppHref,
  PROMO_POPUP_STORAGE_KEY,
} from "./promo-popup";

describe("configuración del pop-up de promoción", () => {
  it("define un solo objeto con los campos que se cambian en cada campaña", () => {
    expect(promoPopup.enabled).toBe(true);
    expect(promoPopup.id).toBe("navidad-2x1-toxina-2026");
    expect(promoPopup.image).toBe("/promociones/navidad-2x1-toxina.jpg");
    expect(promoPopup.imageWidth).toBe(1024);
    expect(promoPopup.imageHeight).toBe(767);
    expect(promoPopup.dialogTitle).toMatch(/Navidad/i);
    expect(promoPopup.dialogTitle).toMatch(/2x1/i);
    expect(promoPopup.alt).toMatch(/Navidad/i);
    expect(promoPopup.alt).toMatch(/2x1/i);
    expect(promoPopup.message).toBe(
      "¡Hola! 👋😊 Vi su promoción de Navidad 🎄 (2x1 en toxina botulínica) y me gustaría aprovecharla con mi acompañante. ¿Podrían brindarme información sobre horarios disponibles para agendar? 📅✨\n\n¡Muchas gracias! 💕",
    );
    expect(promoPopup.message).not.toMatch(/\d{6,}/);
    expect(promoPopup.endsAt).toBe(NAVIDAD_CAMPAIGN_ENDS_AT);
    expect(Date.parse(promoPopup.endsAt)).toBe(
      Date.parse("2027-01-02T04:59:59.000Z"),
    );
    expect(promoPopup.delayMs).toBe(0);
    expect(promoPopup.autoCloseMs).toBe(15_000);
    expect(PROMO_POPUP_STORAGE_KEY).toBe(`promo-popup:${promoPopup.id}`);
  });

  it("arma el enlace de WhatsApp con el número de la clínica y el mensaje, sin doble codificación", () => {
    const href = promoPopupWhatsAppHref();
    const encoded = encodeURIComponent(promoPopup.message);

    expect(whatsappContact.number).toBe("51922798480");
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe("https://api.whatsapp.com/send");
    expect(url.searchParams.get("phone")).toBe(whatsappContact.number);
    expect(href).not.toContain("%25");
    expect(href).not.toContain("web.whatsapp.com");
    expect(encoded).not.toContain("%25");
    expect(new URL(href).searchParams.get("text")).toBe(promoPopup.message);
  });
});

describe("isPromoPopupActive", () => {
  const limaBefore = new Date("2027-01-01T23:59:59-05:00");
  const limaAfter = new Date("2027-01-02T00:00:00-05:00");

  it("está activo hasta el 1 de enero de 2027 a las 23:59 en Lima", () => {
    expect(isPromoPopupActive(limaBefore)).toBe(true);
  });

  it("expira al día siguiente en Lima", () => {
    expect(isPromoPopupActive(limaAfter)).toBe(false);
  });

  it("no se muestra si está desactivado, aunque la fecha siga vigente", () => {
    expect(
      isPromoPopupActive(limaBefore, {
        enabled: false,
        endsAt: promoPopup.endsAt,
      }),
    ).toBe(false);
  });

  it("no se muestra si la fecha de cierre no es válida", () => {
    expect(
      isPromoPopupActive(limaBefore, {
        enabled: true,
        endsAt: "fecha-invalida",
      }),
    ).toBe(false);
  });
});
describe("activeSlides (pop-up con diapositivas)", () => {
  const ids = (slides: { id: string }[]) => slides.map((s) => s.id);

  it("configura el En Vivo primero, vertical, con 10 s y enlace a TikTok", () => {
    expect(promoPopupSlides).toHaveLength(2);
    const [enVivo, dosPorUno] = promoPopupSlides;
    expect(enVivo?.id).toBe("en-vivo-navideno-2026");
    expect(enVivo?.image).toBe("/promociones/en-vivo-navideno.jpg");
    expect(enVivo?.imageWidth).toBe(1080);
    expect(enVivo?.imageHeight).toBe(1350);
    expect(enVivo?.autoAdvanceMs).toBe(10_000);
    expect(enVivo?.endsAt).toBe("2026-12-24T17:00:00-05:00");
    expect(enVivo?.alt).toBe(
      "Invitación al En Vivo navideño de la Dra. Melissa Vigo por TikTok, jueves 24/12 a las 2:00 pm",
    );
    expect(enVivo?.link === "external" && enVivo.href).toBe(
      "https://www.tiktok.com/@dra.melissavigo",
    );
    expect(dosPorUno?.id).toBe(promoPopup.id);
    expect(dosPorUno?.link).toBe("whatsapp");
    expect(dosPorUno?.endsAt).toBe(promoPopup.endsAt);
  });

  it("antes de vencer el En Vivo muestra primero el En Vivo y luego la 2x1", () => {
    const before = new Date("2026-12-24T16:59:59-05:00");
    expect(ids(activeSlides(before))).toEqual([
      "en-vivo-navideno-2026",
      "navidad-2x1-toxina-2026",
    ]);
    expect(ids(activeSlides(new Date("2026-12-23T15:00:00-05:00")))).toEqual([
      "en-vivo-navideno-2026",
      "navidad-2x1-toxina-2026",
    ]);
  });

  it("a las 17:00 del 24/12 (Lima) el En Vivo ya no se muestra", () => {
    const at = new Date("2026-12-24T17:00:00-05:00");
    expect(ids(activeSlides(at))).toEqual(["navidad-2x1-toxina-2026"]);
  });

  it("después de las 17:00 del 24/12 solo queda la 2x1", () => {
    const after = new Date("2026-12-24T17:00:01-05:00");
    expect(ids(activeSlides(after))).toEqual(["navidad-2x1-toxina-2026"]);
    expect(ids(activeSlides(new Date("2026-12-30T10:00:00-05:00")))).toEqual([
      "navidad-2x1-toxina-2026",
    ]);
  });

  it("respeta la vigencia propia de la 2x1 (inclusive hasta el 1/1/2027 23:59:59 Lima)", () => {
    expect(ids(activeSlides(new Date("2027-01-01T23:59:59-05:00")))).toEqual([
      "navidad-2x1-toxina-2026",
    ]);
    expect(activeSlides(new Date("2027-01-02T00:00:00-05:00"))).toEqual([]);
  });

  it("si el pop-up está desactivado devuelve una lista vacía", () => {
    expect(
      activeSlides(new Date("2026-12-23T15:00:00-05:00"), promoPopupSlides, {
        enabled: false,
      }),
    ).toEqual([]);
  });

  it("descarta diapositivas con fechas inválidas", () => {
    const bad = [{ ...promoPopupSlides[0]!, endsAt: "no-es-fecha" }];
    expect(activeSlides(new Date("2026-12-23T15:00:00-05:00"), bad)).toEqual(
      [],
    );
  });
});
