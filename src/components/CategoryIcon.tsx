import {
  Briefcase,
  Fish,
  Headset,
  KeyRound,
  Landmark,
  Link2,
  QrCode,
  ShieldAlert,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';

export function CategoryIcon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  switch (name) {
    case 'Fish':
      return <Fish className={className} />;
    case 'KeyRound':
      return <KeyRound className={className} />;
    case 'QrCode':
      return <QrCode className={className} />;
    case 'Landmark':
      return <Landmark className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Users':
      return <Users className={className} />;
    case 'TrendingUp':
      return <TrendingUp className={className} />;
    case 'Trophy':
      return <Trophy className={className} />;
    case 'Headset':
      return <Headset className={className} />;
    case 'Link2':
      return <Link2 className={className} />;
    default:
      return <ShieldAlert className={className} />;
  }
}
