import { motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Download,
  HelpCircle,
  LayoutDashboard,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ServiceReport, ThreatAnalysisReport, ThreatStatus } from '../types/cyber';
import { downloadReportPdf } from '../utils/pdfExport';
import { SafeLinkAiButton } from '../components/SafeLinkAiButton';

interface ReportPageProps {
  report: ThreatAnalysisReport;
  onAnalyzeAnother: () => void;
  onReturnHome: () => void;
}

function getStatusVisuals(status: ThreatStatus) {
  switch (status) {
    case 'DANGEROUS':
      return {
        bannerClass: 'border-rose-500/55 bg-rose-500/14 text-rose-100',
        pillClass: 'border-rose-500/50 bg-rose-500/20 text-rose-200',
        icon: AlertOctagon,
        headline: 'DANGEROUS',
        subtitle: 'A confirmed malicious threat or severe attack indicator was detected. Do not open or respond.',
      };
    case 'WARNING':
      return {
        bannerClass: 'border-amber-500/55 bg-amber-500/14 text-amber-100',
        pillClass: 'border-amber-500/50 bg-amber-500/20 text-amber-200',
        icon: AlertTriangle,
        headline: 'WARNING',
        subtitle: 'Suspicious indicators or possible threats were detected. Verify independently before trusting.',
      };
    case 'SAFE':
      return {
        bannerClass: 'border-emerald-500/55 bg-emerald-500/14 text-emerald-100',
        pillClass: 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200',
        icon: ShieldCheck,
        headline: 'SAFE',
        subtitle: 'No known threats detected by the available completed checks.',
      };
    default:
      return {
        bannerClass: 'border-slate-500/55 bg-slate-500/14 text-slate-100',
        pillClass: 'border-slate-500/50 bg-slate-500/20 text-slate-200',
        icon: HelpCircle,
        headline: 'INCONCLUSIVE',
        subtitle: 'The scan could not be completed or the result is uncertain. Please try again.',
      };
  }
}

function getServiceBadge(status: ServiceReport['status']) {
  switch (status) {
    case 'completed':
      return {
        label: 'Completed',
        cls: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
        Icon: CheckCircle2,
      };
    case 'unavailable':
      return {
        label: 'Unavailable',
        cls: 'text-amber-300 border-amber-500/35 bg-amber-500/10',
        Icon: AlertTriangle,
      };
    case 'skipped':
      return {
        label: 'Skipped',
        cls: 'text-slate-300 border-slate-600/40 bg-slate-700/20',
        Icon: HelpCircle,
      };
    default:
      return {
        label: 'Error',
        cls: 'text-rose-300 border-rose-500/35 bg-rose-500/10',
        Icon: XCircle,
      };
  }
}

export function ReportPage({ report, onAnalyzeAnother, onReturnHome }: ReportPageProps) {
  const statusInfo = getStatusVisuals(report.status);
  const StatusBannerIcon = statusInfo.icon;

  const checkerLabel =
    report.inputMethod === 'url'
      ? 'Link Checker'
      : report.inputMethod === 'screenshot'
      ? 'Image Checker'
      : 'Message Checker';

  return (
    <div className="relative z-10 mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        {/* Top Heading & Actions */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-cyan-300">
              {checkerLabel} · {report.categoryName}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              SCAN RESULT
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <SafeLinkAiButton variant="primary" />
            <button
              type="button"
              onClick={onAnalyzeAnother}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#07111F] transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Check Again
            </button>
          </div>
        </div>

        {/* STRICT STATUS VERDICT BANNER — ZERO PERCENTAGES */}
        <div className={`rounded-2xl border p-6 sm:p-8 ${statusInfo.bannerClass}`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-current/30 bg-[#07111F]/55">
                <StatusBannerIcon className="h-9 w-9" />
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wider opacity-85">
                  RESULT STATUS
                </p>
                <p className="mt-1 font-display text-4xl font-bold tracking-tight sm:text-5xl">
                  {statusInfo.headline}
                </p>
                <p className="mt-1.5 text-sm opacity-90">{statusInfo.subtitle}</p>
              </div>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => downloadReportPdf(report)}
                className="inline-flex items-center gap-2 rounded-xl border border-current/35 bg-[#07111F]/65 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#07111F]/85 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download Report as PDF
              </button>
            </div>
          </div>
        </div>

        {/* Unverified Website Warning Banner */}
        {report.unverifiedWebsiteWarning && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-amber-100">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-semibold text-amber-200">
                Warning Before Visiting Unverified Websites
              </p>
              <p className="text-amber-100/90">{report.unverifiedWebsiteWarning}</p>
              {report.submittedUrl && (
                <p className="font-mono text-xs text-amber-200 break-all pt-1">
                  Submitted URL (never opened automatically): {report.submittedUrl}
                </p>
              )}
            </div>
          </div>
        )}

        {/* CORE 4 REQUIRED FIELDS: Status, Threat Name, Reason, Recommended Action */}
        <div className="cyber-glass grid grid-cols-1 gap-6 rounded-2xl p-6 sm:p-8 md:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-slate-400">Result Status</p>
            <p className="mt-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-sm font-bold ${statusInfo.pillClass}`}
              >
                <StatusBannerIcon className="h-4 w-4" />
                {report.status}
              </span>
            </p>

            <p className="mt-5 text-xs font-medium text-slate-400">Threat Name</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              {report.threatName}
            </h2>

            {report.detectedScamTypes.length > 0 && (
              <p className="mt-2 text-xs text-slate-300">
                Matched categories:{' '}
                <span className="font-semibold text-white">
                  {report.detectedScamTypes.join(' · ')}
                </span>
              </p>
            )}
          </div>

          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-400">Reason for Detection</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                {report.detectionReason}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-emerald-300">Recommended Safety Action</p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-emerald-100">
                {report.primarySafetyAction}
              </p>
            </div>
          </div>
        </div>

        {/* OCR Extracted Text (Image Checker) */}
        {report.extractedText && (
          <div className="cyber-glass rounded-2xl p-6">
            <p className="text-xs font-semibold text-cyan-300">
              OCR Extracted Text ({report.ocrEngineUsed || 'OCR Engine'})
            </p>
            <p className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#07111F]/90 p-4 font-mono text-xs text-slate-200">
              {report.extractedText}
            </p>
          </div>
        )}

        {/* Warning Signs + Full Safety Steps */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="cyber-glass rounded-2xl p-6">
            <div className="flex items-center gap-2 text-amber-300">
              <ShieldAlert className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold text-white">
                Indicators &amp; Warning Signs
              </h2>
            </div>
            {report.detectedWarningSigns.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">
                No warning signs were flagged by available automated checks.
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
                  Specific Details Flagged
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

          <div className="cyber-glass rounded-2xl p-6">
            <div className="flex items-center gap-2 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold text-white">
                Safety Guidance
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
          </div>
        </div>

        {/* Security API Breakdown */}
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Security API Scan Details
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Shows exact responses from Google Safe Browsing, VirusTotal, OCR, AI, and local rule checks.
            Incomplete or unavailable APIs never produce a false SAFE result.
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

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6">
          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-cyan-400/40 hover:text-white cursor-pointer"
          >
            <LayoutDashboard className="h-4 w-4" />
            Back to Dashboard
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <SafeLinkAiButton variant="primary" />
            <button
              type="button"
              onClick={onAnalyzeAnother}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-cyan-300 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Check Again
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
