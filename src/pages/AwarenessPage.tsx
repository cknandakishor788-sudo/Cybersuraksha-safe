import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  PhoneCall,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { QuizQuestion } from '../types/cyber';

interface QuizResult {
  total: number;
  correct: number;
  percentage: number;
  breakdown: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export function AwarenessPage() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/quiz/questions')
      .then((r) => r.json())
      .then((data) => setQuestions(data.questions || []))
      .catch(() => setQuestions([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmitQuiz = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (res.ok) setQuizResult(data);
    } finally {
      setSubmitting(false);
    }
  };

  const safetyTips = [
    {
      title: 'Never Share OTP, UPI PIN, or CVV',
      body: 'No bank, police officer, courier service, or government agency ever needs your OTP or UPI PIN to stop a debit or process a refund.',
    },
    {
      title: 'UPI PIN Is Only for Sending Money',
      body: 'If anyone tells you to scan a QR code or enter your UPI PIN to receive cash, a refund, or a marketplace payment, it is a fraud attempt.',
    },
    {
      title: 'Verify Web Domains Before Logging In',
      body: 'Inspect the root domain right before the first slash. Scammers add trusted brand names to unfamiliar extensions like .xyz, .top, or .click.',
    },
    {
      title: 'Reject Remote Screen-Sharing Apps',
      body: 'Never install AnyDesk, TeamViewer, or QuickSupport on the advice of a stranger claiming to be customer support.',
    },
  ];

  return (
    <div className="relative z-10 mx-auto max-w-[1200px] px-4 py-10 sm:px-6 space-y-10">
      <div>
        <p className="text-sm font-medium text-cyan-300">Digital Safety Education</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
          CYBER AWARENESS CENTER
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          Learn how everyday scams operate, practice spotting red flags with our interactive quiz,
          and know how to report cyber fraud immediately in India.
        </p>
      </div>

      {/* India Cybercrime Reporting Guidance */}
      <div className="cyber-glass rounded-2xl p-6 sm:p-8 border border-cyan-400/30">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300 text-sm font-semibold">
              <PhoneCall className="h-4 w-4" />
              <span>Emergency Cyber Fraud Reporting in India</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Act Within the Golden Hour: Call 1930
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              If money has been fraudulently debited via UPI, netbanking, or card scams, immediate
              reporting increases the chance of freezing the transferred funds before scammers withdraw them.
            </p>
            <ul className="space-y-1.5 text-xs text-slate-300 pt-1">
              <li>• Keep transaction reference numbers (UTR), screenshots, and sender numbers ready.</li>
              <li>• Also notify your bank immediately to block compromised cards or UPI handles.</li>
              <li>• Preserve chat history without paying any additional recovery fees.</li>
            </ul>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-xl border border-cyan-400/30 bg-[#07111F]/90 p-4">
              <p className="text-xs text-slate-400">National Cybercrime Helpline</p>
              <p className="mt-1 font-mono text-3xl font-bold text-cyan-300 tabular-nums">1930</p>
              <p className="mt-1 text-xs text-slate-300">24/7 toll-free financial fraud reporting</p>
            </div>
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-violet-400/30 bg-[#07111F]/90 p-4 transition-colors hover:border-cyan-400/60"
            >
              <div>
                <p className="text-xs text-slate-400">Official Government Reporting Portal</p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  https://cybercrime.gov.in/
                </p>
              </div>
              <ExternalLink className="h-4 w-4 text-cyan-300 shrink-0" />
            </a>
          </div>
        </div>
      </div>

      {/* Prevention & Safety Tips */}
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          Essential Prevention Techniques
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {safetyTips.map((tip, i) => (
            <div key={tip.title} className="cyber-glass-subtle rounded-xl p-6">
              <div className="flex items-center gap-2 text-cyan-300">
                <ShieldCheck className="h-5 w-5" />
                <span className="font-mono text-xs tabular-nums">0{i + 1}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-white">{tip.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{tip.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Scam Recognition Quiz */}
      <div className="cyber-glass rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-violet-300">Interactive Knowledge Check</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Can You Spot the Cyber Scam?
            </h2>
          </div>
          {quizResult && (
            <div className="rounded-xl border border-cyan-400/35 bg-[#07111F] px-4 py-2 text-sm font-semibold text-cyan-200">
              Score: <span className="font-mono tabular-nums">{quizResult.correct}/{quizResult.total}</span> ({quizResult.percentage}%)
            </div>
          )}
        </div>

        {loading ? (
          <div className="mt-6 h-40 animate-pulse rounded-xl bg-slate-800/40" />
        ) : questions.length === 0 ? (
          <p className="mt-6 text-sm text-slate-400">No quiz questions configured yet.</p>
        ) : (
          <div className="mt-6 space-y-6">
            {questions.map((q, qIdx) => {
              const feedback = quizResult?.breakdown.find((b) => b.questionId === q.id);
              return (
                <div key={q.id} className="rounded-xl border border-slate-800 bg-[#07111F]/80 p-5">
                  <p className="text-xs font-medium text-cyan-300">
                    Question {qIdx + 1} · {q.category}
                  </p>
                  <p className="mt-2 text-base font-semibold text-white">{q.question}</p>
                  <p className="mt-2 rounded-lg border border-slate-800 bg-[#0D1B2A]/80 px-3 py-2 font-mono text-xs text-slate-300">
                    {q.scenario}
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const selected = answers[q.id] === optIdx;
                      const isCorrectOption = feedback && feedback.correctIndex === optIdx;
                      const isWrongSelected = feedback && selected && !feedback.isCorrect;

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={Boolean(quizResult)}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className={`flex items-start gap-2.5 rounded-lg border p-3 text-left text-xs transition-colors cursor-pointer ${
                            isCorrectOption
                              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
                              : isWrongSelected
                              ? 'border-rose-400/60 bg-rose-500/15 text-rose-100'
                              : selected
                              ? 'border-cyan-400 bg-cyan-400/15 text-white'
                              : 'border-slate-700/80 bg-[#0D1B2A]/60 text-slate-300 hover:border-cyan-400/40'
                          }`}
                        >
                          <span className="font-mono text-[11px] text-slate-400">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {feedback && (
                    <div
                      className={`mt-4 flex items-start gap-2 rounded-lg p-3 text-xs ${
                        feedback.isCorrect
                          ? 'bg-emerald-500/10 text-emerald-200'
                          : 'bg-amber-500/10 text-amber-200'
                      }`}
                    >
                      {feedback.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : feedback.selectedIndex === -1 ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <span>{feedback.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-end gap-3">
              {quizResult ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuizResult(null);
                    setAnswers({});
                  }}
                  className="rounded-xl border border-cyan-400/40 px-5 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-400/10 cursor-pointer"
                >
                  Retake Quiz
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitQuiz}
                  className="rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-[#07111F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Checking Answers...' : 'Submit Quiz Answers'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
