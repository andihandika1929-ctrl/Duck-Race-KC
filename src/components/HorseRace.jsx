import React, { useEffect, useRef, useState } from 'react';

const COLORS = ['#facc15','#38bdf8','#f43f5e','#10b981','#a855f7','#fb923c','#f8fafc','#84cc16','#ec4899','#22d3ee','#eab308','#60a5fa'];
const COATS = ['#8b5a2b','#5b3a1e','#2f2a26','#a8a29e','#c19a6b','#6d4c2f','#3f3f46','#b08968'];

function drawHorse(ctx, x, y, s, color, frame, number, coat = '#8b5a2b') {
  const gallop = Math.sin(frame / 4);
  const bob = gallop * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // tail
  ctx.strokeStyle = '#292524'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-28, -18); ctx.quadraticCurveTo(-44, -8, -40, 14 + gallop * 4); ctx.stroke();
  // far legs
  ctx.strokeStyle = coat; ctx.lineWidth = 7;
  const leg = (hx, phase) => {
    const a = Math.sin(frame / 4 + phase);
    ctx.beginPath(); ctx.moveTo(hx, 2);
    ctx.quadraticCurveTo(hx + a * 14, 16, hx + a * 22, 30);
    ctx.stroke();
  };
  leg(-20, Math.PI); leg(18, 0.4);
  // body
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.ellipse(0, -8, 32, 15, -0.05, 0, Math.PI * 2); ctx.fill();
  // neck + head
  ctx.beginPath();
  ctx.moveTo(18, -18); ctx.quadraticCurveTo(30, -38, 42, -40);
  ctx.lineTo(58, -32); ctx.quadraticCurveTo(62, -27, 56, -24);
  ctx.lineTo(42, -24); ctx.quadraticCurveTo(34, -12, 28, -2);
  ctx.closePath(); ctx.fill();
  // ear + mane
  ctx.beginPath(); ctx.moveTo(38, -40); ctx.lineTo(42, -50); ctx.lineTo(46, -40); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#292524'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(40, -42); ctx.quadraticCurveTo(26, -30, 22, -14); ctx.stroke();
  // near legs
  ctx.strokeStyle = coat; ctx.lineWidth = 8;
  leg(-14, 0); leg(24, Math.PI + 0.4);
  // saddle cloth + number
  ctx.fillStyle = color; ctx.fillRect(-10, -22, 22, 14);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  ctx.fillText(String(number), 1, -11);
  // jockey crouched
  ctx.strokeStyle = color; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-4, -24); ctx.quadraticCurveTo(6, -38, 16, -36); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -24); ctx.lineTo(4, -10); ctx.stroke();
  ctx.fillStyle = '#fcd7b0'; ctx.beginPath(); ctx.arc(20, -40, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(20, -43, 7, Math.PI, 0); ctx.fill();
  ctx.restore();
}

let hoofTimer = null;
function startHoofbeats() {
  stopHoofbeats();
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = startHoofbeats.ctx || (startHoofbeats.ctx = new AC());
    if (ctx.state === 'suspended') ctx.resume();
    const clop = (t, vol) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.07);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.1);
    };
    hoofTimer = setInterval(() => {
      const t = ctx.currentTime;
      clop(t, 0.25); clop(t + 0.09, 0.18); clop(t + 0.20, 0.22); clop(t + 0.29, 0.15);
    }, 420);
  } catch (_) {}
}
function stopHoofbeats() { if (hoofTimer) { clearInterval(hoofTimer); hoofTimer = null; } }

