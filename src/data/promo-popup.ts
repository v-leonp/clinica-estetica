import { whatsappContact } from "~/data/content";
import { buildWhatsAppSendHref } from "~/lib/whatsapp-href";

/**
 * Promoción que aparece como pop-up en la portada.
 * Para una campaña nueva: cambia imagen, textos, endsAt e id
 * (el id evita reutilizar el aviso de «ya visto» de la campaña anterior).
 *
 * endsAt está en America/Lima (UTC-5, Perú no usa horario de verano).
 */
export const NAVIDAD_CAMPAIGN_ENDS_AT = "2027-01-01T23:59:59-05:00" as const;

export const promoPopup = {
  enabled: true,
  id: "navidad-2x1-toxina-2026",
  image: "/promociones/navidad-2x1-toxina.jpg",
  imageWidth: 1024,
  imageHeight: 767,
  dialogTitle: "Promoción Navidad 2x1 toxina botulínica",
  alt: "Promoción de Navidad: 2x1 en toxina botulínica. Dos personas, un solo pago. Zonas: frente, entrecejo y patas de gallo. Especial Navidad en la consulta de la Dra. Melissa Vigo.",
  message:
    "¡Hola! 👋😊 Vi su promoción de Navidad 🎄 (2x1 en toxina botulínica) y me gustaría aprovecharla con mi acompañante. ¿Podrían brindarme información sobre horarios disponibles para agendar? 📅✨\n\n¡Muchas gracias! 💕",
  /** Inclusive: el pop-up se muestra hasta este instante (America/Lima). */
  endsAt: NAVIDAD_CAMPAIGN_ENDS_AT,
  /** Aparición inmediata al cargar la portada (0 ms). */
  delayMs: 0,
  /** Se cierra solo tras este tiempo si el visitante no interactúa. */
  autoCloseMs: 15_000,
} as const;

export type PromoPopupConfig = typeof promoPopup;

export const PROMO_POPUP_STORAGE_KEY = `promo-popup:${promoPopup.id}`;

export function isPromoPopupActive(
  now: Date = new Date(),
  config: { enabled: boolean; endsAt: string } = promoPopup,
): boolean {
  if (!config.enabled) return false;
  const ends = Date.parse(config.endsAt);
  if (Number.isNaN(ends)) return false;
  return now.getTime() <= ends;
}

export function promoPopupWhatsAppHref(
  config: Pick<PromoPopupConfig, "message"> = promoPopup,
): string {
  return buildWhatsAppSendHref(whatsappContact.number, config.message);
}
/* ------------------------------------------------------------------------ */
/* Diapositivas del pop-up                                                    */
/* ------------------------------------------------------------------------ */

/**
 * Cada diapositiva tiene su propia vigencia (endsAt, America/Lima).
 * El orden del arreglo es el orden en que se muestran.
 */
export const EN_VIVO_SLIDE_ENDS_AT = "2026-12-24T17:00:00-05:00" as const;

/** Tiempo que se muestra la invitación al En Vivo antes de pasar a la 2x1. */
export const EN_VIVO_SLIDE_DURATION_MS = 10_000;

export const TIKTOK_PROFILE_URL = "https://www.tiktok.com/@dra.melissavigo";

type PromoSlideBase = {
  id: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  alt: string;
  dialogTitle: string;
  /** Fin de vigencia (America/Lima). */
  endsAt: string;
  /** true: vigente también en el instante endsAt (regla histórica de la 2x1). */
  endsInclusive?: boolean;
  /** Inicio opcional de vigencia: se muestra desde startsAt (inclusive). */
  startsAt?: string;
  /** ms antes de avanzar sola a la siguiente diapositiva (solo si hay otra). */
  autoAdvanceMs?: number;
};

export type PromoSlide =
  | (PromoSlideBase & { link: "whatsapp" })
  | (PromoSlideBase & { link: "external"; href: string });

export const promoPopupSlides: readonly PromoSlide[] = [
  {
    id: "en-vivo-navideno-2026",
    image: "/promociones/en-vivo-navideno.jpg",
    imageWidth: 1080,
    imageHeight: 1350,
    dialogTitle: "Invitación al En Vivo navideño por TikTok",
    alt: "Invitación al En Vivo navideño de la Dra. Melissa Vigo por TikTok, jueves 24/12 a las 2:00 pm",
    endsAt: EN_VIVO_SLIDE_ENDS_AT,
    autoAdvanceMs: EN_VIVO_SLIDE_DURATION_MS,
    link: "external",
    href: TIKTOK_PROFILE_URL,
  },
  {
    id: promoPopup.id,
    image: promoPopup.image,
    imageWidth: promoPopup.imageWidth,
    imageHeight: promoPopup.imageHeight,
    dialogTitle: promoPopup.dialogTitle,
    alt: promoPopup.alt,
    endsAt: promoPopup.endsAt,
    endsInclusive: true,
    link: "whatsapp",
  },
];

function isSlideActive(slide: PromoSlide, now: Date): boolean {
  const t = now.getTime();
  const ends = Date.parse(slide.endsAt);
  if (Number.isNaN(ends)) return false;
  if (slide.endsInclusive ? t > ends : t >= ends) return false;
  if (slide.startsAt !== undefined) {
    const starts = Date.parse(slide.startsAt);
    if (Number.isNaN(starts) || t < starts) return false;
  }
  return true;
}

/**
 * Diapositivas vigentes en `now`, en su orden de aparición.
 * - Pop-up desactivado (enabled: false) => [].
 * - Cada diapositiva respeta su propio endsAt.
 * - Lista vacía => no se muestra el pop-up.
 */
export function activeSlides(
  now: Date = new Date(),
  slides: readonly PromoSlide[] = promoPopupSlides,
  config: { enabled: boolean } = promoPopup,
): PromoSlide[] {
  if (!config.enabled) return [];
  return slides.filter((slide) => isSlideActive(slide, now));
}
