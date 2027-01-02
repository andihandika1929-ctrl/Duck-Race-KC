import React, { useState, useEffect, useCallback } from 'react';
import { useAudio } from './hooks/useAudio.js';
import { useDuckRace } from './hooks/useDuckRace.js';
import RaceCanvas from './components/RaceCanvas.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import WinnerModal from './components/WinnerModal.jsx';
import BroadcastHUD from './components/BroadcastHUD.jsx';

const SAMPLE_PARTICIPANTS = ["Barra", "Dani", "Erin", "Ivan", "Fina", "Salsa", "Adam", "Syamsul", "Rezki", "Ragil", "Nabilah", "Harli", "Ayang", "Manda", "Chanis", "Fahmi", "Erlangga", "Marto", "Aloy", "Bella", "Sri", "Hanafi", "Nindi", "Yasin", "Rio", "Farid", "Prita", "Andika", "Jaka", "Danang", "Sutan", "Aziz", "Irul", "Amel", "Nazril", "Rizki", "Daus", "Irvandi", "Hedi", "Anna", "Syafira", "Afryadi", "Adi Sujarwanto"];

export default function App() {
  // 1. Persistent Participants
  const [participants, setParticipants] = useState(() => {
    try {
      if (localStorage.getItem('duck_race_roster_v') !== '45') {
        localStorage.setItem('duck_race_roster_v', '45');
        ['duck_race_participants','duck_race_participants_sharing','duck_race_participants_kado','duck_race_participants_doorprize'].forEach(k=>localStorage.removeItem(k));
        return SAMPLE_PARTICIPANTS;
      }
      // V2 Kado / V3 Doorprize were removed: if the browser was last left in
      // one of those modes, restore the saved V1 Sharing pool instead of the
      // generic key (which would hold the old mode's pool), then drop the
      // legacy mode/gift/doorprize storage.
      const legacyMode = localStorage.getItem('duck_race_mode');
      const stored = (legacyMode && legacyMode !== 'sharing')
        ? (localStorage.getItem('duck_race_participants_sharing') || null)
        : localStorage.getItem('duck_race_participants');
      ['duck_race_mode','duck_race_participants_sharing','duck_race_participants_kado','duck_race_participants_doorprize','duck_race_gifts','duck_race_gift_total','duck_race_doorprize_total','duck_race_doorprize_left'].forEach(k=>localStorage.removeItem(k));
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return SAMPLE_PARTICIPANTS;
  });

  // 2. Persistent History
  const [history, setHistory] = useState(() => {
    try {
      const stored = localStorage.getItem('duck_race_history');
      if (stored) return JSON.parse(stored);
    } catch (_) {}
    return [];
  });

  // 3. Persistent Projector Mode & Duration
  const [isProjectorMode, setIsProjectorMode] = useState(() => {
    try {
      return localStorage.getItem('duck_race_projector') === 'true';
    } catch (_) {
      return false;
    }
  });

  const [duration, setDuration] = useState(() => {
    try {
      const stored = localStorage.getItem('duck_race_duration');
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed >= 1 && parsed <= 60) return parsed;
      }
    } catch (_) {}
    return 15;
  });

  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [showAudioBanner, setShowAudioBanner] = useState(true);

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('duck_race_participants', JSON.stringify(participants));
    } catch (_) {}
  }, [participants]);

  useEffect(() => {
    try {
      localStorage.setItem('duck_race_history', JSON.stringify(history));
    } catch (_) {}
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem('duck_race_projector', String(isProjectorMode));
    } catch (_) {}
  }, [isProjectorMode]);

  useEffect(() => {
    try {
      localStorage.setItem('duck_race_duration', String(duration));
    } catch (_) {}
  }, [duration]);

  // 4. Subsystems
  const audio = useAudio();
  const {
    raceState,
    countdownNum,
    winner,
    simulation,
    setupDucks,
    startCountdown,
    resetRace,
  } = useDuckRace({
    audio,
    duration,
  });

  // Update canvas duck entities when participants change
  useEffect(() => {
    setupDucks(participants, window.innerHeight);
  }, [participants, setupDucks]);

  // Handle Winner Elimination & History
  const handleEliminateWinner = useCallback(() => {
    if (!winner) return;
    const now = new Date();
    const entry = {
      id: 'win_' + Date.now(),
      name: winner.name,
      date: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + now.toLocaleDateString(),
      duration,
    };
    setHistory((prev) => [entry, ...prev]);
    setParticipants((prev) => prev.filter((p) => p !== winner.name));
    resetRace();
  }, [winner, duration, resetRace]);

  const handleKeepWinner = useCallback(() => {
    if (!winner) return;
    const now = new Date();
    const entry = {
      id: 'win_' + Date.now(),
      name: winner.name,
      date: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + now.toLocaleDateString(),
      duration,
    };
    setHistory((prev) => [entry, ...prev]);
    resetRace();
  }, [winner, duration, resetRace]);

  // Participant actions
  const handleUpdateParticipants = useCallback((text) => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    setParticipants(Array.from(new Set(lines)));
  }, []);

  const handleShuffleParticipants = useCallback(() => {
    setParticipants((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  }, []);

  const handleRestoreSample = useCallback(() => {
    setParticipants([...SAMPLE_PARTICIPANTS]);
  }, []);

  const handleClearParticipants = useCallback(() => {
    if (window.confirm('Clear all participant names?')) {
      setParticipants([]);
    }
  }, []);

  const handleClearHistory = useCallback(() => {
    if (window.confirm('Clear all speaker history records?')) {
      setHistory([]);
    }
  }, []);

  const handleExportHistory = useCallback(() => {
    if (history.length === 0) {
      alert('No speaker records to export yet!');
      return;
    }
    let csv = 'Timestamp,Speaker Name,Race Duration (s)\n';
    history.forEach((h) => {
      const escaped = `"${h.name.replace(/"/g, '""')}"`;
      csv += `"${h.date}",${escaped},${h.duration}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duck_race_speakers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [history]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setShowAudioBanner(false);
        if (winner) {
          handleEliminateWinner();
        } else if (raceState === 'IDLE') {
          setIsRosterOpen(false);
          setIsHistoryOpen(false);
          startCountdown(participants);
        }
      } else if (e.code === 'KeyM') {
        audio.toggleMute();
      } else if (e.code === 'KeyP') {
        setIsProjectorMode((prev) => !prev);
      } else if (e.code === 'Escape') {
        setIsRosterOpen(false);
        setIsHistoryOpen(false);
        if (winner) {
          resetRace();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [winner, raceState, participants, startCountdown, resetRace, handleEliminateWinner, audio]);

  return (
    <div className={`relative w-screen h-screen overflow-hidden ${isProjectorMode ? 'bg-black' : 'bg-slate-950'}`}>
      {/* Audio Unlock Notice Banner */}
      {showAudioBanner && (
        <div
          onClick={() => {
            audio.initAudio();
            setShowAudioBanner(false);
          }}
          className="absolute top-20 left-1/2 -translate-x-1/2 z-40 bg-sky-500/90 backdrop-blur-md text-white font-semibold text-xs py-1.5 px-4 rounded-full shadow-lg shadow-sky-500/30 cursor-pointer animate-pulse-fast flex items-center gap-2"
        >
          <span>🎵 Click anywhere or press Space to enable sound</span>
        </div>
      )}

      {/* Main 2D Canvas Stage */}
      <RaceCanvas simulation={simulation} isProjectorMode={isProjectorMode} />

      {/* MotoGP / F1 Style Live Tower & Onboard Leader Cam */}
      <BroadcastHUD
        simulation={simulation}
        raceState={raceState}
        isProjectorMode={isProjectorMode}
      />

      {/* Countdown Overlay */}
      {countdownNum !== null && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-sm pointer-events-none">
          <div className="text-8xl sm:text-9xl font-black bg-gradient-to-b from-amber-300 to-orange-500 bg-clip-text text-transparent filter drop-shadow-[0_10px_25px_rgba(249,115,22,0.6)] animate-in zoom-in-50 duration-300">
            {countdownNum}
          </div>
          <div className="text-lg sm:text-xl font-extrabold uppercase tracking-widest text-white mt-1">
            Get Ready!
          </div>
        </div>
      )}

      {/* HUD & Control Panels */}
      <ControlPanel
        raceState={raceState}
        duration={duration}
        setDuration={setDuration}
        onStart={() => {
          setShowAudioBanner(false);
          setIsRosterOpen(false);
          setIsHistoryOpen(false);
          startCountdown(participants);
        }}
        onReset={resetRace}
        audio={audio}
        isProjectorMode={isProjectorMode}
        toggleProjectorMode={() => setIsProjectorMode((prev) => !prev)}
        participants={participants}
        onUpdateParticipants={handleUpdateParticipants}
        onShuffleParticipants={handleShuffleParticipants}
        onRestoreSample={handleRestoreSample}
        onClearParticipants={handleClearParticipants}
        history={history}
        onClearHistory={handleClearHistory}
        onExportHistory={handleExportHistory}
        isRosterOpen={isRosterOpen}
        setIsRosterOpen={setIsRosterOpen}
        isHistoryOpen={isHistoryOpen}
        setIsHistoryOpen={setIsHistoryOpen}
      />

      {/* Winner Celebration Modal */}
      <WinnerModal
        winner={winner}
        duration={duration}
        onEliminateWinner={handleEliminateWinner}
        onKeepWinner={handleKeepWinner}
      />
    </div>
  );
}
