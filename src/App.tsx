import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CyberCategory,
  CyberExample,
  InputMethod,
  PlatformStats,
  ThreatAnalysisReport,
} from './types/cyber';
import { NetworkBackground } from './components/NetworkBackground';
import { AppPage, Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { ExamplePage } from './pages/ExamplePage';
import { AnalyzePage } from './pages/AnalyzePage';
import { ScanningScreen } from './components/ScanningScreen';
import { ReportPage } from './pages/ReportPage';
import { AwarenessPage } from './pages/AwarenessPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [categories, setCategories] = useState<CyberCategory[]>([]);
  const [examples, setExamples] = useState<CyberExample[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<CyberCategory | null>(null);
  const [preferredMethod, setPreferredMethod] = useState<InputMethod>('text');
  const [isScanning, setIsScanning] = useState(false);
  const [scanMethod, setScanMethod] = useState<InputMethod>('text');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [report, setReport] = useState<ThreatAnalysisReport | null>(null);

  const loadInitialData = useCallback(async () => {
    try {
      const [catRes, exRes, statsRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/examples'),
        fetch('/api/stats'),
      ]);
      const [catData, exData, statsData] = await Promise.all([
        catRes.json(),
        exRes.json(),
        statsRes.json(),
      ]);
      const fetchedCats: CyberCategory[] = catData.categories || [];
      setCategories(fetchedCats);
      setExamples(exData.examples || []);
      setStats(statsData || null);
      if (fetchedCats.length > 0) {
        setSelectedCategory((prev) => prev || fetchedCats[0]);
      }
    } catch {
      // Errors handled gracefully by empty/fallback states
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const navigateTo = (targetPage: AppPage, sectionId?: string) => {
    setIsScanning(false);
    setAnalysisError(null);
    setPage(targetPage);
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeCategory: CyberCategory = selectedCategory ||
    categories[0] || {
      id: 'phishing',
      name: 'Phishing Attacks',
      slug: 'phishing-attacks',
      description: 'Fake websites, emails and messages designed to steal information.',
      icon: 'Fish',
      recommendedInput: 'url',
      riskTag: 'Credential Theft',
    };

  const activeExample =
    examples.find((ex) => ex.categoryId === activeCategory.id) || null;

  const handleStartAnalysis = async (payload: {
    method: InputMethod;
    category: CyberCategory;
    text?: string;
    url?: string;
    file?: File;
  }) => {
    setAnalysisError(null);
    setScanMethod(payload.method);
    setIsScanning(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const minAnimDelay = new Promise((resolve) => setTimeout(resolve, 2600));

    try {
      let response: Response;
      if (payload.method === 'screenshot' && payload.file) {
        const formData = new FormData();
        formData.append('screenshot', payload.file);
        formData.append('categoryId', payload.category.id);
        response = await fetch('/api/analyze/image', {
          method: 'POST',
          body: formData,
        });
      } else if (payload.method === 'url') {
        response = await fetch('/api/analyze/url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: payload.url, categoryId: payload.category.id }),
        });
      } else {
        response = await fetch('/api/analyze/text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: payload.text, categoryId: payload.category.id }),
        });
      }

      const [data] = await Promise.all([response.json(), minAnimDelay]);

      if (!response.ok || !data.report) {
        setAnalysisError(data.error || 'Analysis failed. Please check your submission and try again.');
        setIsScanning(false);
        return;
      }

      setReport(data.report);
      setIsScanning(false);
      setPage('report');
      loadInitialData();
    } catch {
      await minAnimDelay;
      setAnalysisError('Network error occurred while running threat analysis.');
      setIsScanning(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#07111F] cyber-grid-bg text-slate-100">
      <NetworkBackground />
      <Navbar activePage={page} onNavigate={navigateTo} />

      <main className="flex-1">
        {isScanning ? (
          <ScanningScreen categoryName={activeCategory.name} inputMethod={scanMethod} />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {page === 'home' && (
                <HomePage
                  stats={stats}
                  statsLoading={loadingCatalog}
                  onNavigate={navigateTo}
                />
              )}

              {page === 'categories' && (
                <CategoriesPage
                  categories={categories}
                  loading={loadingCatalog}
                  selectedCategoryId={activeCategory.id}
                  onViewExample={(cat) => {
                    setSelectedCategory(cat);
                    navigateTo('example');
                  }}
                  onSelectAndAnalyze={(cat) => {
                    setSelectedCategory(cat);
                    setPreferredMethod(cat.recommendedInput);
                    navigateTo('analyze');
                  }}
                />
              )}

              {page === 'example' && (
                <ExamplePage
                  category={activeCategory}
                  categories={categories}
                  example={activeExample}
                  loading={loadingCatalog}
                  onSelectCategory={(cat) => setSelectedCategory(cat)}
                  onBackToCategories={() => navigateTo('categories')}
                  onProceedToAnalyze={(method) => {
                    setPreferredMethod(method);
                    navigateTo('analyze');
                  }}
                />
              )}

              {page === 'analyze' && (
                <AnalyzePage
                  categories={categories}
                  selectedCategory={activeCategory}
                  initialMethod={preferredMethod}
                  example={activeExample}
                  errorMessage={analysisError}
                  onChangeCategory={(cat) => setSelectedCategory(cat)}
                  onBackToCategories={() => navigateTo('categories')}
                  onStartAnalysis={handleStartAnalysis}
                />
              )}

              {page === 'report' && report && (
                <ReportPage
                  report={report}
                  onAnalyzeAnother={() => navigateTo('analyze')}
                  onReturnHome={() => navigateTo('home')}
                />
              )}

              {page === 'awareness' && <AwarenessPage />}

              {page === 'admin' && <AdminPage onDataChanged={loadInitialData} />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <footer className="relative z-10 border-t border-cyan-500/10 bg-[#07111F]/90 py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-display font-semibold text-slate-200">Cyber Suraksha</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Cyber Crime Detection &amp; Awareness Platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('categories')}
              className="hover:text-cyan-300 cursor-pointer"
            >
              Cyber Threats
            </button>
            <button
              type="button"
              onClick={() => navigateTo('awareness')}
              className="hover:text-cyan-300 cursor-pointer"
            >
              Helpline 1930
            </button>
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan-300"
            >
              cybercrime.gov.in
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
