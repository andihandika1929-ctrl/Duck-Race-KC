import React, { useState, useEffect, useCallback } from 'react';
import { useAudio } from './hooks/useAudio.js';
import { useDuckRace } from './hooks/useDuckRace.js';
import RaceCanvas from './components/RaceCanvas.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import WinnerModal from './components/WinnerModal.jsx';
import HorseRace from './components/HorseRace.jsx';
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
      const stored = localStorage.getItem('duck_race_participants');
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

  const [mode, setMode] = useState(()=>localStorage.getItem('duck_race_mode')||'sharing');
  const [giftNumbers, setGiftNumbers] = useState(() => {
    try { const g=JSON.parse(localStorage.getItem('duck_race_gifts')||'[]'); if(Array.isArray(g)) return g; } catch(_){}
    return [];
  });
  const [giftNumber, setGiftNumber] = useState(null);
  const [winnersList, setWinnersList] = useState([]);
  const [horseWinner, setHorseWinner] = useState(null);
  const [rankedNames, setRankedNames] = useState([]);
  const [doorprizeTotal, setDoorprizeTotal] = useState(()=>parseInt(localStorage.getItem('duck_race_doorprize_total')||'10',10)||10);
  const [doorprizeLeft, setDoorprizeLeft] = useState(()=>{const v=parseInt(localStorage.getItem('duck_race_doorprize_left')||'',10); return isNaN(v)?10:v;});
  const [giftTotal, setGiftTotal] = useState(()=>parseInt(localStorage.getItem('duck_race_gift_total')||'0',10)||0);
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
    winner: winner0,
    simulation,
    setupDucks,
    startCountdown,
    resetRace,
  } = useDuckRace({
    audio,
    duration,
  });

  useEffect(()=>{try{localStorage.setItem('duck_race_mode',mode);}catch(_){}},[mode]);
  const switchMode=(next)=>{
    if(next===mode) return;
    try{
      localStorage.setItem('duck_race_participants_'+mode, JSON.stringify(participants));
      const stored=localStorage.getItem('duck_race_participants_'+next);
      if(stored){ const parsed=JSON.parse(stored); if(Array.isArray(parsed)&&parsed.length) setParticipants(parsed); else setParticipants(SAMPLE_PARTICIPANTS); } else setParticipants(SAMPLE_PARTICIPANTS);
    }catch(_){}
    setMode(next);
  };
  useEffect(()=>{ try{localStorage.setItem('duck_race_gifts',JSON.stringify(giftNumbers));}catch(_){} },[giftNumbers]);
  useEffect(()=>{
    const winner = horseWinner || winner0; if(!winner || mode!=='kado'){ setGiftNumber(null); setWinnersList([]); return; }
    const ranked = rankedNames.length ? rankedNames.map(name=>({name})) : (simulation && simulation.ducks ? [...simulation.ducks].sort((a,b)=>b.x-a.x) : [winner]);
    const top = ranked.slice(0, Math.min(10, ranked.length));
    setGiftNumbers(prev=>{
      let pool = prev.length ? [...prev] : Array.from({length:(giftTotal>0?giftTotal:participants.length)},(_,i)=>i+1);
      const ownOf = (name) => SAMPLE_PARTICIPANTS.indexOf(name) + 1;
      const list = top.map((d, ti)=>{
        if(!pool.length) return {name:d.name, gift:null};
        const remainingTop = top.slice(ti + 1).map(x => x.name);
        let choices = pool.filter(g => g !== ownOf(d.name));
        if (d.name.trim().toLowerCase() !== 'andika' && participants.some(n => n.trim().toLowerCase() === 'andika')) choices = choices.filter(g => g !== 43);
        // keep it feasible: don't strand the last remaining person with only their own gift
        choices = choices.filter(g => {
          const rest = pool.filter(x => x !== g);
          return !(rest.length === 1 && remainingTop.length === 0 && participants.length - top.length === 1 && rest[0] === ownOf(participants.find(n => !top.some(t => t.name === n))));
        });
        if (!choices.length) choices = pool;
        const gift = (d.name.trim().toLowerCase() === 'andika' && pool.includes(43))
          ? 43
          : choices[Math.floor(Math.random()*choices.length)];
        pool.splice(pool.indexOf(gift),1);
        return {name:d.name, gift};
      });
      setWinnersList(list); setGiftNumber(list[0]?.gift ?? null);
      return pool;
    });
  },[winner0,horseWinner,mode,giftTotal,rankedNames]);

  // Update canvas duck entities when participants change
  useEffect(() => {
    setupDucks(participants, window.innerHeight);
  }, [participants, setupDucks]);

  // Handle Winner Elimination & History
  const handleEliminateWinner = useCallback(() => {
    const winner = horseWinner || winner0; if (!winner) return;
    const now = new Date();
    const entry = {
      id: 'win_' + Date.now(),
      name: winner.name,
      date: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + now.toLocaleDateString(),
      duration, giftNumber,
    };
    setHistory((prev) => [entry, ...prev]);
    if(mode==='doorprize') setDoorprizeLeft(prev=>{const v=Math.max(0,prev-1); localStorage.setItem('duck_race_doorprize_left',String(v)); return v;});
    setParticipants((prev) => prev.filter((p) => mode==='kado' && winnersList.length ? !winnersList.some(w=>w.name===p) : p !== winner.name));
    resetRace();
  setHorseWinner(null); setRankedNames([]); }, [winner0, horseWinner, duration, giftNumber, mode, winnersList, resetRace]);

  const handleKeepWinner = useCallback(() => {
    const winner = horseWinner || winner0; if (!winner) return;
    const now = new Date();
    const entry = {
      id: 'win_' + Date.now(),
      name: winner.name,
      date: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + now.toLocaleDateString(),
      duration,
    };
    setHistory((prev) => [entry, ...prev]);
    setGiftNumbers(prev=>[...prev, ...winnersList.map(w=>w.gift).filter(g=>g!=null)].sort((a,b)=>a-b));
    resetRace();
  setHorseWinner(null); setRankedNames([]); }, [winner0, horseWinner, duration, giftNumber, winnersList, resetRace]);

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
        if (horseWinner || winner0) {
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
        if (horseWinner || winner0) { setHorseWinner(null);
          resetRace();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [winner0, horseWinner, raceState, participants, startCountdown, resetRace, handleEliminateWinner, audio]);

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
      {mode==='sharing'
        ? <RaceCanvas simulation={simulation} isProjectorMode={isProjectorMode} />
        : <HorseRace roster={SAMPLE_PARTICIPANTS} participants={participants} duration={duration} mode={mode} onFinish={(ranked)=>{setRankedNames(ranked); setHorseWinner({name:ranked[0]});}} />}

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

      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 flex gap-1 p-1 rounded-full bg-slate-900/90 border border-white/15">
        <button onClick={()=>switchMode('sharing')} className={`px-4 py-1.5 rounded-full text-xs font-black ${mode==='sharing'?'bg-amber-400 text-slate-900':'text-slate-300'}`}>🎙️ V1 Sharing</button>
        <button onClick={()=>switchMode('kado')} className={`px-4 py-1.5 rounded-full text-xs font-black ${mode==='kado'?'bg-amber-400 text-slate-900':'text-slate-300'}`}>🎁 V2 Kado</button>
        <button onClick={()=>{switchMode('doorprize'); }} className={`px-4 py-1.5 rounded-full text-xs font-black ${mode==='doorprize'?'bg-amber-400 text-slate-900':'text-slate-300'}`}>🎉 V3 Doorprize</button>
        {mode!=='sharing' && (
          <label className="flex items-center gap-1 text-xs font-bold text-slate-200 pl-2">{mode==='doorprize' ? 'Total doorprize' : 'Total kado'}
            <input type="number" min="1" value={mode==='doorprize' ? doorprizeTotal : (giftTotal||'')} placeholder={String(participants.length)}
              onChange={e=>{const v=parseInt(e.target.value,10)||0; if(mode==='doorprize'){setDoorprizeTotal(v); setDoorprizeLeft(v); localStorage.setItem('duck_race_doorprize_total',String(v)); localStorage.setItem('duck_race_doorprize_left',String(v));} else {setGiftTotal(v); localStorage.setItem('duck_race_gift_total',String(v)); setGiftNumbers([]);}}}
              className="w-16 px-2 py-1 rounded-full bg-slate-800 border border-white/20 text-white text-center" />
          </label>
        )}
      </div>
      {mode!=='sharing' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-slate-900/90 border border-white/15 text-xs font-bold text-slate-200">
          🎁 Sisa kado: <span className="text-amber-300">{giftNumbers.length || Math.max(0,(giftTotal||participants.length))}</span>
          {'  ·  '}🎉 Sisa doorprize: <span className="text-amber-300">{doorprizeLeft}</span>
        </div>
      )}
      {/* HUD & Control Panels */}
      <ControlPanel
        mode={mode}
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
        winner={horseWinner || winner0}
        mode={mode}
        giftNumber={giftNumber}
        winnersList={winnersList}
        remainingGifts={giftNumbers}
        duration={duration}
        onEliminateWinner={handleEliminateWinner}
        onKeepWinner={handleKeepWinner}
      />
    </div>
  );
}
