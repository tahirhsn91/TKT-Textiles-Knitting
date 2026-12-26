/**
 * Hero lighting: warm key light, cool rim light and a signal-orange accent.
 * Physically-based intensities (three r155+ default) — tuned to read well
 * against the dark hero backdrop without blowing out the copper material.
 */
export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.55} color="#FFF4EA" />
      <directionalLight position={[4, 5, 5]} intensity={2.4} color="#FFE2C6" />
      <pointLight position={[-3.5, 1.5, 3]} intensity={45} color="#FF3C00" distance={16} decay={2} />
      <pointLight position={[3.5, -2, 2]} intensity={26} color="#7FA6FF" distance={14} decay={2} />
    </>
  );
}
