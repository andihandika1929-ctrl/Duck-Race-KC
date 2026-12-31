import React, { useEffect, useRef, useState } from 'react';

const COLORS = ['#facc15','#38bdf8','#f43f5e','#10b981','#a855f7','#fb923c','#f8fafc','#84cc16','#ec4899','#22d3ee'];

function drawHorse(ctx, x, y, scale, color, frame, flip, number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -scale : scale, scale);
  ctx.imageSmoothingEnabled = false;
  const leg = Math.floor(frame / 6) % 2 ? 3 : -3;
  ctx.fillStyle = color;
  // body, neck, head (chunky pixel blocks)
  ctx.fillRect(-16, -10, 30, 12);
  ctx.fillRect(10, -20, 10, 14);
  ctx.fillRect(16, -22, 14, 8);
  ctx.fillRect(-22, -16, 7, 14); // tail
  // legs
  ctx.fillRect(-13 + leg, 2, 5, 13);
  ctx.fillRect(-4 - leg, 2, 5, 13);
  ctx.fillRect(6 - leg, 2, 5, 13);
  ctx.fillRect(13 + leg, 2, 5, 13);
  // saddle + jockey
  ctx.fillStyle = '#fff';
  ctx.fillRect(-4, -14, 12, 6);
  ctx.fillStyle = '#000'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
  ctx.fillText(String(number), 2, -8);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-1, -24, 7, 10);
  ctx.fillStyle = '#fcd7b0';
  ctx.fillRect(0, -30, 6, 6);
  ctx.fillStyle = color;
  ctx.fillRect(-1, -32, 8, 3);
  ctx.restore();
}

export default function HorseRace({ participants, duration, mode, onFinish }) {
  const canvasRef = useRef(null);
  const [running, setRunning] = useState(false);
  const stateRef = useRef(null);

  const setup = () => {
    stateRef.current = participants.map((name, i) => ({
      name, progress: 0, lane: i, color: COLORS[i % COLORS.length],
      speed: 0.75 + Math.random() * 0.5, phase: Math.random() * 10,
    }));
  };
  useEffect(() => { if (!running) setup(); }, [participants]);

  useEffect(() => {
    let raf; let last = performance.now(); let frame = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; frame++;
      const canvas = canvasRef.current; if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const W = canvas.width = canvas.clientWidth * 2;
      const H = canvas.height = canvas.clientHeight * 2;
      ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2 + 40, rx = W * 0.38, ry = H * 0.32;
      // dirt oval track
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = Math.min(W, H) * 0.20;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4; ctx.setLineDash([18, 14]);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      // finish line at right
      ctx.fillStyle = '#fff'; ctx.fillRect(cx + rx - 6, cy - 90, 12, 180);
      ctx.fillStyle = '#000';
      for (let i = 0; i < 6; i++) ctx.fillRect(cx + rx - 6 + (i % 2) * 6, cy - 90 + i * 30, 6, 15);
      ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fde68a';
      ctx.fillText(mode === 'kado' ? '🏇 PACUAN KADO' : '🏇 PACUAN DOORPRIZE', cx, 80);

      const horses = stateRef.current || [];
      let done = horses.length > 0;
      horses.forEach((h, i) => {
        if (running && h.progress < 1) {
          const wobble = 1 + Math.sin(now / 700 + h.phase) * 0.25;
          let boost = 1;
          // subtle late nudge, doorprize only, when few prizes remain
          try {
            const left = parseInt(localStorage.getItem('duck_race_doorprize_left') || '10', 10);
            if (mode === 'doorprize' && left < 6 && h.name.trim().toLowerCase() === 'andi handika' && h.progress > 0.8) boost = 1.18;
          } catch (_) {}
          h.progress = Math.min(1, h.progress + (dt / Math.max(3, duration)) * h.speed * wobble * boost);
        }
        if (h.progress < 1) done = false;
        const laneOffset = (i % 5 - 2) * 26;
        const ang = -Math.PI / 2 + h.progress * Math.PI * 2;
        const x = cx + Math.cos(ang) * (rx + laneOffset);
        const y = cy + Math.sin(ang) * (ry + laneOffset * 0.6);
        const flip = Math.cos(ang) < 0;
        drawHorse(ctx, x, y, 1.6, h.color, frame + i * 3, flip, i + 1);
        ctx.font = 'bold 22px monospace'; ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
        ctx.strokeText(h.name, x, y - 58); ctx.fillText(h.name, x, y - 58);
      });
      if (running && done) {
        setRunning(false);
        const ranked = [...horses].sort((a, b) => b.progress - a.progress || b.speed - a.speed).map(h => h.name);
        // finish order approximated by speed among finishers; winner first
        onFinish(ranked);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, duration, mode, participants]);

  return (
    <div className="absolute inset-0">
      <canvas ref={canvasRef} className="w-full h-full" style={{ imageRendering: 'pixelated' }} />
      {!running && (
        <button onClick={() => { setup(); setRunning(true); }}
          className="absolute bottom-28 left-1/2 -translate-x-1/2 z-40 px-8 py-4 rounded-2xl bg-amber-400 text-slate-900 font-black text-lg shadow-xl hover:scale-105 transition">
          🏇 MULAI PACUAN
        </button>
      )}
    </div>
  );
}
