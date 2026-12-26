import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei/core/Float";
import * as THREE from "three";
import { KnittedCloth } from "./KnittedCloth";
import { YarnThreads } from "./YarnThreads";
import { YarnBall } from "./YarnBall";
import { LogoEmblem } from "./LogoEmblem";
import { KnitMark3D } from "./KnitMark3D";

/**
 * Knitted-textile hero centrepiece: a draped knitted cloth framed by a knitted
 * ring, with loose yarn threads weaving around it and yarn balls floating in
 * front. Everything animates through refs in useFrame (no per-frame state).
 */
export function FloatingObject() {
  const group = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      // Gentle sway + very slow yaw so the stitch texture catches the light.
      group.current.rotation.y = Math.sin(t * 0.18) * 0.16;
      group.current.rotation.x = Math.sin(t * 0.28) * 0.05;
      group.current.position.y = Math.sin(t * 0.55) * 0.1;
    }
  });

  return (
    <group ref={group}>
      <KnittedCloth />
      <YarnThreads />

      {/* TKT logo emblem: bevelled ceramic plaque using /logo.png as a texture. */}
      <LogoEmblem position={[0.15, 0.35, 1.35]} scale={0.68} />

      {/* 3D knit-stitch V mark (from the favicon) floating beside the cloth. */}
      <KnitMark3D position={[-1.95, 0.95, 0.85]} scale={0.85} />

      {/* Foreground yarn balls, floating independently. */}
      <Float speed={1.4} rotationIntensity={0.3} floatIntensity={0.6}>
        <YarnBall position={[1.95, -1.35, 0.55]} radius={0.44} color="#FF6A3D" shade="#C94E22" spin={0.22} />
        <YarnBall position={[-2.05, 1.25, 0.35]} radius={0.3} color="#2A4C7A" shade="#1B3354" spin={0.18} />
        <YarnBall position={[1.35, 1.65, -0.2]} radius={0.24} color="#F4E9D8" shade="#CBBEA6" spin={0.15} />
      </Float>
    </group>
  );
}
