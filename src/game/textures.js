import * as THREE from 'three';

function finalizeTexture(canvas, maxAniso = 4, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createRoadTexture(maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Rich modern charcoal-blue asphalt
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 3200; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 44 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${shade}, ${shade + 9}, ${shade + 22})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Slight tire wear tracks in each of the 3 lanes
  const lanes = [85, 256, 427];
  lanes.forEach((cx) => {
    ctx.fillStyle = 'rgba(20, 29, 44, 0.22)';
    ctx.fillRect(cx - 42, 0, 18, 512);
    ctx.fillRect(cx + 24, 0, 18, 512);
  });

  // Crisp curb edges (left & right coral/cream alternating blocks)
  const blockH = 64;
  for (let y = 0; y < 512; y += blockH) {
    const isAlt = (y / blockH) % 2 === 0;
    ctx.fillStyle = isAlt ? '#f97316' : '#fef3c7';
    ctx.fillRect(0, y, 18, blockH);
    ctx.fillRect(494, y, 18, blockH);
  }

  // Solid edge shoulder lines
  ctx.fillStyle = 'rgba(255, 248, 232, 0.85)';
  ctx.fillRect(24, 0, 6, 512);
  ctx.fillRect(482, 0, 6, 512);

  // Dashed lane dividers between 3 lanes
  ctx.fillStyle = '#fff5d6';
  for (let y = 16; y < 512; y += 128) {
    ctx.fillRect(167, y, 9, 72);
    ctx.fillRect(336, y, 9, 72);
  }

  const tex = finalizeTexture(canvas, maxAniso, 1, 2);
  return tex;
}

export function createSidewalkTexture(maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 0, 256, 256);

  // Modern warm stone paver grid
  ctx.strokeStyle = '#c9beae';
  ctx.lineWidth = 4;
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const tint = (x + y) % 128 === 0 ? '#ede6db' : '#dfd5c6';
      ctx.fillStyle = tint;
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.strokeRect(x, y, 64, 64);
    }
  }

  return finalizeTexture(canvas, maxAniso, 1, 2);
}

