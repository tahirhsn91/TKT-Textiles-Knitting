import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeYarnBallTexture } from "../textures";

interface YarnBallProps {
  position?: [number, number, number];
  radius?: number;
  color?: string;
  shade?: string;
  spin?: number;
}

/** A wound yarn ball with a procedural wrapped-strand texture. */
export function YarnBall({
  position = [1.9, -1.35, 0.5],
  radius = 0.42,
  color = "#FF6A3D",
  shade = "#C94E22",
  spin = 0.25,
}: YarnBallProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => makeYarnBallTexture(color, shade), [color, shade]);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y += delta * spin;
    meshRef.current.rotation.x += delta * spin * 0.35;
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[radius, 32, 32]} />
      <meshStandardMaterial map={texture} roughness={0.86} metalness={0.04} />
    </mesh>
  );
}
