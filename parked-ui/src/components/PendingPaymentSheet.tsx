import React, { useEffect, useState } from 'react';
import { ShieldAlert, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';

interface PendingPaymentSheetProps {
  isOpen: boolean;
  buildingName: string;
  duration: string;
  amount: number;
  paymentMethod?: string;
  onApprove: () => void;
  onDecline: () => void;
}

export function PendingPaymentSheet({
  isOpen,
  buildingName = 'Kazanchis Plaza',
  duration = '00:42:17',
  amount = 84.00,
  paymentMethod = 'TeleBirr (•••• 4920)',
  onApprove,
  onDecline
}: PendingPaymentSheetProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(45);

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(45);
    const interval = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4">
      {/* Container: Bottom sheet on mobile, centered modal on desktop */}
      <div 
        className="w-full max-w-[440px] rounded-t-2xl sm:rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6 shadow-2xl animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-label="Pending exit payment authorization"
      >
        {/* Header with urgent barrier indicator */}
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--caution)] animate-pulse" />
            <span className="text-[12px] font-mono font-semibold tracking-wider text-[var(--caution)] uppercase">
              GATE EXIT PAYMENT REQUIRED
            </span>
          </div>
          <div className="font-mono text-[11px] text-[var(--ink-muted)]">
            Auto-decline in <span className="text-[var(--ink)] font-medium">{secondsLeft}s</span>
          </div>
        </div>

        {/* Location & Amount */}
        <div className="text-center space-y-2">
          <p className="text-[13px] text-[var(--ink-muted)]">{buildingName}</p>
          <div className="font-mono-data text-[42px] font-bold text-[var(--ink)] tracking-tight">
            ETB {amount.toFixed(2)}
          </div>
          <p className="text-[12px] font-mono text-[var(--ink-muted)]">
            Session duration: {duration}
          </p>
        </div>

        {/* Payment Method pill */}
        <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-sunken)] p-3 text-[13px]">
          <span className="text-[var(--ink-muted)]">Payment source</span>
          <span className="font-medium text-[var(--ink)]">{paymentMethod}</span>
        </div>

        {/* Action Buttons: Full width Signal Blue Approve + Ghost Decline */}
        <div className="space-y-2 pt-2">
          <button
            onClick={onApprove}
            className="w-full h-12 rounded-lg bg-[var(--signal)] text-white text-[15px] font-semibold flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition"
          >
            <span>Approve & Lift Gate</span>
            <ArrowRight size={16} />
          </button>
          
          <button
            onClick={onDecline}
            className="w-full h-10 rounded-lg text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-sunken)] transition"
          >
            Decline (Request Manual Verification)
          </button>
        </div>
      </div>
    </div>
  );
}
