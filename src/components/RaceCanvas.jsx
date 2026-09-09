import React, { useEffect, useRef } from 'react';

/**
 * Adjust hex color brightness for 3D depth, highlights, and shadows.
 */
function adjustBrightness(hex, percent) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex || '#facc15';
  const num = parseInt(hex.replace('#', ''), 16);
  if (isNaN(num)) return hex;
  const amt = Math.round(2.55 * percent);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${(0x1000000 + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Calculate relative luminance of a hex color (0.0 to 1.0).
 */
export function getLuminance(hex) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return 0.5;
  const num = parseInt(hex.replace('#', ''), 16);
  if (isNaN(num)) return 0.5;
  const r = (num >> 16) / 255;
  const g = ((num >> 8) & 0x00ff) / 255;
  const b = (num & 0x0000ff) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Procedural Vector Rubber Duck Sprite.
 * Renders a cute, high-quality cartoon rubber duck facing right (racing direction).
 *
 * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
 * @param {number} x - Center X coordinate (world/screen space)
 * @param {number} y - Center Y coordinate
 * @param {number} size - Duck bounding diameter/width (approx 28px - 36px)
 * @param {string|object} color - Hex color string or palette object
 * @param {number} wobbleAngle - Wobble / body rotation angle in radians
 * @param {object} [options] - Additional rendering options (isTurbo, wingAngle, scaleX, scaleY)
 */
export function drawDuck(ctx, x, y, size = 32, color = '#facc15', wobbleAngle = 0, options = {}) {
  if (!ctx || !isFinite(x) || !isFinite(y)) return;

  const {
    isTurbo = false,
    isRampBoosting = false,
    isStartled = false,
    wingAngle = 0,
    scaleX = 1.0,
    scaleY = 1.0,
    isLeader = false,
    safeNow = 0,
    isBraking = false,
    brakeIntensity = 0,
  } = options;

  // Extract / calculate color tones
  let bodyColor = '#facc15';
  let shadowColor = '#ca8a04';
  let beakColor = '#f97316';
  let accentColor = '#fef08a';

  if (typeof color === 'string') {
    bodyColor = color;
    shadowColor = adjustBrightness(color, -25);
    accentColor = adjustBrightness(color, 22);
  } else if (color && typeof color === 'object') {
    bodyColor = color.body || '#facc15';
    shadowColor = color.shadow || adjustBrightness(bodyColor, -25);
    beakColor = color.beak || '#f97316';
    accentColor = color.accent || adjustBrightness(bodyColor, 22);
  }

  // Luminance optimization for dark colors (navy, dark purple, deep indigo)
  const baseLuminance = getLuminance(bodyColor);
  const isDarkDuck = baseLuminance < 0.38;
  if (isDarkDuck) {
    bodyColor = adjustBrightness(bodyColor, 28);
    shadowColor = adjustBrightness(bodyColor, -18);
    accentColor = adjustBrightness(bodyColor, 32);
  }

  // Unit scaling factor based on canonical reference size of 32px
  const s = (typeof size === 'number' && isFinite(size) && size > 0 ? size : 32) / 32;

  ctx.save();
  try {
    ctx.translate(x, y);
    ctx.scale((isFinite(scaleX) ? scaleX : 1.0) * s, (isFinite(scaleY) ? scaleY : 1.0) * s);
    ctx.rotate(isFinite(wobbleAngle) ? wobbleAngle : 0);

  // 1. Water Contact Oval Shadow
  ctx.fillStyle = 'rgba(2, 34, 64, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-1, 14, 22, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Speed Burst Visuals (Turbo Thrusters & Streaks)
  if (isTurbo || isRampBoosting) {
    ctx.save();
    ctx.strokeStyle = isRampBoosting ? '#ffffff' : '#facc15';
    ctx.lineWidth = isRampBoosting ? 2.8 : 2.2;
    ctx.setLineDash(isRampBoosting ? [10, 4] : [7, 5]);
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(isRampBoosting ? -56 : -44, -4);
    ctx.moveTo(-22, 5);
    ctx.lineTo(isRampBoosting ? -52 : -40, 5);
    ctx.stroke();

    const flameGrad = ctx.createRadialGradient(-20, 3, 2, isRampBoosting ? -34 : -28, 3, isRampBoosting ? 18 : 14);
    flameGrad.addColorStop(0, '#ffffff');
    flameGrad.addColorStop(0.35, isRampBoosting ? '#38bdf8' : '#fef08a');
    flameGrad.addColorStop(0.7, isRampBoosting ? '#0284c7' : '#f97316');
    flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.ellipse(isRampBoosting ? -28 : -24, 3, isRampBoosting ? 18 : 13, isRampBoosting ? 8 : 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Body: Organic curved teardrop shape pointing forward to the right
  // with an upturned, rounded perky tail flaring slightly upward behind it
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  // Start at tip of tail (back left, pointing upward)
  ctx.moveTo(-19, -4);
  // Curve down to lower back
  ctx.quadraticCurveTo(-14, 0, -6, -2);
  // Curve across top of back toward front chest
  ctx.bezierCurveTo(4, -2, 14, 3, 15, 10);
  // Curve around the plump rounded front breast and belly
  ctx.bezierCurveTo(14, 15, 6, 17, -2, 16);
  // Curve across bottom belly toward tail base
  ctx.bezierCurveTo(-10, 15, -16, 11, -18, 6);
  // Curve back up into the flared tail tip
  ctx.quadraticCurveTo(-22, 1, -19, -4);
  ctx.closePath();
  ctx.fill();

  // Crisp 1.5px dark outline around duck body
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Thin 1px white inner ring for darker duck colors
  if (isDarkDuck) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
  }

  // 4. Subtle Under-Belly Shading (Adds curved 3D volume)
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.moveTo(-16, 8);
  ctx.bezierCurveTo(-8, 16, 4, 16, 12, 11);
  ctx.bezierCurveTo(4, 14, -8, 14, -16, 8);
  ctx.fill();

  // 5. Perky Tail Feather Accent
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-21, -6, -20, -10);
  ctx.quadraticCurveTo(-16, -5, -12, -2);
  ctx.closePath();
  ctx.fill();

  // 6. Wing: Shaded overlay wing flap on side of body
  ctx.save();
  ctx.translate(-3, 6);
  ctx.rotate(isFinite(wingAngle) ? wingAngle : 0);
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  // Cute rounded wing ellipse
  ctx.ellipse(0, 0, 9.5, 5.5, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 1.5px dark outline around wing
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Thin 1px white inner ring for darker duck colors
  if (isDarkDuck) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
  }

  // Wing feather crease line
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(1.5, 0, 4.5, Math.PI * 0.6, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();

  // 7. Head & Neck: Rounded head sitting cleanly on top of front body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(8, -10, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 1.5px dark outline around head
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Thin 1px white inner ring for darker duck colors
  if (isDarkDuck) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
  }

  // Head soft top highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(6.5, -13.5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 8. Classic Rubber Duck Beak (Pointing firmly to the RIGHT)
  ctx.fillStyle = beakColor;
  ctx.beginPath();
  ctx.moveTo(14, -12);
  ctx.quadraticCurveTo(23, -11, 22, -7.5);
  ctx.quadraticCurveTo(17, -5.5, 13.5, -7);
  ctx.closePath();
  ctx.fill();

  // Beak crease line
  ctx.strokeStyle = '#c2410c';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(14.5, -9);
  ctx.lineTo(21, -8.5);
  ctx.stroke();

  // Nostril dot
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.arc(16, -10.5, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // 9. Expressive Cartoon Eye
  // Eye white - widened when panicked in 1st place!
  const eyeRadius = isLeader ? 3.6 : 2.8;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(10.5, -11.5, eyeRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isLeader ? 'rgba(239, 68, 68, 0.75)' : 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = isLeader ? 1.0 : 0.6;
  ctx.stroke();

  // Worried panic brow line above eye
  if (isLeader) {
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(7.2, -16.2);
    ctx.lineTo(13.6, -14.8);
    ctx.stroke();
  }

  // Eye pupil
  if (isStartled) {
    // Dizzy startled cartoon spiral pupil
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    const spiralRot = safeNow * 0.025;
    for (let t = 0; t <= Math.PI * 3.2; t += 0.28) {
      const r = (t / (Math.PI * 3.2)) * 2.5;
      const px = 10.5 + Math.cos(t + spiralRot) * r;
      const py = -11.5 + Math.sin(t + spiralRot) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    // Black pupil looking forward (right) with nervous tremor/jitter if leading the race
    const jitterX = isLeader ? Math.sin(safeNow * 0.055) * 0.9 : 0;
    const jitterY = isLeader ? Math.cos(safeNow * 0.065) * 0.7 : 0;
    const pupilRadius = isLeader ? 2.1 : 1.7;

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(11.2 + jitterX, -11.5 + jitterY, pupilRadius, 0, Math.PI * 2);
    ctx.fill();

    // White highlight catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(10.7 + jitterX * 0.6, -12.3 + jitterY * 0.6, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 10. Dynamic Leader Panic State: Animated Sweat Drops (💦)
  if (isLeader) {
    ctx.save();
    // 3 bouncy sweat droplets popping & bobbing off the duck's head
    const drop1Y = -24 + Math.sin(safeNow * 0.016) * 3.0;
    const drop1X = 2 + Math.cos(safeNow * 0.013) * 1.6;

    const drop2Y = -29 + Math.sin(safeNow * 0.020 + 1.2) * 3.2;
    const drop2X = 11 + Math.sin(safeNow * 0.015 + 0.9) * 2.0;

    const drop3Y = -22 + Math.cos(safeNow * 0.022 + 2.1) * 2.2;
    const drop3X = 18;

    const drops = [
      { x: drop1X, y: drop1Y, scale: 1.15, rot: -0.35 },
      { x: drop2X, y: drop2Y, scale: 0.95, rot: 0.15 },
      { x: drop3X, y: drop3Y, scale: 0.75, rot: 0.45 },
    ];

    drops.forEach((d) => {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(d.scale, d.scale);
      ctx.rotate(d.rot);

      // Teardrop curved shape
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(4, -2, 4, 3.5, 0, 4);
      ctx.bezierCurveTo(-4, 3.5, -4, -2, 0, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Specular glint highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-1.2, 0.6, 1.0, 1.8, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  // 11. Braking / Back-pedaling (Ngerem Mendadak): White Water Splash Ripples in FRONT of Duck
  if (isBraking) {
    ctx.save();
    // Foamy resistance bow shock wave ripples pushed forward by braking
    const skidCycle = (safeNow * 0.022) % (Math.PI * 2);
    for (let b = 0; b < 3; b++) {
      const offset = (b * 6.0 + Math.sin(skidCycle + b * 1.5) * 2.0);
      const alpha = Math.max(0, 0.85 - b * 0.25);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2.2 - b * 0.5;
      ctx.beginPath();
      // Concave arc pushed forward in front of duck's chest and bill
      ctx.arc(18 + offset, 12, 7 + b * 3, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
    }

    // Forward spray droplets flung forward against water resistance
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    for (let sp = 0; sp < 4; sp++) {
      const dropletX = 22 + ((safeNow * 0.035 + sp * 8) % 20);
      const dropletY = 8 + Math.sin(safeNow * 0.05 + sp * 2.2) * 5;
      const dropletR = 1.2 + (sp % 2) * 0.8;
      ctx.beginPath();
      ctx.arc(dropletX, dropletY, dropletR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  } finally {
    ctx.restore();
  }
}

/**
 * Procedural CTR-Style Turbo Boost Ramp.
 * Renders glowing yellow/orange chevron pads (>>>) across the track.
 */
function drawBoostRamp(ctx, sx, yTop, yBottom, width, timestamp) {
  const padHeight = Math.max(80, yBottom - yTop);
  ctx.save();

  // 1. Semi-transparent energy field background
  const bgGrad = ctx.createLinearGradient(sx, 0, sx + width, 0);
  bgGrad.addColorStop(0, 'rgba(234, 88, 12, 0.12)');
  bgGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.32)');
  bgGrad.addColorStop(1, 'rgba(234, 88, 12, 0.12)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(sx, yTop, width, padHeight);

  // 2. Neon edge glowing strips
  ctx.save();
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.0;

  ctx.beginPath();
  ctx.moveTo(sx, yTop);
  ctx.lineTo(sx, yBottom);
  ctx.moveTo(sx + width, yTop);
  ctx.lineTo(sx + width, yBottom);
  ctx.stroke();
  ctx.restore();

  // 3. Animated scrolling glowing chevrons (>>>)
  const rowSpacing = 44;
  const numRows = Math.floor(padHeight / rowSpacing);
  const scrollOffset = (timestamp * 0.09) % 22;

  ctx.save();
  ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
  ctx.shadowBlur = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let r = 0; r < numRows; r++) {
    const cy = yTop + 24 + r * rowSpacing;
    // Draw 3 chevron arrows pointing right
    for (let i = 0; i < 3; i++) {
      const ax = sx + 14 + i * 18 + scrollOffset;
      if (ax < sx + 8 || ax > sx + width - 8) continue;

      ctx.strokeStyle = i === 1 ? '#fef08a' : '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(ax - 7, cy - 10);
      ctx.lineTo(ax + 3, cy);
      ctx.lineTo(ax - 7, cy + 10);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. "BOOST" floating indicator tags at top and bottom
  [yTop + 14, yBottom - 14].forEach((tagY) => {
    ctx.save();
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText('⚡ BOOST', sx + width / 2, tagY);
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Procedural Subtle Whirlpool Micro-Hazard.
 * Rotating water vortex with swirling spiral arms and foaming rim.
 */
function drawWhirlpool(ctx, sx, sy, radius, timestamp) {
  ctx.save();

  // 1. Dark center vortex gradient
  const vortexGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, radius * 1.25);
  vortexGrad.addColorStop(0, 'rgba(2, 22, 48, 0.92)');
  vortexGrad.addColorStop(0.5, 'rgba(3, 105, 161, 0.45)');
  vortexGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
  ctx.fillStyle = vortexGrad;
  ctx.beginPath();
  ctx.arc(sx, sy, radius * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // 2. Rotating spiral arms
  const angle = timestamp * 0.0032;
  ctx.translate(sx, sy);
  ctx.rotate(angle);

  for (let a = 0; a < 3; a++) {
    ctx.save();
    ctx.rotate((a * Math.PI * 2) / 3);
    ctx.beginPath();
    for (let t = 0.5; t <= Math.PI * 1.4; t += 0.15) {
      const r = (radius * 0.22) + (t / (Math.PI * 1.4)) * (radius * 0.78);
      const px = Math.cos(t) * r;
      const py = Math.sin(t) * r;
      if (t === 0.5) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  // 3. Central suction sinkhole
  ctx.fillStyle = '#02182b';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Procedural Floating Mystery (? Box).
 * Floating translucent arcade crate with glowing '?' icon, water wake, and sheen.
 */
function drawMysteryBox(ctx, sx, sy, size = 28, timestamp = 0) {
  ctx.save();

  // Floating bobbing & gentle tilting
  const bobY = sy + Math.sin(timestamp * 0.005 + sx * 0.08) * 3.5;
  const bobAngle = Math.sin(timestamp * 0.003 + sx * 0.04) * 0.07;

  // 1. Water shadow beneath crate
  ctx.fillStyle = 'rgba(2, 34, 64, 0.35)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + size * 0.55 + 2, size * 0.65, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(sx, bobY);
  ctx.rotate(bobAngle);

  // 2. Soft pulsating cyan glow halo
  const pulse = 0.55 + Math.sin(timestamp * 0.008) * 0.25;
  ctx.save();
  ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
  ctx.shadowBlur = 10 * pulse;

  // 3. Translucent Crate Body
  const half = size / 2;
  const boxGrad = ctx.createLinearGradient(-half, -half, half, half);
  boxGrad.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
  boxGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.45)');
  boxGrad.addColorStop(1, 'rgba(2, 132, 199, 0.7)');
  ctx.fillStyle = boxGrad;
  ctx.beginPath();
  ctx.roundRect(-half, -half, size, size, 5);
  ctx.fill();

  // 4. Neon cyan border
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // 5. Corner metal brackets / rivets
  ctx.fillStyle = '#fef08a';
  [
    [-half + 2, -half + 2],
    [half - 2, -half + 2],
    [-half + 2, half - 2],
    [half - 2, half - 2],
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 1.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // 6. Glimmer sheen diagonal stripe
  const sheenP = (timestamp * 0.0018) % 1.0;
  const sheenX = -half * 1.5 + sheenP * size * 3;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-half, -half, size, size, 5);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sheenX, -half - 5);
  ctx.lineTo(sheenX + 12, half + 5);
  ctx.stroke();
  ctx.restore();

  // 7. Glowing Mystery Question Mark '?'
  const qScale = 1.0 + Math.sin(timestamp * 0.007) * 0.08;
  ctx.save();
  ctx.scale(qScale, qScale);
  ctx.font = '900 16px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1;

  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.5;
  ctx.strokeText('?', 0, 0.5);

  ctx.fillStyle = '#fef08a';
  ctx.fillText('?', 0, 0.5);
  ctx.restore();

  ctx.restore();
}

/**
 * Procedural Breaching Whale Hazard.
 * Warning shadow silhouette -> cartoon 2D vector whale breach arc with blowhole spray -> impact splash shockwaves.
 */
function drawBreachingWhale(ctx, whaleEvent, camX, height, timestamp) {
  if (!whaleEvent || whaleEvent.state === 'IDLE' || whaleEvent.state === 'DONE') return;

  // 1. Warning Phase: Subtle dark silhouette passing under the water 1.5s prior
  if (whaleEvent.state === 'WARNING') {
    const wx = whaleEvent.x - camX;
    const wy = whaleEvent.y;
    const p = Math.min(1.0, whaleEvent.timer / (whaleEvent.warningDuration || 1.5));
    const pulse = 0.35 + Math.sin(p * Math.PI * 4) * 0.15;

    ctx.save();
    ctx.fillStyle = `rgba(1, 22, 45, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(wx, wy, 88, 32, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Concentric underwater displacement ripples
    const ripR = ((whaleEvent.timer * 40) % 50) + 15;
    ctx.strokeStyle = `rgba(186, 230, 253, ${(1.0 - ripR / 65) * 0.4})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(wx, wy, ripR * 1.7, ripR * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Floating warning bubble dots
    for (let b = 0; b < 5; b++) {
      const bx = wx - 40 + b * 20 + Math.sin(timestamp * 0.008 + b) * 8;
      const by = wy - 10 + Math.cos(timestamp * 0.01 + b) * 6;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.beginPath();
      ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // 2. Breach Phase: Cartoon 2D whale arcing upward out of the water
  if (whaleEvent.state === 'BREACH') {
    const p = Math.min(1.0, whaleEvent.timer / (whaleEvent.breachDuration || 2.2));
    const startX = whaleEvent.startX || (whaleEvent.x - 120);
    const endX = whaleEvent.endX || (whaleEvent.x + 120);
    const curWorldX = startX + (endX - startX) * p;

    const arcHeight = whaleEvent.arcHeight || 115;
    const arcY = Math.sin(p * Math.PI) * arcHeight;
    const curWorldY = whaleEvent.y - arcY;

    const sx = curWorldX - camX;
    const sy = curWorldY;

    // Pitch tilt angle aligned with trajectory
    const vx = endX - startX;
    const vy = -Math.cos(p * Math.PI) * Math.PI * arcHeight;
    const tiltAngle = Math.atan2(vy, vx) * 0.62;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(tiltAngle);

    // 2a. Whale Body (Slate Navy/Blue curved whale silhouette)
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-55, -2);
    ctx.quadraticCurveTo(-20, -28, 25, -24);
    ctx.quadraticCurveTo(55, -18, 58, -4);
    ctx.quadraticCurveTo(56, 18, 30, 20);
    ctx.quadraticCurveTo(-15, 22, -55, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2b. White Pleated Belly
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-35, 12);
    ctx.quadraticCurveTo(-5, 20, 30, 20);
    ctx.quadraticCurveTo(50, 16, 56, 2);
    ctx.quadraticCurveTo(35, 8, 10, 8);
    ctx.quadraticCurveTo(-20, 8, -35, 12);
    ctx.closePath();
    ctx.fill();

    // Throat pleat lines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.0;
    for (let pl = -15; pl <= 35; pl += 12) {
      ctx.beginPath();
      ctx.moveTo(pl, 9);
      ctx.lineTo(pl + 6, 17);
      ctx.stroke();
    }

    // 2c. Tail Fluke (Two graceful fins flaring backwards)
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-52, 2);
    ctx.quadraticCurveTo(-72, -18, -82, -16);
    ctx.quadraticCurveTo(-74, -4, -62, 2);
    ctx.quadraticCurveTo(-74, 8, -82, 20);
    ctx.quadraticCurveTo(-72, 22, -52, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2d. Pectoral Fin
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.quadraticCurveTo(12, 28, 6, 32);
    ctx.quadraticCurveTo(-4, 26, -6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2e. Cute cartoon eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(38, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(39.5, -6, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(40.5, -7.2, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // 2f. Blowhole Spray Fountain Mist shooting upward from head
    ctx.save();
    ctx.translate(22, -26);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    for (let sp = 0; sp < 8; sp++) {
      const spAngle = -Math.PI / 2 + (sp - 3.5) * 0.16;
      const spDist = 18 + Math.sin(timestamp * 0.025 + sp) * 9;
      const px = Math.cos(spAngle) * spDist;
      const py = Math.sin(spAngle) * spDist;
      ctx.beginPath();
      ctx.arc(px, py, 2.8 + (sp % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
    return;
  }

  // 3. Splash Phase: Impact spray shockwave rings and water droplet burst
  if (whaleEvent.state === 'SPLASH') {
    const p = Math.min(1.0, whaleEvent.timer / (whaleEvent.splashDuration || 1.2));
    const sx = (whaleEvent.splashX || whaleEvent.endX || whaleEvent.x) - camX;
    const sy = whaleEvent.splashY || whaleEvent.y;
    const maxR = 95;
    const curR = 15 + p * maxR;
    const alpha = Math.max(0, 1.0 - p);

    ctx.save();
    // Primary white foam shockwave ring
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
    ctx.lineWidth = Math.max(1, 4.5 * (1 - p * 0.6));
    ctx.beginPath();
    ctx.ellipse(sx, sy, curR, curR * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Secondary cyan shockwave ring
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.8})`;
    ctx.lineWidth = Math.max(1, 3.0 * (1 - p * 0.5));
    ctx.beginPath();
    ctx.ellipse(sx, sy, curR * 0.68, curR * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Explosive water droplet spray
    for (let d = 0; d < 16; d++) {
      const a = (d / 16) * Math.PI * 2;
      const r = curR * 0.88 + Math.sin(d * 5) * 12;
      const dx = sx + Math.cos(a) * r;
      const dy = sy + Math.sin(a) * (r * 0.45) - p * 28;
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export default function RaceCanvas({ simulation, isProjectorMode = false }) {
  const canvasRef = useRef(null);
  const cameraXRef = useRef(0);
  const ripplesRef = useRef([]);
  const splashesRef = useRef([]);
  const shatterParticlesRef = useRef([]);
  const brokenBoxIdsRef = useRef(new Set());
  const waterTimeRef = useRef(0);
  const lastRenderTimeRef = useRef(performance.now());
  const lastLoggedCountRef = useRef(-1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animationId;

    const handleResize = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Render loop
    const render = (now) => {
      // Safe timestamp evaluation
      const safeNow = (typeof now === 'number' && !isNaN(now) && isFinite(now) && now > 0)
        ? now
        : performance.now();
      const prevTime = (typeof lastRenderTimeRef.current === 'number' && !isNaN(lastRenderTimeRef.current) && isFinite(lastRenderTimeRef.current))
        ? lastRenderTimeRef.current
        : safeNow;
      const dt = Math.min(0.1, Math.max(0.0001, (safeNow - prevTime) / 1000));
      lastRenderTimeRef.current = safeNow;

      if (isNaN(waterTimeRef.current) || !isFinite(waterTimeRef.current)) {
        waterTimeRef.current = 0;
      }
      waterTimeRef.current += dt;

      const width = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : (canvas.width || 800);
      const height = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : (canvas.height || 600);

      // Console confirmation of roster and active ducks count
      if (simulation && Array.isArray(simulation.ducks)) {
        if (simulation.ducks.length !== lastLoggedCountRef.current) {
          lastLoggedCountRef.current = simulation.ducks.length;
          console.log(`[RaceCanvas] Active ducks initialized: ${simulation.ducks.length} racers present at start line.`);
        }
      }

      // 1. Update Camera (guaranteed safe against NaN / undefined)
      if (typeof cameraXRef.current !== 'number' || isNaN(cameraXRef.current) || !isFinite(cameraXRef.current)) {
        cameraXRef.current = 0;
      }

      let currentLeader = null;
      if (simulation && Array.isArray(simulation.ducks) && simulation.ducks.length > 0) {
        currentLeader = simulation.ducks.reduce((prev, curr) => {
          const px = (prev && typeof prev.x === 'number' && isFinite(prev.x)) ? prev.x : -Infinity;
          const cx = (curr && typeof curr.x === 'number' && isFinite(curr.x)) ? curr.x : -Infinity;
          return cx > px ? curr : prev;
        }, simulation.ducks[0]);

        const leaderX = (currentLeader && typeof currentLeader.x === 'number' && isFinite(currentLeader.x))
          ? currentLeader.x
          : (simulation.startDistance || 260);
        const targetCamX = Math.max(0, leaderX - width * 0.42);
        const camSmoothing = Math.min(1.0, Math.max(0, dt * 5.0));
        cameraXRef.current += (targetCamX - cameraXRef.current) * camSmoothing;
      } else {
        cameraXRef.current = 0;
      }

      if (isNaN(cameraXRef.current) || !isFinite(cameraXRef.current)) {
        cameraXRef.current = 0;
      }
      const camX = cameraXRef.current;

      const isRacing = Boolean(simulation && simulation.isRunning);
      if (simulation && Array.isArray(simulation.ducks) && simulation.ducks.length > 0) {
        simulation.ducks.forEach((duck) => {
          if (!duck) return;
          const duckIdx = typeof duck.index === 'number' && isFinite(duck.index) ? duck.index : 0;
          const rawDuckX = typeof duck.x === 'number' && isFinite(duck.x) ? duck.x : (simulation.startDistance || 260);
          const rawDuckY = typeof duck.y === 'number' && isFinite(duck.y) ? duck.y : (duck.targetY || (height / 2));

          // Dynamic vertical float offset matching duck's mathematical wave
          const baseFloat = Math.sin(safeNow * 0.0032 + duckIdx * 1.4) * 3.5;
          const swimCadence = duck.isTurbo ? 0.022 : 0.014;
          const swimBob = Math.sin(safeNow * swimCadence + duckIdx * 2.2) * (duck.isTurbo ? 4.5 : 2.6);
          const currentDrawY = rawDuckY + (isRacing ? (baseFloat * 0.35 + swimBob) : baseFloat);

          if (isRacing) {
            duck.wakeCooldown = (typeof duck.wakeCooldown === 'number' && isFinite(duck.wakeCooldown)) ? duck.wakeCooldown - dt : 0;
            const curSpeed = typeof duck.currentSpeed === 'number' && isFinite(duck.currentSpeed) ? duck.currentSpeed : 0;
            if (duck.wakeCooldown <= 0 && curSpeed > 25) {
              duck.wakeCooldown = duck.isTurbo ? 0.04 : 0.09;
              if (ripplesRef.current.length < 120) {
                ripplesRef.current.push({
                  x: rawDuckX - 14,
                  y: currentDrawY + 8,
                  radius: 4,
                  maxRadius: duck.isTurbo ? 34 : 22,
                  alpha: duck.isTurbo ? 0.85 : 0.45,
                });
              }
            }

            // Splashes/Wakes ONLY behind racing ducks during their speed bursts
            if (duck.isTurbo && splashesRef.current.length < 90) {
              for (let s = 0; s < 2; s++) {
                splashesRef.current.push({
                  x: rawDuckX - 26 + (Math.random() - 0.5) * 8,
                  y: currentDrawY + 8 + (Math.random() - 0.5) * 6,
                  vx: -(130 + Math.random() * 90),
                  vy: (Math.random() - 0.6) * 50,
                  radius: 1.5 + Math.random() * 2.0,
                  alpha: 0.85,
                  color: Math.random() > 0.35 ? 'rgba(255, 255, 255,' : 'rgba(186, 230, 253,',
                });
              }
            }
          } else {
            // Subtle ambient floating ripple ring every ~2.5s while idle
            if (!duck.idleRippleTimer || !isFinite(duck.idleRippleTimer)) duck.idleRippleTimer = Math.random() * 2.5;
            duck.idleRippleTimer -= dt;
            if (duck.idleRippleTimer <= 0) {
              duck.idleRippleTimer = 2.2 + Math.random() * 1.5;
              if (ripplesRef.current.length < 80) {
                ripplesRef.current.push({
                  x: rawDuckX,
                  y: currentDrawY + 8,
                  radius: 3,
                  maxRadius: 18,
                  alpha: 0.22,
                });
              }
            }
          }
        });
      }

      // Update active ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.radius += dt * 32;
        r.alpha -= dt * 0.85;
        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          ripplesRef.current.splice(i, 1);
        }
      }

      // Update active speed burst splashes
      for (let i = splashesRef.current.length - 1; i >= 0; i--) {
        const sp = splashesRef.current[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += dt * 80;
        sp.alpha -= dt * 2.5;
        if (sp.alpha <= 0) {
          splashesRef.current.splice(i, 1);
        }
      }

      // Check for newly broken mystery boxes to spawn pixel shatter particles
      if (simulation && Array.isArray(simulation.mysteryBoxes)) {
        if (!simulation.isRunning && simulation.elapsedTime === 0 && brokenBoxIdsRef.current.size > 0) {
          brokenBoxIdsRef.current.clear();
        }
        simulation.mysteryBoxes.forEach((box) => {
          if (!box.active && !brokenBoxIdsRef.current.has(box.id)) {
            brokenBoxIdsRef.current.add(box.id);
            for (let p = 0; p < 16; p++) {
              const angle = Math.random() * Math.PI * 2;
              const speed = 55 + Math.random() * 125;
              shatterParticlesRef.current.push({
                x: box.x,
                y: box.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 35,
                size: 3.5 + Math.random() * 4.5,
                color: Math.random() < 0.45 ? '#38bdf8' : (Math.random() < 0.75 ? '#facc15' : '#ffffff'),
                alpha: 1.0,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 14,
              });
            }
          }
        });
      }

      // Update active mystery box pixel shatter particles
      for (let i = shatterParticlesRef.current.length - 1; i >= 0; i--) {
        const p = shatterParticlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += dt * 85;
        p.rot += p.vRot * dt;
        p.alpha -= dt * 1.6;
        if (p.alpha <= 0) {
          shatterParticlesRef.current.splice(i, 1);
        }
      }

      // 3. Clear canvas
      ctx.clearRect(0, 0, width, height);

      // 4. Render River Water in Signature BRI Blue
      const waterGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (isProjectorMode) {
        waterGrad.addColorStop(0, '#00264d');
        waterGrad.addColorStop(0.5, '#003873');
        waterGrad.addColorStop(1, '#001933');
      } else {
        waterGrad.addColorStop(0, '#00529C'); // Official BRI Blue
        waterGrad.addColorStop(0.5, '#006cb5');
        waterGrad.addColorStop(1, '#0085cc');
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, 0, width, height);

      // Flow streaks
      ctx.save();
      ctx.lineWidth = 1.5;
      const waveCount = 7;
      const spacing = height / (waveCount + 1);
      for (let i = 1; i <= waveCount; i++) {
        const yBase = spacing * i;
        const speed = 1.2 + (i % 3) * 0.4;
        const waveOffset = (waterTimeRef.current * 120 * speed) % 240;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        for (let sx = -waveOffset; sx < width + 100; sx += 60) {
          const py = yBase + Math.sin((sx + camX) * 0.015 + waterTimeRef.current * 2.5) * 5;
          if (sx === -waveOffset) ctx.moveTo(sx, py);
          else ctx.lineTo(sx, py);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Top & Bottom River Banks
      const bankHeight = 32;
      const topGrad = ctx.createLinearGradient(0, 0, 0, bankHeight);
      topGrad.addColorStop(0, '#042f2e');
      topGrad.addColorStop(0.7, '#0f766e');
      topGrad.addColorStop(1, 'rgba(15, 118, 110, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, width, bankHeight);

      const btmGrad = ctx.createLinearGradient(0, height - bankHeight, 0, height);
      btmGrad.addColorStop(0, 'rgba(15, 118, 110, 0)');
      btmGrad.addColorStop(0.3, '#0f766e');
      btmGrad.addColorStop(1, '#042f2e');
      ctx.fillStyle = btmGrad;
      ctx.fillRect(0, height - bankHeight, width, bankHeight);

      // Start Line
      const startLineDist = (simulation && typeof simulation.startDistance === 'number' && isFinite(simulation.startDistance))
        ? simulation.startDistance
        : 260;
      const startX = startLineDist - camX;
      if (isFinite(startX) && startX > -100 && startX < width + 100) {
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(startX, 35);
        ctx.lineTo(startX, height - 35);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.font = '800 12px system-ui';
        ctx.fillStyle = '#facc15';
        ctx.textAlign = 'center';
        ctx.fillText('START', startX, 52);
        ctx.restore();
      }

      // Milestones
      if (simulation && typeof simulation.trackDistance === 'number' && isFinite(simulation.trackDistance)) {
        ctx.save();
        ctx.font = '600 11px system-ui';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        for (let dist = 1000; dist < simulation.trackDistance; dist += 1000) {
          const sx = dist - camX;
          if (isFinite(sx) && sx > -100 && sx < width + 100) {
            ctx.setLineDash([4, 6]);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
            ctx.beginPath();
            ctx.moveTo(sx, 40);
            ctx.lineTo(sx, height - 40);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillText(`${dist}m`, sx + 6, 52);
          }
        }
        ctx.restore();
      }

      // 4b. Render Whirlpools (Subtle Micro-Hazards)
      if (simulation && Array.isArray(simulation.whirlpools)) {
        simulation.whirlpools.forEach((wp) => {
          const sx = wp.x - camX;
          if (sx > -100 && sx < width + 100) {
            drawWhirlpool(ctx, sx, wp.y, wp.radius || 38, safeNow);
          }
        });
      }

      // 4c. Render CTR-Style Turbo Boost Ramps
      if (simulation && Array.isArray(simulation.boostRamps)) {
        const topPadding = 95;
        const bottomPadding = 95;
        simulation.boostRamps.forEach((ramp) => {
          const sx = ramp.x - camX;
          if (sx > -120 && sx < width + 120) {
            drawBoostRamp(ctx, sx, topPadding - 10, height - bottomPadding + 10, ramp.width || 68, safeNow);
          }
        });
      }

      // 4d. Render Breaching Whale Warning Shadow (1.5s prior to breach)
      if (simulation && simulation.whaleEvent && simulation.whaleEvent.state === 'WARNING') {
        drawBreachingWhale(ctx, simulation.whaleEvent, camX, height, safeNow);
      }

      // 4e. Render Floating Mystery (? Boxes)
      if (simulation && Array.isArray(simulation.mysteryBoxes)) {
        simulation.mysteryBoxes.forEach((box) => {
          if (box.active) {
            const sx = box.x - camX;
            if (sx > -60 && sx < width + 60) {
              drawMysteryBox(ctx, sx, box.y, box.size || 28, safeNow);
            }
          }
        });
      }

      // 5. Render Ripples
      ctx.save();
      ripplesRef.current.forEach((r) => {
        const sx = r.x - camX;
        if (sx > -50 && sx < width + 50) {
          ctx.strokeStyle = `rgba(224, 242, 254, ${r.alpha})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(sx, r.y, r.radius * 1.6, r.radius * 0.7, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      ctx.restore();

      // 5b. Render Speed Burst Splashes
      ctx.save();
      splashesRef.current.forEach((sp) => {
        const sx = sp.x - camX;
        if (sx > -30 && sx < width + 30) {
          ctx.fillStyle = `${sp.color} ${sp.alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sp.y, sp.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();

      // 5c. Render Mystery Box Pixel Shatter Particles
      if (shatterParticlesRef.current.length > 0) {
        ctx.save();
        shatterParticlesRef.current.forEach((p) => {
          const sx = p.x - camX;
          if (sx > -40 && sx < width + 40) {
            ctx.save();
            ctx.translate(sx, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = Math.max(0, Math.min(1.0, p.alpha));
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
          }
        });
        ctx.restore();
      }

      // 6. Render Finish Line (Themed: STAGE / MIC READY)
      if (simulation) {
        const finishX = simulation.trackDistance - camX;
        if (finishX > -260 && finishX < width + 260) {
          ctx.save();

          // Stage spotlight cone projecting onto approaching racers
          const spotGrad = ctx.createLinearGradient(finishX + 18, 0, finishX - 300, 0);
          spotGrad.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
          spotGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
          spotGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = spotGrad;
          ctx.beginPath();
          ctx.moveTo(finishX + 18, 25);
          ctx.lineTo(finishX - 300, 65);
          ctx.lineTo(finishX - 300, height - 65);
          ctx.lineTo(finishX + 18, height - 25);
          ctx.closePath();
          ctx.fill();

          // Checkerboard finish line
          const bannerWidth = 36;
          const sqSize = 12;
          const rows = Math.ceil(height / sqSize);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < 3; c++) {
              ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
              ctx.fillRect(finishX + c * sqSize, r * sqSize, sqSize, sqSize);
            }
          }

          // Gold border line
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(finishX, 0);
          ctx.lineTo(finishX, height);
          ctx.stroke();

          // Buoys
          [50, height - 50].forEach((by) => {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(finishX + bannerWidth / 2, by, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(finishX + bannerWidth / 2, by, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(finishX + bannerWidth / 2, by, 3.5, 0, Math.PI * 2);
            ctx.fill();
          });

          // Stage / Mic Ready Gantry Card
          const bannerY = 82;
          const cardW = 205;
          const cardH = 56;
          const cardX = finishX + bannerWidth / 2 - cardW / 2;

          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = 12;
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.roundRect(cardX, bannerY - 14, cardW, cardH, 10);
          ctx.fill();

          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.0;
          ctx.stroke();
          ctx.restore();

          // 2D Vector Microphone Icon on the gantry
          const micX = cardX + 24;
          const micY = bannerY + 14;
          ctx.save();
          // Capsule head
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(micX, micY - 6, 6, Math.PI, 0);
          ctx.rect(micX - 6, micY - 6, 12, 8);
          ctx.arc(micX, micY + 2, 6, 0, Math.PI);
          ctx.fill();

          // Mesh grid line
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(micX - 6, micY - 2);
          ctx.lineTo(micX + 6, micY - 2);
          ctx.moveTo(micX, micY - 11);
          ctx.lineTo(micX, micY + 7);
          ctx.stroke();

          // U-shaped mount bracket
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(micX, micY + 2, 8.5, 0, Math.PI);
          ctx.stroke();

          // Mic base stand
          ctx.beginPath();
          ctx.moveTo(micX, micY + 10.5);
          ctx.lineTo(micX, micY + 16);
          ctx.moveTo(micX - 5, micY + 16);
          ctx.lineTo(micX + 5, micY + 16);
          ctx.stroke();
          ctx.restore();

          // Bold Finish Line Theming Text
          ctx.save();
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';

          // "STAGE / MIC READY"
          ctx.font = '900 13px system-ui, -apple-system, sans-serif';
          ctx.fillStyle = '#facc15';
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = 4;
          ctx.fillText('STAGE / MIC READY', micX + 16, bannerY + 6);

          // "PANGGUNG SHARING MENANTI"
          ctx.font = '800 10px system-ui, -apple-system, sans-serif';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText('PANGGUNG SHARING MENANTI', micX + 16, bannerY + 22);
          ctx.restore();

          ctx.restore();
        }
      }

      // 7. Render Ducks sorted by Y
      if (simulation && Array.isArray(simulation.ducks) && simulation.ducks.length > 0) {
        const sortedDucks = [...simulation.ducks].sort((a, b) => (a.y || 0) - (b.y || 0));
        const count = simulation.ducks.length;
        const baseScale = count > 15 ? Math.max(0.68, 1.0 - (count - 15) * 0.012) : 1.0;

        sortedDucks.forEach((duck) => {
          if (!duck) return;

          const duckIdx = typeof duck.index === 'number' && isFinite(duck.index) ? duck.index : 0;
          const rawDuckX = typeof duck.x === 'number' && isFinite(duck.x) ? duck.x : startLineDist;
          const rawDuckY = typeof duck.y === 'number' && isFinite(duck.y) ? duck.y : (duck.targetY || (height / 2));

          const screenX = rawDuckX - camX;
          if (!isFinite(screenX) || screenX < -150 || screenX > width + 150) return;

          // 1. Wobble/Float Effect (Base State):
          const baseFloat = Math.sin(safeNow * 0.0032 + duckIdx * 1.4) * 3.5;
          const floatTilt = Math.sin(safeNow * 0.0025 + duckIdx * 1.2) * 0.035;

          // 2. Active Swimming Effect (When racing):
          const swimCadence = duck.isTurbo ? 0.022 : 0.014;
          const swimBob = Math.sin(safeNow * swimCadence + duckIdx * 2.2) * (duck.isTurbo ? 4.5 : 2.6);
          const bobOffset = isRacing ? (baseFloat * 0.35 + swimBob) : baseFloat;

          // CTR Boost Ramp Jump Curve (1.35x scale & -18px vertical arc)
          let jumpOffsetY = 0;
          let jumpScale = 1.0;
          if (duck.rampJumpTimer > 0 && duck.rampJumpDuration > 0) {
            const jumpP = 1.0 - (duck.rampJumpTimer / duck.rampJumpDuration);
            jumpOffsetY = Math.sin(jumpP * Math.PI) * -18;
            jumpScale = 1.0 + Math.sin(jumpP * Math.PI) * 0.35;
          }

          const drawY = rawDuckY + (isFinite(bobOffset) ? bobOffset : 0) + jumpOffsetY;

          if (!isFinite(drawY)) return;

          // Body Rotation (Wiggle, Braking Tilt, Whirlpool Spin & Splash Startle):
          const wiggleAmplitude = duck.isTurbo ? 0.095 : 0.055;
          const bodyWiggle = isRacing ? Math.sin(safeNow * swimCadence + duckIdx * 2.2) * wiggleAmplitude : floatTilt;
          const rawTilt = typeof duck.tilt === 'number' && isFinite(duck.tilt) ? duck.tilt : 0;
          const brakeTilt = typeof duck.brakeTilt === 'number' && isFinite(duck.brakeTilt) ? duck.brakeTilt : 0;
          const spinRotation = typeof duck.spinAngle === 'number' && isFinite(duck.spinAngle) ? duck.spinAngle : 0;
          const startleWobble = (duck.startleTimer > 0) ? Math.sin(safeNow * 0.08 + duckIdx) * 0.32 : 0;
          const totalRotation = rawTilt + brakeTilt + spinRotation + startleWobble + (isFinite(bodyWiggle) ? bodyWiggle : 0);

          // Speed-Based Stretch (Squash & Stretch):
          let stretchX = 1.0;
          let stretchY = 1.0;
          const curSpeed = typeof duck.currentSpeed === 'number' && isFinite(duck.currentSpeed) ? duck.currentSpeed : 0;
          if (isRacing && duck.isTurbo) {
            const turboPulse = Math.sin(safeNow * 0.03) * 0.025;
            stretchX = 1.15 + turboPulse;
            stretchY = 0.88 - turboPulse;
          } else if (isRacing && curSpeed > 80) {
            const speedRatio = Math.min(1.0, curSpeed / 260);
            stretchX = 1.0 + speedRatio * 0.05;
            stretchY = 1.0 - speedRatio * 0.04;
          }

          // Combined Scale including Jump Curve
          const appliedScaleX = stretchX * jumpScale;
          const appliedScaleY = stretchY * jumpScale;

          // Render 2D Vector Duck with fallback protection
          try {
            const isBrakingDuck = Boolean(duck.isBraking);
            let currentWingAngle;
            if (isBrakingDuck) {
              // Frantic reverse wing flapping (back-pedaling frantically against water)
              currentWingAngle = Math.sin(-safeNow * 0.045 + duckIdx * 1.8) * 0.78;
            } else if (isRacing) {
              currentWingAngle = Math.sin(safeNow * (duck.isTurbo ? 0.024 : 0.016) + duckIdx * 1.8) * (duck.isTurbo ? 0.55 : 0.28);
            } else {
              currentWingAngle = Math.sin(safeNow * 0.002 + duckIdx * 1.5) * 0.08;
            }

            const isLeaderDuck = Boolean(isRacing && currentLeader && duck.id === currentLeader.id);

            drawDuck(
              ctx,
              screenX,
              drawY,
              32 * baseScale,
              duck.palette || '#facc15',
              isFinite(totalRotation) ? totalRotation : 0,
              {
                isTurbo: Boolean(duck.isTurbo),
                isRampBoosting: Boolean(duck.isRampBoosting),
                isStartled: Boolean(duck.startleTimer > 0),
                wingAngle: isFinite(currentWingAngle) ? currentWingAngle : 0,
                scaleX: isFinite(appliedScaleX) ? appliedScaleX : 1.0,
                scaleY: isFinite(appliedScaleY) ? appliedScaleY : 1.0,
                isLeader: isLeaderDuck,
                safeNow,
                isBraking: isBrakingDuck,
                brakeIntensity: duck.brakeIntensity || 0,
              }
            );
          } catch (duckDrawError) {
            console.error('[RaceCanvas] Error drawing duck:', duckDrawError);
            drawDuck(ctx, screenX, drawY, 32 * baseScale, '#facc15', 0);
          }

          // Floating Mystery Box Outcome Tag above duck head
          if (duck.mysteryTagTimer > 0 && duck.lastMysteryRoll) {
            try {
              ctx.save();
              const tagP = Math.min(1.0, duck.mysteryTagTimer / 1.2);
              const tagFloatY = drawY - (22 * baseScale) - (1.0 - tagP) * 14;
              const isRocketRoll = duck.lastMysteryRoll === 'rocket';
              const outcomeText = isRocketRoll ? '🚀 NITRO BOOST!' : '❄️ FREEZE!';
              const outcomeBg = isRocketRoll ? '#eab308' : '#38bdf8';
              const outcomeColor = isRocketRoll ? '#000000' : '#0369a1';

              ctx.font = '900 11px system-ui, -apple-system, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';

              const tw = ctx.measureText(outcomeText).width + 12;
              const th = 18;

              // Bubble badge
              ctx.fillStyle = outcomeBg;
              ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
              ctx.shadowBlur = 6;
              ctx.beginPath();
              ctx.roundRect(screenX - tw / 2, tagFloatY - th / 2, tw, th, 9);
              ctx.fill();

              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.2;
              ctx.stroke();

              ctx.fillStyle = outcomeColor;
              ctx.shadowBlur = 0;
              ctx.fillText(outcomeText, screenX, tagFloatY);

              ctx.restore();
            } catch (_) {
              ctx.restore();
            }
          }

          // Name Label - Rendered completely to the LEFT of the duck (un-obstructing the duck completely!)
          try {
            ctx.save();
            const fontSize = isProjectorMode ? 16 : 14;
            ctx.font = `800 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

            const text = `${duck.rank || (duckIdx + 1)}. ${duck.name || 'Duck'}`;
            const isLeaderDuck = Boolean(isRacing && currentLeader && duck.id === currentLeader.id);
            const prefix = duck.mysteryTagTimer > 0
              ? (duck.lastMysteryRoll === 'rocket' ? '🚀 ' : '❄️ ')
              : (duck.startleTimer > 0
                ? '😵 '
                : (duck.isSpinning
                  ? '🌀 '
                  : (duck.isRampBoosting
                    ? '🚀 '
                    : (duck.isBraking
                      ? '🛑 '
                      : (isLeaderDuck
                        ? '😰 '
                        : (duck.rank === 1 ? '👑 ' : (duck.isTurbo ? '⚡ ' : '')))))));
            const fullLabel = prefix + text;

            // Shift Name Placement: left of the duck
            let labelX = screenX - (28 * baseScale);
            let alignRight = true;

            // If a duck is right on the left viewport boundary, place to the right
            if (labelX < 140) {
              labelX = screenX + (34 * baseScale);
              alignRight = false;
            }

            const labelY = drawY + 1; // Vertically centered with the duck

            ctx.textAlign = alignRight ? 'right' : 'left';
            ctx.textBaseline = 'middle';

            // High-contrast text stroke & shadow (no dark bounding box blocking ducks!)
            ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
            ctx.shadowBlur = 4;
            ctx.shadowOffsetX = 1;
            ctx.shadowOffsetY = 1;

            ctx.strokeStyle = 'rgba(2, 20, 48, 0.95)';
            ctx.lineWidth = 3.5;
            ctx.lineJoin = 'round';
            ctx.strokeText(fullLabel, labelX, labelY);

            // Clean, bold pure white text
            ctx.fillStyle = '#ffffff';
            ctx.fillText(fullLabel, labelX, labelY);

            ctx.restore();
          } catch (labelError) {
            ctx.restore();
          }
        });

        // 8. Render Breaching Whale Body, Blowhole Mist & Impact Splash (Over water & ducks)
        if (simulation && simulation.whaleEvent && (simulation.whaleEvent.state === 'BREACH' || simulation.whaleEvent.state === 'SPLASH')) {
          drawBreachingWhale(ctx, simulation.whaleEvent, camX, height, safeNow);
        }
      }

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
    };
  }, [simulation, isProjectorMode]);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
