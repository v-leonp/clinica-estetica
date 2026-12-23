"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import {
  activeSlides,
  promoPopup,
  promoPopupWhatsAppHref,
  PROMO_POPUP_STORAGE_KEY,
  type PromoSlide,
} from "~/data/promo-popup";
import { trackPromoPopup, trackWhatsAppClick } from "~/lib/analytics";

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function wasSeenThisSession(): boolean {
  try {
    return sessionStorage.getItem(PROMO_POPUP_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeenThisSession(): void {
  try {
    sessionStorage.setItem(PROMO_POPUP_STORAGE_KEY, "1");
  } catch {
    // Navegación privada u almacenamiento bloqueado: no impedimos mostrarlo.
  }
}

type CloseReason = "esc" | "backdrop" | "button" | "click" | "timer";

/** Clases de tamaño por orientación: cada diapositiva ocupa lo máximo posible sin recortarse. */
function frameClass(slide: PromoSlide): string {
  const portrait = slide.imageHeight > slide.imageWidth;
  return portrait
    ? // Vertical 4:5: casi todo el alto en escritorio y casi todo el ancho en móvil.
      "w-[min(94vw,calc((100dvh-4.5rem)*4/5))]"
    : // Horizontal (2x1): mismo tamaño que antes.
      "w-[min(90vw,calc(85dvh*4/3))]";
}

export default function PromoPopup() {
  const [open, setOpen] = useState(false);
  const [slides, setSlides] = useState<PromoSlide[]>([]);
  const [index, setIndex] = useState(0);
  const [autoplayStopped, setAutoplayStopped] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const whatsappHref = promoPopupWhatsAppHref();

  const close = useCallback(
    (reason: CloseReason, slide?: PromoSlide) => {
      setOpen(false);
      if (reason === "click") {
        trackPromoPopup("popup_click", promoPopup.id);
        if (!slide || slide.link === "whatsapp") {
          trackWhatsAppClick("promo_popup");
        }
      } else {
        trackPromoPopup("popup_close", promoPopup.id);
      }
      const previous = previousFocusRef.current;
      if (previous && typeof previous.focus === "function") {
        previous.focus();
      }
    },
    [],
  );

  useEffect(() => {
    const active = activeSlides();
    if (active.length === 0 || wasSeenThisSession()) return;

    const showTimer = window.setTimeout(() => {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      markSeenThisSession();
      setSlides(active);
      setIndex(0);
      setOpen(true);
    }, promoPopup.delayMs);

    return () => window.clearTimeout(showTimer);
  }, []);

  const current = slides[index];
  const hasNext = index < slides.length - 1;
  const autoAdvanceMs = current?.autoAdvanceMs;

  // Avance automático: la diapositiva actual pasa a la siguiente tras autoAdvanceMs.
  useEffect(() => {
    if (!open || autoplayStopped || !hasNext || !autoAdvanceMs) return;
    const timer = window.setTimeout(() => {
      setIndex((i) => Math.min(i + 1, slides.length - 1));
    }, autoAdvanceMs);
    return () => window.clearTimeout(timer);
  }, [open, autoplayStopped, hasNext, autoAdvanceMs, index, slides.length]);

  // Cierre automático: se cuenta desde que se muestra cada diapositiva,
  // así la 2x1 conserva sus 15 s aunque antes se haya visto el En Vivo.
  useEffect(() => {
    if (!open) return;
    const autoCloseTimer = window.setTimeout(
      () => close("timer"),
      promoPopup.autoCloseMs,
    );
    return () => window.clearTimeout(autoCloseTimer);
  }, [open, index, close]);

  useEffect(() => {
    if (!open) return;

    trackPromoPopup("popup_view", promoPopup.id);
    closeRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close("esc");
        return;
      }
      if (event.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const nodes = Array.from(
        root.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((node) => node.tabIndex >= 0 && node.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  const goTo = (next: number) => {
    setAutoplayStopped(true);
    setIndex(next);
  };

  if (!open || !current) return null;

  const multiple = slides.length > 1;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-ink-900/70 motion-safe:transition-opacity motion-safe:duration-300"
        aria-label="Cerrar promoción"
        onClick={() => close("backdrop")}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-w-full flex-col items-center motion-safe:animate-[promo-popup-in_300ms_ease-out] motion-reduce:animate-none"
      >
        <h2 id={titleId} className="sr-only">
          {multiple ? current.dialogTitle : promoPopup.dialogTitle}
        </h2>
        <div
          className={`relative max-w-full motion-safe:transition-[width] motion-safe:duration-500 ${frameClass(current)}`}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={() => close("button")}
            aria-label="Cerrar promoción"
            className="absolute -right-1 -top-1 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-cream-200 bg-cream-50 text-2xl leading-none text-ink-900 shadow-soft hover:bg-white focus:outline-none focus:ring-2 focus:ring-gold-ink focus:ring-offset-2 focus:ring-offset-ink-900"
          >
            <span aria-hidden="true">×</span>
          </button>
          <div
            className="relative grid w-full overflow-hidden rounded-xl"
            aria-roledescription={multiple ? "carrusel" : undefined}
          >
            {slides.map((slide, i) => {
              const active = i === index;
              const href =
                slide.link === "whatsapp" ? whatsappHref : slide.href;
              return (
                <a
                  key={slide.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-hidden={!active}
                  tabIndex={active ? 0 : -1}
                  aria-label={
                    slide.link === "external"
                      ? `${slide.dialogTitle}. Abre el TikTok de la Dra. Melissa Vigo en una pestaña nueva`
                      : undefined
                  }
                  onClick={() => close("click", slide)}
                  className={`col-start-1 row-start-1 block self-center focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-ink-900 motion-safe:transition-opacity motion-safe:duration-700 motion-safe:ease-in-out ${
                    active
                      ? "relative z-10 opacity-100"
                      : "pointer-events-none absolute inset-x-0 top-0 z-0 opacity-0"
                  }`}
                >
                  <Image
                    src={slide.image}
                    alt={slide.alt}
                    width={slide.imageWidth}
                    height={slide.imageHeight}
                    priority
                    quality={85}
                    sizes="(max-width: 640px) 94vw, 720px"
                    className="h-auto max-h-[calc(100dvh-4.5rem)] w-full object-contain"
                  />
                </a>
              );
            })}
          </div>
        </div>
        {multiple && (
          <div
            className="mt-3 flex items-center gap-2"
            role="group"
            aria-label="Elegir imagen del anuncio"
          >
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ver: ${slide.dialogTitle}`}
                aria-current={i === index ? "true" : undefined}
                className={`h-3 rounded-full border border-cream-50/80 shadow-soft motion-safe:transition-all motion-safe:duration-300 focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-ink-900 ${
                  i === index
                    ? "w-7 bg-cream-50"
                    : "w-3 bg-cream-50/40 hover:bg-cream-50/70"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
