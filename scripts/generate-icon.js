const { PNG } = require('pngjs');
const fs = require('fs');
const path = require('path');

const SIZE = 256;
const png = new PNG({ width: SIZE, height: SIZE });

// Helper: set pixel with alpha
function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
  const idx = (SIZE * y + x) << 2;
  png.data[idx] = r;
  png.data[idx + 1] = g;
  png.data[idx + 2] = b;
  png.data[idx + 3] = a;
}

// Helper: filled circle
function fillCircle(cx, cy, r, cr, cg, cb, ca = 255) {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (dist <= r) setPixel(x, y, cr, cg, cb, ca);
    }
  }
}

// Helper: outline circle
function strokeCircle(cx, cy, r, cr, cg, cb, thickness = 2) {
  for (let y = cy - r - thickness; y <= cy + r + thickness; y++) {
    for (let x = cx - r - thickness; x <= cx + r + thickness; x++) {
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (dist >= r - thickness && dist <= r) setPixel(x, y, cr, cg, cb);
    }
  }
}

// Helper: filled rectangle
function fillRect(x1, y1, x2, y2, cr, cg, cb) {
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
      setPixel(x, y, cr, cg, cb);
    }
  }
}

// Helper: line
function drawLine(x1, y1, x2, y2, cr, cg, cb, thickness = 2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    const x = Math.round(x1 + dx * t);
    const y = Math.round(y1 + dy * t);
    for (let ty = -Math.floor(thickness / 2); ty <= Math.floor(thickness / 2); ty++) {
      for (let tx = -Math.floor(thickness / 2); tx <= Math.floor(thickness / 2); tx++) {
        setPixel(x + tx, y + ty, cr, cg, cb);
      }
    }
  }
}

// Helper: anti-aliased circle (smoother edges)
function fillCircleAA(cx, cy, r, cr, cg, cb) {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (dist <= r - 1) {
        setPixel(x, y, cr, cg, cb);
      } else if (dist <= r + 0.5) {
        const alpha = Math.max(0, Math.min(255, Math.round((r + 0.5 - dist) * 255)));
        setPixel(x, y, cr, cg, cb, alpha);
      }
    }
  }
}

// --- Draw the icon ---

// Background: dark parchment circle with border
fillCircleAA(128, 128, 125, 30, 20, 10);        // Dark brown circle
fillCircleAA(128, 128, 120, 50, 35, 15);        // Inner darker brown
strokeCircle(128, 128, 123, 180, 140, 40, 3);    // Gold border

// Inner parchment area
fillCircleAA(128, 128, 108, 180, 155, 100);     // Parchment color
fillCircleAA(128, 128, 103, 165, 140, 85);      // Slightly darker

// Crossed swords (⚔️)
const swordColor = [200, 180, 120];
const swordHilt = [140, 100, 40];
const swordGlow = [255, 220, 120];

// Sword 1: top-left to bottom-right
for (let i = -60; i <= 60; i++) {
  const x = 128 + Math.round(i * 0.7);
  const y = 128 + Math.round(i * 0.7);
  const width = Math.max(1, Math.round(3 * (1 - Math.abs(i) / 70)));
  for (let w = -width; w <= width; w++) {
    setPixel(x + w, y, ...swordColor);
  }
}
// Blade glow
for (let i = -55; i <= 55; i++) {
  const x = 128 + Math.round(i * 0.7);
  const y = 128 + Math.round(i * 0.7);
  setPixel(x - 2, y - 1, ...swordGlow, 100);
  setPixel(x + 2, y + 1, ...swordGlow, 100);
}

// Sword 2: top-right to bottom-left
for (let i = -60; i <= 60; i++) {
  const x = 128 + Math.round(i * 0.7);
  const y = 128 - Math.round(i * 0.7);
  const width = Math.max(1, Math.round(3 * (1 - Math.abs(i) / 70)));
  for (let w = -width; w <= width; w++) {
    setPixel(x + w, y, ...swordColor);
  }
}
// Blade glow
for (let i = -55; i <= 55; i++) {
  const x = 128 + Math.round(i * 0.7);
  const y = 128 - Math.round(i * 0.7);
  setPixel(x - 2, y - 1, ...swordGlow, 100);
  setPixel(x + 2, y + 1, ...swordGlow, 100);
}

// Crossguards
for (let w = -12; w <= 12; w++) {
  setPixel(128 + w - 30, 128 - 30, ...swordHilt);
  setPixel(128 + w + 30, 128 - 30, ...swordHilt);
  setPixel(128 + w - 30, 128 + 30, ...swordHilt);
  setPixel(128 + w + 30, 128 + 30, ...swordHilt);
}

// Hilt points
for (let i = 0; i < 10; i++) {
  const offset = 35 + i;
  setPixel(128 - offset, 128 - offset, ...swordHilt);
  setPixel(128 + offset, 128 - offset, ...swordHilt);
  setPixel(128 - offset, 128 + offset, ...swordHilt);
  setPixel(128 + offset, 128 + offset, ...swordHilt);
}

// Center shield emblem
fillCircleAA(128, 128, 18, 140, 30, 30);         // Red shield
strokeCircle(128, 128, 18, 200, 170, 50, 2);     // Gold outline
fillCircleAA(128, 128, 10, 180, 150, 40);        // Gold center dot

// Decorative border dots (12 o'clock positions)
for (let angle = 0; angle < 360; angle += 30) {
  const rad = (angle * Math.PI) / 180;
  const x = Math.round(128 + Math.cos(rad) * 115);
  const y = Math.round(128 + Math.sin(rad) * 115);
  fillCircleAA(x, y, 3, 200, 170, 50);
}

// D20-style lines around the inner ring
for (let angle = 0; angle < 360; angle += 60) {
  const rad = (angle * Math.PI) / 180;
  const x1 = Math.round(128 + Math.cos(rad) * 95);
  const y1 = Math.round(128 + Math.sin(rad) * 95);
  const x2 = Math.round(128 + Math.cos(rad + 0.5) * 105);
  const y2 = Math.round(128 + Math.sin(rad + 0.5) * 105);
  drawLine(x1, y1, x2, y2, 120, 90, 30, 1);
}

// Save PNG
const buffer = PNG.sync.write(png);
const outputPath = path.join(__dirname, '..', 'assets', 'icon.png');
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, buffer);
console.log(`Icon created: ${outputPath} (${buffer.length} bytes)`);

// Also create smaller versions for different uses
function createScaled(scale) {
  const s = Math.round(SIZE * scale);
  const small = new PNG({ width: s, height: s });
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const srcX = Math.min(SIZE - 1, Math.round(x / scale));
      const srcY = Math.min(SIZE - 1, Math.round(y / scale));
      const srcIdx = (SIZE * srcY + srcX) << 2;
      const dstIdx = (s * y + x) << 2;
      small.data[dstIdx] = png.data[srcIdx];
      small.data[dstIdx + 1] = png.data[srcIdx + 1];
      small.data[dstIdx + 2] = png.data[srcIdx + 2];
      small.data[dstIdx + 3] = png.data[srcIdx + 3];
    }
  }
  return PNG.sync.write(small);
}

// 16x16 for favicon
const icon16 = createScaled(16 / SIZE);
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'icon-16.png'), icon16);

// 32x32 for taskbar
const icon32 = createScaled(32 / SIZE);
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'icon-32.png'), icon32);

// 48x48 for installer
const icon48 = createScaled(48 / SIZE);
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'icon-48.png'), icon48);

// 128x128 for general use
const icon128 = createScaled(128 / SIZE);
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'icon-128.png'), icon128);

console.log('All icon sizes created!');
