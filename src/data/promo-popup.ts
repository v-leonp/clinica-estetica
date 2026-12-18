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