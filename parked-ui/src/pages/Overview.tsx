import React, { useState, useEffect, useRef } from 'react';
import { 
  Car, 
  Clock, 
  Camera,
  CreditCard, 
  ShieldAlert, 
  CheckCircle,
  ArrowRight,
  TrendingUp,
  UserCheck
} from 'lucide-react';
import { get, getCurrentUser, post } from '../lib/api';
import { Button } from '../components/Button';
import { Card, LoadingPage, ErrorBanner, EmptyState } from '../components/UI';
import { Input, Field } from '../components/FormPrimitives';

export default function Overview() {
  const user = getCurrentUser();
  const role = user?.role || 'Driver';

  if (role === 'Driver') {
    return <DriverOverview />;
  } else if (role === 'Guard') {
    return <GuardOverview />;
  } else {
    return <AdminOwnerOverview />;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin & Owner Overview
// ─────────────────────────────────────────────────────────────────────────────
interface MetricCardProps {
  title: string;
  value: string | number;
  sub: string;
  icon: any;
  trend?: string;
}

function MetricCard({ title, value, sub, icon: Icon, trend }: MetricCardProps) {
  return (
    <Card className="relative overflow-hidden space-y-3">
      <div className="flex items-center justify-between">
        <span className="section-title">{title}</span>
        <div className="p-2 rounded-[var(--radius-sm)] border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)', color: 'var(--ink)' }}>
          <Icon size={16} />
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-[26px] font-extrabold font-mono-data tracking-tight" style={{ color: 'var(--ink)' }}>{value}</span>
        {trend && (
          <span className="badge-success text-[10px]">
            <TrendingUp size={10} />
            {trend}
          </span>
        )}
      </div>
      <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>{sub}</p>
    </Card>
  );
}

function AdminOwnerOverview() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      const data = await get('/api/dashboard/metrics');
      setMetrics(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    window.addEventListener('refresh-dashboard-data', fetchMetrics);
    return () => window.removeEventListener('refresh-dashboard-data', fetchMetrics);
  }, []);

  if (loading) return <LoadingPage />;

  if (error) {
    return <ErrorBanner message={error} />;
  }

  const occupancyRate = metrics.totalSpaces > 0 
    ? Math.round((metrics.occupiedSpaces / metrics.totalSpaces) * 100) 
    : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 relative overflow-hidden">
        <div>
          <h2 className="text-[18px] font-bold tracking-tight" style={{ color: 'var(--ink)' }}>Platform Operations</h2>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>Real-time status of connected parking networks, cameras, and billing pipelines.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="dot-live" />
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink)' }}>All Systems Operational</span>
        </div>
      </Card>

      {/* Grid Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard 
          title="Occupied Spaces" 
          value={`${metrics.occupiedSpaces} / ${metrics.totalSpaces}`} 
          sub={`${occupancyRate}% current occupancy across all spots`} 
          icon={Car} 
        />
        <MetricCard 
          title="Total Revenue" 
          value={`${metrics.totalRevenue.toFixed(2)} ETB`} 
          sub="Automatically collected via Telebirr/CBE" 
          icon={CreditCard}
          trend="+12%" 
        />
        <MetricCard 
          title="Pending Payments" 
          value={`${metrics.pendingRevenue.toFixed(2)} ETB`} 
          sub="Unresolved exits awaiting driver balance" 
          icon={ShieldAlert} 
        />
        <MetricCard 
          title="Live Cameras" 
          value={`${metrics.onlineCameras} / ${metrics.totalCameras}`} 
          sub="Online CCTV license plate reader nodes" 
          icon={Camera} 
        />
      </div>

      {/* Analytics Visualization and Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="space-y-4">
            <h3 className="section-title">Building Occupancy Breakdown</h3>
            <div className="space-y-4">
              {metrics.buildings && metrics.buildings.length > 0 ? (
                metrics.buildings.map((b: any) => {
                  const pct = b.totalSpaces > 0 ? Math.round((b.occupiedSpaces / b.totalSpaces) * 100) : 0;
                  return (
                    <div key={b.id} className="space-y-1.5">
                      <div className="flex justify-between items-center text-[12px]">
                        <span className="font-semibold" style={{ color: 'var(--ink)' }}>{b.name}</span>
                        <span className="font-medium" style={{ color: 'var(--ink-muted)' }}>
                          {b.occupiedSpaces} / {b.totalSpaces} spots ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: 'var(--surface-sunken)' }}>
                        <div 
                          className="h-full rounded-full transition-all duration-500" 
                          style={{ width: `${pct}%`, background: 'var(--ink)' }} 
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>No buildings registered yet.</p>
              )}
            </div>
          </Card>

          {/* Recent sessions */}
          <Card className="p-0 overflow-hidden space-y-0">
            <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="section-title">Recent Parking Activity</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Plate</th>
                    <th>Building</th>
                    <th>Space</th>
                    <th>Duration</th>
                    <th>Cost</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.recentSessions && metrics.recentSessions.length > 0 ? (
                    metrics.recentSessions.map((s: any) => {
                      const dur = s.exitTimeUtc 
                        ? `${Math.round((new Date(s.exitTimeUtc).getTime() - new Date(s.entryTimeUtc).getTime()) / 60000)} min`
                        : 'Active';
                      return (
                        <tr key={s.id}>
                          <td className="font-mono-data font-bold text-[13px]" style={{ color: 'var(--ink)' }}>{s.vehiclePlate}</td>
                          <td style={{ color: 'var(--ink-muted)' }}>{s.buildingName}</td>
                          <td className="font-medium" style={{ color: 'var(--ink)' }}>{s.spaceNumber}</td>
                          <td style={{ color: 'var(--ink-muted)' }}>{dur}</td>
                          <td className="font-bold font-mono-data" style={{ color: 'var(--ink)' }}>{s.cost.toFixed(2)} ETB</td>
                          <td>
                            <span className={s.isPaid ? 'badge-success' : 'badge-warning'}>
                              {s.isPaid ? 'Paid' : 'Unpaid'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center p-4" style={{ color: 'var(--ink-muted)' }}>No recent sessions.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* System logs / Audit logs */}
        <Card className="h-fit space-y-4">
          <h3 className="section-title">System Audit Stream</h3>
          <div className="space-y-3">
            {metrics.recentLogs && metrics.recentLogs.length > 0 ? (
              metrics.recentLogs.map((log: any, index: number) => {
                const isPayment = log.eventType === 'PAYMENT';
                return (
                  <div key={index} className="flex gap-2.5 text-[12px]">
                    <div className="mt-0.5 shrink-0">
                      {isPayment ? (
                        <CheckCircle size={14} style={{ color: 'var(--vacant)' }} />
                      ) : (
                        <Clock size={14} style={{ color: 'var(--ink-muted)' }} />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <p className="leading-relaxed font-medium" style={{ color: 'var(--ink)' }}>{log.message}</p>
                      <span className="text-[10px] block" style={{ color: 'var(--ink-faint)' }}>
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>No audit logs reported.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Driver Overview
// ─────────────────────────────────────────────────────────────────────────────
function DriverOverview() {
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const timerRef = useRef<any>(null);

  const fetchDriverData = async () => {
    try {
      const [activeData, historyData, vehiclesData] = await Promise.all([
        get('/api/sessions/active'),
        get('/api/sessions/history'),
        get('/api/vehicles')
      ]);
      setActiveSessions(activeData || []);
      setHistory(historyData || []);
      setVehicles(vehiclesData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverData();
    timerRef.current = setInterval(fetchDriverData, 15000);
    return () => clearInterval(timerRef.current);
  }, []);

  if (loading) return <LoadingPage />;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Active Session Highlight */}
      {activeSessions.length > 0 ? (
        activeSessions.map((session: any) => {
          const elapsedMs = Date.now() - new Date(session.entryTimeUtc).getTime();
          const elapsedMin = Math.max(1, Math.floor(elapsedMs / 60000));
          return (
            <Card key={session.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
              <div className="space-y-3">
                <span className="badge-success">
                  <span className="dot-live" />
                  Active Parking Session
                </span>
                <div>
                  <h3 className="text-[18px] font-bold" style={{ color: 'var(--ink)' }}>Parked at {session.buildingName || 'Building'}</h3>
                  <p className="text-[12px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>Space {session.spaceNumber} &bull; Entered {new Date(session.entryTimeUtc).toLocaleTimeString()}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-8 pt-4 md:pt-0 border-t md:border-t-0 md:border-l pl-0 md:pl-8" style={{ borderColor: 'var(--border)' }}>
                <div>
                  <span className="section-title block mb-1">Elapsed Time</span>
                  <span className="text-[22px] font-extrabold font-mono-data tracking-tight" style={{ color: 'var(--ink)' }}>{elapsedMin} min</span>
                </div>
                <div>
                  <span className="section-title block mb-1">Current Cost</span>
                  <span className="text-[22px] font-extrabold font-mono-data tracking-tight" style={{ color: 'var(--vacant)' }}>{session.totalAmount.toFixed(2)} ETB</span>
                </div>
              </div>
            </Card>
          );
        })
      ) : (
        <Card subtle className="py-10 text-center max-w-xl mx-auto">
          <EmptyState
            icon={<Clock size={36} />}
            title="No Active Session"
            description="Drive to any participating location. Cameras will recognize your license plate and open the gate automatically."
            action={
              <a href="/dashboard/find-parking">
                <Button variant="primary" iconRight={<ArrowRight size={13} />}>
                  Find Nearby Parking
                </Button>
              </a>
            }
          />
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Vehicles list */}
        <Card className="h-fit space-y-4">
          <div className="flex justify-between items-center pb-2 divider">
            <h3 className="section-title">My Registered Plates</h3>
            <a href="/dashboard/vehicles" className="text-[12px] font-semibold hover:underline" style={{ color: 'var(--ink)' }}>Manage</a>
          </div>

          <div className="space-y-2.5">
            {vehicles.length > 0 ? (
              vehicles.map((v: any) => (
                <div key={v.id} className="flex justify-between items-center p-3 rounded-[var(--radius-md)] border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
                  <div className="space-y-0.5">
                    <span className="font-mono-data font-bold text-[13px]" style={{ color: 'var(--ink)' }}>{v.licensePlate}</span>
                    <span className="text-[10px] block" style={{ color: 'var(--ink-faint)' }}>Added {new Date(v.registeredAt).toLocaleDateString()}</span>
                  </div>
                  <span className={v.isVerified ? 'badge-success text-[10px]' : 'badge-warning text-[10px]'}>
                    {v.isVerified ? 'Verified' : 'Pending'}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>No vehicles registered yet.</p>
            )}
          </div>
        </Card>

        {/* History list */}
        <Card className="lg:col-span-2 p-0 overflow-hidden space-y-0">
          <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
            <h3 className="section-title">Parking History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Plate</th>
                  <th>Space</th>
                  <th>Exit Date</th>
                  <th>Cost</th>
                  <th>Invoice</th>
                </tr>
              </thead>
              <tbody>
                {history.length > 0 ? (
                  history.slice(0, 5).map((h: any) => (
                    <tr key={h.id}>
                      <td className="font-semibold" style={{ color: 'var(--ink)' }}>{h.buildingName}</td>
                      <td className="font-mono-data" style={{ color: 'var(--ink-muted)' }}>{h.vehiclePlate}</td>
                      <td style={{ color: 'var(--ink-muted)' }}>{h.spaceNumber}</td>
                      <td style={{ color: 'var(--ink-muted)' }}>
                        {h.exitTimeUtc ? new Date(h.exitTimeUtc).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="font-bold font-mono-data" style={{ color: 'var(--ink)' }}>{h.cost.toFixed(2)} ETB</td>
                      <td>
                        <span className={h.isPaid ? 'badge-success' : 'badge-error'}>
                          {h.isPaid ? 'Paid' : 'Unpaid'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center p-4" style={{ color: 'var(--ink-muted)' }}>No completed sessions.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Guard Overview (Gate monitor workspace)
// ─────────────────────────────────────────────────────────────────────────────
function GuardOverview() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [plate, setPlate] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchGuardData = async () => {
    try {
      const data = await get('/api/vehicles');
      setVehicles(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchGuardData();
  }, []);

  const handleRegisterOnSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      await post('/api/vehicles/guard-register', {
        licensePlate: plate.toUpperCase(),
        phone
      });
      setMsg(`Success: Vehicle ${plate.toUpperCase()} registered & verified on-site.`);
      setPlate('');
      setPhone('');
      fetchGuardData();
    } catch (err: any) {
      setMsg(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Onsite Registration Card */}
        <Card className="h-fit space-y-4">
          <div className="pb-2 divider">
            <h3 className="text-[16px] font-bold" style={{ color: 'var(--ink)' }}>Gate Arrival Registration</h3>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>Instantly register and verify a vehicle on-site.</p>
          </div>
          
          {msg && (
            <div className={msg.startsWith('Error') ? 'alert-error' : 'alert-success'}>
              {msg}
            </div>
          )}

          <form onSubmit={handleRegisterOnSite} className="space-y-4">
            <Field label="License Plate">
              <Input
                type="text"
                required
                placeholder="e.g. 2|AA|B01243"
                value={plate}
                onChange={e => setPlate(e.target.value)}
                className="font-mono-data"
              />
            </Field>
            
            <Field label="Driver Phone Number (Ethiopian format)">
              <Input
                type="tel"
                required
                placeholder="e.g. +251911223344"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="font-mono"
              />
            </Field>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              loading={loading}
            >
              Verify & Permit Access
            </Button>
          </form>
        </Card>

        {/* Live Logs / Recent Arrivals */}
        <Card className="h-fit space-y-4">
          <h3 className="section-title">Recent On-Site Registrations</h3>
          <div className="space-y-2.5">
            {vehicles.length > 0 ? (
              vehicles.slice(0, 6).map((v: any) => (
                <div key={v.id} className="flex justify-between items-center p-3 rounded-[var(--radius-md)] border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
                  <div className="space-y-0.5">
                    <span className="font-mono-data font-bold text-[13px]" style={{ color: 'var(--ink)' }}>{v.licensePlate}</span>
                    <span className="text-[10px] block" style={{ color: 'var(--ink-faint)' }}>Verified on-site</span>
                  </div>
                  <UserCheck size={18} style={{ color: 'var(--vacant)' }} />
                </div>
              ))
            ) : (
              <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>No recent arrivals logged.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
