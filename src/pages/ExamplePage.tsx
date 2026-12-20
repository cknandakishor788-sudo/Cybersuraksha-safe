import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSearch,
  Info,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CyberCategory, CyberExample, InputMethod } from '../types/cyber';

interface ExamplePageProps {
  category: CyberCategory | null;
  categories: CyberCategory[];
  example: CyberExample | null;
  loading: boolean;
  onSelectCategory: (cat: CyberCategory) => void;
  onBackToCategories: () => void;
  onProceedToAnalyze: (preferredMethod: InputMethod) => void;
}

export function ExamplePage({
  category,
  categories,
  example,
  loading,
  onSelectCategory,
  onBackToCategories,
  onProceedToAnalyze,
}: ExamplePageProps) {
  return (
    <div className="relative z-10 mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCategories}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-cyan-300 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Categories
        </button>

        <div className="flex items-center gap-2">
          <label htmlFor="example-category-select" className="text-xs text-slate-400">
            Switch Category:
          </label>
          <select
            id="example-category-select"
            value={category?.id || ''}
            onChange={(e) => {
              const found = categories.find((c) => c.id === e.target.value);
              if (found) onSelectCategory(found);
            }}
            className="rounded-lg border border-slate-700 bg-[#0D1B2A] px-3 py-1.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="cyber-glass mt-6 h-80 animate-pulse rounded-2xl p-8" />
      ) : !example ? (
        <div className="cyber-glass mt-6 rounded-2xl p-8 text-center">
          <p className="text-slate-300">No simulation example found for this category.</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-6 space-y-6"
        >
          {/* Explicit Simulation Disclosure */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-amber-200">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-semibold">Fictional Educational Simulation</p>
              <p className="text-xs text-amber-100/85 mt-0.5">
                {example.simulationNotice} Do not visit any simulated URLs shown below.
              </p>
            </div>
          </div>

          {/* Header + Sample Message */}
          <div className="cyber-glass rounded-2xl p-6 sm:p-8">
            <p className="text-xs font-medium text-cyan-300">
              Step 2 · Realistic Cybercrime Example
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
              {example.categoryName}
            </h1>

            <div className="mt-6 rounded-xl border border-rose-500/30 bg-[#07111F]/90 p-5">
              <p className="text-xs font-semibold tracking-wide text-rose-300">
                Sample Suspicious Message (Fictional Simulation)
              </p>
              <p className="mt-2 font-mono text-sm leading-relaxed text-slate-100 sm:text-base">
                &ldquo;{example.sampleMessage}&rdquo;
              </p>
              {example.sampleUrl && (
                <p className="mt-3 text-xs font-mono text-amber-300 break-all">
                  Simulated deceptive link indicator: {example.sampleUrl}
                </p>
              )}
            </div>

            <div className="mt-6">
              <h2 className="font-display text-lg font-semibold text-white">
                Why Criminals Use This Technique
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {example.whyCriminalsUseIt}
              </p>
            </div>
          </div>

          {/* Warning Signs & How to Stay Safe */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="cyber-glass rounded-2xl p-6">
              <div className="flex items-center gap-2 text-amber-300">
                <AlertTriangle className="h-5 w-5" />
                <h2 className="font-display text-lg font-semibold text-white">
                  Common Warning Signs
                </h2>
              </div>
              <ul className="mt-4 space-y-3">
                {example.warningSigns.map((sign, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <span className="mt-1 font-mono text-xs text-amber-300 tabular-nums">
                      0{i + 1}.
                    </span>
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="cyber-glass rounded-2xl p-6">
              <div className="flex items-center gap-2 text-emerald-300">
                <ShieldCheck className="h-5 w-5" />
                <h2 className="font-display text-lg font-semibold text-white">
                  How to Stay Safe
                </h2>
              </div>
              <ul className="mt-4 space-y-3">
                {example.howToStaySafe.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Next Action Buttons */}
          <div className="cyber-glass flex flex-col items-stretch justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Received something similar?
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Submit your own message text, link, or screenshot to run multi-engine verification.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onProceedToAnalyze(category?.recommendedInput === 'url' ? 'url' : 'text')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-[#07111F] px-5 py-3 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSearch className="h-4 w-4" />
                Analyze a Similar Message
              </button>
              <button
                type="button"
                onClick={() => onProceedToAnalyze('screenshot')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-[#07111F] transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Upload My Screenshot
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
