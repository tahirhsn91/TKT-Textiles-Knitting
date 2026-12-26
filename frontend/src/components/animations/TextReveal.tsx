import { useLayoutEffect, useRef, type RefObject } from "react";
import gsap from "gsap";

type TextTag = "h1" | "h2" | "p" | "div";

interface TextRevealProps {
  text: string;
  tag?: TextTag;
  className?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
}

/**
 * Splits a heading into words and reveals them from below with GSAP.
 * The DOM is readable without JS; when reduced motion is requested the effect
 * is skipped entirely (no hidden initial state).
 */
export function TextReveal({
  text,
  tag = "h1",
  className,
  delay = 0,
  duration = 0.9,
  stagger = 0.07,
}: TextRevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll("[data-tr-word]"),
        { yPercent: 110, opacity: 0 },
        { yPercent: 0, opacity: 1, duration, ease: "power4.out", stagger, delay },
      );
    }, el);
    return () => ctx.revert();
  }, [delay, duration, stagger]);

  const words = text.split(" ");
  const content = words.map((word, i) => (
    <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
      <span data-tr-word className="inline-block will-change-transform">
        {word}
        {i < words.length - 1 ? "\u00A0" : ""}
      </span>
    </span>
  ));

  if (tag === "p") {
    return (
      <p ref={ref as RefObject<HTMLParagraphElement>} className={className}>
        {content}
      </p>
    );
  }
  if (tag === "h2") {
    return (
      <h2 ref={ref as RefObject<HTMLHeadingElement>} className={className}>
        {content}
      </h2>
    );
  }
  if (tag === "div") {
    return (
      <div ref={ref as RefObject<HTMLDivElement>} className={className}>
        {content}
      </div>
    );
  }
  return (
    <h1 ref={ref as RefObject<HTMLHeadingElement>} className={className}>
      {content}
    </h1>
  );
}
