import { Link } from 'react-router-dom';

export function ParkedMark({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 100 100" 
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block flex-shrink-0 ${className}`}
      aria-label="Parked Logo"
    >
      {/* Badge fill uses current ink color for theme awareness */}
      <rect x="0" y="0" width="100" height="100" rx="14" fill="currentColor" className="text-[var(--ink)]" />
      
      {/* Inset border with barrier arm gap — uses void to contrast against ink */}
      <path 
        d="M16,10 H84 A6,6 0 0,1 90,16 V84 A6,6 0 0,1 84,90 H56 M44,90 H16 A6,6 0 0,1 10,84 V16 A6,6 0 0,1 16,10 Z"
        fill="none" 
        stroke="var(--void)" 
        strokeWidth="6" 
        strokeLinecap="round"
      />
      
      {/* Geometric P glyph */}
      <path 
        d="M36,28 V72 M36,28 H56 A12,12 0 0,1 56,52 H36"
        fill="none" 
        stroke="var(--void)" 
        strokeWidth="6"
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ParkedBrand({ compact = false, to = '/', markSize = 24 }: { compact?: boolean; to?: string; markSize?: number }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 text-[var(--ink)] font-semibold tracking-tight hover:opacity-80 transition-opacity" aria-label="Parked home">
      <ParkedMark size={markSize} />
      {!compact && <span className="text-[15px] font-semibold tracking-[-0.02em]">Parked</span>}
    </Link>
  );
}
