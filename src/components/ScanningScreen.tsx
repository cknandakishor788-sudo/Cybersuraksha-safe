import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Loader2, Radar } from 'lucide-react';
import { InputMethod } from '../types/cyber';

interface ScanningScreenProps {
  categoryName: string;
  inputMethod: InputMethod;
}

const SCAN_STAGES = [
  'Receiving submitted content',
  'Extracting text from screenshot using OCR',
  'Identifying suspicious keywords and patterns',
  'Checking suspicious URLs using URL reputation service',
  'Checking domain intelligence where supported',
  'Analyzing message context using AI / NLP service',
  'Running rule-based cybersecurity checks',
  'Combining available results',
  'Generating the final security report',
];

export function ScanningScreen({ categoryName, inputMethod }: ScanningScreenProps) {
  const [activeStage, setActiveStage] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStage((prev) => (prev < SCAN_STAGES.length - 1 ? prev + 1 : prev));
    }, 520);
    return () => clearInterval(interval);
  }, []);

  const progress = Math.min(95, Math.round(((activeStage + 1) / SCAN_STAGES.length) * 95));

  return (
    <div className="relative z-10 mx-auto max-w-[920px] px-4 py-14 sm:px-6">
      <div className="cyber-glass rounded-2xl p-6 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-cyan-400/35 bg-[#07111F]">
            {!reduceMotion && (
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-t-cyan-300 border-r-transparent border-b-violet-400/50 border-l-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
              />
            )}
            <Radar className="h-10 w-10 text-cyan-300" />
          </div>

          <p className="mt-5 text-xs font-medium text-cyan-300">
            Multi-Engine Security Analysis in Progress
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Scanning Submitted {inputMethod === 'screenshot' ? 'Screenshot' : inputMethod === 'url' ? 'URL' : 'Message'}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Category: <span className="font-semibold text-white">{categoryName}</span>
          </p>
        </div>

        {/* Progress bar */}
        <div className="mt-8">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>Pipeline Progress</span>
            <span className="font-mono text-cyan-300 tabular-nums">{progress}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#07111F]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
              initial={{ width: '8%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>

        {/* 9 Scanning Stages */}
        <div className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SCAN_STAGES.map((stage, idx) => {
            const isCompleted = idx < activeStage;
            const isCurrent = idx === activeStage;
            const skippedOcr = idx === 1 && inputMethod !== 'screenshot';

            return (
              <div
                key={stage}
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                  isCurrent
                    ? 'border-cyan-400/50 bg-cyan-400/10 text-white'
                    : isCompleted
                    ? 'border-emerald-500/25 bg-emerald-500/5 text-slate-200'
                    : 'border-slate-800 bg-[#07111F]/60 text-slate-400'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : isCurrent ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-300" />
                ) : (
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    0{idx + 1}
                  </span>
                )}
                <span className="leading-snug">
                  {skippedOcr ? 'OCR extraction (not needed for text/URL)' : stage}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
