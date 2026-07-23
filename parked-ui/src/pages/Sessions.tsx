import { useState, useEffect } from 'react';
import { History, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { get, getCurrentUser } from '../lib/api';
import { Card, LoadingPage, ErrorBanner, EmptyState } from '../components/UI';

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
        const [active, history] = await Promise.all([
          get('/api/sessions/active'),
          get('/api/sessions/history')
        ]);
        data = [...(active || []), ...(history || [])];
      } else {
        const metrics = await get('/api/dashboard/metrics');
        data = metrics.recentSessions || [];
      }
      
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

  if (loading) return <LoadingPage />;

  const filteredSessions = sessions.filter(s => {
    if (activeTab === 'active') return s.exitTimeUtc === null;
    if (activeTab === 'completed') return s.exitTimeUtc !== null;
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title">Parking Sessions</h2>
          <p className="page-sub">Detailed history of automated plate entries, departure timestamps, and billing statuses.</p>
        </div>

        <div className="flex p-1 rounded-[var(--radius-sm)] shrink-0 border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
          {(['all', 'active', 'completed'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-[var(--radius-sm)] text-[11px] font-semibold uppercase tracking-wider transition capitalize ${
                activeTab === tab 
                  ? 'btn-primary' 
                  : 'btn-ghost'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>License Plate</th>
                <th>Building Name</th>
                <th>Parking Space</th>
                <th>Entry Time</th>
                <th>Exit Time</th>
                <th>Amount Charged</th>
                <th>Invoice Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSessions.length > 0 ? (
                filteredSessions.map(s => {
                  const durationMs = s.exitTimeUtc 
                    ? new Date(s.exitTimeUtc).getTime() - new Date(s.entryTimeUtc).getTime()
                    : Date.now() - new Date(s.entryTimeUtc).getTime();
                  const durationMin = Math.max(1, Math.round(durationMs / 60000));

                  return (
                    <tr key={s.id}>
                      <td className="font-mono-data font-bold text-[13px]" style={{ color: 'var(--ink)' }}>{s.vehiclePlate}</td>
                      <td style={{ color: 'var(--ink-muted)' }}>{s.buildingName}</td>
                      <td className="font-medium" style={{ color: 'var(--ink)' }}>{s.spaceNumber}</td>
                      <td style={{ color: 'var(--ink-muted)' }}>
                        {new Date(s.entryTimeUtc).toLocaleString()}
                      </td>
                      <td style={{ color: 'var(--ink-muted)' }}>
                        {s.exitTimeUtc ? new Date(s.exitTimeUtc).toLocaleString() : (
                          <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--vacant)' }}>
                            <span className="dot-live" />
                            Active ({durationMin}m)
                          </span>
                        )}
                      </td>
                      <td className="font-bold font-mono-data" style={{ color: 'var(--ink)' }}>
                        {s.cost.toFixed(2)} ETB
                      </td>
                      <td>
                        <span className={s.isPaid ? 'badge-success' : s.exitTimeUtc === null ? 'badge-info' : 'badge-error'}>
                          {s.isPaid ? (
                            <>
                              <CheckCircle2 size={11} />
                              <span>Paid</span>
                            </>
                          ) : s.exitTimeUtc === null ? (
                            <>
                              <Clock size={11} />
                              <span>Accruing</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle size={11} />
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
                  <td colSpan={7} className="p-0">
                    <EmptyState icon={<History size={32} />} title="No sessions match selection." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
