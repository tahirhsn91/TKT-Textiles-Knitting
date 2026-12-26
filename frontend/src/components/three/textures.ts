import * as THREE from "three";

/**
 * Procedural canvas textures for the knitted-textile hero. Generated at
 * runtime so there are no binary assets to load and the textures stay crisp
 * at any DPR.
 */

/** Stockinette-style knit: rows of V stitches in cream wool. */
export function makeKnitTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#E9DFC9";
  ctx.fillRect(0, 0, size, size);

  const cols = 14;
  const rows = 20;
  const cw = size / cols;
  const rh = size / rows;
  ctx.lineCap = "round";

  for (let r = -1; r <= rows; r++) {
    for (let col = -1; col <= cols; col++) {
      const x = (col + (r % 2 === 0 ? 0 : 0.5)) * cw + cw * 0.25;
      const y = (r + 0.5) * rh;

      // Dark under-thread (gives the stitch depth).
      ctx.strokeStyle = "rgba(112, 93, 66, 0.62)";
      ctx.lineWidth = cw * 0.3;
      ctx.beginPath();
      ctx.moveTo(x - cw * 0.36, y - rh * 0.36);
      ctx.quadraticCurveTo(x - cw * 0.1, y + rh * 0.06, x, y + rh * 0.38);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + cw * 0.36, y - rh * 0.36);
      ctx.quadraticCurveTo(x + cw * 0.1, y + rh * 0.06, x, y + rh * 0.38);
      ctx.stroke();

      // Light top-thread (cream wool highlight).
      ctx.strokeStyle = "rgba(255, 251, 238, 0.62)";
      ctx.lineWidth = cw * 0.14;
      ctx.beginPath();
      ctx.moveTo(x - cw * 0.32, y - rh * 0.36);
      ctx.quadraticCurveTo(x - cw * 0.07, y + rh * 0.02, x - cw * 0.02, y + rh * 0.26);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + cw * 0.32, y - rh * 0.36);
      ctx.quadraticCurveTo(x + cw * 0.07, y + rh * 0.02, x + cw * 0.02, y + rh * 0.26);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Twisted-ply yarn texture (diagonal bands along the strand). */
export function makeYarnTexture(base: string, shade: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = shade;
  ctx.lineWidth = 26;
  ctx.lineCap = "round";
  for (let i = -size; i < size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, -10);
    ctx.lineTo(i + size, size + 10);
    ctx.stroke();
  }

  // Fine highlight strands.
  ctx.strokeStyle = "rgba(255, 245, 230, 0.28)";
  ctx.lineWidth = 6;
  for (let i = -size; i < size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i + 16, -10);
    ctx.lineTo(i + size + 16, size + 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Wound yarn-ball texture: two crossing families of loops. */
export function makeYarnBallTexture(base: string, shade: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = "round";

  ctx.strokeStyle = shade;
  ctx.lineWidth = 12;
  for (let y = -size; y < size * 2; y += 26) {
    ctx.beginPath();
    ctx.moveTo(-10, y);
    ctx.bezierCurveTo(size * 0.3, y - 34, size * 0.7, y + 34, size + 10, y);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 8;
  for (let x = -size; x < size * 2; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.bezierCurveTo(x + 34, size * 0.3, x - 34, size * 0.7, x, size + 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
