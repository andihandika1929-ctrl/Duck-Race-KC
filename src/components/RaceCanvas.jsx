import React, { useEffect, useRef } from 'react';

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

          const scaleX = baseScale * (isFinite(stretchX) ? stretchX : 1.0);
          const scaleY = baseScale * (isFinite(stretchY) ? stretchY : 1.0);

          // Render 2D Vector Duck with fallback protection
          try {
            ctx.save();
            ctx.translate(screenX, drawY);
            ctx.scale(scaleX, scaleY);
            ctx.rotate(isFinite(totalRotation) ? totalRotation : 0);

            // Turbo flame
            if (duck.isTurbo) {
              ctx.save();
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 2.5;
              ctx.setLineDash([8, 6]);
              ctx.beginPath();
              ctx.moveTo(-35, -5);
              ctx.lineTo(-65, -5);
              ctx.moveTo(-32, 5);
              ctx.lineTo(-58, 5);
              ctx.stroke();

              const flameGrad = ctx.createRadialGradient(-26, 6, 2, -36, 6, 18);
              flameGrad.addColorStop(0, '#fef08a');
              flameGrad.addColorStop(0.5, '#f97316');
              flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
              ctx.fillStyle = flameGrad;
              ctx.beginPath();
              ctx.ellipse(-30, 6, 16, 7, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            // Water shadow
            ctx.fillStyle = 'rgba(2, 44, 75, 0.4)';
            ctx.beginPath();
            ctx.ellipse(-2, 14, 28 * (duck.isTurbo ? 1.15 : 1.0), 9, 0, Math.PI * 2);
            ctx.fill();

            // Duck Body
            const p = duck.palette || { body: '#facc15', shadow: '#ca8a04', beak: '#f97316', accent: '#fef08a' };
            ctx.fillStyle = p.body;
            ctx.beginPath();
            ctx.moveTo(-22, 6);
            ctx.bezierCurveTo(-26, -2, -18, -12, 4, -10);
            ctx.bezierCurveTo(18, -8, 24, 2, 20, 14);
            ctx.bezierCurveTo(12, 19, -14, 18, -22, 6);
            ctx.closePath();
            ctx.fill();

            // Body shadow
            ctx.fillStyle = p.shadow;
            ctx.beginPath();
            ctx.moveTo(-20, 10);
            ctx.bezierCurveTo(-10, 17, 10, 17, 18, 12);
            ctx.bezierCurveTo(12, 18, -12, 18, -20, 10);
            ctx.fill();

            // Tail feather
            ctx.fillStyle = p.accent;
            ctx.beginPath();
            ctx.moveTo(-20, 4);
            ctx.quadraticCurveTo(-28, -2, -26, -10);
            ctx.quadraticCurveTo(-21, -6, -16, 0);
            ctx.fill();

            // Wing with dynamic swimming/floating cadence
            ctx.save();
            ctx.translate(-4, 0);
            const currentWingAngle = isRacing
              ? Math.sin(safeNow * (duck.isTurbo ? 0.024 : 0.016) + duckIdx * 1.8) * (duck.isTurbo ? 0.72 : 0.38)
              : Math.sin(safeNow * 0.002 + duckIdx * 1.5) * 0.08;
            ctx.rotate(isFinite(currentWingAngle) ? currentWingAngle : 0);
            ctx.fillStyle = p.accent;
            ctx.strokeStyle = p.shadow;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 7, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            // Head
            ctx.fillStyle = p.body;
            ctx.beginPath();
            ctx.arc(14, -14, 12, 0, Math.PI * 2);
            ctx.fill();

            // Beak
            ctx.fillStyle = p.beak;
            ctx.beginPath();
            ctx.moveTo(22, -16);
            ctx.quadraticCurveTo(34, -14, 33, -10);
            ctx.quadraticCurveTo(24, -8, 20, -10);
            ctx.closePath();
            ctx.fill();

            // Eye
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(18, -16, 2.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(17.2, -17.2, 1.1, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          } catch (duckDrawError) {
            ctx.restore();
            // Emergency 2D Vector Fallback Duck
            ctx.save();
            ctx.translate(screenX, drawY);
            ctx.fillStyle = duck.palette?.body || '#facc15';
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(12, -4, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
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