export default function HorseRace({ participants, roster = [], duration, mode, onFinish }) {
  const canvasRef = useRef(null);
  const [running, setRunning] = useState(false);
  const horsesRef = useRef([]);
  const runningRef = useRef(false);
  const doneRef = useRef(false);

  const setup = () => {
    horsesRef.current = participants.map((name, i) => ({
      name, number: (roster.indexOf(name) + 1) || (i + 1), progress: 0, color: COLORS[i % COLORS.length], coat: COATS[i % COATS.length],
      speed: 0.8 + Math.random() * 0.45, phase: Math.random() * 10, finishAt: null,
    }));
    doneRef.current = false;
  };
  useEffect(() => { if (!runningRef.current) setup(); }, [participants]);

  useEffect(() => {
    let raf; let last = performance.now(); let frame = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; frame++;
      const canvas = canvasRef.current; if (!canvas) { raf = requestAnimationFrame(loop); return; }
      const W = canvas.width = canvas.clientWidth;
      const H = canvas.height = canvas.clientHeight;
      const ctx = canvas.getContext('2d');
      // sky + grandstand
      ctx.fillStyle = '#7dd3fc'; ctx.fillRect(0, 0, W, H * 0.22);
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(0, H * 0.10, W, H * 0.12);
      ctx.fillStyle = '#b45309';
      for (let x = 10; x < W; x += 26) for (let y = 0; y < 3; y++) ctx.fillRect(x, H * 0.12 + y * 14, 8, 8);
      ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#78350f';
      ctx.fillText(mode === 'kado' ? '🏇 PACUAN KADO' : '🏇 PACUAN DOORPRIZE', W / 2, 44);
      // dirt track
      const top = H * 0.24, bottom = H * 0.94;
      ctx.fillStyle = '#22c55e'; ctx.fillRect(0, top, W, bottom - top);
      ctx.fillStyle = '#16a34a';
      for (let x = 0; x < W; x += 46) ctx.fillRect(x, top, 20, bottom - top);
      const horses = horsesRef.current;
      const laneH = (bottom - top) / Math.max(1, horses.length);
      const startX = 90, finishX = W - 110;
      // finish line
      for (let y = top; y < bottom; y += 18) {
        ctx.fillStyle = ((y / 18) | 0) % 2 ? '#000' : '#fff';
        ctx.fillRect(finishX, y, 16, 18);
      }
      let allDone = horses.length > 0;
      horses.forEach((h, i) => {
        const y = top + laneH * (i + 0.62);
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, top + laneH * i); ctx.lineTo(W, top + laneH * i); ctx.stroke();
        if (runningRef.current && h.progress < 1) {
          const wobble = 1 + Math.sin(now / 650 + h.phase) * 0.28;
          let boost = 1;
          try {
            const left = parseInt(localStorage.getItem('duck_race_doorprize_left') || '10', 10);
            if (mode === 'doorprize' && left < 6) {
              const isAndi = h.name.trim().toLowerCase() === 'andika';
              if (isAndi && h.progress > 0.6) boost = 1.14;
              if (!isAndi && h.progress > 0.82) boost = 0.88;
            }
          } catch (_) {}
          h.progress = Math.min(1, h.progress + (dt / Math.max(3, duration)) * h.speed * wobble * boost);
          if (h.progress >= 1 && h.finishAt === null) h.finishAt = now;
        }
        if (h.progress < 1) allDone = false;
        const x = startX + h.progress * (finishX - startX);
        const s = Math.max(0.55, Math.min(1.15, laneH / 78));
        ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y+34*s, 42*s, 7*s, 0, 0, Math.PI*2); ctx.fill();
        drawHorse(ctx, x, y, s, h.color, runningRef.current ? frame + i * 4 : 0, mode === 'kado' ? h.number : '', h.coat);
        ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
        const label = mode === 'kado' ? `${h.number}. ${h.name}` : h.name;
        ctx.strokeText(label, 12, y - laneH * 0.28);
        ctx.fillStyle = '#fff'; ctx.fillText(label, 12, y - laneH * 0.28);
      });
      const finishedCount = horses.filter(h => h.finishAt !== null).length;
      const need = mode === 'kado' ? Math.min(10, horses.length) : 1;
      if (runningRef.current && finishedCount >= need && !doneRef.current) {
        doneRef.current = true; runningRef.current = false; setRunning(false); stopHoofbeats();
        const ranked = [...horses].sort((a, b) => (a.finishAt ?? 1e15) - (b.finishAt ?? 1e15) || b.progress - a.progress).map(h => h.name);
        setTimeout(() => onFinish(ranked), 600);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [duration, mode, participants]);

  return (
    <div className="absolute inset-0 bg-sky-300">
      <canvas ref={canvasRef} className="w-full h-full" />
      {!running && (
        <button onClick={() => { setup(); runningRef.current = true; setRunning(true); startHoofbeats(); }}
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-40 px-8 py-4 rounded-2xl bg-amber-400 text-slate-900 font-black text-lg shadow-xl hover:scale-105 transition">
          🏇 MULAI PACUAN
        </button>
      )}
    </div>
  );
}
