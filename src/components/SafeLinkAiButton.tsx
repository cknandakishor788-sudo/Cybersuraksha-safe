import { ExternalLink } from 'lucide-react';

interface SafeLinkAiButtonProps {
  variant?: 'primary' | 'secondary';
  className?: string;
}

export const SAFELINK_AI_URL = 'https://safelinkai.lovable.app/auth';

export function SafeLinkAiButton({ variant = 'secondary', className = '' }: SafeLinkAiButtonProps) {
  const styleClass =
    variant === 'primary'
      ? 'bg-violet-500 text-white hover:bg-violet-400 shadow-[0_0_22px_rgba(139,92,246,0.3)]'
      : 'border border-violet-400/45 bg-violet-500/12 text-violet-100 hover:border-violet-300 hover:bg-violet-500/20';

  return (
    <a
      href={SAFELINK_AI_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 whitespace-nowrap shrink-0 ${styleClass} ${className}`}
    >
      Check Safety with SafeLink AI
      <ExternalLink className="h-4 w-4 shrink-0" />
    </a>
  );
}
