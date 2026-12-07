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

    const header = document.querySelector(".arcade-header");
    function syncHeader() { header?.classList.toggle("is-scrolled", window.scrollY > 20); }
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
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

    const scenes = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-visible", entry.isIntersecting);
    }) : undefined;
    document.querySelectorAll("[data-arcade-loop]").forEach((scene) => scenes?.observe(scene));

    return () => {
      scenes?.disconnect();
      window.removeEventListener("scroll", syncHeader);
      observer?.disconnect();
      window.removeEventListener("hashchange", selectLink);
      document.removeEventListener("click", closeMenu);
    };
  }, []);

  return null;
}
