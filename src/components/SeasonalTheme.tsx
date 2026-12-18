"use client";

import { useEffect } from "react";

import { isSeasonalNavidadActive } from "~/data/seasonal";

const HTML_CLASS = "season-navidad";

export default function SeasonalTheme() {
  useEffect(() => {
    if (!isSeasonalNavidadActive()) return;
    document.documentElement.classList.add(HTML_CLASS);
    return () => document.documentElement.classList.remove(HTML_CLASS);
  }, []);

  return null;
}