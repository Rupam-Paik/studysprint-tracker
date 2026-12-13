import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface CosmicIntroProps {
  visible: boolean;
  onComplete: () => void;
}

export function CosmicIntro({ visible, onComplete }: CosmicIntroProps) {
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cosmic-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050711]/95 backdrop-blur-md px-6"
          aria-label="Opening StudySprint cosmic workspace"
        >
          {/* Orbit rings */}
          <div className="relative flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.55, opacity: 0, rotate: -40 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="h-44 w-44 rounded-full border border-cyan-400/30 flex items-center justify-center"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                className="h-32 w-32 rounded-full border border-dashed border-amber-300/40 flex items-center justify-center relative"
              >
                <span className="absolute -top-1.5 h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.85)]" />
                <span className="absolute -bottom-1 h-2 w-2 rounded-full bg-amber-300" />
              </motion.div>
            </motion.div>

            {/* Center cosmic star emblem */}
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="absolute flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0F172A] border border-cyan-400/40"
            >
              <svg viewBox="0 0 40 40" className="h-9 w-9 text-cyan-300" fill="none">
                <path
                  d="M20 4L23.2 15.8L35 19L23.2 22.2L20 34L16.8 22.2L5 19L16.8 15.8L20 4Z"
                  fill="currentColor"
                />
                <circle cx="30" cy="9" r="2" fill="#FCD34D" />
              </svg>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 text-center"
          >
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-50">
              StudySprint
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Charting your weekly study orbit with Astra
            </p>
          </motion.div>

          <button
            type="button"
            onClick={onComplete}
            className="mt-8 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white border border-slate-700/80 hover:border-slate-500 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Enter Workspace
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
