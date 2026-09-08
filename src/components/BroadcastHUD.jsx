import React, { useEffect, useRef, useState } from 'react';
import { drawDuck } from './RaceCanvas.jsx';
import { Video, Flame } from 'lucide-react';

/**
 * MotoGP / F1 Broadcast HUD
 * - Left Side: Live Timing Tower (Top 5 dynamic leaderboard with animated rank swaps)
 * - Top-Right: Picture-in-Picture "Leader Cam" (2.8x zoomed onboard feed of the 1st place duck)
 */
export default function BroadcastHUD({ simulation, raceState, isProjectorMode = false }) {
  const pipCanvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const [topDucks, setTopDucks] = useState([]);
  const [leaderInfo, setLeaderInfo] = useState(null);

  const isRacing = raceState === 'RACING';

  // 1. Leaderboard & PiP Canvas Render Loop (Strictly active only when racing)
  useEffect(() => {
    if (!isRacing || !simulation) {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      return;
    }

    let lastLeaderboardUpdate = 0;

    const renderLoop = (timestamp) => {
      const now = (typeof timestamp === 'number' && isFinite(timestamp)) ? timestamp : performance.now();

      if (simulation && Array.isArray(simulation.ducks) && simulation.ducks.length > 0) {
        // Find current leader
        const sorted = [...simulation.ducks].sort((a, b) => (b.x || 0) - (a.x || 0));
        const currentLeader = sorted[0];

        // Throttle React DOM leaderboard state updates to ~12 FPS for buttery 60 FPS canvas performance
        if (now - lastLeaderboardUpdate > 80) {
          lastLeaderboardUpdate = now;
          const top5 = sorted.slice(0, 5).map((d, idx) => ({
            id: d.id,
            name: d.name,
            rank: idx + 1,
            color: d.palette?.body || '#facc15',
            accent: d.palette?.accent || '#fef08a',
            isTurbo: Boolean(d.isTurbo),
            isBraking: Boolean(d.isBraking),
            gap: idx === 0 ? 'LEADER' : `+${Math.max(0, (currentLeader.x - d.x) / 10).toFixed(0)}m`,
          }));
          setTopDucks(top5);

          if (currentLeader) {
            setLeaderInfo({
              id: currentLeader.id,
              name: currentLeader.name,
              isTurbo: Boolean(currentLeader.isTurbo),
              isBraking: Boolean(currentLeader.isBraking),
              speed: Math.round(currentLeader.currentSpeed || 0),
            });
          }
        }

        // 2. Render Onboard Picture-in-Picture Leader Cam at 60 FPS
        const canvas = pipCanvasRef.current;
        if (canvas && currentLeader) {
          const ctx = canvas.getContext('2d');
          const w = canvas.width;
          const h = canvas.height;

          // Clear
          ctx.clearRect(0, 0, w, h);

          // Deep water background with moving current lines
          const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
          bgGrad.addColorStop(0, '#022c4d');
          bgGrad.addColorStop(0.5, '#034674');
          bgGrad.addColorStop(1, '#011c33');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, w, h);

          // High-speed water flow streaks (simulating onboard boat camera)
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 6; i++) {
            const flowSpeed = (currentLeader.isTurbo ? 0.45 : 0.28);
            const lineX = ((now * flowSpeed + i * 48) % (w + 80)) - 40;
            const lineY = 25 + (i * 22) % (h - 40);
            ctx.beginPath();
            ctx.moveTo(w - lineX, lineY);
            ctx.lineTo(w - lineX - 35, lineY);
            ctx.stroke();
          }
          ctx.restore();

          // Render zoomed duck centered on canvas
          const zoom = 2.4;
          const rawTilt = typeof currentLeader.tilt === 'number' && isFinite(currentLeader.tilt) ? currentLeader.tilt : 0;
          const brakeTilt = typeof currentLeader.brakeTilt === 'number' && isFinite(currentLeader.brakeTilt) ? currentLeader.brakeTilt : 0;
          const duckIdx = typeof currentLeader.index === 'number' ? currentLeader.index : 0;
          const swimCadence = currentLeader.isTurbo ? 0.022 : 0.014;
          const bodyWiggle = Math.sin(now * swimCadence + duckIdx * 2.2) * (currentLeader.isTurbo ? 0.095 : 0.055);
          const totalRotation = rawTilt + brakeTilt + bodyWiggle;

          // Dynamic wing angle
          let currentWingAngle;
          if (currentLeader.isBraking) {
            currentWingAngle = Math.sin(-now * 0.045 + duckIdx * 1.8) * 0.78;
          } else {
            currentWingAngle = Math.sin(now * (currentLeader.isTurbo ? 0.024 : 0.016) + duckIdx * 1.8) * (currentLeader.isTurbo ? 0.55 : 0.28);
          }

          // Draw leader duck in center
          drawDuck(
            ctx,
            w / 2 - 4,
            h / 2 + 10,
            32 * zoom,
            currentLeader.palette || '#facc15',
            totalRotation,
            {
              isTurbo: Boolean(currentLeader.isTurbo),
              wingAngle: currentWingAngle,
              scaleX: currentLeader.isTurbo ? 1.12 : 1.0,
              scaleY: currentLeader.isTurbo ? 0.90 : 1.0,
              isLeader: true,
              safeNow: now,
              isBraking: Boolean(currentLeader.isBraking),
              brakeIntensity: currentLeader.brakeIntensity || 0,
            }
          );

          // Subtle CRT Scanline overlay effect for TV broadcast realism
          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
          for (let y = 0; y < h; y += 3) {
            ctx.fillRect(0, y, w, 1);
          }

          // Subtle broadcast lens vignette
          const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, w * 0.75);
          vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
          vig.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, w, h);

          // Corner HUD crosshair brackets
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
          ctx.lineWidth = 1.5;
          const pad = 8;
          const len = 10;
          // Top-Left
          ctx.beginPath();
          ctx.moveTo(pad, pad + len);
          ctx.lineTo(pad, pad);
          ctx.lineTo(pad + len, pad);
          ctx.stroke();
          // Top-Right
          ctx.beginPath();
          ctx.moveTo(w - pad - len, pad);
          ctx.lineTo(w - pad, pad);
          ctx.lineTo(w - pad, pad + len);
          ctx.stroke();
          // Bottom-Left
          ctx.beginPath();
          ctx.moveTo(pad, h - pad - len);
          ctx.lineTo(pad, h - pad);
          ctx.lineTo(pad + len, h - pad);
          ctx.stroke();
          // Bottom-Right
          ctx.beginPath();
          ctx.moveTo(w - pad - len, h - pad);
          ctx.lineTo(w - pad, h - pad);
          ctx.lineTo(w - pad, h - pad - len);
          ctx.stroke();

          ctx.restore();
        }
      }

      animFrameRef.current = requestAnimationFrame(renderLoop);
    };

    animFrameRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [isRacing, simulation]);

  // Rank badge styling helper
  const getBadgeStyle = (rank) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black shadow-md shadow-amber-400/40';
      case 2:
        return 'bg-gradient-to-r from-slate-200 to-slate-300 text-slate-900 font-black shadow-sm';
      case 3:
        return 'bg-gradient-to-r from-amber-700 to-amber-800 text-amber-100 font-black shadow-sm';
      default:
        return 'bg-slate-800/90 text-slate-300 font-bold';
    }
  };

  return (
    <>
      {/* 1. MotoGP / F1 Style Live Tower HUD (Left Side) */}
      <div
        className={`fixed top-6 left-5 z-20 transition-all duration-500 ease-out select-none ${
          isRacing
            ? 'translate-x-0 opacity-100 pointer-events-auto'
            : '-translate-x-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-56 sm:w-64 bg-slate-950/85 backdrop-blur-md rounded-2xl border border-white/15 p-3 shadow-2xl shadow-black/60">
          {/* Header Banner */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black tracking-widest text-amber-400 uppercase">
                🏁 LIVE TIMING
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/40">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
              <span className="text-[10px] font-black text-red-400 uppercase tracking-wider">
                LIVE
              </span>
            </div>
          </div>

          {/* Dynamic Rows with Smooth Transitions */}
          <div className="flex flex-col gap-1.5 relative">
            {topDucks.map((duck) => {
              const isLeader = duck.rank === 1;
              return (
                <div
                  key={duck.id}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-xl transition-all duration-300 ${
                    isLeader
                      ? 'bg-amber-400/10 border border-amber-400/35 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 border border-transparent'
                  }`}
                >
                  {/* Left info: Rank Badge + Color Dot + Name */}
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    {/* Rank Badge */}
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center text-xs shrink-0 ${getBadgeStyle(
                        duck.rank
                      )}`}
                    >
                      {duck.rank}
                    </div>

                    {/* Duck Color Indicator Dot */}
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40 shadow-sm"
                      style={{ backgroundColor: duck.color }}
                    />

                    {/* Participant Name */}
                    <span
                      className={`text-xs truncate ${
                        isLeader ? 'font-black text-amber-300' : 'font-semibold text-slate-200'
                      }`}
                      title={duck.name}
                    >
                      {duck.name}
                    </span>
                  </div>

                  {/* Right Status / Gap Badge */}
                  <div className="shrink-0 flex items-center gap-1">
                    {isLeader ? (
                      duck.isBraking ? (
                        <span className="text-[9px] font-black uppercase tracking-tight text-white bg-red-600 px-1.5 py-0.5 rounded-md animate-pulse">
                          🛑 NGEREM!
                        </span>
                      ) : (
                        <span className="text-[9px] font-black uppercase tracking-tight text-red-400 bg-red-500/20 border border-red-500/30 px-1.5 py-0.5 rounded-md animate-pulse">
                          😰 PANIK!
                        </span>
                      )
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-slate-400">
                        {duck.gap}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Picture-in-Picture "Leader Cam" (Top-Right Corner) */}
      <div
        className={`fixed top-6 right-5 z-20 transition-all duration-500 ease-out select-none ${
          isRacing
            ? 'translate-y-0 opacity-100 scale-100 pointer-events-auto'
            : '-translate-y-12 opacity-0 scale-95 pointer-events-none'
        }`}
      >
        <div className="w-56 sm:w-64 bg-slate-950/90 backdrop-blur-md rounded-2xl border border-sky-400/30 overflow-hidden shadow-2xl shadow-sky-950/50">
          {/* PiP Header Bar */}
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/90 border-b border-white/10 text-xs">
            <div className="flex items-center gap-1.5">
              <Video size={13} className="text-sky-400 animate-pulse" />
              <span className="font-extrabold text-[11px] tracking-wider text-slate-100">
                ONBOARD: LEADER
              </span>
            </div>

            {/* Pulsing REC Dot */}
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span className="text-[10px] font-black text-rose-400 tracking-widest">
                REC
              </span>
            </div>
          </div>

          {/* Canvas Feed Box */}
          <div className="relative w-full h-32 sm:h-36 bg-slate-900 overflow-hidden">
            <canvas
              ref={pipCanvasRef}
              width={256}
              height={150}
              className="w-full h-full block"
            />

            {/* Lower-Third Broadcast Overlay Tag */}
            {leaderInfo && (
              <div className="absolute bottom-1.5 left-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-sm border border-white/15 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-1.5 min-w-0 pr-2">
                  <span className="text-amber-400 font-black text-xs shrink-0">1.</span>
                  <span className="text-xs font-black text-white truncate">
                    {leaderInfo.name}
                  </span>
                </div>

                <div className="shrink-0">
                  {leaderInfo.isBraking ? (
                    <span className="text-[9px] font-black text-white bg-red-600 px-1.5 py-0.5 rounded shadow">
                      🛑 NGEREM!
                    </span>
                  ) : leaderInfo.isTurbo ? (
                    <span className="text-[9px] font-black text-amber-300 bg-amber-500/30 border border-amber-400/40 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                      <Flame size={10} className="text-amber-400 fill-amber-400" />
                      TURBO
                    </span>
                  ) : (
                    <span className="text-[9px] font-extrabold text-red-300 bg-red-500/20 border border-red-500/30 px-1 py-0.5 rounded">
                      😰 TERANCAM
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
