import { useState, useCallback, useEffect } from 'react';
import { audioEngine } from '../services/audioEngine.js';

export function useAudio() {
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.7);

  const initAudio = useCallback(async () => {
    return await audioEngine.init();
  }, []);

  const toggleMute = useCallback(() => {
    const muted = audioEngine.toggleMute();
    setIsMuted(muted);
    return muted;
  }, []);

  const setVolume = useCallback((val) => {
    audioEngine.setVolume(val);
    setVolumeState(val);
  }, []);

  const playCountdownBeep = useCallback((count) => {
    audioEngine.playCountdownBeep(count);
  }, []);

  const playStartWhistle = useCallback(() => {
    audioEngine.playStartWhistle();
  }, []);

  const playQuack = useCallback((pitch = 1.0) => {
    audioEngine.playQuack(pitch);
  }, []);

  const startAmbience = useCallback(() => {
    audioEngine.startAmbience();
  }, []);

  const updateAmbience = useCallback((progress, speedMult = 1.0) => {
    audioEngine.updateAmbience(progress, speedMult);
  }, []);

  const stopAmbience = useCallback(() => {
    audioEngine.stopAmbience();
  }, []);

  const playVictoryFanfare = useCallback(() => {
    audioEngine.playVictoryFanfare();
  }, []);

  const startHeartbeat = useCallback(() => {
    audioEngine.startHeartbeat();
  }, []);

  const updateHeartbeat = useCallback((tension) => {
    audioEngine.updateHeartbeat(tension);
  }, []);

  const stopHeartbeat = useCallback(() => {
    audioEngine.stopHeartbeat();
  }, []);

  const playBoostSwoosh = useCallback(() => {
    audioEngine.playBoostSwoosh();
  }, []);

  const playWaterSplash = useCallback(() => {
    audioEngine.playWaterSplash();
  }, []);

  const playWhirlpoolSpin = useCallback(() => {
    audioEngine.playWhirlpoolSpin();
  }, []);

  const playMysteryBoxChime = useCallback(() => {
    audioEngine.playMysteryBoxChime();
  }, []);

  // Unlock audio on initial user interaction
  useEffect(() => {
    const handleGesture = () => {
      audioEngine.init();
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
    window.addEventListener('click', handleGesture);
    window.addEventListener('keydown', handleGesture);

    return () => {
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, []);

  return {
    isMuted,
    volume,
    initAudio,
    toggleMute,
    setVolume,
    playCountdownBeep,
    playStartWhistle,
    playQuack,
    startAmbience,
    updateAmbience,
    stopAmbience,
    playVictoryFanfare,
    startHeartbeat,
    updateHeartbeat,
    stopHeartbeat,
    playBoostSwoosh,
    playWaterSplash,
    playWhirlpoolSpin,
    playMysteryBoxChime,
  };
}
