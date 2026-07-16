import { useState, useEffect } from 'react';
import { History, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { get, getCurrentUser } from '../lib/api';

export default function Sessions() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'completed'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const user = getCurrentUser();
  const role = user?.role || 'Driver';

  const fetchSessions = async () => {
    try {
      let data: any[] = [];
      if (role === 'Driver') {
        // Driver fetches their own active + history
        const [active, history] = await Promise.all([
          get('/api/sessions/active'),
          get('/api/sessions/history')
        ]);
        data = [...(active || []), ...(history || [])];
      } else {
        // Owner/Admin fetches from the general metrics or general list
        // For simplicity, dashboard metrics returned recent sessions, 
        // we can fetch all sessions by building or load from metrics directly
        const metrics = await get('/api/dashboard/metrics');
        data = metrics.recentSessions || [];
      }
      
      // Sort by entry time descending
      data.sort((a, b) => new Date(b.entryTimeUtc).getTime() - new Date(a.entryTimeUtc).getTime());
      setSessions(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch sessions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
      </div>
    );
  }

  const filteredSessions = sessions.filter(s => {
    if (activeTab === 'active') return s.exitTimeUtc === null;
    if (activeTab === 'completed') return s.exitTimeUtc !== null;
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Parking Sessions</h2>
          <p className="text-xs text-muted-foreground">Detailed history of automated plate entries, departure timestamps, and billing statuses.</p>
        </div>

        <div className="flex bg-card/45 border border-border p-1 rounded-xl shrink-0">
          {(['all', 'active', 'completed'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all capitalize ${
                activeTab === tab 
                  ? 'bg-foreground text-background shadow-md' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive max-w-xl">
          {error}
        </div>
      )}

      {/* Sessions Table */}
      <div className="bg-card/40 border border-border rounded-2xl overflow-hidden backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-muted-foreground font-semibold bg-muted/20">
                <th className="p-4">License Plate</th>
                <th className="p-4">Building Name</th>
                <th className="p-4">Parking Space</th>
                <th className="p-4">Entry Time</th>
                <th className="p-4">Exit Time</th>
                <th className="p-4">Amount Charged</th>
                <th className="p-4">Invoice Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredSessions.length > 0 ? (
                filteredSessions.map(s => {
                  const durationMs = s.exitTimeUtc 
                    ? new Date(s.exitTimeUtc).getTime() - new Date(s.entryTimeUtc).getTime()
                    : Date.now() - new Date(s.entryTimeUtc).getTime();
                  const durationMin = Math.max(1, Math.round(durationMs / 60000));

                  return (
                    <tr key={s.id} className="hover:bg-muted/10">
                      <td className="p-4 font-mono font-bold text-foreground tracking-wide">{s.vehiclePlate}</td>
                      <td className="p-4 text-muted-foreground">{s.buildingName}</td>
                      <td className="p-4 font-medium text-foreground">{s.spaceNumber}</td>
                      <td className="p-4 text-muted-foreground">
                        {new Date(s.entryTimeUtc).toLocaleString()}
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {s.exitTimeUtc ? new Date(s.exitTimeUtc).toLocaleString() : (
                          <span className="flex items-center gap-1 text-green-500 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                            Active ({durationMin}m)
                          </span>
                        )}
                      </td>
                      <td className="p-4 font-bold text-foreground">
                        {s.cost.toFixed(2)} ETB
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold ${
                          s.isPaid 
                            ? 'bg-green-500/10 text-green-500' 
                            : s.exitTimeUtc === null ? 'bg-blue-500/10 text-blue-500' : 'bg-red-500/10 text-red-500'
                        }`}>
                          {s.isPaid ? (
                            <>
                              <CheckCircle2 size={10} />
                              <span>Paid</span>
                            </>
                          ) : s.exitTimeUtc === null ? (
                            <>
                              <Clock size={10} />
                              <span>Accruing</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle size={10} />
                              <span>Unpaid</span>
                            </>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    <History className="mx-auto mb-3 opacity-40" size={28} />
                    <span>No sessions match selection.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
