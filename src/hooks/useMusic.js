import { useCallback, useEffect, useRef, useState } from 'react';
import { MUSIC_URL } from '../config/media';
import { getAudioContext, setSfxMuted } from '../effects/sfx';

// Hợp âm hộp nhạc dịu dàng (dự phòng khi chưa bỏ file src/assets/music/song.mp3 vào)
const MELODY_NOTES = [
  523.25, 659.25, 783.99, 987.77, // Cmaj7
  440.0, 523.25, 659.25, 783.99,  // Am7
  349.23, 440.0, 523.25, 659.25,  // Fmaj7
  392.0, 493.88, 587.33, 783.99,  // G6
];

/**
 * Quản lý nhạc nền:
 * - Nếu có src/assets/music/song.mp3 -> phát file MP3 mượt mà.
 * - Nếu chưa có file MP3 -> tự tổng hợp giai điệu hộp nhạc ấm áp bằng Web Audio để không bị câm.
 * - Hỗ trợ mở khóa ngay trong pointerup/pointerdown trên iOS Safari và fade âm lượng về 0 khi xem video có tiếng.
 */
export function useMusic() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef(null);
  const duckedRef = useRef(false);
  const mutedRef = useRef(false);
  const startedRef = useRef(false);
  const baseVolume = 0.42;

  // Fallback synth refs
  const synthTimerRef = useRef(null);
  const synthGainRef = useRef(null);
  const noteIdxRef = useRef(0);

  // Tạo sẵn thẻ Audio nếu có file nhạc
  useEffect(() => {
    if (!MUSIC_URL) return;
    const audio = new Audio(MUSIC_URL);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = baseVolume;
    audio.playsInline = true;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, []);

  const startFallbackSynth = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!synthGainRef.current) {
      const master = ctx.createGain();
      master.gain.value = mutedRef.current || duckedRef.current ? 0 : 0.055;
      master.connect(ctx.destination);
      synthGainRef.current = master;
    }

    if (synthTimerRef.current) return;

    const playNote = () => {
      if (mutedRef.current || duckedRef.current || document.hidden) return;
      const c = getAudioContext();
      if (!c || c.state !== 'running' || !synthGainRef.current) return;

      const freq = MELODY_NOTES[noteIdxRef.current % MELODY_NOTES.length];
      noteIdxRef.current += 1;

      const now = c.currentTime;
      const osc = c.createOscillator();
      const sub = c.createOscillator();
      const env = c.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      sub.type = 'triangle';
      sub.frequency.setValueAtTime(freq * 0.5, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.65, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

      osc.connect(env);
      sub.connect(env);
      env.connect(synthGainRef.current);

      osc.start(now);
      sub.start(now);
      osc.stop(now + 2.15);
      sub.stop(now + 2.15);
    };

    playNote();
    synthTimerRef.current = setInterval(playNote, 1050);
  }, []);

  const stopFallbackSynth = useCallback(() => {
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopFallbackSynth();
  }, [stopFallbackSynth]);

  // Fade âm lượng mượt cho thẻ Audio hoặc Synth
  const fadeTo = useCallback((targetVol, durationMs = 450) => {
    const audio = audioRef.current;
    if (audio) {
      const startVol = audio.volume;
      const startTime = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    const ctx = getAudioContext();
    if (synthGainRef.current && ctx) {
      const synthTarget = targetVol > 0 ? 0.055 : 0.0001;
      try {
        synthGainRef.current.gain.cancelScheduledValues(ctx.currentTime);
        synthGainRef.current.gain.setTargetAtTime(
          synthTarget,
          ctx.currentTime,
          durationMs / 1500
        );
      } catch {
        synthGainRef.current.gain.value = synthTarget;
      }
    }
  }, []);

  // Gọi ngay trong sự kiện pointerdown / pointerup ở Intro để vượt autoplay iOS Safari
  const unlockAndPlay = useCallback(() => {
    startedRef.current = true;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (mutedRef.current) return;

    const audio = audioRef.current;
    if (audio) {
      audio.volume = duckedRef.current ? 0 : baseVolume;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          // Nếu file lỗi hoặc bị chặn thì rơi về hộp nhạc Web Audio
          startFallbackSynth();
          setIsPlaying(true);
        });
    } else {
      startFallbackSynth();
      setIsPlaying(true);
    }
  }, [startFallbackSynth]);

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    setSfxMuted(nextMuted);

    const audio = audioRef.current;
    if (nextMuted) {
      fadeTo(0, 220);
      if (audio) {
        setTimeout(() => {
          if (mutedRef.current) audio.pause();
        }, 240);
      }
      setIsPlaying(false);
    } else {
      if (!startedRef.current) startedRef.current = true;
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (audio) {
        audio.volume = 0;
        audio
          .play()
          .then(() => {
            if (!duckedRef.current) fadeTo(baseVolume, 360);
            setIsPlaying(true);
          })
          .catch(() => {
            startFallbackSynth();
            if (!duckedRef.current) fadeTo(baseVolume, 360);
            setIsPlaying(true);
          });
      } else {
        startFallbackSynth();
        if (!duckedRef.current) fadeTo(baseVolume, 360);
        setIsPlaying(true);
      }
    }
  }, [fadeTo, startFallbackSynth]);

  // Hạ nhạc nền về 0 khi video có tiếng đang phát trong MediaLightbox
  const setDucked = useCallback(
    (shouldDuck) => {
      duckedRef.current = shouldDuck;
      if (mutedRef.current || !startedRef.current) return;
      if (shouldDuck) {
        fadeTo(0, 380);
      } else {
        const audio = audioRef.current;
        if (audio && audio.paused) {
          audio.play().catch(() => {});
        }
        fadeTo(baseVolume, 550);
      }
    },
    [fadeTo]
  );

  return {
    isPlaying: isPlaying && !isMuted,
    isMuted,
    hasCustomSong: Boolean(MUSIC_URL),
    unlockAndPlay,
    toggleMute,
    setDucked,
  };
}
