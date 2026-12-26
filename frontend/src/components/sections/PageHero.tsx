import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { TextReveal } from "@/components/animations/TextReveal";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

/** Shared button style for actions placed on the dark hero surface. */
export const pageHeroButtonClass =
  "shrink-0 border-transparent bg-[#FF3C00] text-white hover:bg-[#FF5A22]";

/**
 * Dark premium page header — the inner-page counterpart of the login hero.
 * Ink backdrop, signal glow, a subtle knit-stitch texture and a GSAP-animated
 * title. Pages supply their own actions via the `actions` slot.
 */
export function PageHero({ eyebrow, title, description, actions }: PageHeroProps) {
  const rootRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-pagehero-fade]",
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: "power2.out", stagger: 0.09, delay: 0.1 },
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <header
      ref={rootRef}
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D0A] text-[#F5F1E8] shadow-lg shadow-black/10"
    >
      {/* Warm signal glows + subtle stitch texture (decorative). */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_10%,rgba(255,60,0,0.22),transparent_45%),radial-gradient(circle_at_92%_120%,rgba(255,138,91,0.12),transparent_50%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:repeating-linear-gradient(135deg,#fff_0px,#fff_1px,transparent_1px,transparent_11px),repeating-linear-gradient(45deg,#fff_0px,#fff_1px,transparent_1px,transparent_11px)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#FF3C00]/70 to-transparent" />

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 px-5 py-5 sm:px-7 sm:py-6">
        <div className="min-w-0 max-w-2xl">
          <p
            className="inline-flex items-center gap-2 text-[0.66rem] font-semibold uppercase tracking-[0.22em] text-[#FF8A5B]"
            data-pagehero-fade
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF3C00]" />
            {eyebrow}
          </p>
          <TextReveal
            text={title}
            className="mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-[1.75rem]"
            delay={0.05}
          />
          {description && (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60" data-pagehero-fade>
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2" data-pagehero-fade>
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
