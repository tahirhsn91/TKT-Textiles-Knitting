import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

interface LogoEmblemProps {
  position?: [number, number, number];
  scale?: number;
}

/**
 * A 3D TKT logo emblem: a bevelled ceramic plaque carrying the brand wordmark
 * (the supplied `/logo.png` used as a texture) with a glowing signal-orange
 * rim. Gentle float + slow yaw so the logo stays readable from all angles.
 */
export function LogoEmblem({
  position = [0, 0, 0],
  scale = 1,
}: LogoEmblemProps) {
  const floatRef = useRef<THREE.Group>(null);
  const logoTexture = useLoader(THREE.TextureLoader, "/logo.png");

  useEffect(() => {
    logoTexture.colorSpace = THREE.SRGBColorSpace;
    logoTexture.anisotropy = 8;
    logoTexture.needsUpdate = true;
  }, [logoTexture]);

  const { plateGeo, rimGeo, logoGeo } = useMemo(() => {
    const plate = new THREE.ExtrudeGeometry(roundedRectShape(2.5, 1.42, 0.22), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 12,
    });
    plate.translate(0, 0, -0.07);

    const rim = new THREE.ExtrudeGeometry(roundedRectShape(2.64, 1.56, 0.26), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 12,
    });
    rim.translate(0, 0, -0.09);

    // 316x168 logo aspect ratio.
    const logo = new THREE.PlaneGeometry(1.9, 1.9 * (168 / 316));

    return { plateGeo: plate, rimGeo: rim, logoGeo: logo };
  }, []);

  useEffect(
    () => () => {
      plateGeo.dispose();
      rimGeo.dispose();
      logoGeo.dispose();
    },
    [plateGeo, rimGeo, logoGeo],
  );

  useFrame((state) => {
    if (!floatRef.current) return;
    const t = state.clock.elapsedTime;
    floatRef.current.rotation.y = Math.sin(t * 0.32) * 0.26;
    floatRef.current.rotation.x = Math.sin(t * 0.27) * 0.06;
    floatRef.current.position.y = Math.sin(t * 0.6) * 0.08;
  });

  return (
    <group position={position} scale={scale}>
      <group ref={floatRef}>
        {/* Signal-orange rim */}
        <mesh geometry={rimGeo}>
          <meshStandardMaterial
            color="#FF3C00"
            emissive="#FF3C00"
            emissiveIntensity={0.7}
            roughness={0.35}
            metalness={0.5}
          />
        </mesh>

        {/* Cream ceramic plate */}
        <mesh geometry={plateGeo} position={[0, 0, 0.02]}>
          <meshStandardMaterial color="#F1E7D3" roughness={0.5} metalness={0.12} />
        </mesh>

        {/* TKT wordmark texture */}
        <mesh geometry={logoGeo} position={[0, 0, 0.115]}>
          <meshBasicMaterial
            map={logoTexture}
            transparent
            alphaTest={0.05}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
