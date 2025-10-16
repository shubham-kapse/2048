"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  GameState,
  MoveDirection,
  startGame,
  step,
  Board,
  createEmptyBoard,
} from "../lib/game2048";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type Props = {
  initialSize?: number;
  onExit?: () => void;
};

function classNames(...names: Array<string | false | undefined>): string {
  return names.filter(Boolean).join(" ");
}

function tileColor(value: number): string {
  if (value === 0) return "bg-slate-800/30 text-transparent";
  const map: Record<number, string> = {
    2: "bg-[#e0f2fe] text-[#0c4a6e]",       // sky-100 / text-sky-900
    4: "bg-[#bae6fd] text-[#0c4a6e]",       // sky-200
    8: "bg-[#7dd3fc] text-white",           // sky-300
    16: "bg-[#38bdf8] text-white",          // sky-400
    32: "bg-[#0ea5e9] text-white",          // sky-500
    64: "bg-[#0284c7] text-white",          // sky-600
    128: "bg-[#6366f1] text-white",         // indigo-500
    256: "bg-[#4f46e5] text-white",         // indigo-600
    512: "bg-[#7c3aed] text-white",         // violet-600
    1024: "bg-[#a855f7] text-white",        // purple-500
    2048: "bg-[#d946ef] text-white",        // fuchsia-500
  };
  return map[value] || "bg-[#312e81] text-white"; // indigo-900 fallback
}

