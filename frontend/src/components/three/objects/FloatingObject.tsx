import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei/core/Float";
import * as THREE from "three";

const ORBS: Array<{
  position: [number, number, number];
  radius: number;
  color: string;
  metalness: number;
  roughness: number;
}> = [
  { position: [2.2, 1.1, -0.6], radius: 0.16, color: "#F4E9D8", metalness: 0.6, roughness: 0.25 },
  { position: [-2.1, -1.2, -0.3], radius: 0.12, color: "#FF8A5B", metalness: 0.8, roughness: 0.2 },
  { position: [1.9, -1.5, 0.4], radius: 0.09, color: "#FF3C00", metalness: 0.5, roughness: 0.3 },
  { position: [-1.7, 1.5, 0.2], radius: 0.1, color: "#F4E9D8", metalness: 0.7, roughness: 0.3 },
  { position: [0.7, 2.1, -1.2], radius: 0.07, color: "#FFD9C7", metalness: 0.4, roughness: 0.4 },
];

/**
 * Native-R3F hero object: an interwoven torus knot (a nod to knitted loops)
 * orbited by two rings and a handful of floating spheres. Everything animates
 * through refs in useFrame — no per-frame React state.
 */
export function FloatingObject() {
  const group = useRef<THREE.Group>(null);
  const knot = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y += delta * 0.12;
      group.current.rotation.x = Math.sin(t * 0.35) * 0.09;
      group.current.position.y = Math.sin(t * 0.6) * 0.12;
    }
    if (knot.current) {
      knot.current.rotation.z += delta * 0.06;
    }
  });

  return (
    <group ref={group}>
      <mesh ref={knot}>
        <torusKnotGeometry args={[1.05, 0.33, 200, 28]} />
        <meshPhysicalMaterial
          color="#FF6A3D"
          metalness={0.85}
          roughness={0.2}
          clearcoat={0.65}
          clearcoatRoughness={0.22}
          emissive="#FF3C00"
          emissiveIntensity={0.12}
        />
      </mesh>

      <mesh rotation={[Math.PI / 2.4, 0.25, 0]}>
        <torusGeometry args={[1.95, 0.03, 16, 128]} />
        <meshStandardMaterial color="#F4E9D8" metalness={0.9} roughness={0.3} />
      </mesh>

      <mesh rotation={[0.45, 0.9, 0.55]}>
        <torusGeometry args={[2.3, 0.018, 12, 128]} />
        <meshStandardMaterial
          color="#FF3C00"
          metalness={0.5}
          roughness={0.35}
          emissive="#FF3C00"
          emissiveIntensity={0.55}
        />
      </mesh>

      <Float speed={1.5} rotationIntensity={0.35} floatIntensity={0.7}>
        {ORBS.map((o, i) => (
          <mesh key={i} position={o.position}>
            <sphereGeometry args={[o.radius, 20, 20]} />
            <meshStandardMaterial color={o.color} metalness={o.metalness} roughness={o.roughness} />
          </mesh>
        ))}
      </Float>
    </group>
  );
}
