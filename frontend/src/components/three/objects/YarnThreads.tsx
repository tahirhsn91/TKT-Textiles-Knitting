import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeYarnTexture } from "../textures";

interface ThreadSpec {
  color: string;
  shade: string;
  radius: number;
  points: [number, number, number][];
}

const THREADS: ThreadSpec[] = [
  {
    color: "#FF6A3D",
    shade: "#C94E22",
    radius: 0.05,
    points: [
      [-2.8, -1.0, 0.6],
      [-1.9, 0.7, 1.0],
      [-0.5, 1.8, 0.45],
      [0.9, 1.0, 0.15],
      [2.0, -0.4, 0.5],
      [2.9, 0.3, 0.0],
    ],
  },
  {
    color: "#2A4C7A",
    shade: "#1B3354",
    radius: 0.04,
    points: [
      [-2.4, 1.4, -0.2],
      [-1.2, 0.2, 0.6],
      [0.2, -1.4, 0.9],
      [1.6, -0.6, 0.3],
      [2.6, 1.0, -0.4],
    ],
  },
  {
    color: "#F4E9D8",
    shade: "#CBBEA6",
    radius: 0.055,
    points: [
      [2.2, 1.7, 0.2],
      [1.0, 0.9, 0.7],
      [-0.4, 0.2, 0.95],
      [-1.6, -0.6, 0.45],
      [-2.6, -1.6, -0.1],
    ],
  },
  {
    color: "#C8891E",
    shade: "#946410",
    radius: 0.035,
    points: [
      [-1.2, -1.7, 0.3],
      [-0.2, -0.8, 0.8],
      [1.0, 0.3, 0.5],
      [2.2, 1.4, 0.0],
    ],
  },
];

/**
 * Loose yarn threads weaving around the knitted cloth — TubeGeometry along
 * Catmull-Rom curves with a twisted-ply texture. The whole group sways
 * gently in useFrame.
 */
export function YarnThreads() {
  const groupRef = useRef<THREE.Group>(null);

  const threads = useMemo(
    () =>
      THREADS.map((spec, i) => {
        const curve = new THREE.CatmullRomCurve3(
          spec.points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
          false,
          "catmullrom",
          0.5,
        );
        const geometry = new THREE.TubeGeometry(curve, 160, spec.radius, 8, false);
        const texture = makeYarnTexture(spec.color, spec.shade);
        texture.repeat.set(10, 1);
        return { key: i, geometry, texture, color: spec.color };
      }),
    [],
  );

  useEffect(
    () => () => {
      for (const t of threads) {
        t.geometry.dispose();
        t.texture.dispose();
      }
    },
    [threads],
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z = Math.sin(t * 0.35) * 0.05;
    groupRef.current.rotation.y = Math.sin(t * 0.22) * 0.07;
    groupRef.current.position.y = Math.sin(t * 0.45) * 0.07;
  });

  return (
    <group ref={groupRef}>
      {threads.map((t) => (
        <mesh key={t.key} geometry={t.geometry}>
          <meshStandardMaterial
            map={t.texture}
            roughness={0.82}
            metalness={0.05}
            emissive={t.color}
            emissiveIntensity={0.06}
          />
        </mesh>
      ))}
    </group>
  );
}
