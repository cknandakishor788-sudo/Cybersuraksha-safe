import { motion } from 'framer-motion';
import {
  ArrowRight,
  Brain,
  FileText,
  Globe,
  ScanText,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { PlatformStats } from '../types/cyber';
import { CyberShieldHero } from '../components/CyberShieldHero';
import { AppPage } from '../components/Navbar';

interface HomePageProps {
  stats: PlatformStats | null;
  statsLoading: boolean;
  onNavigate: (page: AppPage, sectionId?: string) => void;
}

export function HomePage({ stats, statsLoading, onNavigate }: HomePageProps) {
  const capabilities = [
    {
      number: '01',
      title: 'AI-Assisted Threat Analysis',
      description:
        'Contextual natural-language evaluation inspects urgency, impersonation, and manipulation tactics inside suspicious messages.',
      icon: Brain,
    },
    {
      number: '02',
      title: 'Screenshot-Based Detection',
      description:
        'Upload screenshots of WhatsApp chats, SMS alerts, or payment requests. OCR extracts the text securely in memory for scanning.',
      icon: ScanText,
    },
    {
      number: '03',
      title: 'Suspicious Message Analysis',
      description:
        'Deterministic cybersecurity rules flag OTP solicitation, UPI receive traps, upfront fee demands, and deceptive phrasing.',
      icon: ShieldAlert,
    },
    {
      number: '04',
      title: 'URL Reputation Checking',
      description:
        'Inspects URL shorteners, punycode lookalikes, risky TLDs, DNS records, and external threat intelligence feeds without opening the link.',
      icon: Globe,
    },
    {
      number: '05',
      title: 'Easy-to-Understand Reports',
      description:
        'Clear risk scores from 0–100, highlighted warning signs, honest service statuses, and actionable safety next steps with PDF export.',
      icon: FileText,
    },
  ];

  const workflowSteps = [
    {
      step: '01',
      title: 'Select Suspected Cybercrime',
      body: 'Choose from 10 everyday fraud categories including phishing, OTP scams, UPI collect traps, and fake bank alerts.',
    },
    {
      step: '02',
      title: 'Compare With Realistic Example',
      body: 'Inspect a labeled fictional educational simulation to recognize common psychological pressure and red flags.',
    },
    {
      step: '03',
      title: 'Submit Screenshot, Text, or Link',
      body: 'Upload a PNG/JPG screenshot for OCR, paste message text, or submit a suspicious URL safely without visiting it.',
    },
    {
      step: '04',
      title: 'Review Transparent Security Report',
      body: 'See exact findings from rule checks, AI analysis, and configured threat feeds along with clear recommended actions.',
    },
  ];

  return (
    <div className="relative z-10">
      {/* HERO SECTION */}
      <section className="mx-auto max-w-[1280px] px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <p className="mb-4 text-sm font-medium tracking-wide text-cyan-300">
              AI-Powered Cyber Crime Detection &amp; Awareness Platform
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.5rem] [text-wrap:balance]">
              YOUR DIGITAL WORLD.{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
                OUR CYBER SHIELD.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Detect. Analyze. Protect. Identify cyber threats before they become your next victim.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-semibold text-[#07111F] transition-all hover:bg-cyan-300 hover:shadow-[0_0_26px_rgba(0,229,255,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Analyze a Threat
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-[#0D1B2A]/80 px-6 py-3.5 text-sm font-semibold text-cyan-200 transition-all hover:border-cyan-300 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Cyber Threats
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <CyberShieldHero />
          </motion.div>
        </div>

        {/* REAL PLATFORM STATISTICS STRIP */}
        <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="cyber-glass rounded-xl p-6">
            <p className="text-xs font-medium text-slate-400">
              Cyber Threats Analyzed by Application
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-cyan-300 tabular-nums">
              {statsLoading ? '—' : stats?.totalAnalyses ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Live recorded count from platform database
            </p>
          </div>

          <div className="cyber-glass rounded-xl p-6">
            <p className="text-xs font-medium text-slate-400">
              Supported Threat Categories
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
              {statsLoading ? '—' : stats?.supportedCategories ?? 10}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Phishing, OTP, UPI, banking, jobs, links &amp; more
            </p>
          </div>

          <div className="cyber-glass rounded-xl p-6">
            <p className="text-xs font-medium text-slate-400">
              Detection Services Integrated
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-violet-300 tabular-nums">
              {statsLoading ? '—' : stats?.integratedServices ?? 5}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              OCR, AI NLP, URL reputation, domain intel &amp; rules
            </p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="border-t border-cyan-500/10 bg-[#0D1B2A]/40 py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-cyan-300">How It Works</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl [text-wrap:balance]">
              Four Clear Steps From Suspicion to Clarity
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map((item) => (
              <div
                key={item.step}
                className="cyber-glass-subtle flex flex-col justify-between rounded-xl p-6 transition-colors hover:border-cyan-400/35"
              >
                <div>
                  <span className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
                    {item.step}.
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CYBER SURAKSHA SECTION */}
      <section className="py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-violet-300">Core Capabilities</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
                Why Cyber Suraksha?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse All 10 Threat Categories
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((cap, index) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.number}
                  className={`cyber-glass rounded-xl p-6 transition-all hover:border-cyan-400/40 ${
                    index === 0 ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                      {cap.number}
                    </span>
                    <Icon className="h-5 w-5 text-cyan-300" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold text-white">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{cap.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT & REPORTING GUIDANCE */}
      <section id="about" className="border-t border-cyan-500/10 bg-[#0D1B2A]/45 py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="cyber-glass rounded-2xl p-8 sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <div className="flex items-center gap-2.5 text-sm font-medium text-cyan-300">
                  <Shield className="h-4 w-4" />
                  <span>About Cyber Suraksha &amp; National Cyber Helpline</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                  Transparent Threat Verification Before You Click or Pay
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Cyber Suraksha combines deterministic pattern rules, OCR screenshot text extraction,
                  server-side AI analysis, and URL threat intelligence—while always distinguishing
                  between real API verdicts and local checks. If you suspect active financial cyber
                  fraud in India, dial <strong className="font-mono text-cyan-300">1930</strong> immediately
                  or file a complaint on the official portal{' '}
                  <strong className="text-white">cybercrime.gov.in</strong>.
                </p>
              </div>
              <div className="flex flex-col gap-3 lg:col-span-4">
                <button
                  type="button"
                  onClick={() => onNavigate('awareness')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-[#07111F]/80 px-5 py-3 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/10 cursor-pointer"
                >
                  Open Cyber Awareness Center
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('analyze')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-[#07111F] transition-colors hover:bg-cyan-300 cursor-pointer"
                >
                  Start Threat Analysis
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
