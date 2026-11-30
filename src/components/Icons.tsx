import { Facebook, Github, Globe, GraduationCap, Linkedin, Mail } from 'lucide-react';
import type { ProfileLink } from '@/lib/site/schema';

/** ORCID's "iD" mark, drawn in the same line style as the other icons. */
function Orcid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M8.5 10v7M8.5 7v.01M12 10v7h2a3.5 3.5 0 0 0 0-7z" />
    </svg>
  );
}

const ICONS = {
  mail: Mail,
  github: Github,
  linkedin: Linkedin,
  facebook: Facebook,
  scholar: GraduationCap,
  orcid: Orcid,
  website: Globe,
};

export function LinkIcon({ icon, className }: { icon: ProfileLink['icon']; className?: string }) {
  const Icon = ICONS[icon] || Globe;
  return <Icon aria-hidden="true" className={className} />;
}
