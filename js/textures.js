import * as THREE from "../vendor/three.module.min.js";

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d") };
}

export function createSnowflakeTexture(size = 128) {
  const { canvas, ctx } = makeCanvas(size, size);
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(c, c, 2, c, c, c * 0.92);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  glow.addColorStop(0.35, "rgba(220, 244, 255, 0.55)");
  glow.addColorStop(1, "rgba(200, 235, 255, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.92, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.6, size * 0.025);
  const r = size * 0.34;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.22, -r * 0.74);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.22, -r * 0.74);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowTexture(
  size = 128,
  innerColor = "rgba(255, 248, 224, 1)",
  midColor = "rgba(243, 201, 120, 0.48)",
  outerColor = "rgba(243, 201, 120, 0)"
) {
  const { canvas, ctx } = makeCanvas(size, size);
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGiftWrapTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size, size);

  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, "#b81e36");
  bg.addColorStop(0.5, "#8f1225");
  bg.addColorStop(1, "#6f0b1a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Diagonal champagne-gold shimmer stripes
  ctx.strokeStyle = "rgba(243, 201, 120, 0.18)";
  ctx.lineWidth = 4;
  for (let i = -size; i < size * 2; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  // Scattered tiny gold stars
  ctx.fillStyle = "rgba(255, 225, 160, 0.55)";
  for (let y = 26; y < size; y += 64) {
    for (let x = 26; x < size; x += 64) {
      const ox = x + ((y / 64) % 2) * 28;
      ctx.beginPath();
      ctx.arc(ox % size, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createRugTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size, size);
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(c, c, size * 0.05, c, c, c * 0.96);
  grad.addColorStop(0, "#b82339");
  grad.addColorStop(0.75, "#8c1527");
  grad.addColorStop(1, "#5c0b18");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Concentric gold rings
  ctx.strokeStyle = "#f3c978";
  ctx.lineWidth = size * 0.018;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.87, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(253, 244, 225, 0.65)";
  ctx.lineWidth = size * 0.008;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.arc(c, c, c * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center snowflake mandala
  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = "rgba(253, 244, 225, 0.35)";
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -c * 0.52);
    ctx.moveTo(0, -c * 0.3);
    ctx.lineTo(-c * 0.1, -c * 0.42);
    ctx.moveTo(0, -c * 0.3);
    ctx.lineTo(c * 0.1, -c * 0.42);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStainedGlassTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size, size);
  const w = size;
  const h = size;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#1c336b");
  bg.addColorStop(0.5, "#3a2561");
  bg.addColorStop(1, "#7c284a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Jewel mosaic panes
  const palette = [
    "rgba(61, 230, 216, 0.35)",
    "rgba(243, 201, 120, 0.38)",
    "rgba(229, 93, 135, 0.38)",
    "rgba(120, 175, 255, 0.35)",
  ];
  const rows = 6;
  const cols = 4;
  const cw = w / cols;
  const ch = h / rows;
  ctx.strokeStyle = "#121521";
  ctx.lineWidth = 5;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = palette[(r * 3 + col) % palette.length];
      ctx.fillRect(col * cw, r * ch, cw, ch);
      ctx.strokeRect(col * cw, r * ch, cw, ch);
    }
  }

  // Rose medallion in upper center
  const cx = w * 0.5;
  const cy = h * 0.34;
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(243, 201, 120, 0.72)" : "rgba(255, 145, 180, 0.65)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(w * 0.08, -w * 0.14, 0, -w * 0.22);
    ctx.quadraticCurveTo(-w * 0.08, -w * 0.14, 0, 0);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrestTexture(
  text = "K & G — 11.11 —",
  width = 1024,
  height = 256
) {
  const { canvas, ctx } = makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);

  // Ribbon / plaque background
  const pad = 16;
  const r = 34;
  ctx.fillStyle = "rgba(18, 26, 52, 0.92)";
  ctx.beginPath();
  ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, r);
  ctx.fill();

  const border = ctx.createLinearGradient(0, 0, width, height);
  border.addColorStop(0, "#f3c978");
  border.addColorStop(0.5, "#fff2cc");
  border.addColorStop(1, "#d9a24b");
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.strokeStyle = "rgba(243, 201, 120, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad + 12, pad + 12, width - (pad + 12) * 2, height - (pad + 12) * 2, r - 8);
  ctx.stroke();

  ctx.fillStyle = "#fdf4e1";
  ctx.font = '600 68px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(243, 201, 120, 0.5)";
  ctx.shadowBlur = 14;
  ctx.fillText(text, width / 2, height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMagicCircleTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size, size);
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(c, c, size * 0.05, c, c, c * 0.95);
  glow.addColorStop(0, "rgba(61, 230, 216, 0.25)");
  glow.addColorStop(0.6, "rgba(243, 201, 120, 0.14)");
  glow.addColorStop(1, "rgba(61, 230, 216, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(c, c);

  ctx.strokeStyle = "#3de6d8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, c * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#f3c978";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, c * 0.74, 0, Math.PI * 2);
  ctx.stroke();

  // Hexagram / double triangle
  for (let t = 0; t < 2; t++) {
    ctx.save();
    ctx.rotate(t * (Math.PI / 3));
    ctx.strokeStyle = t === 0 ? "rgba(61, 230, 216, 0.88)" : "rgba(243, 201, 120, 0.88)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const x = Math.cos(a) * c * 0.72;
      const y = Math.sin(a) * c * 0.72;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Rune ticks
  ctx.strokeStyle = "rgba(255, 240, 195, 0.85)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * c * 0.77, Math.sin(a) * c * 0.77);
    ctx.lineTo(Math.cos(a) * c * 0.85, Math.sin(a) * c * 0.85);
    ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkylineTexture(width = 1024, height = 512) {
  const { canvas, ctx } = makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);

  const buildings = [
    [0, 110, 210],
    [100, 95, 290],
    [185, 80, 235],
    [255, 115, 340],
    [360, 90, 260],
    [440, 130, 390],
    [560, 85, 280],
    [635, 120, 330],
    [745, 95, 250],
    [830, 110, 310],
    [930, 100, 220],
  ];

  for (const [x, w, h] of buildings) {
    const y = height - h;
    ctx.fillStyle = "#0b142c";
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = "rgba(105, 155, 235, 0.16)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Warm lit city windows
    for (let wy = y + 18; wy < height - 24; wy += 24) {
      for (let wx = x + 14; wx < x + w - 18; wx += 20) {
        if (((wx * 13 + wy * 7) % 5) !== 0) {
          ctx.fillStyle =
            ((wx + wy) % 3 === 0)
              ? "rgba(255, 214, 130, 0.78)"
              : "rgba(130, 215, 255, 0.42)";
          ctx.fillRect(wx, wy, 9, 12);
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function loadImageTexture(url, options = {}) {
  const {
    squareCover = false,
    circularFeather = false,
    fallbackLabel = "",
  } = options;

  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  const drawFallback = () => {
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, "#15254d");
    g.addColorStop(1, "#091128");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(243, 201, 120, 0.4)";
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, size - 28, size - 28);
    if (fallbackLabel) {
      ctx.fillStyle = "#f3c978";
      ctx.font = '600 44px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(fallbackLabel, size / 2, size / 2);
    }
  };

  if (!circularFeather) {
    drawFallback();
  } else {
    ctx.clearRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  if (!url) return texture;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    ctx.clearRect(0, 0, size, size);
    if (squareCover) {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) * 0.5;
      const sy = (img.height - side) * 0.42;
      ctx.drawImage(img, sx, Math.max(0, sy), side, side, 0, 0, size, size);
    } else {
      ctx.drawImage(img, 0, 0, size, size);
    }

    if (circularFeather) {
      // Soft radial alpha mask to avoid harsh outer borders on chibi heads
      ctx.globalCompositeOperation = "destination-in";
      const c = size / 2;
      const mask = ctx.createRadialGradient(c, c, size * 0.34, c, c, size * 0.49);
      mask.addColorStop(0, "rgba(0,0,0,1)");
      mask.addColorStop(0.75, "rgba(0,0,0,0.96)");
      mask.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = "source-over";
    }

    texture.needsUpdate = true;
  };
  img.onerror = () => {
    if (!circularFeather) {
      drawFallback();
      texture.needsUpdate = true;
    }
  };
  img.src = url;

  return texture;
}
