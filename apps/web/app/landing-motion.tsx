"use client";

import { useEffect } from "react";
import { flushSync } from "react-dom";
import type LocomotiveScroll from "locomotive-scroll";

function sectionFor(hash: string) {
  return hash ? document.getElementById(hash === "#join" || hash === "#play-now" ? "quick-start" : hash.slice(1)) : null;
}

export default function LandingMotion() {
  useEffect(() => {
    const shell = document.querySelector(".arcade-v3");
    if (!shell) return;
    const header = shell.querySelector(".arcade-header");
    const links = Array.from(shell.querySelectorAll<HTMLAnchorElement>("header nav .arcade-nav"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sections = [...new Set(links.filter((link) => link.pathname === location.pathname).map((link) => sectionFor(link.hash)))].filter((section) => section !== null);
    // Touch scrolling is native. Only load the wheel animation on devices that use it.
    const smoothWheel = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let disposed = false;
    let scroller: LocomotiveScroll | undefined;
    async function syncMotionPreference() {
      if (!smoothWheel.matches) {
        scroller?.destroy();
        scroller = undefined;
        return;
      }
      const module = await import("locomotive-scroll").catch(() => null);
      if (module && !disposed && smoothWheel.matches && !scroller) {
        scroller = new module.default({ lenisOptions: { lerp: 0.12, syncTouch: false } });
      }
    }
    void syncMotionPreference();
    smoothWheel.addEventListener("change", syncMotionPreference);
    let scrollRequest = 0;

    const activationEdge = () => Math.min(180, window.innerHeight - 1);

    function selectSection() {
      const edge = activationEdge() + 1;
      const current = sections.findLast((section) => section.getBoundingClientRect().top <= edge);
      for (const link of links) {
        if (current && link.pathname === location.pathname && link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }

    function syncHeader() {
      header?.classList.toggle("is-scrolled", window.scrollY > 20);
      if (!("IntersectionObserver" in window)) selectSection();
    }

    function jump(hash: string, focusEntry?: string) {
      const target = sectionFor(hash);
      if (!target) return;
      const request = ++scrollRequest;
      const mode = hash === "#join" ? "join" : target.id === "quick-start" ? "create" : undefined;
      if (mode) flushSync(() => target.dispatchEvent(new CustomEvent("playuno:entry-mode", { detail: mode })));
      const finish = () => {
        if (request !== scrollRequest) return;
        if (mode && (focusEntry || mode === "join")) {
          const input = target.querySelector<HTMLInputElement>(mode === "join" ? "[name=roomCode]" : "[name=displayName]");
          (input ?? target).focus({ preventScroll: true });
        } else {
          target.focus({ preventScroll: true });
        }
        selectSection();
      };
      if (scroller) scroller.scrollTo(target, { onComplete: finish });
      else {
        target.scrollIntoView({ block: "start", behavior: "instant" });
        finish();
      }
    }

    function navigate(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search || !sectionFor(link.hash)) return;

      event.preventDefault();
      link.closest("details.arcade-mobile-nav")?.removeAttribute("open");
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      jump(link.hash, link.dataset.entryFocus);
    }

    function followHash() {
      if (location.hash) jump(location.hash, location.hash === "#play-now" ? "create" : undefined);
      else selectSection();
    }

    syncHeader();
    selectSection();
    window.addEventListener("scroll", syncHeader, { passive: true });
    window.addEventListener("hashchange", followHash);
    shell.addEventListener("click", navigate as EventListener);
    const initialFrame = requestAnimationFrame(followHash);

    let observer: IntersectionObserver | undefined;
    if (!reduced.matches && "IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries, activeObserver) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("arcade-reveal");
          activeObserver.unobserve(entry.target);
        }
      }, { threshold: 0.08 });
      shell.querySelectorAll("[data-arcade-reveal]").forEach((section) => observer?.observe(section));
    }

    const scenes = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-visible", entry.isIntersecting);
    }) : undefined;
    shell.querySelectorAll("[data-arcade-loop]").forEach((scene) => scenes?.observe(scene));

    let active: IntersectionObserver | undefined;
    function observeSections() {
      if (!("IntersectionObserver" in window)) return;
      active?.disconnect();
      active = new IntersectionObserver(selectSection, { rootMargin: `0px 0px -${window.innerHeight - activationEdge()}px 0px` });
      sections.forEach((section) => active?.observe(section));
      selectSection();
    }
    observeSections();
    window.addEventListener("resize", observeSections);

    return () => {
      cancelAnimationFrame(initialFrame);
      scrollRequest += 1;
      disposed = true;
      smoothWheel.removeEventListener("change", syncMotionPreference);
      scroller?.destroy();
      active?.disconnect();
      window.removeEventListener("resize", observeSections);
      scenes?.disconnect();
      observer?.disconnect();
      window.removeEventListener("scroll", syncHeader);
      window.removeEventListener("hashchange", followHash);
      shell.removeEventListener("click", navigate as EventListener);
    };
  }, []);

  return null;
}
