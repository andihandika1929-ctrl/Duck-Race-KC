import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Mic, ArrowRight } from 'lucide-react';

export default function WinnerModal({
  winner,
  duration,
  onEliminateWinner,
  onKeepWinner,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (winner) {
      // Use dedicated canvas behind modal (z-index: 40) with limited 45 particles
      const canvas = canvasRef.current;
      if (canvas) {
        const myConfetti = confetti.create(canvas, {
          resize: true,
          useWorker: true,
        });

        myConfetti({
          particleCount: 45,
          spread: 80,
          startVelocity: 40,
          origin: { y: 0.5 },
          colors: ['#facc15', '#38bdf8', '#f43f5e', '#10b981', '#a855f7'],
          disableForReducedMotion: true,
        });
      }
    }
  }, [winner]);

  if (!winner) return null;

  return (
    <>
      {/* Confetti Canvas strictly behind modal card (z-40) */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-40 w-full h-full"
      />

      {/* Modal Backdrop & Card (z-50) */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
        <div className="relative z-50 w-full max-w-lg bg-slate-900 border-2 border-amber-400 rounded-3xl p-8 sm:p-10 text-center shadow-2xl shadow-amber-500/25 transform scale-100 animate-in zoom-in-95 duration-200">
          {/* Trophy Badge */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 bg-amber-400/10 border border-amber-400/40 rounded-full flex items-center justify-center text-amber-400 shadow-inner">
            <Trophy size={40} className="animate-bounce-gentle text-amber-400 drop-shadow-[0_2px_8px_rgba(250,204,21,0.5)]" />
          </div>

          {/* Subtitle */}
          <div className="text-xs sm:text-sm uppercase font-extrabold tracking-widest text-amber-400 mb-2">
            Sharing Session Speaker Picked!
          </div>

          {/* Winner Name - Large & Ultra-High-Contrast for Projectors */}
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight break-words mb-3 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
            {winner.name}
          </h2>

          <p className="text-xs sm:text-sm font-medium text-slate-300 mb-8">
            Crossed the finish line first in the <span className="text-amber-400 font-bold">{duration}s</span> race and takes the stage!
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <button
              onClick={onEliminateWinner}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl font-bold text-sm sm:text-base text-white bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-600/35 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Mic size={18} />
              <span>Mark as Speaker & Remove from Next Race</span>
            </button>

            <button
              onClick={onKeepWinner}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
            >
              <span>Keep in Next Race Pool</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
