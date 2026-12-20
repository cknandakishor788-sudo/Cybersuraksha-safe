import { motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  HelpCircle,
  ImagePlus,
  Link2,
  LogOut,
  MessageSquareText,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { InputMethod, ThreatStatus } from '../types/cyber';
import { NotificationSettingsState } from '../lib/notifications';
import { SavedScanItem } from '../lib/scanHistory';
import { SafeLinkAiButton } from '../components/SafeLinkAiButton';
import { AppPage } from '../components/Navbar';

interface DashboardPageProps {
  accountLabel: string;
  notificationState: NotificationSettingsState;
  notificationBusy: boolean;
  scanHistory: SavedScanItem[];
  historyLoading: boolean;
  onEnableNotifications: () => void;
  onDisableNotifications: () => void;
  onTestNotification: () => void;
  onOpenChecker: (method: InputMethod) => void;
  onDeleteHistoryItem: (scanId: string) => void;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
}

function getStatusPillStyle(status: ThreatStatus) {
  switch (status) {
    case 'SAFE':
      return {
        cls: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/12',
        Icon: CheckCircle2,
      };
    case 'WARNING':
      return {
        cls: 'text-amber-300 border-amber-500/40 bg-amber-500/12',
        Icon: AlertTriangle,
      };
    case 'DANGEROUS':
      return {
        cls: 'text-rose-300 border-rose-500/40 bg-rose-500/12',
        Icon: AlertOctagon,
      };
    default:
      return {
        cls: 'text-slate-300 border-slate-500/40 bg-slate-500/12',
        Icon: HelpCircle,
      };
  }
}

export function DashboardPage({
  accountLabel,
  notificationState,
  notificationBusy,
  scanHistory,
  historyLoading,
  onEnableNotifications,
  onDisableNotifications,
  onTestNotification,
  onOpenChecker,
  onDeleteHistoryItem,
  onNavigate,
  onLogout,
}: DashboardPageProps) {
  const checkers: Array<{
    method: InputMethod;
    title: string;
    description: string;
    cta: string;
    Icon: typeof Link2;
  }> = [
    {
      method: 'url',
      title: 'Link Checker',
      description: 'Check websites via Google Safe Browsing and VirusTotal for phishing, malware, and suspicious domains.',
      cta: 'Scan a Link',
      Icon: Link2,
    },
    {
      method: 'text',
      title: 'Message Checker',
      description: 'Inspect SMS, WhatsApp, and email text for fake offers, OTP scams, UPI fraud, and phishing.',
      cta: 'Scan a Message',
      Icon: MessageSquareText,
    },
    {
      method: 'screenshot',
      title: 'Image Checker',
      description: 'Upload JPG, JPEG, or PNG screenshots for OCR extraction and AI fraud detection.',
      cta: 'Scan an Image',
      Icon: ImagePlus,
    },
  ];

  return (
    <div className="relative z-10 mx-auto max-w-[1240px] px-4 py-10 sm:px-6 space-y-8">
      {/* Welcome Banner */}
      <div className="cyber-glass flex flex-col justify-between gap-5 rounded-2xl p-6 sm:p-8 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-cyan-300">Authenticated Security Dashboard</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            Welcome to Cyber Suraksha
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Signed in as <span className="font-mono text-cyan-200">{accountLabel}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SafeLinkAiButton variant="secondary" />
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#07111F] px-4 py-3 text-sm font-semibold text-slate-200 hover:border-rose-400/50 hover:text-rose-200 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>

      {/* Quick Notification Permission Banner when not yet enabled */}
      {!notificationState.enabled && notificationState.permission === 'default' && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-cyan-400/35 bg-cyan-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Enable Mobile Notifications for Instant Scan Alerts
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                Receive automatic SAFE, WARNING, DANGEROUS, or INCONCLUSIVE push notifications after every scan.
                You can continue using Cyber Suraksha even if you skip.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={notificationBusy}
            onClick={onEnableNotifications}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-[#07111F] hover:bg-cyan-300 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {notificationBusy ? 'Enabling...' : 'Enable Notifications'}
          </button>
        </div>
      )}

      {/* Three Safety Checkers */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {checkers.map((item) => {
          const Icon = item.Icon;
          return (
            <motion.button
              key={item.method}
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => onOpenChecker(item.method)}
              className="cyber-glass group flex h-full flex-col justify-between rounded-2xl p-6 text-left transition-all hover:border-cyan-400/55 cursor-pointer"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="mt-4 font-display text-xl font-semibold text-white">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 group-hover:text-cyan-200">
                {item.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Notification Settings + Recent Scan History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="cyber-glass rounded-2xl p-6 lg:col-span-4 space-y-4 h-fit">
          <div className="flex items-center gap-2 text-cyan-300">
            {notificationState.enabled ? (
              <Bell className="h-5 w-5" />
            ) : (
              <BellOff className="h-5 w-5 text-slate-400" />
            )}
            <h2 className="font-display text-lg font-semibold text-white">
              Notification Settings
            </h2>
          </div>

          <p className="text-xs leading-relaxed text-slate-300">
            Automatically receive mobile alerts on your device when a threat check completes.
            Notifications are never sent without your permission.
          </p>

          <div className="rounded-xl border border-slate-800 bg-[#07111F]/80 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Status</span>
              <span className={notificationState.enabled ? 'font-semibold text-emerald-300' : 'font-semibold text-slate-300'}>
                {notificationState.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Browser Permission</span>
              <span className="font-mono text-slate-200 capitalize">
                {notificationState.permission}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">FCM Push Token</span>
              <span className="text-slate-200">
                {notificationState.fcmTokenRegistered ? 'Registered' : 'Browser Alerts'}
              </span>
            </div>
          </div>

          {notificationState.statusMessage && (
            <p className="text-xs text-cyan-200/90">{notificationState.statusMessage}</p>
          )}

          <div className="flex flex-col gap-2.5">
            {notificationState.enabled ? (
              <>
                <button
                  type="button"
                  onClick={onTestNotification}
                  className="w-full rounded-xl border border-cyan-400/35 bg-cyan-400/10 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20 cursor-pointer"
                >
                  Send Test Notification
                </button>
                <button
                  type="button"
                  disabled={notificationBusy}
                  onClick={onDisableNotifications}
                  className="w-full rounded-xl border border-slate-700 py-2.5 text-xs font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-200 disabled:opacity-60 cursor-pointer"
                >
                  Disable Notifications
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={notificationBusy}
                onClick={onEnableNotifications}
                className="w-full rounded-xl bg-cyan-400 py-2.5 text-xs font-bold text-[#07111F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
              >
                {notificationBusy ? 'Requesting Permission...' : 'Enable Notifications'}
              </button>
            )}
          </div>

          <div className="border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/40 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
              Browse Threat Examples
            </button>
          </div>
        </div>

        {/* Recent Scan History */}
        <div className="cyber-glass rounded-2xl p-6 lg:col-span-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-cyan-300">
              <Clock className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold text-white">
                Recent Scan History
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              {scanHistory.length} saved
            </span>
          </div>

          {historyLoading ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-800/40" />
              ))}
            </div>
          ) : scanHistory.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-700 bg-[#07111F]/60 p-8 text-center">
              <p className="text-sm font-medium text-slate-200">No scans recorded yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Use Link Checker, Message Checker, or Image Checker above to save your first result.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-800/80">
              {scanHistory.map((item) => {
                const pill = getStatusPillStyle(item.status);
                const PillIcon = pill.Icon;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-bold ${pill.cls}`}
                        >
                          <PillIcon className="h-3.5 w-3.5" />
                          {item.status}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {item.threatName}
                        </span>
                        <span className="text-xs text-slate-400 uppercase font-mono">
                          {item.scanType === 'screenshot' ? 'IMAGE' : item.scanType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 line-clamp-2">{item.reason}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {new Date(item.createdAtIso).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteHistoryItem(item.id)}
                      aria-label="Delete scan record"
                      className="self-end sm:self-start rounded-lg border border-slate-800 p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
