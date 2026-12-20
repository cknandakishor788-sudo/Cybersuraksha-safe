import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  CyberCategory,
  CyberExample,
  InputMethod,
  PlatformStats,
  ThreatAnalysisReport,
} from './types/cyber';
import { auth } from './lib/firebase';
import {
  disableNotificationsForUser,
  dispatchScanPushNotification,
  enableNotificationsForUser,
  getBrowserNotificationPermission,
  loadUserNotificationSettings,
  maskPhoneNumber,
  NotificationSettingsState,
  saveUserProfileOnSignIn,
} from './lib/notifications';
import {
  deleteUserScanItem,
  loadUserScanHistory,
  SavedScanItem,
  saveScanToUserHistory,
} from './lib/scanHistory';
import { NetworkBackground } from './components/NetworkBackground';
import { AppPage, Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { ExamplePage } from './pages/ExamplePage';
import { AnalyzePage } from './pages/AnalyzePage';
import { ScanningScreen } from './components/ScanningScreen';
import { ReportPage } from './pages/ReportPage';
import { AwarenessPage } from './pages/AwarenessPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [page, setPage] = useState<AppPage>('dashboard');
  const [categories, setCategories] = useState<CyberCategory[]>([]);
  const [examples, setExamples] = useState<CyberExample[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [notificationState, setNotificationState] = useState<NotificationSettingsState>({
    enabled: false,
    permission: getBrowserNotificationPermission(),
    fcmTokenRegistered: false,
  });
  const [notificationBusy, setNotificationBusy] = useState(false);
  const [scanHistory, setScanHistory] = useState<SavedScanItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<CyberCategory | null>(null);
  const [preferredMethod, setPreferredMethod] = useState<InputMethod>('url');
  const [isScanning, setIsScanning] = useState(false);
  const [scanMethod, setScanMethod] = useState<InputMethod>('url');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [report, setReport] = useState<ThreatAnalysisReport | null>(null);

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        const masked = maskPhoneNumber(currentUser.phoneNumber, currentUser.email);
        setHistoryLoading(true);
        try {
          await saveUserProfileOnSignIn({ uid: currentUser.uid, maskedPhone: masked });
          const [notif, history] = await Promise.all([
            loadUserNotificationSettings(currentUser.uid),
            loadUserScanHistory(currentUser.uid),
          ]);
          setNotificationState(notif);
          setScanHistory(history);
        } catch (err) {
          console.error('User profile/history load failed:', err);
        } finally {
          setHistoryLoading(false);
        }
      } else {
        setScanHistory([]);
        setReport(null);
      }
    });
    return unsubscribe;
  }, []);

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
      // handled with empty fallbacks
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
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

  const handleLogout = async () => {
    await signOut(auth);
    setPage('dashboard');
  };

  const handleEnableNotifications = async () => {
    if (!user) return;
    setNotificationBusy(true);
    try {
      const next = await enableNotificationsForUser(user.uid);
      setNotificationState(next);
    } finally {
      setNotificationBusy(false);
    }
  };

  const handleDisableNotifications = async () => {
    if (!user) return;
    setNotificationBusy(true);
    try {
      const next = await disableNotificationsForUser(user.uid);
      setNotificationState(next);
    } finally {
      setNotificationBusy(false);
    }
  };

  const handleTestNotification = () => {
    dispatchScanPushNotification({
      enabled: notificationState.enabled,
      status: 'SAFE',
      scanType: 'url',
      reason: 'Notifications are active on this device.',
    });
  };

  const handleDeleteHistoryItem = async (scanId: string) => {
    if (!user) return;
    await deleteUserScanItem(user.uid, scanId);
    setScanHistory((prev) => prev.filter((item) => item.id !== scanId));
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

  const activeExample = examples.find((ex) => ex.categoryId === activeCategory.id) || null;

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

      const data = await response.json();

      if (!response.ok || !data.report) {
        setAnalysisError(data.error || 'Analysis failed. Please check your submission and try again.');
        setIsScanning(false);
        return;
      }

      const nextReport = data.report as ThreatAnalysisReport;
      setReport(nextReport);
      setIsScanning(false);
      setPage('report');

      // Send automatic mobile notification when permitted & enabled
      dispatchScanPushNotification({
        enabled: notificationState.enabled,
        status: nextReport.status,
        scanType: nextReport.inputMethod,
        reason: nextReport.detectionReason,
      });

      // Persist per-user scan history in Firestore
      if (user) {
        void saveScanToUserHistory(user.uid, nextReport)
          .then(() => loadUserScanHistory(user.uid))
          .then((list) => setScanHistory(list))
          .catch((err) => console.error('Failed saving scan history:', err));
      }

      void loadInitialData();
    } catch {
      setAnalysisError('Network error occurred while running threat analysis.');
      setIsScanning(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07111F] text-cyan-300">
        <div className="text-sm font-medium">Loading Cyber Suraksha...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative min-h-screen bg-[#07111F] cyber-grid-bg text-slate-100">
        <NetworkBackground />
        <LoginPage />
      </div>
    );
  }

  const accountLabel = maskPhoneNumber(user.phoneNumber, user.email);

  return (
    <div className="relative min-h-screen flex flex-col bg-[#07111F] cyber-grid-bg text-slate-100">
      <NetworkBackground />
      <Navbar activePage={page} onNavigate={navigateTo} onLogout={() => void handleLogout()} />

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
              transition={{ duration: 0.16 }}
            >
              {page === 'dashboard' && (
                <DashboardPage
                  accountLabel={accountLabel}
                  notificationState={notificationState}
                  notificationBusy={notificationBusy}
                  scanHistory={scanHistory}
                  historyLoading={historyLoading}
                  onEnableNotifications={() => void handleEnableNotifications()}
                  onDisableNotifications={() => void handleDisableNotifications()}
                  onTestNotification={handleTestNotification}
                  onOpenChecker={(method) => {
                    setPreferredMethod(method);
                    navigateTo('analyze');
                  }}
                  onDeleteHistoryItem={(id) => void handleDeleteHistoryItem(id)}
                  onNavigate={navigateTo}
                  onLogout={() => void handleLogout()}
                />
              )}

              {page === 'home' && (
                <HomePage
                  stats={stats}
                  statsLoading={loadingCatalog}
                  onNavigate={navigateTo}
                  onOpenChecker={(method) => {
                    setPreferredMethod(method);
                    navigateTo('analyze');
                  }}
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
                  onReturnHome={() => navigateTo('dashboard')}
                />
              )}

              {page === 'awareness' && <AwarenessPage />}

              {page === 'admin' && <AdminPage onDataChanged={() => void loadInitialData()} />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <footer className="relative z-10 border-t border-cyan-500/10 bg-[#07111F]/90 py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-display font-semibold text-slate-200">Cyber Suraksha</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Instant Threat Detection &amp; Mobile Alerts</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="hover:text-cyan-300 cursor-pointer"
            >
              Dashboard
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