export default function Game2048({ initialSize = 4, onExit }: Props) {
  const [size, setSize] = useState<number>(initialSize);
  const [state, setState] = useState<GameState>(() => ({
    board: createEmptyBoard(initialSize),
    score: 0,
    won: false,
    over: false,
    lastSpawn: null,
    lastMerged: [],
    lastMergedMappings: [],
  }));
  const [showHelp, setShowHelp] = useState<boolean>(true);
  const spawnOsc = useRef<AudioContext | null>(null);
  const mergeOsc = useRef<AudioContext | null>(null);
  const [mergePulseKey, setMergePulseKey] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const prefersReducedMotion = useReducedMotion();

  // gridTemplate reserved for future dynamic sizing; removed to satisfy linter

  const doMove = useCallback((dir: MoveDirection) => setState(prev => step(prev, dir)), []);

  const safeMove = useCallback((dir: MoveDirection) => {
    if (isAnimating) return;
    setIsAnimating(true);
    doMove(dir);
    const timeout = prefersReducedMotion ? 80 : 180;
    window.setTimeout(() => setIsAnimating(false), timeout);
  }, [doMove, isAnimating, prefersReducedMotion]);

  const handleKey = useCallback((e: KeyboardEvent) => {
    const mapping: Record<string, MoveDirection> = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      a: "left",
      d: "right",
      w: "up",
      s: "down",
    };
    const dir = mapping[e.key];
    if (!dir) return;
    e.preventDefault();
    safeMove(dir);
  }, [safeMove]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const restart = useCallback(() => {
    setState(startGame(size));
  }, [size]);

  const setBoardSize = useCallback((n: number) => {
    setSize(n);
    // Defer to effect to avoid SSR randomness
  }, []);

  // Start game on mount and when size changes (client-only)
  useEffect(() => {
    setState(startGame(size));
  }, [size]);

  // Play simple sounds on spawn/merge using WebAudio
  useEffect(() => {
    if (state.lastSpawn) {
      try {
        if (!spawnOsc.current) {
          const W = window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
          const Ctor = (W.AudioContext || W.webkitAudioContext!) as typeof AudioContext;
          spawnOsc.current = new Ctor();
        }
        const ctx = spawnOsc.current;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = 520;
        g.gain.value = 0.05;
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.07);
      } catch {}
    }
    if (state.lastMerged && state.lastMerged.length > 0) {
      setMergePulseKey(k => k + 1);
      try {
        if (!mergeOsc.current) {
          const W = window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
          const Ctor = (W.AudioContext || W.webkitAudioContext!) as typeof AudioContext;
          mergeOsc.current = new Ctor();
        }
        const ctx = mergeOsc.current;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.value = 300;
        g.gain.value = 0.06;
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.09);
      } catch {}
    }
  }, [state.lastSpawn, state.lastMerged]);

  return (
    <div className="flex flex-col gap-4 items-center">
      <div className="flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.95 }} whileHover={{ y: -1 }} className="rounded bg-slate-900/60 text-white px-3 py-1 text-sm shadow hover:shadow-md" onClick={() => window.location.reload()}>Home</motion.button>
        <div className="text-3xl font-bold tracking-tight bg-gradient-to-r from-sky-400 to-fuchsia-500 bg-clip-text text-transparent">2048</div>
        <div className="rounded bg-indigo-600 text-white px-3 py-1 text-sm">Score: {state.score}</div>
        {state.over && (
          <div className="rounded bg-rose-600 text-white px-3 py-1 text-sm">No more moves</div>
        )}
        <div className="rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 px-3 py-1 text-sm">Size:
          <select className="bg-transparent ml-2 outline-none" value={size}
            onChange={(e) => setBoardSize(parseInt(e.target.value, 10))}>
            {[3,4,5,6,8].map(v => <option key={v} value={v}>{v} x {v}</option>)}
          </select>
        </div>
        <motion.button whileTap={{ scale: 0.95 }} whileHover={{ y: -1 }} className="rounded bg-fuchsia-600 text-white px-3 py-1 text-sm shadow hover:shadow-md" onClick={restart}>Restart</motion.button>
        <motion.button whileTap={{ scale: 0.95 }} whileHover={{ y: -1 }} className="rounded bg-slate-900/60 text-white px-3 py-1 text-sm shadow hover:shadow-md" onClick={() => setShowHelp(true)}>Help</motion.button>
      </div>

      {(state.won || state.over) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 max-w-sm w-full text-center space-y-4">
            <div className={classNames(
              "text-lg font-semibold",
              state.won ? "text-emerald-600" : "text-rose-600"
            )}>
              {state.won ? "You reached 2048!" : "No more moves. Game Over."}
            </div>
            <div className="flex gap-3 justify-center">
              <motion.button whileTap={{ scale: 0.95 }} className="rounded bg-fuchsia-600 text-white px-4 py-2 shadow hover:shadow-md" onClick={restart}>Restart</motion.button>
              <motion.button whileTap={{ scale: 0.95 }} className="rounded bg-slate-900/70 text-white px-4 py-2 shadow hover:shadow-md" onClick={() => setShowHelp(true)}>How to Play</motion.button>
              {onExit && (
                <motion.button whileTap={{ scale: 0.95 }} className="rounded bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-4 py-2 shadow hover:shadow-md" onClick={onExit}>Exit</motion.button>
              )}
            </div>
          </div>
        </div>
      )}

      <BoardWithGestures board={state.board} onMove={state.over ? () => {} : safeMove} mergePulseKey={mergePulseKey} mappings={state.lastMergedMappings || []} />

      <div className="grid grid-cols-4 gap-2 w-full max-w-sm">
        <div className="col-span-4 flex justify-center">
          <ArrowButton label="Up" onClick={() => safeMove("up")} disabled={state.over || isAnimating} />
        </div>
        <div className="flex justify-end"><ArrowButton label="Left" onClick={() => safeMove("left")} disabled={state.over || isAnimating} /></div>
        <div className="flex justify-center"><ArrowButton label="Down" onClick={() => safeMove("down")} disabled={state.over || isAnimating} /></div>
        <div className="flex justify-start"><ArrowButton label="Right" onClick={() => safeMove("right")} disabled={state.over || isAnimating} /></div>
      </div>

      {showHelp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="text-xl font-semibold">How to Play</div>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              <li>Swipe or drag on the board to move tiles.</li>
              <li>Use Arrow keys or WASD as an alternative.</li>
              <li>Merge same-number tiles to increase your score.</li>
              <li>Reach 2048 to win. No moves left ends the game.</li>
            </ul>
            <div className="flex gap-3 justify-end">
              <button className="rounded bg-[#8f7a66] text-white px-4 py-2 hover:opacity-90" onClick={() => setShowHelp(false)}>Got it</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ArrowButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={disabled ? undefined : { y: -1 }}
      className={classNames("rounded px-4 py-2", disabled ? "bg-fuchsia-600/30 text-white/60 cursor-not-allowed" : "bg-fuchsia-600 text-white shadow hover:shadow-md")}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
      {label}
    </motion.button>
  );
}

