import { useState, useEffect } from 'react';
import { ScrollText, Activity, CreditCard, LogIn, LogOut, Clock } from 'lucide-react';
import { get } from '../lib/api';
import { Card, LoadingPage, ErrorBanner, EmptyState } from '../components/UI';

export default function AuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      const data = await get('/api/dashboard/metrics');
      setLogs(data.recentLogs || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  if (loading) return <LoadingPage />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title">System Audit Stream</h2>
          <p className="page-sub">Historical records of automated entry detection matches, payment settlements, and OCR confirmations.</p>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)', background: 'var(--surface-sunken)' }}>
          <Activity size={15} style={{ color: 'var(--ink-muted)' }} />
          <h3 className="section-title">Live Security Operations Logs</h3>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {logs.length > 0 ? (
            logs.map((log, index) => {
              const type = log.eventType || 'INFO';
              const isPayment = type === 'PAYMENT';
              const isExit = type === 'EXIT';
              const isEntry = type === 'ENTRY';

              return (
                <div key={index} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-[var(--surface-sunken)] transition">
                  <div className="shrink-0 flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center"
                      style={{
                        background: isPayment ? 'rgba(34,197,94,0.12)' : isExit ? 'rgba(245,158,11,0.12)' : isEntry ? 'rgba(59,130,246,0.12)' : 'var(--surface-sunken)',
                        color: isPayment ? 'var(--vacant)' : isExit ? 'var(--caution)' : isEntry ? 'var(--signal)' : 'var(--ink-muted)'
                      }}
                    >
                      {isPayment ? <CreditCard size={14} /> : isExit ? <LogOut size={14} /> : isEntry ? <LogIn size={14} /> : <ScrollText size={14} />}
                    </div>

                    <span className="sm:hidden font-mono text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: 'var(--surface-sunken)', color: 'var(--ink)' }}>
                      {type}
                    </span>
                  </div>

                  <div className="flex-1 space-y-1">
                    <p className="text-[13px] font-medium leading-relaxed" style={{ color: 'var(--ink)' }}>{log.message}</p>
                    <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      <Clock size={11} />
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                  </div>

                  <span
                    className="hidden sm:inline-block font-mono text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border"
                    style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                  >
                    {type}
                  </span>
                </div>
              );
            })
          ) : (
            <EmptyState icon={<ScrollText size={32} />} title="No audit logs captured" />
          )}
        </div>
      </Card>
    </div>
  );
}
