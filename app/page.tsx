"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import BackgroundMusic from "./components/BackgroundMusic";
import Game2048 from "./components/Game2048";

export default function Home() {
  const [started, setStarted] = useState<boolean>(false);
  return (
    <div className="font-sans min-h-screen p-8 sm:p-12 flex items-center justify-center bg-gradient-to-br from-sky-500 to-fuchsia-600 relative overflow-hidden">
      <BackgroundMusic />
      {!started ? (
        <div className="flex flex-col items-center gap-6 text-center max-w-xl">
          <div className="text-5xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-white to-sky-100 bg-clip-text text-transparent">Welcome to 2048</div>
          <div className="text-sm sm:text-base text-white/90 leading-relaxed">Combine matching tiles to climb the numbers. Use Arrow keys / WASD or swipe/drag. Reach 2048 to win!</div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            whileHover={{ y: -2, boxShadow: "0 10px 20px rgba(0,0,0,0.25)" }}
            className="mt-2 inline-flex items-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-sky-900 bg-white shadow-lg"
            onClick={() => setStarted(true)}
          >
            Start Game
            <span className="inline-block">→</span>
          </motion.button>
        </div>
      ) : (
        <Game2048 initialSize={4} onExit={() => setStarted(false)} />
      )}
    </div>
  );
}
