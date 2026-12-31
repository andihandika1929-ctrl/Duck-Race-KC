import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Tv,
  Maximize,
  Users,
  History,
  Play,
  RotateCcw,
  Shuffle,
  Trash2,
  RefreshCw,
  Download,
  X,
  Plus,
  Minus,
} from 'lucide-react';

export default function ControlPanel({
  mode = 'sharing',
  raceState,
  duration,
  setDuration,
  onStart,
  onReset,
  audio,
  isProjectorMode,
  toggleProjectorMode,
  participants,
  onUpdateParticipants,
  onShuffleParticipants,
  onRestoreSample,
  onClearParticipants,
  history,
  onClearHistory,
  onExportHistory,
  isRosterOpen,
  setIsRosterOpen,
  isHistoryOpen,
  setIsHistoryOpen,
}) {
  const isRacing = raceState === 'RACING' || raceState === 'COUNTDOWN';

  // Keep the raw text being typed (including the trailing newline after
  // pressing Enter) in local state. Deriving the textarea value directly
  // from `participants` strips blank lines on every keystroke, which made
  // it impossible to start a new line. The cleaned participant list is
  // still derived from this text on each change.
  const [namesText, setNamesText] = useState(() => participants.join('\n'));
  const namesRef = useRef(null);

  // Sync in external changes (shuffle, sample, clear, winner eliminated)
  // without clobbering text while the user is typing in the box.
  useEffect(() => {
    if (document.activeElement !== namesRef.current) {
      setNamesText(participants.join('\n'));
    }
  }, [participants]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <>
      {/* Top HUD - Official BRI Cyan-Blue (#5bbfea) Header */}
      <header
        className={`absolute top-3 left-4 right-4 h-16 bg-[#5bbfea] rounded-2xl border border-white/50 flex items-center justify-between px-4 sm:px-6 z-30 shadow-xl shadow-[#5bbfea]/30 transition-all duration-500 ease-in-out ${
          isRacing ? '-translate-y-28 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        <div className="flex items-center gap-3">
          {/* Transparent White BRI Logo & Branch Identity */}
          <div className="flex items-center gap-2.5">
            <img
              src="/bri-logo-white.png"
              alt="Bank Rakyat Indonesia"
              className="h-8 sm:h-9 w-auto object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
            />
            <div className="h-7 w-[1.5px] bg-white/70 rounded-full" />
            <div className="flex flex-col text-left justify-center select-text">
              <span className="text-xs sm:text-sm font-bold text-white tracking-tight leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                KC Jakarta Jelambar
              </span>
              <span className="text-[9px] sm:text-[10px] font-semibold text-white tracking-tight leading-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                Regional Office Jakarta 3
              </span>
            </div>
          </div>

          <div className="h-6 w-[1.5px] bg-white/70 hidden lg:block ml-1" />

          {/* Duck Race Title */}
          <div className="hidden md:flex items-center gap-2 ml-1">
            <span className="text-2xl filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">🦆</span>
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
              Office Duck Race
            </h1>
            <span className="hidden xl:inline-block text-[10px] font-bold uppercase tracking-wider text-[#00529C] bg-white px-2.5 py-0.5 rounded-full shadow-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
              Session Picker
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-2 sm:gap-3">
          {/* Audio Controls */}
          <div className="flex items-center gap-2 bg-white/20 border border-white/70 px-2.5 py-1 rounded-full text-white shadow-inner drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
            <button
              onClick={audio.toggleMute}
              className="text-white hover:text-amber-100 transition-colors p-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
              title="Toggle Audio (M)"
            >
              {audio.isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audio.volume}
              onChange={(e) => audio.setVolume(parseFloat(e.target.value))}
              className="w-14 sm:w-18 accent-white cursor-pointer h-1.5 bg-white/50 rounded-lg appearance-none"
              title="Master Volume"
            />
          </div>

          {/* Projector Toggle */}
          <button
            onClick={toggleProjectorMode}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${
              isProjectorMode
                ? 'bg-white text-[#00529C] border-white shadow-md'
                : 'bg-white/20 border-white/70 text-white hover:bg-white/30'
            }`}
            title="Toggle Projector High Contrast (P)"
          >
            <Tv size={14} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
            <span className="hidden md:inline font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">Projector</span>
          </button>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-white/20 border border-white/70 text-white hover:bg-white/30 text-xs font-bold transition-colors shadow-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
            title="Fullscreen (F)"
          >
            <Maximize size={15} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
          </button>

          {/* Roster Drawer Toggle */}
          <button
            onClick={() => {
              setIsRosterOpen(!isRosterOpen);
              setIsHistoryOpen(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${
              isRosterOpen
                ? 'bg-white text-[#00529C] border-white shadow-md'
                : 'bg-white/20 border-white/70 text-white hover:bg-white/30'
            }`}
          >
            <Users size={14} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
            <span className="font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">Roster</span>
            <span className="ml-0.5 px-1.5 py-0.2 bg-white text-[#00529C] font-bold rounded-full text-[10px] shadow-sm">
              {participants.length}
            </span>
          </button>

          {/* History Drawer Toggle */}
          <button
            onClick={() => {
              setIsHistoryOpen(!isHistoryOpen);
              setIsRosterOpen(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${
              isHistoryOpen
                ? 'bg-white text-[#00529C] border-white shadow-md'
                : 'bg-white/20 border-white/70 text-white hover:bg-white/30'
            }`}
          >
            <History size={14} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
            <span className="font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">History</span>
            <span className="ml-0.5 px-1.5 py-0.2 bg-amber-300 text-slate-900 font-bold rounded-full text-[10px] shadow-sm">
              {history.length}
            </span>
          </button>
        </nav>
      </header>

      {/* Bottom Control Bar */}
      <footer
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 h-16 glass-panel rounded-full flex items-center gap-3 sm:gap-4 px-4 sm:px-6 z-30 shadow-2xl transition-all duration-500 ease-in-out ${
          isRacing ? 'translate-y-28 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        {/* Duration Control: Presets + Stepper / Custom Input */}
        <div className="flex items-center gap-1.5 bg-slate-950/70 p-1.5 rounded-full border border-white/10">
          <div className="flex items-center gap-1">
            {[10, 15, 30, 60].map((sec) => (
              <button
                key={sec}
                disabled={isRacing}
                onClick={() => setDuration(sec)}
                className={`px-2.5 py-1 text-xs font-bold rounded-full transition-all ${
                  duration === sec
                    ? 'bg-sky-400 text-slate-950 shadow-md shadow-sky-400/40'
                    : 'text-slate-400 hover:text-white disabled:opacity-40'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          {/* Stepper / Manual Number Input (1 to 60s) */}
          <div className="flex items-center gap-1 pl-1.5 border-l border-white/10">
            <button
              disabled={isRacing || duration <= 1}
              onClick={() => setDuration((prev) => Math.max(1, prev - 1))}
              className="w-6 h-6 flex items-center justify-center rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold disabled:opacity-30 transition-colors"
              title="Decrease duration by 1s"
            >
              <Minus size={12} />
            </button>
            <div className="flex items-center">
              <input
                type="number"
                min="1"
                max="60"
                value={duration}
                disabled={isRacing}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) {
                    setDuration(Math.max(1, Math.min(60, val)));
                  }
                }}
                className="w-9 text-center bg-slate-900 border border-white/15 rounded-lg py-0.5 text-xs font-black text-sky-400 focus:outline-none focus:border-sky-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                title="Custom Duration (1 - 60 seconds)"
              />
              <span className="text-[10px] font-bold text-slate-400 ml-1">s</span>
            </div>
            <button
              disabled={isRacing || duration >= 60}
              onClick={() => setDuration((prev) => Math.min(60, prev + 1))}
              className="w-6 h-6 flex items-center justify-center rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold disabled:opacity-30 transition-colors"
              title="Increase duration by 1s"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>

        {/* Start Button */}
        {mode === 'sharing' && (
        <button
          disabled={isRacing || participants.length < 2}
          onClick={onStart}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full font-extrabold text-sm tracking-wide text-white bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 shadow-lg shadow-orange-500/30 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100 transition-all cursor-pointer"
        >
          <Play size={16} className="fill-white" />
          <span>START RACE</span>
        </button>)}

        {/* Reset Button */}
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold text-xs text-slate-300 bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all"
        >
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      </footer>

      {/* Left Drawer: Participant Roster */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-80 sm:w-96 bg-slate-900/95 backdrop-blur-xl border-r border-white/10 z-40 flex flex-col transition-transform duration-300 ease-out shadow-2xl ${
          isRosterOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 border-b border-white/10 flex items-center justify-between px-5">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
            <Users size={16} className="text-sky-400" />
            <span>Participant Roster</span>
          </div>
          <button
            onClick={() => setIsRosterOpen(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 p-5 flex flex-col gap-4 overflow-y-auto">
          {/* Counters */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-800/50 border border-white/5 rounded-xl p-3 text-center">
              <div className="text-xl font-black text-sky-400">{participants.length}</div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-0.5">In Pool</div>
            </div>
            <div className="bg-slate-800/50 border border-white/5 rounded-xl p-3 text-center">
              <div className="text-xl font-black text-amber-400">{history.length}</div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-0.5">Completed</div>
            </div>
          </div>

          {/* Textarea */}
          <div className="flex-1 flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Names (one per line)
            </label>
            <textarea
              ref={namesRef}
              disabled={isRacing}
              value={namesText}
              onChange={(e) => {
                setNamesText(e.target.value);
                onUpdateParticipants(e.target.value);
              }}
              onBlur={() => setNamesText(participants.join('\n'))}
              placeholder="Paste or enter names..."
              className="flex-1 min-h-[220px] w-full p-3 rounded-xl bg-slate-950/70 border border-white/10 text-slate-200 font-mono text-xs leading-relaxed focus:outline-none focus:border-sky-400 resize-none transition-colors"
            />
          </div>

          {/* Roster Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              disabled={isRacing}
              onClick={onShuffleParticipants}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-200 transition-colors disabled:opacity-50"
              title="Shuffle starting positions"
            >
              <Shuffle size={13} />
              <span>Shuffle</span>
            </button>
            <button
              disabled={isRacing}
              onClick={onRestoreSample}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-200 transition-colors disabled:opacity-50"
              title="Load sample office participants"
            >
              <RefreshCw size={13} />
              <span>Sample</span>
            </button>
            <button
              disabled={isRacing}
              onClick={onClearParticipants}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 transition-colors disabled:opacity-50"
              title="Clear all names"
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Right Drawer: Past Winners / History Log */}
      <aside
        className={`fixed top-0 bottom-0 right-0 w-80 sm:w-96 bg-slate-900/95 backdrop-blur-xl border-l border-white/10 z-40 flex flex-col transition-transform duration-300 ease-out shadow-2xl ${
          isHistoryOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="h-14 border-b border-white/10 flex items-center justify-between px-5">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
            <History size={16} className="text-amber-400" />
            <span>Sharing Session Speakers</span>
          </div>
          <button
            onClick={() => setIsHistoryOpen(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 p-5 flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-center gap-2">
            <button
              onClick={onExportHistory}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-200 transition-colors"
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
            <button
              onClick={onClearHistory}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 transition-colors"
            >
              <Trash2 size={14} />
              <span>Clear</span>
            </button>
          </div>

          <div className="flex-1 flex flex-col gap-2 overflow-y-auto">
            {history.length === 0 ? (
              <div className="text-center text-slate-500 text-xs my-auto py-8">
                No speakers selected yet.<br />Run a race to pick your first speaker!
              </div>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-800/40 border border-white/5 rounded-xl p-3 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🦆</span>
                    <div>
                      <div className="font-bold text-xs text-slate-200">{item.name}</div>
                      <div className="text-[10px] text-slate-400">{item.date} ({item.duration}s race)</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
