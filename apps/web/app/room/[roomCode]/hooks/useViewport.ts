"use client";

import { useEffect, useState } from "react";

type ViewportState = {
  width: number;
  height: number;
  reduced: boolean;
  cardWidth: number;
};

function getCardWidth(width: number, height: number): number {
  if (height < 480 && width > height) return 36;
  return Math.max(44, Math.min(96, height * 0.105, width * 0.17));
}

export function useViewport() {
  const [size, setSize] = useState<ViewportState>({ width: 0, height: 0, reduced: false, cardWidth: 64 });

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const check = () => {
      const scrollHeight = document.scrollingElement?.scrollHeight ?? 0;
      if (scrollHeight > innerHeight + 1) console.warn("UNO viewport overflow", { scrollHeight, innerHeight });
    };
    const frame = requestAnimationFrame(check);
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", check);
    };
  }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const width = innerWidth;
      const height = visualViewport?.height ?? innerHeight;
      setSize({ width, height, reduced: media.matches, cardWidth: getCardWidth(width, height) });
    };
    update();
    window.addEventListener("resize", update);
    visualViewport?.addEventListener("resize", update);
    media.addEventListener("change", update);
    return () => {
      window.removeEventListener("resize", update);
      visualViewport?.removeEventListener("resize", update);
      media.removeEventListener("change", update);
    };
  }, []);

  return {
    ...size,
    short: size.height < 480 && size.width > size.height,
    phone: size.width < 700,
    portrait: size.width < size.height,
  };
}
