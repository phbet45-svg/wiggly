import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface IntroAnimationProps {
  onComplete: () => void;
}

export default function IntroAnimation({ onComplete }: IntroAnimationProps) {
  const [countdown, setCountdown] = useState(6);
  const [dots, setDots] = useState<{ id: number; x: number; y: number; size: number; delay: number; duration: number }[]>([]);

  useEffect(() => {
    // Generate fine glowing particle specifications
    const generatedDots = Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 3 + 1,
      delay: Math.random() * 3,
      duration: Math.random() * 4 + 3,
    }));
    setDots(generatedDots);

    // Strict 6 seconds timer
    const timer = setTimeout(() => {
      onComplete();
    }, 6000);

    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-sleek-dark flex flex-col items-center justify-center overflow-hidden z-50">
      {/* Luxurious floating silk-like gradient background highlights */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(184,134,29,0.12)_0%,transparent_60%)] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-sleek-gold/5 blur-[120px] pointer-events-none animate-pulse duration-[8000ms]" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-sleek-gold/5 blur-[150px] pointer-events-none animate-pulse duration-[12000ms]" />

      {/* Real-time floating glowing micro-particles */}
      <div className="absolute inset-0 pointer-events-none">
        {dots.map((dot) => (
          <motion.div
            key={dot.id}
            className="absolute rounded-full bg-sleek-cream/30"
            style={{
              left: `${dot.x}%`,
              top: `${dot.y}%`,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              filter: 'drop-shadow(0 0 4px rgba(184,134,11,0.6))',
            }}
            initial={{ opacity: 0, y: 15 }}
            animate={{
              opacity: [0, 0.7, 0],
              y: [-15, -120],
              x: [0, (Math.random() - 0.5) * 40],
            }}
            transition={{
              duration: dot.duration,
              delay: dot.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Floating waves simulation */}
      <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        <motion.path
          d="M0 80 Q 25 110, 50 80 T 100 80"
          fill="none"
          stroke="url(#luxGradient)"
          strokeWidth="0.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 4, ease: 'easeOut' }}
        />
        <defs>
          <linearGradient id="luxGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B8860B" stopOpacity="0" />
            <stop offset="50%" stopColor="#CAA745" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#B8860B" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Core Animated Brand Center */}
      <div className="relative flex flex-col items-center justify-center z-10 px-4">
        {/* Glowing surrounding aura */}
        <motion.div
          className="absolute -inset-10 bg-sleek-gold/10 rounded-full blur-[40px]"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 0.8, 0.4], scale: [0.6, 1.2, 1] }}
          transition={{ duration: 3.5, ease: 'easeOut' }}
        />

        {/* Brand Logo Container */}
        <motion.div
          className="relative w-44 h-44 md:w-52 md:h-52 rounded-full p-1 bg-gradient-to-b from-[#CAA745] via-sleek-dark to-sleek-gold shadow-[0_0_50px_rgba(184,134,11,0.20)] overflow-hidden"
          initial={{ scale: 0.75, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="w-full h-full rounded-full bg-sleek-dark overflow-hidden relative">
            <img
              src="https://i.postimg.cc/vH2wKCnX/470207082-1133105288816398-3468453356858736987-n.jpg"
              alt="Wiggly Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.05]"
            />
            {/* Elegant metallic sheen swiping across */}
            <motion.div 
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-150%]"
              animate={{ translateX: ['150%', '-150%'] }}
              transition={{ repeat: Infinity, duration: 3, delay: 1.5, ease: 'easeInOut' }}
            />
          </div>
        </motion.div>

        {/* Title text fade & elegant stretch */}
        <motion.h1
          className="mt-8 font-serif text-4xl md:text-5xl text-sleek-cream tracking-[0.25em] uppercase text-center text-transparent bg-clip-text bg-gradient-to-r from-[#CAA745] via-white to-[#CAA745]"
          initial={{ opacity: 0, letterSpacing: '0.15em', y: 15 }}
          animate={{ opacity: 1, letterSpacing: '0.25em', y: 0 }}
          transition={{ duration: 2.5, delay: 0.6, ease: 'easeOut' }}
        >
          Wiggly
        </motion.h1>

        {/* Subtitle text letter staggered rise */}
        <motion.p
          className="mt-3 font-sans text-xs md:text-sm text-neutral-400 tracking-[0.4em] uppercase text-center font-light"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 2, delay: 1.4, ease: 'easeOut' }}
        >
          Moda Feminina com Alma
        </motion.p>
      </div>

      {/* Elegant Progress/Countdown and Skip button strictly at the bottom */}
      <div className="absolute bottom-12 flex flex-col items-center gap-4 text-center z-10 w-full px-6">
        {/* Subtle timer line bar */}
        <div className="w-48 h-[1px] bg-neutral-850 overflow-hidden">
          <motion.div
            className="h-full bg-sleek-gold"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 6, ease: 'linear' }}
          />
        </div>
        <motion.button
          onClick={onComplete}
          className="px-6 py-2 border border-white/15 bg-white/5 text-[10px] text-neutral-400 tracking-widest uppercase hover:text-sleek-gold hover:border-sleek-gold transition-all duration-300 cursor-pointer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ delay: 2 }}
        >
          Pular Introdução ({countdown}s)
        </motion.button>
      </div>
    </div>
  );
}
