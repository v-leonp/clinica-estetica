import { isPromoPopupActive, promoPopup } from "~/data/promo-popup";

/** Misma vigencia que el pop-up de campaña (America/Lima). */
export function isSeasonalNavidadActive(now: Date = new Date()): boolean {
  return isPromoPopupActive(now, {
    enabled: true,
    endsAt: promoPopup.endsAt,
  });
}
