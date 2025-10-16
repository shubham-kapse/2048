"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext; AudioContext: typeof AudioContext };

export default function BackgroundMusic() {
  const [enabled, setEnabled] = useState<boolean>(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const loopIdRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (loopIdRef.current) {
        clearInterval(loopIdRef.current);
        loopIdRef.current = null;
      }
      try { masterRef.current?.disconnect(); } catch {}
      masterRef.current = null;
      if (ctxRef.current) {
        try { ctxRef.current.close(); } catch {}
        ctxRef.current = null;
      }
    };
  }, []);

  const start = async () => {
    if (!ctxRef.current) {
      const W = window as WindowWithWebkit;
      const Ctor = (W.AudioContext || W.webkitAudioContext) as typeof AudioContext;
      ctxRef.current = new Ctor();
    }
    const ctx = ctxRef.current;
    await ctx.resume();
    if (!masterRef.current) {
      masterRef.current = ctx.createGain();
      masterRef.current.gain.value = 0.06; // slightly louder but still gentle
      masterRef.current.connect(ctx.destination);
    }

    // Playful arpeggio over pentatonic scale
    const scale = [0, 2, 4, 7, 9]; // major pentatonic intervals (semitones)
    const baseFreq = 261.63; // C4
    let step = 0;

    const playNote = (freq: number, duration = 0.18, type: OscillatorType = "triangle", gainLevel = 0.25) => {
      if (!ctxRef.current || !masterRef.current) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = 0;
      o.connect(g).connect(masterRef.current);
      const now = ctx.currentTime;
      g.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      o.start(now);
      o.stop(now + duration + 0.02);
    };

    const loop = () => {
      // Melody note
      const degree = scale[(step + Math.floor(Math.random() * 2)) % scale.length];
      const octave = 0 + (Math.random() < 0.3 ? 1 : 0);
      const freq = baseFreq * Math.pow(2, octave) * Math.pow(2, degree / 12);
      playNote(freq, 0.2, "triangle", 0.22);

      // Occasional bell
      if (step % 4 === 0 && Math.random() < 0.6) {
        const bellFreq = baseFreq * Math.pow(2, 2) * Math.pow(2, degree / 12);
        playNote(bellFreq, 0.25, "sine", 0.12);
      }

      // Soft bass every 8 steps
      if (step % 8 === 0) {
        const bassFreq = baseFreq / 2;
        playNote(bassFreq, 0.3, "sine", 0.18);
      }

      step = (step + 1) % 32;
    };

    if (!loopIdRef.current) {
      loopIdRef.current = window.setInterval(loop, 350); // ~171 BPM eighth-notes
    }
  };

  const stop = () => {
    if (loopIdRef.current) {
      clearInterval(loopIdRef.current);
      loopIdRef.current = null;
    }
    try { masterRef.current?.disconnect(); } catch {}
    masterRef.current = null;
  };

  const toggle = async () => {
    if (!enabled) {
      await start();
      setEnabled(true);
    } else {
      stop();
      setEnabled(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      <motion.button
        whileTap={{ scale: 0.95 }}
        className={`rounded-full px-4 py-2 text-sm shadow ${enabled ? "bg-emerald-500 text-white" : "bg-slate-900/70 text-white"}`}
        onClick={toggle}
      >
        {enabled ? "Music: On" : "Music: Off"}
      </motion.button>
    </div>
  );
}