export function createCatFurTexture(maxAniso = 4, catConfig = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const base = catConfig?.primaryColor || '#ff923b';
  const stripe = catConfig?.stripeColor || '#d96218';
  const style = catConfig?.furStyle || 'tabby_orange';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  if (style === 'solid_black') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(99, 102, 241, 0.2)');
    grad.addColorStop(0.55, 'rgba(20, 23, 34, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else if (style === 'solid_white') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    grad.addColorStop(1, 'rgba(203, 213, 225, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else if (style === 'calico') {
    // Bold cute calico patches (orange + cocoa)
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.ellipse(58, 70, 56, 44, 0.2, 0, Math.PI * 2);
    ctx.ellipse(196, 182, 54, 42, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = catConfig?.patchColor || '#5c3a21';
    ctx.beginPath();
    ctx.ellipse(192, 66, 52, 38, -0.15, 0, Math.PI * 2);
    ctx.ellipse(66, 190, 50, 40, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tabby blend & stripes
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255, 240, 215, 0.25)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = stripe;
    for (let y = 26; y < 256; y += 44) {
      ctx.beginPath();
      ctx.ellipse(64, y, 42, 10, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(192, y + 12, 36, 9, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, maxAniso);
}

export function createCatFaceTexture(expression = 'happy', maxAniso = 4, catConfig = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const base = catConfig?.primaryColor || '#ff9540';
  const stripe = catConfig?.stripeColor || '#d25b14';
  const muzzle = catConfig?.bellyColor || '#fff0d6';
  const eyeCol = catConfig?.eyeColor || '#1e293b';
  const noseCol = catConfig?.noseColor || '#fb7185';
  const cheekCol = catConfig?.cheekColor || 'rgba(251, 113, 133, 0.45)';
  const style = catConfig?.furStyle || 'tabby_orange';

  // Base face coat
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Coat markings on forehead/cheeks
  if (style === 'calico') {
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.ellipse(62, 56, 62, 46, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = catConfig?.patchColor || '#5c3a21';
    ctx.beginPath();
    ctx.ellipse(198, 52, 58, 44, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'tabby_orange' || style === 'tabby_gray') {
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.roundRect(118, 22, 20, 42, 10);
    ctx.roundRect(88, 30, 16, 32, 8);
    ctx.roundRect(152, 30, 16, 32, 8);
    ctx.fill();
  }

  // Soft muzzle patch
  ctx.fillStyle = muzzle;
  ctx.beginPath();
  ctx.ellipse(128, 174, 62, 46, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = cheekCol;
  ctx.beginPath();
  ctx.ellipse(66, 152, 20, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(190, 152, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes by expression
  const eyePositions = [86, 170];
  const strokeCol = style === 'solid_black' ? '#e2e8f0' : '#1e293b';
  if (expression === 'dizzy') {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    eyePositions.forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 16, 104);
      ctx.lineTo(ex + 16, 136);
      ctx.moveTo(ex + 16, 104);
      ctx.lineTo(ex - 16, 136);
      ctx.stroke();
    });
  } else if (expression === 'surprised') {
    eyePositions.forEach((ex) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, 120, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.arc(ex, 120, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 5, 114, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (expression === 'love') {
    ctx.fillStyle = '#f43f5e';
    eyePositions.forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex, 140);
      ctx.bezierCurveTo(ex - 28, 120, ex - 22, 92, ex, 108);
      ctx.bezierCurveTo(ex + 22, 92, ex + 28, 120, ex, 140);
      ctx.fill();
    });
  } else {
    eyePositions.forEach((ex) => {
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.ellipse(ex, 120, 20, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // For light/colored irises, draw crisp pupil
      if (eyeCol !== '#1e293b') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(ex, 122, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sparkle highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 6, 110, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 7, 128, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Cute triangle nose
  ctx.fillStyle = noseCol;
  ctx.beginPath();
  ctx.moveTo(116, 152);
  ctx.lineTo(140, 152);
  ctx.lineTo(128, 166);
  ctx.closePath();
  ctx.fill();

  // Mouth
  ctx.strokeStyle = style === 'solid_black' ? '#cbd5e1' : '#332018';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  if (expression === 'surprised' || expression === 'dizzy') {
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(128, 184, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(114, 174, 14, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(142, 174, 14, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }

  // Whiskers
  ctx.strokeStyle = style === 'solid_black' ? '#94a3b8' : '#5c3317';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(26, 152); ctx.lineTo(66, 160);
  ctx.moveTo(24, 172); ctx.lineTo(64, 170);
  ctx.moveTo(230, 152); ctx.lineTo(190, 160);
  ctx.moveTo(232, 172); ctx.lineTo(192, 170);
  ctx.stroke();

  return finalizeTexture(canvas, maxAniso);
}

export function createChaserFaceTexture(maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Stylized warm skin tone for the grumpy-funny city warden
  ctx.fillStyle = '#f2c1a0';
  ctx.fillRect(0, 0, 256, 256);

  // Rosy annoyed cheeks
  ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
  ctx.beginPath();
  ctx.ellipse(62, 160, 24, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(194, 160, 24, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wide goofy-determined eyes
  [84, 172].forEach((ex) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, 118, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(ex, 120, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  // Dramatic angled eyebrows
  ctx.fillStyle = '#1e293b';
  ctx.save();
  ctx.translate(84, 86);
  ctx.rotate(0.32);
  ctx.fillRect(-30, -8, 60, 15);
  ctx.restore();
  ctx.save();
  ctx.translate(172, 86);
  ctx.rotate(-0.32);
  ctx.fillRect(-30, -8, 60, 15);
  ctx.restore();

  // Bushy funny mustache
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(104, 174, 34, 15, -0.18, 0, Math.PI * 2);
  ctx.ellipse(152, 174, 34, 15, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Shouting mouth
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.roundRect(102, 188, 52, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(108, 190, 40, 8);

  return finalizeTexture(canvas, maxAniso);
}

export function createHazardStripeTexture(maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = '#1e293b';
  for (let x = -128; x < 384; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x - 32, 128);
    ctx.lineTo(x - 64, 128);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  return finalizeTexture(canvas, maxAniso);
}

export function createCrateTexture(maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d49a6a';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal planks
  ctx.strokeStyle = '#8b572a';
  ctx.lineWidth = 6;
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Frame and cross brace
  ctx.strokeStyle = '#73441d';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(22, 22);
  ctx.lineTo(234, 234);
  ctx.stroke();

  return finalizeTexture(canvas, maxAniso);
}

export function createBuildingFacadeTexture(baseColor, accentColor, windowLit, maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Trim bands
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillRect(0, 124, 256, 10);
  ctx.fillRect(0, 240, 256, 16);

  // Crisp stylized windows
  const cols = 4;
  const rows = 4;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const wx = 20 + c * 58;
      const wy = 26 + r * 56;
      const isWarm = Math.random() > 0.55;
      ctx.fillStyle = isWarm ? windowLit : '#60a5fa';
      ctx.fillRect(wx, wy, 38, 36);
      // Window reflection diagonal
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.moveTo(wx, wy + 18);
      ctx.lineTo(wx + 20, wy);
      ctx.lineTo(wx + 32, wy);
      ctx.lineTo(wx, wy + 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, 38, 36);
    }
  }

  return finalizeTexture(canvas, maxAniso);
}

export function createShadowBlobTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 58);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
