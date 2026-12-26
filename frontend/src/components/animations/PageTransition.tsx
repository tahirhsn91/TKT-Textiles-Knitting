import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

/**
 * Route-change entrance for the authenticated content area: a short fade/slide
 * whenever the location changes. Respects prefers-reduced-motion.
 */
export function PageTransition({
  routeKey,
  children,
}: {
  routeKey: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 10 },
      {
        opacity: 1,
        y: 0,
        duration: 0.4,
        ease: "power2.out",
        clearProps: "transform,opacity",
      },
    );
    return () => {
      tween.kill();
    };
  }, [routeKey]);

  return <div ref={ref}>{children}</div>;
}
