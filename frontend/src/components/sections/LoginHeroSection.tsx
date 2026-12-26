import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { CanvasWrapper } from "@/components/three/CanvasWrapper";
import { TextReveal } from "@/components/animations/TextReveal";
import { ScrollAnimation } from "@/components/animations/ScrollAnimation";

gsap.registerPlugin(ScrollTrigger);

const CAPABILITIES = [
  { title: "Daily Production", copy: "Machine-level fabric output, logged as it happens." },
  { title: "Yarn Receipts & Deliveries", copy: "Every challan, count and weight accounted for." },
  { title: "Payroll & Invoicing", copy: "Salary runs, advances, loans and FBR sales tax invoices." },
];

const HERO_FALLBACK = (
  <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_30%,rgba(255,60,0,0.28),transparent_55%),radial-gradient(circle_at_75%_70%,rgba(255,138,91,0.16),transparent_50%)]" />
);

/**
 * Public login hero: full-bleed 3D scene (lazy, WebGL-gated, reduced-motion
 * aware), GSAP headline/entrance motion, Lenis smooth scrolling and a
 * scroll-revealed capabilities strip below the fold. The login card is passed
 * in as children so the page keeps ownership of the auth form.
 */
export function LoginHeroSection({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Lenis smooth scrolling — this page only — driven by GSAP's ticker and
  // synced with ScrollTrigger. Skipped when reduced motion is requested.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    ScrollTrigger.refresh();
    return () => {
      gsap.ticker.remove(raf);
      lenis.off("scroll", onScroll);
      lenis.destroy();
    };
  }, []);

  // Card + supporting copy entrance. useLayoutEffect avoids a visible flash of
  // the pre-animation state (the initial fromTo values are applied pre-paint).
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { y: 36, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: "power3.out", delay: 0.15 },
      );
      gsap.fromTo(
        "[data-hero-fade]",
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, ease: "power2.out", stagger: 0.12, delay: 0.35 },
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative min-h-[100dvh] overflow-hidden bg-[#0B0D0A] text-[#F5F1E8]">
      <CanvasWrapper className="pointer-events-none absolute inset-0" fallback={HERO_FALLBACK} />

      {/* Legibility scrims over the 3D scene. */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(11,13,10,0.92)_0%,rgba(11,13,10,0.55)_46%,rgba(11,13,10,0.25)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,60,0,0.12),transparent_55%)]" />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-7xl flex-col px-6 py-8 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between" data-hero-fade>
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 items-center rounded-full border border-white/15 bg-white/5 px-4 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-white/70">
              TKT Textiles
            </span>
            <span className="hidden text-xs uppercase tracking-[0.28em] text-white/40 sm:inline">
              Knitting Operations
            </span>
          </div>
          <span className="hidden text-xs uppercase tracking-[0.28em] text-white/40 md:inline">
            Precision knitwear
          </span>
        </div>

        <div className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="max-w-xl">
            <p
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#FF3C00]/40 bg-[#FF3C00]/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#FF8A5B]"
              data-hero-fade
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF3C00]" /> Knitting operations platform
            </p>

            <TextReveal
              text="Precision knitting, engineered end to end."
              className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
            />

            <p
              className="mt-5 max-w-md text-base leading-relaxed text-white/60 sm:text-lg"
              data-hero-fade
            >
              Daily production, yarn movement, attendance, payroll and invoicing — one calm, powerful
              workspace for the whole floor.
            </p>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/45" data-hero-fade>
              <span>Production</span>
              <span className="text-white/15">/</span>
              <span>Yarn &amp; Fabric</span>
              <span className="text-white/15">/</span>
              <span>Payroll</span>
              <span className="text-white/15">/</span>
              <span>FBR Invoicing</span>
            </div>
          </div>

          <div ref={cardRef} className="w-full max-w-sm justify-self-center lg:justify-self-end">
            {children}
          </div>
        </div>

        <div
          className="hidden items-center gap-2 pb-2 text-[0.65rem] uppercase tracking-[0.3em] text-white/35 sm:flex"
          data-hero-fade
        >
          <span className="h-px w-10 bg-white/20" /> Scroll to explore
        </div>
      </div>

      {/* Capability strip — revealed on scroll. */}
      <section className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-20 sm:px-10 lg:px-12">
        <div className="grid gap-4 border-t border-white/10 pt-10 sm:grid-cols-3">
          {CAPABILITIES.map((c, i) => (
            <ScrollAnimation key={c.title} delay={i * 0.08}>
              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-sm">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-[#FF8A5B]">
                  0{i + 1}
                </p>
                <h2 className="mt-2 text-base font-semibold text-white/90">{c.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-white/50">{c.copy}</p>
              </div>
            </ScrollAnimation>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-white/30">
          © {new Date().getFullYear()} TKT Textiles — Knitting Operations
        </p>
      </section>
    </div>
  );
}
