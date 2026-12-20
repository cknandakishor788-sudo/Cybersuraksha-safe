import { motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Download,
  HelpCircle,
  Home,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { RiskLevel, ServiceReport, ThreatAnalysisReport } from '../types/cyber';
import { downloadReportPdf } from '../utils/pdfExport';

interface ReportPageProps {
  report: ThreatAnalysisReport;
  onAnalyzeAnother: () => void;
  onReturnHome: () => void;
}

function getRiskVisuals(level: RiskLevel) {
  switch (level) {
    case 'HIGH RISK':
      return {
        color: '#EF4444',
        badgeClass: 'border-rose-500/45 bg-rose-500/15 text-rose-200',
        icon: AlertOctagon,
      };
    case 'MEDIUM RISK':
      return {
        color: '#F59E0B',
        badgeClass: 'border-amber-500/45 bg-amber-500/15 text-amber-200',
        icon: AlertTriangle,
      };
    case 'LOW RISK':
      return {
        color: '#22C55E',
        badgeClass: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200',
        icon: ShieldCheck,
      };
    default:
      return {
        color: '#94A3B8',
        badgeClass: 'border-slate-500/45 bg-slate-500/15 text-slate-200',
        icon: HelpCircle,
      };
  }
}

function getServiceBadge(status: ServiceReport['status']) {
  switch (status) {
    case 'completed':
      return { label: 'Completed', cls: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10', Icon: CheckCircle2 };
    case 'unavailable':
      return { label: 'Unavailable', cls: 'text-amber-300 border-amber-500/35 bg-amber-500/10', Icon: AlertTriangle };
    case 'skipped':
      return { label: 'Skipped', cls: 'text-slate-300 border-slate-600/40 bg-slate-700/20', Icon: HelpCircle };
    default:
      return { label: 'Error', cls: 'text-rose-300 border-rose-500/35 bg-rose-500/10', Icon: XCircle };
  }
}

export function ReportPage({ report, onAnalyzeAnother, onReturnHome }: ReportPageProps) {
  const risk = getRiskVisuals(report.overallRiskLevel);
  const RiskIcon = risk.icon;

  // SVG Radial Gauge calculations
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (report.riskScore / 100) * circumference;

  return (
    <div className="relative z-10 mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        {/* Top Heading & Actions */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-cyan-300">
              {report.categoryName} · {report.inputMethod.toUpperCase()} Analysis
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              YOUR CYBER THREAT ANALYSIS REPORT
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => downloadReportPdf(report)}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-[#0D1B2A] px-4 py-2.5 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download Report as PDF
            </button>
            <button
              type="button"
              onClick={onAnalyzeAnother}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#07111F] transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Analyze Another Message
            </button>
          </div>
        </div>

        {/* Section A & B: Overall Risk Level + Animated Score Gauge */}
        <div className="cyber-glass grid grid-cols-1 gap-8 rounded-2xl p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4 flex flex-col items-center justify-center border-b border-slate-800 pb-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="12"
                />
                <motion.circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={risk.color}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-4xl font-bold text-white tabular-nums">
                  {report.riskScore}
                </span>
                <span className="text-xs text-slate-400">out of 100</span>
              </div>
            </div>
            <p className="mt-2 text-center text-xs text-slate-400 max-w-xs">
              {report.scoreDisclaimer}
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-sm font-bold ${risk.badgeClass}`}
              >
                <RiskIcon className="h-4 w-4" />
                {report.overallRiskLevel}
              </span>
              <span className="font-mono text-xs text-slate-400">
                Scanned {new Date(report.analyzedAt).toLocaleString()}
              </span>
            </div>

            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Plain-Language Assessment
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-200 sm:text-base">
                {report.explanation.summary}
              </p>
            </div>

            {report.extractedText && (
              <div className="rounded-xl border border-slate-700/80 bg-[#07111F]/90 p-4">
                <p className="text-xs font-semibold text-cyan-300">
                  OCR Extracted Text ({report.ocrEngineUsed || 'OCR Engine'})
                </p>
                <p className="mt-1.5 max-h-32 overflow-y-auto whitespace-pre-wrap font-mono text-xs text-slate-300">
                  {report.extractedText}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Section C & E: Detected Warning Signs + Suspicious Parts / What to Avoid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="cyber-glass rounded-2xl p-6">
            <div className="flex items-center gap-2 text-amber-300">
              <ShieldAlert className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold text-white">
                Detected Warning Signs
              </h2>
            </div>
            {report.detectedWarningSigns.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">
                No explicit fraud patterns were triggered by automated rules. Always verify unknown senders independently.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {report.detectedWarningSigns.map((sign, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>
            )}

            {report.explanation.suspiciousParts.length > 0 && (
              <div className="mt-6 border-t border-slate-800 pt-4">
                <h3 className="text-xs font-semibold text-slate-300">
                  Specific Indicators Highlighted
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {report.explanation.suspiciousParts.map((part, i) => (
                    <li key={i} className="font-mono text-xs text-rose-200 break-words">
                      • {part}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Section F: Recommended Safety Actions */}
          <div className="cyber-glass rounded-2xl p-6">
            <div className="flex items-center gap-2 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold text-white">
                Recommended Safety Actions
              </h2>
            </div>
            <ul className="mt-4 space-y-3">
              {report.recommendedActions.map((action, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>

            {report.explanation.whatToAvoid.length > 0 && (
              <div className="mt-6 border-t border-slate-800 pt-4">
                <h3 className="text-xs font-semibold text-rose-300">What You Should Avoid</h3>
                <ul className="mt-2 space-y-1.5">
                  {report.explanation.whatToAvoid.map((item, i) => (
                    <li key={i} className="text-xs text-slate-300">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Section D: API & Engine Analysis Results */}
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Detection Engine &amp; API Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Shows exact status and output from each integrated service. Unavailable external APIs are never simulated.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {report.serviceResults.map((service) => {
              const badge = getServiceBadge(service.status);
              const StatusIcon = badge.Icon;
              return (
                <div key={service.id} className="cyber-glass-subtle rounded-xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-white">
                      {service.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Source: {service.sourceType.replace('_', ' ')}
                    {typeof service.latencyMs === 'number' ? ` · ${service.latencyMs} ms` : ''}
                  </p>
                  <p className="mt-3 text-sm text-slate-200">{service.summary}</p>
                  {service.findings.length > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-slate-800/80 pt-3">
                      {service.findings.map((f, idx) => (
                        <li key={idx} className="text-xs text-slate-300">
                          • {f}
                        </li>
                      ))}
                    </ul>
                  )}
                  {service.errorMessage && (
                    <p className="mt-2 font-mono text-[11px] text-amber-300/90">
                      Detail: {service.errorMessage}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6">
          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-cyan-400/40 hover:text-white cursor-pointer"
          >
            <Home className="h-4 w-4" />
            Return to Home
          </button>
          <button
            type="button"
            onClick={onAnalyzeAnother}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-cyan-300 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Analyze Another Threat
          </button>
        </div>
      </motion.div>
    </div>
  );
}
