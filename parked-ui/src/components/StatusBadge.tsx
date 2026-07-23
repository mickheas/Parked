import React from 'react';

export type StatusType = 'vacant' | 'caution' | 'occupied' | 'alert' | 'paid' | 'unpaid' | 'offline';

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  let dotColor = 'bg-[var(--ink-muted)]';
  let defaultLabel = 'Occupied';
  let badgeBorder = 'border-[var(--border)]';
  let badgeBg = 'bg-[var(--surface-sunken)]';

  switch (status) {
    case 'vacant':
      dotColor = 'bg-[var(--vacant)]';
      defaultLabel = 'Vacant';
      break;
    case 'caution':
    case 'unpaid':
      dotColor = 'bg-[var(--caution)]';
      defaultLabel = status === 'unpaid' ? 'Unpaid' : 'Pending';
      break;
    case 'occupied':
      dotColor = 'bg-[var(--ink-muted)]'; // Per §2.2, occupied is NOT red, full garage isn't an error
      defaultLabel = 'Occupied';
      break;
    case 'alert':
    case 'offline':
      dotColor = 'bg-[var(--alert)]';
      defaultLabel = status === 'offline' ? 'Offline' : 'Alert';
      break;
    case 'paid':
      dotColor = 'bg-[var(--vacant)]';
      defaultLabel = 'Paid';
      break;
  }

  const textLabel = label || defaultLabel;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${badgeBorder} ${badgeBg} text-[var(--ink)] ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${dotColor}`} />
      <span>{textLabel}</span>
    </span>
  );
}
