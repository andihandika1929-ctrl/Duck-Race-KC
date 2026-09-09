import { useState, useRef, useCallback, useEffect } from 'react';
import { RaceSimulation } from '../services/physicsEngine.js';

export function useDuckRace({ audio, onWinner, duration = 20 }) {
  const [raceState, setRaceState] = useState('IDLE'); // 'IDLE' | 'COUNTDOWN' | 'RACING' | 'FINISHED'
  const [countdownNum, setCountdownNum] = useState(null);
  const [winner, setWinner] = useState(null);

  const simulationRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastTimeRef = useRef(performance.now());
  const canvasHeightRef = useRef(typeof window !== 'undefined' ? window.innerHeight : 600);

  // Initialize simulation
  if (!simulationRef.current) {
    simulationRef.current = new RaceSimulation({
      trackDistance: 5200,
      duration,
      onOvertake: (leadDuck) => {
        try {
          audio.playQuack(1.0 + (leadDuck.id % 5) * 0.05);
        } catch (_) {}
      },
      onRampBoost: () => {
        try {
          audio.playBoostSwoosh();
        } catch (_) {}
      },
      onWhaleSplash: () => {
        try {
          audio.playWaterSplash();
        } catch (_) {}
      },
      onWhirlpool: () => {
        try {
          audio.playWhirlpoolSpin();
        } catch (_) {}
      },
      onMysteryBox: (duck, box, outcome) => {
        try {
          audio.playMysteryBoxChime();
          if (outcome === 'rocket') {
            audio.playBoostSwoosh();
          } else {
            audio.playWaterSplash();
          }
        } catch (_) {}
      },
      onWinnerCrossed: (winningDuck) => {
        setWinner(winningDuck);
        setRaceState('FINISHED');
        try {
          audio.stopAmbience();
          audio.stopHeartbeat();
          audio.playVictoryFanfare();
        } catch (_) {}
        if (onWinner) onWinner(winningDuck);
      },
    });
  }

  // Sync target duration
  useEffect(() => {
    if (simulationRef.current) {
      simulationRef.current.targetDuration = duration;
    }
  }, [duration]);

  // Keep canvas height updated on resize & re-align lanes if idle
  useEffect(() => {
    const onResize = () => {
      canvasHeightRef.current = window.innerHeight;
      if (simulationRef.current && !simulationRef.current.isRunning) {
        const ducks = simulationRef.current.ducks;
        ducks.forEach((d, i) => {
          d.updateLane(i, ducks.length, window.innerHeight);
          d.y = d.targetY;
        });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const setupDucks = useCallback((names, height) => {
    if (height) canvasHeightRef.current = height;
    simulationRef.current.initRace(names, canvasHeightRef.current);
  }, []);

  // Safe countdown runner that cannot be cancelled by rAF re-renders
  const startCountdown = useCallback((participants) => {
    if (participants.length < 2) {
      alert('Please add at least 2 participants to start the race!');
      return false;
    }
    if (raceState !== 'IDLE') return false;

    // Clear any existing timer
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }

    // 1. Synchronously trigger audio resume inside user event callstack
    try {
      audio.initAudio();
    } catch (_) {}

    // 2. Set State to COUNTDOWN
    setRaceState('COUNTDOWN');
    setWinner(null);

    let count = 3;
    setCountdownNum(count);
    try {
      audio.playCountdownBeep(count);
    } catch (_) {}

    // 3. Reliable Interval from 3 -> 2 -> 1 -> GO! -> RACING
    countdownTimerRef.current = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdownNum(count);
        try {
          audio.playCountdownBeep(count);
        } catch (_) {}
      } else if (count === 0) {
        setCountdownNum('GO!');
        try {
          audio.playStartWhistle();
        } catch (_) {}
      } else {
        // Clear interval and start race
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdownNum(null);
        setRaceState('RACING');
        simulationRef.current.start();
        try {
          audio.startAmbience();
        } catch (_) {}
      }
    }, 900);

    return true;
  }, [raceState, audio]);

  const resetRace = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setRaceState('IDLE');
    setCountdownNum(null);
    setWinner(null);
    try {
      audio.stopAmbience();
      audio.stopHeartbeat();
    } catch (_) {}
    simulationRef.current.reset(canvasHeightRef.current);
  }, [audio]);

  // Clean up countdown timer ONLY on component unmount
  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    };
  }, []);

  // Main 60 FPS update loop
  useEffect(() => {
    const loop = (timestamp) => {
      const dt = Math.min(0.1, (timestamp - lastTimeRef.current) / 1000);
      lastTimeRef.current = timestamp;

      if (raceState === 'RACING') {
        simulationRef.current.update(dt, canvasHeightRef.current);
        try {
          const sim = simulationRef.current;
          const targetDur = Math.max(1, sim.targetDuration || 15);
          const progress = sim.elapsedTime / targetDur;
          audio.updateAmbience(progress, 1.2);

          // Climax Tension FX (Final 5 seconds OR 15% track remaining)
          const remainingTime = Math.max(0, targetDur - sim.elapsedTime);
          const leader = Array.isArray(sim.ducks) && sim.ducks.length > 0
            ? sim.ducks.reduce((prev, curr) => (curr.x > prev.x ? curr : prev), sim.ducks[0])
            : null;
          const swimDistance = Math.max(1, sim.trackDistance - sim.startDistance);
          const remainingDist = leader ? Math.max(0, sim.trackDistance - leader.x) : swimDistance;
          const remainingDistRatio = remainingDist / swimDistance;

          const isClimax = (remainingTime <= 5.0 || remainingDistRatio <= 0.15) && !sim.isFinished;
          if (isClimax) {
            // Tension from 0.0 (entry) to 1.0 (crossing line)
            const timeTension = Math.max(0, Math.min(1, 1.0 - (remainingTime / 5.0)));
            const distTension = Math.max(0, Math.min(1, 1.0 - (remainingDistRatio / 0.15)));
            const tension = Math.max(timeTension, distTension);
            audio.updateHeartbeat(tension);
          } else {
            audio.stopHeartbeat();
          }
        } catch (_) {}
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    lastTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      try {
        audio.stopHeartbeat();
      } catch (_) {}
      // Note: countdownTimerRef is deliberately NOT cleared here!
    };
  }, [raceState, audio]);

  return {
    raceState,
    countdownNum,
    winner,
    simulation: simulationRef.current,
    setupDucks,
    startCountdown,
    resetRace,
  };
}
