import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Mic, ArrowRight } from 'lucide-react';

export default function WinnerModal({
  winner,
  mode='sharing',
  giftNumber,
  winnersList = [],
  remainingGifts = [],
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
          {/* Microphone Trophy Icon */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 bg-amber-400/10 border border-amber-400/40 rounded-full flex items-center justify-center text-amber-400 shadow-inner">
            <Mic size={38} className="animate-bounce-gentle text-amber-400 drop-shadow-[0_2px_10px_rgba(250,204,21,0.6)]" />
          </div>

          {/* Badge / Header */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-xs sm:text-sm font-black tracking-wider text-amber-300 mb-3 shadow-inner">
            <span>{mode==='kado' ? '🎁 PENERIMA KADO TERPILIH' : mode==='doorprize' ? '🎉 PEMENANG DOORPRIZE' : '🎙️ PEMBICARA SHARING SESSION TERPILIH'}</span>
          </div>

          {/* Winner Name - Prominent High-Contrast Gold for Projector Readability */}
          <h2 className="text-4xl sm:text-5xl font-black text-amber-300 tracking-tight break-words mb-3 drop-shadow-[0_4px_18px_rgba(250,204,21,0.5)]">
            {winner.name}
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base font-medium text-slate-200 leading-relaxed mb-3 max-w-md mx-auto">
            Selamat kepada <span className="text-amber-300 font-bold">{winner.name}</span>, {mode==='kado' ? 'kamu yang ambil kado berikutnya!' : mode==='doorprize' ? 'kamu menang doorprize!' : 'Anda terpilih sebagai pembicara sesi berikutnya! Silakan persiapkan materi presentasi terbaik Anda.'}
          </p>

          {mode==='kado' && winnersList.length > 1 && (
            <div className="mb-5 text-left max-h-64 overflow-y-auto">
              {winnersList.map((w,i)=>(
                <div key={w.name} className="flex justify-between py-1.5 border-b border-white/10 text-sm">
                  <span className="font-bold text-slate-100">{i+1}. {w.name}</span>
                  <span className="font-black text-amber-300">Kado {w.gift ?? '-'}</span>
                </div>
              ))}
              <div className="text-xs text-slate-400 mt-2">Sisa kado: {remainingGifts.length ? remainingGifts.join(', ') : 'habis'}</div>
            </div>
          )}
          {mode==='kado' && winnersList.length <= 1 && giftNumber != null && (
            <div className="mb-5">
              <div className="text-xs font-black tracking-widest text-slate-300">{mode==='doorprize' ? 'DOORPRIZE NOMOR' : 'AMBIL KADO NOMOR'}</div>
              <div className="text-7xl font-black text-white drop-shadow-[0_4px_18px_rgba(250,204,21,0.6)]">{giftNumber}</div>
              <div className="text-xs text-slate-400">{mode==='doorprize' ? 'Sisa doorprize:' : 'Sisa kado:'} {remainingGifts.length ? remainingGifts.join(', ') : 'habis'}</div>
            </div>
          )}
          <p className="text-xs text-slate-400 mb-8 font-medium">
            Finish terdepan dalam balapan <span className="text-amber-400 font-semibold">{duration} detik</span>.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <button
              onClick={onEliminateWinner}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl font-bold text-sm sm:text-base text-white bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-600/35 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Mic size={18} />
              <span>{mode!=='sharing' ? 'Simpan & Hapus dari Daftar' : 'Simpan & Hapus dari Roster'}</span>
            </button>

            <button
              onClick={onKeepWinner}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
            >
              <span>Kocok Ulang / Reset</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