function BoardView({ board, mappings, mergePulseKey }: { board: Board; mappings: Array<{ target: { r: number; c: number }; sources: Array<{ r: number; c: number }>; sourceValue: number; targetValue: number }>; mergePulseKey: number }) {
  const size = board.length;
  return (
    <div className="relative z-0 p-4 rounded-2xl bg-gradient-to-br from-sky-500 to-fuchsia-600 shadow-xl" style={{ width: Math.min(92 * size, 600) }}>
      {/* Merge clone animation layer: simplified tween for better performance */}
      <div className="absolute inset-0 z-10 pointer-events-none" style={{ padding: "16px" }}>
        {mappings.map((m, idx) => (
          m.sources.map((s, i) => {
            const startLeft = `calc(${(s.c / size) * 100}% + ${12 * s.c}px)`;
            const startTop = `calc(${(s.r / size) * 100}% + ${12 * s.r}px)`;
            const endLeft = `calc(${(m.target.c / size) * 100}% + ${12 * m.target.c}px)`;
            const endTop = `calc(${(m.target.r / size) * 100}% + ${12 * m.target.r}px)`;
            return (
              <motion.div
                key={`ghost-${idx}-${i}`}
                initial={{ left: startLeft, top: startTop, scale: 1, opacity: 0.9, position: "absolute", width: "calc((100% - ${(size - 1) * 12}px) / ${size})", height: "auto", aspectRatio: "1 / 1" }}
                animate={{ left: endLeft, top: endTop, opacity: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className={classNames("rounded-lg flex items-center justify-center text-2xl font-extrabold", tileColor(m.sourceValue))}
              >
                {m.sourceValue}
              </motion.div>
            );
          })
        ))}
      </div>
      <div className="gap-3" style={{ display: "grid", gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {board.map((row, rIdx) =>
          row.map((value, cIdx) => {
            const isMergeTarget = mappings.some(m => m.target.r === rIdx && m.target.c === cIdx);
            return (
              <AnimatePresence key={`${rIdx}-${cIdx}`}>
                <motion.div
                  layout
                  initial={{ scale: value ? 0.6 : 1, opacity: value ? 0 : 1 }}
                  animate={{ scale: isMergeTarget ? 1.1 : 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12, ease: "easeOut" }}
                  className={classNames(
                    "rounded-lg flex items-center justify-center aspect-square text-2xl font-extrabold",
                    tileColor(value),
                    isMergeTarget && mergePulseKey ? "ring-4 ring-emerald-400" : ""
                  )}
                >
                  <motion.span
                    key={value + ":" + mergePulseKey}
                    initial={{ scale: isMergeTarget ? 1.25 : 1.15 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.12, ease: "easeOut" }}
                  >
                    {value || ""}
                  </motion.span>
                </motion.div>
              </AnimatePresence>
            );
          })
        )}
      </div>
    </div>
  );
}

function BoardWithGestures({ board, onMove, mappings, mergePulseKey }: { board: Board; onMove: (dir: MoveDirection) => void; mappings: Array<{ target: { r: number; c: number }; sources: Array<{ r: number; c: number }>; sourceValue: number; targetValue: number }>; mergePulseKey: number }) {
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = 24; // pixels
    if (absX < threshold && absY < threshold) {
      setDragStart(null);
      return;
    }
    if (absX > absY) {
      onMove(dx > 0 ? "right" : "left");
    } else {
      onMove(dy > 0 ? "down" : "up");
    }
    setDragStart(null);
  };

  return (
    <div onPointerDown={onPointerDown} onPointerUp={onPointerUp} className="touch-none select-none">
      <BoardView board={board} mappings={mappings} mergePulseKey={mergePulseKey} />
    </div>
  );
}



