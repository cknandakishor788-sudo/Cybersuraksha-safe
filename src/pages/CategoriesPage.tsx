import { motion } from 'framer-motion';
import { ArrowRight, BookOpen } from 'lucide-react';
import { CyberCategory } from '../types/cyber';
import { CategoryIcon } from '../components/CategoryIcon';

interface CategoriesPageProps {
  categories: CyberCategory[];
  loading: boolean;
  selectedCategoryId: string;
  onViewExample: (category: CyberCategory) => void;
  onSelectAndAnalyze: (category: CyberCategory) => void;
}

export function CategoriesPage({
  categories,
  loading,
  selectedCategoryId,
  onViewExample,
  onSelectAndAnalyze,
}: CategoriesPageProps) {
  return (
    <div className="relative z-10 mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-cyan-300">Step 1 · Threat Classification</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          WHAT TYPE OF CYBER THREAT ARE YOU FACING?
        </h1>
        <p className="mt-3 text-base text-slate-300">
          Select the category that best matches the suspicious message, link, or screenshot you received.
          You can inspect a realistic educational example first or proceed straight to analysis.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="cyber-glass h-56 animate-pulse rounded-xl p-6" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="cyber-glass mt-10 rounded-xl p-8 text-center">
          <p className="text-base text-slate-300">No threat categories available right now.</p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => {
            const isSelected = cat.id === selectedCategoryId;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.25) }}
                whileHover={{ y: -3 }}
                className={`cyber-glass flex flex-col justify-between rounded-xl p-6 transition-all ${
                  isSelected
                    ? 'border-cyan-400/70 shadow-[0_0_24px_rgba(0,229,255,0.16)]'
                    : 'hover:border-cyan-400/45 hover:shadow-[0_0_20px_rgba(0,229,255,0.1)]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
                      <CategoryIcon name={cat.icon} className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-medium text-slate-400">
                      {cat.riskTag} · {cat.recommendedInput.toUpperCase()}
                    </span>
                  </div>

                  <h2 className="mt-5 font-display text-xl font-semibold text-white">
                    {cat.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onViewExample(cat)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#07111F]/70 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    View Example
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectAndAnalyze(cat)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2.5 text-xs font-semibold text-[#07111F] transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    Select &amp; Analyze
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
