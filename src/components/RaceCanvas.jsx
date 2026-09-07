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
    wingAngle = 0,
    scaleX = 1.0,
    scaleY = 1.0,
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
  if (isTurbo) {
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(-44, -4);
    ctx.moveTo(-22, 5);
    ctx.lineTo(-40, 5);
    ctx.stroke();

    const flameGrad = ctx.createRadialGradient(-20, 3, 2, -28, 3, 14);
    flameGrad.addColorStop(0, '#fef08a');
    flameGrad.addColorStop(0.5, '#f97316');
    flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.ellipse(-24, 3, 13, 6, 0, 0, Math.PI * 2);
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
  ctx.strokeStyle = shadowColor;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  // Cute rounded wing ellipse
  ctx.ellipse(0, 0, 9.5, 5.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wing feather crease line
  ctx.strokeStyle = shadowColor;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(1.5, 0, 4.5, Math.PI * 0.6, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();

  // 7. Head & Neck: Rounded head sitting cleanly on top of front body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(8, -10, 8.5, 0, Math.PI * 2);
  ctx.fill();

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
  // Eye white
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(10.5, -11.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Black pupil looking forward (right)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(11.2, -11.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // White highlight catchlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(10.7, -12.3, 0.8, 0, Math.PI * 2);
  ctx.fill();

  } finally {
    ctx.restore();
  }
}

export default function RaceCanvas({ simulation, isProjectorMode = false }) {
  const canvasRef = useRef(null);
  const cameraXRef = useRef(0);
  const ripplesRef = useRef([]);
  const splashesRef = useRef([]);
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

      if (simulation && Array.isArray(simulation.ducks) && simulation.ducks.length > 0) {
        const leader = simulation.ducks.reduce((prev, curr) => {
          const px = (prev && typeof prev.x === 'number' && isFinite(prev.x)) ? prev.x : -Infinity;
          const cx = (curr && typeof curr.x === 'number' && isFinite(curr.x)) ? curr.x : -Infinity;
          return cx > px ? curr : prev;
        }, simulation.ducks[0]);

        const leaderX = (leader && typeof leader.x === 'number' && isFinite(leader.x))
          ? leader.x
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

      // 2. Update Ripples & Burst Splashes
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

      // 6. Render Finish Line
      if (simulation) {
        const finishX = simulation.trackDistance - camX;
        if (finishX > -200 && finishX < width + 200) {
          ctx.save();
          const bannerWidth = 36;
          const sqSize = 12;
          const rows = Math.ceil(height / sqSize);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < 3; c++) {
              ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
              ctx.fillRect(finishX + c * sqSize, r * sqSize, sqSize, sqSize);
            }
          }

          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(finishX, 0);
          ctx.lineTo(finishX, height);
          ctx.stroke();

          // Buoys
          [50, height - 50].forEach((by) => {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(finishX + bannerWidth / 2, by, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(finishX + bannerWidth / 2, by, 7, 0, Math.PI * 2);
            ctx.fill();
          });

          ctx.fillStyle = '#facc15';
          ctx.font = '900 16px system-ui';
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 6;
          ctx.fillText('FINISH', finishX + bannerWidth / 2, 85);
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
          const drawY = rawDuckY + (isFinite(bobOffset) ? bobOffset : 0);

          if (!isFinite(drawY)) return;

          // Body Rotation (Wiggle):
          const wiggleAmplitude = duck.isTurbo ? 0.095 : 0.055;
          const bodyWiggle = isRacing ? Math.sin(safeNow * swimCadence + duckIdx * 2.2) * wiggleAmplitude : floatTilt;
          const rawTilt = typeof duck.tilt === 'number' && isFinite(duck.tilt) ? duck.tilt : 0;
          const totalRotation = rawTilt + (isFinite(bodyWiggle) ? bodyWiggle : 0);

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

          // Render 2D Vector Duck with fallback protection
          try {
            const currentWingAngle = isRacing
              ? Math.sin(safeNow * (duck.isTurbo ? 0.024 : 0.016) + duckIdx * 1.8) * (duck.isTurbo ? 0.55 : 0.28)
              : Math.sin(safeNow * 0.002 + duckIdx * 1.5) * 0.08;

            drawDuck(
              ctx,
              screenX,
              drawY,
              32 * baseScale,
              duck.palette || '#facc15',
              isFinite(totalRotation) ? totalRotation : 0,
              {
                isTurbo: Boolean(duck.isTurbo),
                wingAngle: isFinite(currentWingAngle) ? currentWingAngle : 0,
                scaleX: isFinite(stretchX) ? stretchX : 1.0,
                scaleY: isFinite(stretchY) ? stretchY : 1.0,
              }
            );
          } catch (duckDrawError) {
            console.error('[RaceCanvas] Error drawing duck:', duckDrawError);
            drawDuck(ctx, screenX, drawY, 32 * baseScale, '#facc15', 0);
          }

          // Name Label - Rendered completely to the LEFT of the duck (un-obstructing the duck completely!)
          try {
            ctx.save();
            const fontSize = isProjectorMode ? 16 : 14;
            ctx.font = `800 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

            const text = `${duck.rank || (duckIdx + 1)}. ${duck.name || 'Duck'}`;
            const prefix = duck.rank === 1 ? '👑 ' : (duck.isTurbo ? '⚡ ' : '');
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
            ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
            ctx.shadowBlur = 5;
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
