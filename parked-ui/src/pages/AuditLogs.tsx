import { useState, useEffect } from 'react';
import { ScrollText, Activity, CreditCard, LogIn, LogOut, Clock } from 'lucide-react';
import { get } from '../lib/api';

export default function AuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      // Pull recent logs from dashboard metrics summary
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

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold tracking-tight">System Audit Stream</h2>
        <p className="text-xs text-muted-foreground">Historical records of automated entry detection matches, payment settlements, and OCR confirmations.</p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive max-w-xl">
          {error}
        </div>
      )}

      {/* Logs Container */}
      <div className="bg-card/40 border border-border rounded-2xl overflow-hidden backdrop-blur-md">
        <div className="p-6 border-b border-border flex items-center gap-2 bg-card/60">
          <Activity size={16} className="text-muted-foreground" />
          <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Live Security Operations Logs</h3>
        </div>
        
        <div className="divide-y divide-border/60">
          {logs.length > 0 ? (
            logs.map((log, index) => {
              const type = log.eventType || 'INFO';
              const isPayment = type === 'PAYMENT';
              const isExit = type === 'EXIT';
              const isEntry = type === 'ENTRY';

              return (
                <div key={index} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-muted/10 transition-colors">
                  {/* Event Type Icon badge */}
                  <div className="shrink-0 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      isPayment ? 'bg-green-500/10 text-green-500' :
                      isExit ? 'bg-yellow-500/10 text-yellow-500' :
                      isEntry ? 'bg-blue-500/10 text-blue-500' : 'bg-muted text-muted-foreground'
                    }`}>
                      {isPayment ? <CreditCard size={14} /> :
                       isExit ? <LogOut size={14} /> :
                       isEntry ? <LogIn size={14} /> : <ScrollText size={14} />}
                    </div>

                    <span className="sm:hidden font-mono text-[9px] font-bold uppercase tracking-wider block bg-foreground/10 px-1.5 py-0.5 rounded text-foreground">
                      {type}
                    </span>
                  </div>

                  {/* Message details */}
                  <div className="flex-1 space-y-1">
                    <p className="text-xs text-foreground/90 font-medium leading-relaxed">{log.message}</p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <Clock size={10} />
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Desktop event type badge */}
                  <span className="hidden sm:inline-block font-mono text-[9px] font-bold uppercase tracking-wider bg-foreground/5 px-2 py-0.75 rounded border border-border text-foreground">
                    {type}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No audit logs captured.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
