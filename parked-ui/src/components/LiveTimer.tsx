import React, { useEffect, useState } from 'react';

interface LiveTimerProps {
  startTime: Date;
  ratePerHour: number;
  gracePeriodMinutes?: number;
  locationName?: string;
  slotNumber?: string;
}

export function LiveTimer({
  startTime,
  ratePerHour = 20,
  gracePeriodMinutes = 5,
  locationName = 'Kazanchis Plaza',
  slotNumber = 'Level 2, B-14'
}: LiveTimerProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    const updateElapsed = () => {
      const seconds = Math.max(0, Math.floor((Date.now() - startTime.getTime()) / 1000));
      setElapsedSeconds(seconds);
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  const formattedTime = [
    hours.toString().padStart(2, '0'),
    minutes.toString().padStart(2, '0'),
    seconds.toString().padStart(2, '0')
  ].join(':');

  const isGracePeriod = elapsedSeconds < gracePeriodMinutes * 60;
  
  // Calculate cost rounded to 0.50 ETB step after grace period
  const billableHours = isGracePeriod ? 0 : Math.max(0.25, elapsedSeconds / 3600);
  const totalCost = (billableHours * ratePerHour).toFixed(2);

  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-sm">
      {/* Top status indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="pulse-dot-ring absolute inline-flex h-full w-full rounded-full bg-[var(--signal)]" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--signal)]" />
          </span>
          <span className="font-mono text-[11px] font-semibold tracking-wider uppercase text-[var(--signal)]">
            LIVE SESSION
          </span>
        </div>
        <span className="text-[12px] text-[var(--ink-muted)]">
          Rate ETB {ratePerHour}/hr
        </span>
      </div>

      {/* Location */}
      <div>
        <h4 className="text-[16px] font-semibold text-[var(--ink)]">{locationName}</h4>
        <p className="text-[13px] text-[var(--ink-muted)]">{slotNumber}</p>
      </div>

      {/* Timer & Cost display in Geist Mono */}
      <div className="pt-2 pb-1 border-y border-[var(--border)] grid grid-cols-2 gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">Duration</p>
          <p className="font-mono-data text-[28px] font-medium tracking-tight text-[var(--ink)]">
            {formattedTime}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">Running Cost</p>
          {isGracePeriod ? (
            <p className="font-mono-data text-[20px] font-medium text-[var(--ink-muted)] pt-1">
              ETB 0.00 <span className="text-[12px] font-sans font-normal text-[var(--caution)]">· grace period</span>
            </p>
          ) : (
            <p className="font-mono-data text-[28px] font-medium tracking-tight text-[var(--ink)]">
              ETB {totalCost}
            </p>
          )}
        </div>
      </div>

      {/* Footer Meta */}
      <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)]">
        <span>Entered {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        <span>Grace period: {gracePeriodMinutes}m</span>
      </div>
    </div>
  );
}
