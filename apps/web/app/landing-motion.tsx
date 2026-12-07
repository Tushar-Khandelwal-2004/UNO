"use client";

import { useEffect } from "react";

export default function LandingMotion() {
  useEffect(() => {
    const links = document.querySelectorAll<HTMLAnchorElement>(".arcade header nav a");
    function selectLink() {
      const hash = window.location.hash;
      const active = hash === "#join" || !hash ? "#quick-start" : hash;
      for (const link of links) {
        if (link.hash === active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }

    function closeMenu(event: MouseEvent) {
      const link = (event.target as HTMLElement).closest(".arcade header details nav a");
      link?.closest("details")?.removeAttribute("open");
    }

    selectLink();
    window.addEventListener("hashchange", selectLink);
    document.addEventListener("click", closeMenu);

    let observer: IntersectionObserver | undefined;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries, activeObserver) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("arcade-reveal");
          activeObserver.unobserve(entry.target);
        }
      }, { threshold: 0.08 });
      document.querySelectorAll("[data-arcade-reveal]").forEach((section) => observer?.observe(section));
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("hashchange", selectLink);
      document.removeEventListener("click", closeMenu);
    };
  }, []);

  return null;
}
