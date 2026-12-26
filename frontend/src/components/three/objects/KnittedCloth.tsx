import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeKnitTexture } from "../textures";

/**
 * A draped knitted cloth: a gently folded plane with a procedural knit-stitch
 * texture (also used as a bump map), framed by a knitted ring (collar/scarf).
 * Animation mutates the mesh ref only — no React state per frame.
 */
export function KnittedCloth() {
  const clothRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const knitTexture = useMemo(() => makeKnitTexture(), []);

  const clothGeometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(3.0, 2.35, 64, 48);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z =
        Math.sin(x * 1.4) * 0.17 +
        Math.cos(y * 1.15 + x * 0.45) * 0.13 +
        Math.sin((x + y) * 0.75) * 0.07;
      pos.setZ(i, z);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(
    () => () => {
      knitTexture.dispose();
      clothGeometry.dispose();
    },
    [knitTexture, clothGeometry],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (clothRef.current) {
      clothRef.current.rotation.y = -0.35 + Math.sin(t * 0.24) * 0.12;
      clothRef.current.rotation.x = -0.52 + Math.sin(t * 0.33) * 0.06;
      clothRef.current.rotation.z = Math.sin(t * 0.2) * 0.05;
      clothRef.current.position.y = Math.sin(t * 0.5) * 0.06;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = 0.35 + Math.sin(t * 0.22) * 0.1;
      ringRef.current.rotation.y = 0.3 + Math.cos(t * 0.28) * 0.1;
    }
  });

  return (
    <group>
      <mesh ref={clothRef} rotation={[-0.52, -0.35, 0]}>
        <primitive object={clothGeometry} attach="geometry" />
        <meshStandardMaterial
          map={knitTexture}
          bumpMap={knitTexture}
          bumpScale={0.05}
          color="#FFFFFF"
          roughness={0.92}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Knitted loop / collar framing the cloth. */}
      <mesh ref={ringRef} rotation={[0.85, 0.3, 0.35]}>
        <torusGeometry args={[1.72, 0.075, 16, 128]} />
        <meshStandardMaterial
          map={knitTexture}
          bumpMap={knitTexture}
          bumpScale={0.04}
          color="#EFE5D0"
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>
    </group>
  );
}
