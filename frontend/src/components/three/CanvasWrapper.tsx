import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";

const HeroScene = lazy(() => import("./scenes/HeroScene"));

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * WebGL canvas wrapper for the login hero.
 *
 * - Lazy-loads the R3F scene so three.js / drei stay out of the main bundle.
 * - Renders the static CSS artwork when WebGL is unavailable or the user has
 *   `prefers-reduced-motion: reduce`.
 * - Catches WebGL/context errors instead of taking the login form down with it.
 */
export function CanvasWrapper({
  className = "",
  fallback,
}: {
  className?: string;
  fallback: ReactNode;
}) {
  const [mode, setMode] = useState<"pending" | "3d" | "fallback">("pending");

  useEffect(() => {
    if (prefersReducedMotion() || !detectWebGL()) setMode("fallback");
    else setMode("3d");
  }, []);

  if (mode !== "3d") {
    return (
      <div className={className} aria-hidden="true">
        {fallback}
      </div>
    );
  }

  return (
    <CanvasErrorBoundary
      fallback={
        <div className={className} aria-hidden="true">
          {fallback}
        </div>
      }
    >
      <div className={className} aria-hidden="true">
        <Suspense fallback={<div className="h-full w-full" />}>
          <HeroScene />
        </Suspense>
      </div>
    </CanvasErrorBoundary>
  );
}
