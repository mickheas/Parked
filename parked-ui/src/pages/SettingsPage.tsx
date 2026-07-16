import React, { useState } from 'react';
import { Clock, HelpCircle, Loader2, Cpu } from 'lucide-react';

export default function SettingsPage() {
  const [gracePeriod] = useState('5');
  const [ocrThreshold, setOcrThreshold] = useState('80');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    }, 1000);
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Platform Configurations</h2>
        <p className="text-xs text-muted-foreground">Adjust security bounds, grace windows, and automated processing constants.</p>
      </div>

      {success && (
        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-xs text-green-500 font-semibold text-center max-w-xl">
          Settings updated successfully!
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <form onSubmit={handleSubmit} className="md:col-span-2 space-y-6 bg-card/40 border border-border p-6 md:p-8 rounded-2xl backdrop-blur-md">
          {/* General info */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground pb-2 border-b border-border/60">
              System Rules & Constants
            </h3>

            {/* Grace period (readonly/fixed as per specifications) */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Clock size={14} className="text-muted-foreground" />
                  <span>Globally Fixed Grace Period (Minutes)</span>
                </label>
                <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Locked Configuration</span>
              </div>
              <input
                type="text"
                readOnly
                value={`${gracePeriod} Minutes`}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-muted/30 outline-none text-xs text-muted-foreground cursor-default font-mono"
              />
              <p className="text-[9px] text-muted-foreground leading-normal">
                As per system requirements, the first 5 minutes of parking are globally free of charge. Charges start accruing block-by-block immediately after.
              </p>
            </div>

            {/* OCR Threshold */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Cpu size={14} className="text-muted-foreground" />
                <span>OCR Camera Confidence Threshold (%)</span>
              </label>
              <input
                type="number"
                min="50"
                max="100"
                required
                value={ocrThreshold}
                onChange={e => setOcrThreshold(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all font-mono"
              />
              <p className="text-[9px] text-muted-foreground leading-normal">
                Confidence percentage required for automated gate entry permits. Fits below this threshold trigger OcrFailed events for manual gate validation review.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <span>Apply Adjustments</span>}
          </button>
        </form>

        {/* Sidebar Help */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-card/45 border border-border p-6 rounded-2xl backdrop-blur-md space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <HelpCircle size={16} />
              <span>Reference Help</span>
            </h3>

            <div className="text-xs text-muted-foreground leading-relaxed space-y-3">
              <p>
                <strong>Ethiopian Plate Codes:</strong> Automated LPR recognizes Code 2 (Private), Code 3 (Business), and other regional Ethiopian standards.
              </p>
              <p>
                <strong>Billing Blocks:</strong> Pricing calculation is rounded up to the nearest 30-minute block (e.g. 20 ETB per 30 minutes).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

