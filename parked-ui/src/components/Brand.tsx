import { Link } from 'react-router-dom';

export function ParkedMark({ className = '' }: { className?: string }) {
  return (
    <span className={`parked-mark ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
      </svg>
    </span>
  );
}

export function ParkedBrand({ compact = false, to = '/' }: { compact?: boolean; to?: string }) {
  return (
    <Link to={to} className="brand" aria-label="Parked home">
      <ParkedMark />
      {!compact && <span>parked</span>}
    </Link>
  );
}
