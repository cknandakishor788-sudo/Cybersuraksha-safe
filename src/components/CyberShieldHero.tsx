import { motion, useReducedMotion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

export function CyberShieldHero() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative mx-auto flex h-[340px] w-[340px] sm:h-[400px] sm:w-[400px] items-center justify-center select-none">
      {/* Outer ambient aura */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-full bg-radial from-cyan-500/18 via-violet-500/8 to-transparent blur-2xl"
      />

      {/* Outer rotating ring */}
      <motion.svg
        viewBox="0 0 360 360"
        className="absolute inset-0 h-full w-full"
        animate={reduceMotion ? undefined : { rotate: 360 }}
        transition={reduceMotion ? undefined : { duration: 36, repeat: Infinity, ease: 'linear' }}
        aria-hidden="true"
      >
        <circle
          cx="180"
          cy="180"
          r="162"
          fill="none"
          stroke="rgba(0, 229, 255, 0.25)"
          strokeWidth="1.25"
          strokeDasharray="10 14"
        />
        <circle cx="180" cy="18" r="4" fill="#00E5FF" />
        <circle cx="180" cy="342" r="4" fill="#8B5CF6" />
      </motion.svg>

      {/* Counter-rotating purple geometric ring */}
      <motion.svg
        viewBox="0 0 360 360"
        className="absolute inset-6 h-[calc(100%-3rem)] w-[calc(100%-3rem)]"
        animate={reduceMotion ? undefined : { rotate: -360 }}
        transition={reduceMotion ? undefined : { duration: 24, repeat: Infinity, ease: 'linear' }}
        aria-hidden="true"
      >
        <circle
          cx="180"
          cy="180"
          r="150"
          fill="none"
          stroke="rgba(139, 92, 246, 0.32)"
          strokeWidth="1.5"
          strokeDasharray="24 18 6 18"
        />
        <circle cx="330" cy="180" r="3.5" fill="#00E5FF" />
        <circle cx="30" cy="180" r="3.5" fill="#8B5CF6" />
      </motion.svg>

      {/* Threat scanning radar sweep */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-12 rounded-full border border-cyan-400/20 overflow-hidden"
        animate={reduceMotion ? undefined : { rotate: 360 }}
        transition={reduceMotion ? undefined : { duration: 5.5, repeat: Infinity, ease: 'linear' }}
      >
        <div
          className="h-full w-full"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(0, 229, 255, 0.24) 0deg, rgba(0, 229, 255, 0.04) 55deg, transparent 85deg, transparent 360deg)',
          }}
        />
      </motion.div>

      {/* Concentric radar grid rings */}
      <div
        aria-hidden="true"
        className="absolute inset-20 rounded-full border border-cyan-400/15"
      />

      {/* Central Digital Shield */}
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 flex h-36 w-36 items-center justify-center rounded-2xl border border-cyan-400/40 bg-[#0D1B2A]/90 shadow-[0_0_45px_rgba(0,229,255,0.2)]"
      >
        <ShieldCheck className="h-16 w-16 text-cyan-300" strokeWidth={1.6} />
      </motion.div>

      {/* Orbiting Network Detection Labels (clean, unobtrusive perimeter nodes) */}
      <div className="absolute -top-1 right-6 rounded-lg border border-cyan-400/25 bg-[#0D1B2A]/95 px-3 py-1.5 text-xs font-medium text-cyan-200 shadow-lg">
        OCR Vision Ready
      </div>
      <div className="absolute bottom-2 left-2 rounded-lg border border-violet-400/25 bg-[#0D1B2A]/95 px-3 py-1.5 text-xs font-medium text-violet-200 shadow-lg">
        Multi-Engine Threat Scan
      </div>
    </div>
  );
}
