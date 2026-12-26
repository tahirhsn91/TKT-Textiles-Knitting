import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Lighting } from "../effects/Lighting";
import { ParticleSystem } from "../effects/ParticleSystem";
import { FloatingObject } from "../objects/FloatingObject";

/**
 * Pointer-driven camera parallax. Listens on window (not on the canvas) so the
 * overlay content can keep `pointer-events` while the scene still reacts to
 * the cursor. Damped positions — no state updates per frame.
 */
function CameraRig() {
  const { camera } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const target = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.current.x * 0.55, 2.6, d);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.current.y * 0.35, 2.6, d);
    camera.lookAt(target);
  });

  return null;
}

function SceneContent() {
  const { size } = useThree();
  const narrow = size.width < 1024;
  const position: [number, number, number] = narrow ? [0, 1.15, 0] : [0.35, 0.05, 0];
  const scale = narrow ? 0.72 : 1;

  return (
    <group position={position} scale={scale}>
      <FloatingObject />
    </group>
  );
}

export default function HeroScene() {
  const narrow =
    typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;

  return (
    <Canvas
      dpr={narrow ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0, 6], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%" }}
    >
      <Suspense fallback={null}>
        <Lighting />
        <CameraRig />
        <SceneContent />
        <ParticleSystem count={narrow ? 180 : 420} />
      </Suspense>
    </Canvas>
  );
}
