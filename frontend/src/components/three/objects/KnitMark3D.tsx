import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface KnitMark3DProps {
  position?: [number, number, number];
  scale?: number;
}

/**
 * The brand's knit-stitch "V" mark (from the favicon) as a 3D extruded tube —
 * signal orange with an emissive glow. Floats and slowly turns beside the
 * knitted cloth.
 */
export function KnitMark3D({
  position = [0, 0, 0],
  scale = 1,
}: KnitMark3DProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.62, 0.55, 0),
        new THREE.Vector3(-0.32, 0.18, 0.02),
        new THREE.Vector3(0, -0.55, 0),
        new THREE.Vector3(0.32, 0.18, 0.02),
        new THREE.Vector3(0.62, 0.55, 0),
      ],
      false,
      "catmullrom",
      0.5,
    );
    return new THREE.TubeGeometry(curve, 96, 0.1, 12, false);
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    meshRef.current.rotation.y = Math.sin(t * 0.4) * 0.5;
    meshRef.current.rotation.z = Math.sin(t * 0.3) * 0.06;
    meshRef.current.position.y = position[1] + Math.sin(t * 0.7) * 0.1;
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={position} scale={scale}>
      <meshStandardMaterial
        color="#FF3C00"
        emissive="#FF3C00"
        emissiveIntensity={0.75}
        roughness={0.3}
        metalness={0.35}
      />
    </mesh>
  );
}
