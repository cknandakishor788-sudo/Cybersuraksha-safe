import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  AdminConfigStatus,
  CyberCategory,
  CyberExample,
  InputMethod,
  PlatformStats,
  QuizQuestion,
} from '../types/cyber';

interface AdminOverviewData {
  stats: PlatformStats;
  categories: CyberCategory[];
  examples: CyberExample[];
  quizQuestions: QuizQuestion[];
  configStatus: AdminConfigStatus;
}

interface AdminPageProps {
  onDataChanged: () => void;
}

export function AdminPage({ onDataChanged }: AdminPageProps) {
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    requiresFirstRunClaim: boolean;
  } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<'stats' | 'categories' | 'examples' | 'quiz'>('stats');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // New Category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catInput, setCatInput] = useState<InputMethod>('text');
  const [catTag, setCatTag] = useState('Fraud Alert');

  // Edit Example form
  const [selectedExCatId, setSelectedExCatId] = useState('');
  const [exMessage, setExMessage] = useState('');
  const [exWhy, setExWhy] = useState('');

  // New Quiz Question form
  const [qText, setQText] = useState('');
  const [qScenario, setQScenario] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplain, setQExplain] = useState('');

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data) => setAuthStatus(data))
      .catch(() => setAuthStatus({ configured: false, requiresFirstRunClaim: true }));
  }, []);

  const loadOverview = useCallback(async (authToken: string) => {
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    const data = (await res.json()) as AdminOverviewData;
    setOverview(data);
    if (data.categories.length > 0 && !selectedExCatId) {
      const firstId = data.categories[0].id;
      setSelectedExCatId(firstId);
      const ex = data.examples.find((e) => e.categoryId === firstId);
      if (ex) {
        setExMessage(ex.sampleMessage);
        setExWhy(ex.whyCriminalsUseIt);
      }
    }
  }, [selectedExCatId]);

  useEffect(() => {
    if (token) {
      loadOverview(token);
    }
  }, [token, loadOverview]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authStatus) return;

    if (authStatus.requiresFirstRunClaim) {
      if (password.length < 8) {
        setAuthError('Please choose an admin password of at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthBusy(true);
    try {
      const endpoint = authStatus.requiresFirstRunClaim ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
      setAuthStatus({ configured: true, requiresFirstRunClaim: false });
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setActionMsg(null);
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: catName,
        description: catDesc,
        recommendedInput: catInput,
        riskTag: catTag,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCatName('');
      setCatDesc('');
      setActionMsg('Category added successfully.');
      await loadOverview(token);
      onDataChanged();
    } else {
      setActionMsg(data.error || 'Could not add category.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setActionMsg('Category removed.');
      await loadOverview(token);
      onDataChanged();
    }
  };

  const handleSaveExample = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !selectedExCatId || !overview) return;
    const cat = overview.categories.find((c) => c.id === selectedExCatId);
    const existing = overview.examples.find((ex) => ex.categoryId === selectedExCatId);
    const res = await fetch(`/api/admin/examples/${encodeURIComponent(selectedExCatId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        categoryName: cat?.name || selectedExCatId,
        sampleMessage: exMessage,
        whyCriminalsUseIt: exWhy,
        warningSigns: existing?.warningSigns || ['Verify unexpected requests independently'],
        howToStaySafe: existing?.howToStaySafe || ['Contact the organization through official channels'],
      }),
    });
    if (res.ok) {
      setActionMsg('Educational simulation updated.');
      await loadOverview(token);
      onDataChanged();
    }
  };

  const handleAddQuiz = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const options = [qOptA, qOptB, qOptC].map((s) => s.trim()).filter(Boolean);
    const res = await fetch('/api/admin/quiz', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        question: qText,
        scenario: qScenario,
        options,
        correctIndex: qCorrect,
        explanation: qExplain,
        category: 'Admin Added',
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setQText('');
      setQScenario('');
      setQOptA('');
      setQOptB('');
      setQOptC('');
      setQExplain('');
      setActionMsg('Quiz question added.');
      await loadOverview(token);
    } else {
      setActionMsg(data.error || 'Could not add quiz question.');
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/quiz/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setActionMsg('Quiz question deleted.');
      await loadOverview(token);
    }
  };

  if (!token) {
    return (
      <div className="relative z-10 mx-auto max-w-[480px] px-4 py-16 sm:px-6">
        <div className="cyber-glass rounded-2xl p-6 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            {authStatus?.requiresFirstRunClaim ? 'Initialize Admin Password' : 'Admin Console Login'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {authStatus?.requiresFirstRunClaim
              ? 'First-time setup: claim an admin password (stored as a salted server-side scrypt hash) or set ADMIN_PASSCODE in server environment secrets.'
              : 'Sign in with your administrator password to manage categories, simulations, quiz questions, and anonymized statistics.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300">
                Admin Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#07111F] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {authStatus?.requiresFirstRunClaim && (
              <div>
                <label htmlFor="admin-password-confirm" className="block text-xs font-medium text-slate-300">
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#07111F] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            )}

            {authError && (
              <p className="text-xs text-rose-300" role="alert">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy || !authStatus}
              className="w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-[#07111F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
            >
              {authBusy
                ? 'Verifying...'
                : authStatus?.requiresFirstRunClaim
                ? 'Claim & Open Admin Console'
                : 'Sign In to Admin Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-300">Protected Management Portal</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setToken(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-[#0D1B2A] p-1.5">
        {(
          [
            ['stats', 'Statistics & Services'],
            ['categories', 'Threat Categories'],
            ['examples', 'Educational Examples'],
            ['quiz', 'Awareness Quiz'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setActionMsg(null);
              setActiveTab(key);
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === key
                ? 'bg-cyan-400 text-[#07111F]'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {actionMsg && (
        <div className="rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 py-3 text-xs font-medium text-cyan-200">
          {actionMsg}
        </div>
      )}

      {!overview ? (
        <div className="cyber-glass h-64 animate-pulse rounded-2xl" />
      ) : (
        <>
          {activeTab === 'stats' && (
            <div className="space-y-6">
              {/* Anonymized Stats */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="cyber-glass rounded-xl p-5">
                  <p className="text-xs text-slate-400">Total Scans</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                    {overview.stats.totalAnalyses}
                  </p>
                </div>
                <div className="cyber-glass rounded-xl p-5">
                  <p className="text-xs text-slate-400">High Risk Flagged</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-rose-400 tabular-nums">
                    {overview.stats.riskDistribution.high}
                  </p>
                </div>
                <div className="cyber-glass rounded-xl p-5">
                  <p className="text-xs text-slate-400">Medium Risk</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                    {overview.stats.riskDistribution.medium}
                  </p>
                </div>
                <div className="cyber-glass rounded-xl p-5">
                  <p className="text-xs text-slate-400">Low Risk / Inconclusive</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                    {overview.stats.riskDistribution.low + overview.stats.riskDistribution.inconclusive}
                  </p>
                </div>
              </div>

              {/* Server Integration Status (no secret values exposed) */}
              <div className="cyber-glass rounded-2xl p-6">
                <div className="flex items-center gap-2 text-cyan-300">
                  <KeyRound className="h-5 w-5" />
                  <h2 className="font-display text-lg font-semibold text-white">
                    Server API &amp; Storage Configuration Status
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Keys are strictly managed in server environment variables and are never transmitted to the browser.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ['Gemini AI / OCR', overview.configStatus.geminiConfigured],
                    ['Google Safe Browsing', overview.configStatus.safeBrowsingConfigured],
                    ['VirusTotal API', overview.configStatus.virusTotalConfigured],
                    [
                      overview.configStatus.databaseMode === 'mongodb'
                        ? 'MongoDB Connected'
                        : 'Local File Store',
                      true,
                    ],
                  ].map(([label, active]) => (
                    <div
                      key={String(label)}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#07111F]/80 px-4 py-3 text-xs"
                    >
                      <span className="font-medium text-slate-200">{label}</span>
                      {active ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" /> Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <XCircle className="h-4 w-4" /> Unset
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Anonymized Activity Log */}
              <div className="cyber-glass rounded-2xl p-6">
                <div className="flex items-center gap-2 text-cyan-300">
                  <Database className="h-5 w-5" />
                  <h2 className="font-display text-lg font-semibold text-white">
                    Recent Anonymized Scan Telemetry
                  </h2>
                </div>
                {overview.stats.recentAnonymizedScans.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-400">
                    No threat analyses have been logged yet.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2.5 pr-4">Category</th>
                          <th className="py-2.5 pr-4">Method</th>
                          <th className="py-2.5 pr-4">Verdict</th>
                          <th className="py-2.5 pr-4 text-right">Score</th>
                          <th className="py-2.5 text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {overview.stats.recentAnonymizedScans.map((row) => (
                          <tr key={row.id} className="text-slate-200">
                            <td className="py-2.5 pr-4 font-medium">{row.categoryName}</td>
                            <td className="py-2.5 pr-4 uppercase font-mono text-slate-400">
                              {row.inputMethod}
                            </td>
                            <td className="py-2.5 pr-4">{row.riskLevel}</td>
                            <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                              {row.riskScore}
                            </td>
                            <td className="py-2.5 text-right font-mono text-slate-400 tabular-nums">
                              {new Date(row.analyzedAt).toLocaleTimeString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form onSubmit={handleCreateCategory} className="cyber-glass rounded-2xl p-6 lg:col-span-4 space-y-4 h-fit">
                <h2 className="font-display text-lg font-semibold text-white">Add Threat Category</h2>
                <input
                  type="text"
                  required
                  placeholder="Category name"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3.5 py-2.5 text-sm text-white"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Short explanation"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3.5 py-2.5 text-sm text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={catInput}
                    onChange={(e) => setCatInput(e.target.value as InputMethod)}
                    className="rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white"
                  >
                    <option value="text">Text</option>
                    <option value="screenshot">Screenshot</option>
                    <option value="url">URL</option>
                  </select>
                  <input
                    type="text"
                    value={catTag}
                    onChange={(e) => setCatTag(e.target.value)}
                    placeholder="Risk tag"
                    className="rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-cyan-300 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add Category
                </button>
              </form>

              <div className="cyber-glass rounded-2xl p-6 lg:col-span-8 space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Existing Categories ({overview.categories.length})
                </h2>
                <div className="divide-y divide-slate-800">
                  {overview.categories.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-white">{c.name}</p>
                        <p className="text-xs text-slate-400">{c.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(c.id)}
                        className="rounded-lg border border-rose-500/30 p-2 text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                        aria-label={`Delete ${c.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'examples' && (
            <form onSubmit={handleSaveExample} className="cyber-glass rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">
                Edit Educational Simulation Example
              </h2>
              <select
                value={selectedExCatId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedExCatId(id);
                  const found = overview.examples.find((ex) => ex.categoryId === id);
                  setExMessage(found?.sampleMessage || '');
                  setExWhy(found?.whyCriminalsUseIt || '');
                }}
                className="w-full max-w-md rounded-xl border border-slate-700 bg-[#07111F] px-3.5 py-2.5 text-sm text-white"
              >
                {overview.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">
                  Fictional Sample Suspicious Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={exMessage}
                  onChange={(e) => setExMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] p-3.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">
                  Why Criminals Use This Technique
                </label>
                <textarea
                  rows={3}
                  required
                  value={exWhy}
                  onChange={(e) => setExWhy(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] p-3.5 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-cyan-400 px-6 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-cyan-300 cursor-pointer"
              >
                Save Educational Example
              </button>
            </form>
          )}

          {activeTab === 'quiz' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form onSubmit={handleAddQuiz} className="cyber-glass rounded-2xl p-6 lg:col-span-5 space-y-3 h-fit">
                <h2 className="font-display text-lg font-semibold text-white">Add Quiz Question</h2>
                <input
                  type="text"
                  required
                  placeholder="Question text"
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Short scenario quote"
                  value={qScenario}
                  onChange={(e) => setQScenario(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Option A"
                  value={qOptA}
                  onChange={(e) => setQOptA(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Option B"
                  value={qOptB}
                  onChange={(e) => setQOptB(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Option C (optional)"
                  value={qOptC}
                  onChange={(e) => setQOptC(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white"
                />
                <select
                  value={qCorrect}
                  onChange={(e) => setQCorrect(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white"
                >
                  <option value={0}>Correct Answer: Option A</option>
                  <option value={1}>Correct Answer: Option B</option>
                  <option value={2}>Correct Answer: Option C</option>
                </select>
                <textarea
                  rows={2}
                  required
                  placeholder="Explanation shown after answering"
                  value={qExplain}
                  onChange={(e) => setQExplain(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] p-3 text-xs text-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-cyan-400 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-cyan-300 cursor-pointer"
                >
                  Add Question
                </button>
              </form>

              <div className="cyber-glass rounded-2xl p-6 lg:col-span-7 space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Quiz Bank ({overview.quizQuestions.length})
                </h2>
                <div className="divide-y divide-slate-800">
                  {overview.quizQuestions.map((q) => (
                    <div key={q.id} className="flex items-start justify-between gap-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-white">{q.question}</p>
                        <p className="mt-1 text-xs text-slate-400">{q.explanation}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuiz(q.id)}
                        className="rounded-lg border border-rose-500/30 p-2 text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                        aria-label="Delete quiz question"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
