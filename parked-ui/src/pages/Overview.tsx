import { useState, useEffect, useRef } from 'react';
import { 
  Building2, 
  Car, 
  Clock, 
  Camera,
  CreditCard, 
  ShieldAlert, 
  Activity, 
  MapPin, 
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  UserCheck
} from 'lucide-react';
import { get, getCurrentUser, post } from '../lib/api';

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
    <div className="bg-card/40 border border-border p-6 rounded-2xl relative overflow-hidden backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</span>
        <div className="p-2 rounded-lg bg-foreground/5 text-foreground">
          <Icon size={18} />
        </div>
      </div>
      <div className="flex items-baseline gap-2.5">
        <span className="text-3xl font-extrabold tracking-tight">{value}</span>
        {trend && (
          <span className="text-[10px] font-bold text-green-500 bg-green-500/10 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
            <TrendingUp size={10} />
            {trend}
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground mt-2">{sub}</p>
    </div>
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
    // Listen for custom seeding refresh events
    window.addEventListener('refresh-dashboard-data', fetchMetrics);
    return () => window.removeEventListener('refresh-dashboard-data', fetchMetrics);
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl border border-destructive/20 bg-destructive/10 text-center max-w-xl mx-auto my-12">
        <h3 className="font-bold text-lg text-destructive mb-2">Dashboard Error</h3>
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  const occupancyRate = metrics.totalSpaces > 0 
    ? Math.round((metrics.occupiedSpaces / metrics.totalSpaces) * 100) 
    : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-8 rounded-3xl border border-border bg-card/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-primary/5 rounded-full blur-[60px] pointer-events-none" />
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-1">Platform Operations</h2>
          <p className="text-xs text-muted-foreground">Real-time status of connected parking networks, cameras, and billing pipelines.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider">All Systems Operational</span>
        </div>
      </div>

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
        {/* Occupancy and occupancy visualization */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card/40 border border-border p-6 rounded-2xl">
            <h3 className="font-bold text-sm uppercase tracking-wider mb-6 text-muted-foreground">Building Occupancy Breakdown</h3>
            <div className="space-y-5">
              {metrics.buildings && metrics.buildings.length > 0 ? (
                metrics.buildings.map((b: any) => {
                  const pct = b.totalSpaces > 0 ? Math.round((b.occupiedSpaces / b.totalSpaces) * 100) : 0;
                  return (
                    <div key={b.id} className="space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground">{b.name}</span>
                        <span className="text-muted-foreground font-medium">
                          {b.occupiedSpaces} / {b.totalSpaces} spots ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-foreground rounded-full transition-all duration-500" 
                          style={{ width: `${pct}%` }} 
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted-foreground">No buildings registered yet.</p>
              )}
            </div>
          </div>

          {/* Recent sessions */}
          <div className="bg-card/40 border border-border p-6 rounded-2xl">
            <h3 className="font-bold text-sm uppercase tracking-wider mb-6 text-muted-foreground">Recent Parking Activity</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground font-semibold">
                    <th className="pb-3">Plate</th>
                    <th className="pb-3">Building</th>
                    <th className="pb-3">Space</th>
                    <th className="pb-3">Duration</th>
                    <th className="pb-3">Cost</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {metrics.recentSessions && metrics.recentSessions.length > 0 ? (
                    metrics.recentSessions.map((s: any) => {
                      const dur = s.exitTimeUtc 
                        ? `${Math.round((new Date(s.exitTimeUtc).getTime() - new Date(s.entryTimeUtc).getTime()) / 60000)} min`
                        : 'Active';
                      return (
                        <tr key={s.id} className="hover:bg-muted/10">
                          <td className="py-3 font-mono font-semibold">{s.vehiclePlate}</td>
                          <td className="py-3 text-muted-foreground">{s.buildingName}</td>
                          <td className="py-3 font-medium">{s.spaceNumber}</td>
                          <td className="py-3 text-muted-foreground">{dur}</td>
                          <td className="py-3 font-bold">{s.cost.toFixed(2)} ETB</td>
                          <td className="py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                              s.isPaid ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                            }`}>
                              {s.isPaid ? 'Paid' : 'Unpaid'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-muted-foreground">No recent sessions.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* System logs / Audit logs */}
        <div className="bg-card/40 border border-border p-6 rounded-2xl h-fit">
          <h3 className="font-bold text-sm uppercase tracking-wider mb-6 text-muted-foreground">System Audit Stream</h3>
          <div className="space-y-4">
            {metrics.recentLogs && metrics.recentLogs.length > 0 ? (
              metrics.recentLogs.map((log: any, index: number) => {
                const isPayment = log.eventType === 'PAYMENT';
                return (
                  <div key={index} className="flex gap-3 text-xs">
                    <div className="mt-0.5">
                      {isPayment ? (
                        <CheckCircle size={14} className="text-green-500" />
                      ) : (
                        <Clock size={14} className="text-muted-foreground" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className="leading-relaxed text-foreground/90">{log.message}</p>
                      <span className="text-[10px] text-muted-foreground block">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-muted-foreground">No audit logs reported.</p>
            )}
          </div>
        </div>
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

  // For active session ticket pricing refresh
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

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Active Session Highlight (Premium widget!) */}
      {activeSessions.length > 0 ? (
        activeSessions.map((session: any) => {
          const elapsedMs = Date.now() - new Date(session.entryTimeUtc).getTime();
          const elapsedMin = Math.max(1, Math.floor(elapsedMs / 60000));
          return (
            <div key={session.id} className="p-8 rounded-3xl border border-border bg-card/20 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl shadow-black/5">
              <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-primary/5 rounded-full blur-[60px] pointer-events-none" />
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-[10px] font-bold text-green-500 uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  Active Parking Session
                </span>
                <div>
                  <h3 className="text-xl font-bold text-foreground">Parked at {session.buildingName || 'Building'}</h3>
                  <p className="text-xs text-muted-foreground">Space {session.spaceNumber} &bull; Entered {new Date(session.entryTimeUtc).toLocaleTimeString()}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-8 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-8">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">Elapsed Time</span>
                  <span className="text-2xl font-extrabold tracking-tight">{elapsedMin} min</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">Current Cost</span>
                  <span className="text-2xl font-extrabold tracking-tight text-green-500">{session.totalAmount.toFixed(2)} ETB</span>
                </div>
              </div>
            </div>
          );
        })
      ) : (
        <div className="p-8 rounded-3xl border border-border bg-card/10 relative overflow-hidden text-center max-w-xl mx-auto py-12">
          <Clock className="mx-auto text-muted-foreground mb-4" size={32} />
          <h3 className="font-bold text-lg mb-1">No Active Session</h3>
          <p className="text-xs text-muted-foreground mb-6">Drive to any participating location. Cameras will recognize your license plate and open the gate automatically.</p>
          <a href="/dashboard/find-parking" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-colors">
            <span>Find Nearby Parking</span>
            <ArrowRight size={12} />
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Vehicles list */}
        <div className="bg-card/40 border border-border p-6 rounded-2xl h-fit">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">My Registered Plates</h3>
            <a href="/dashboard/vehicles" className="text-xs font-semibold text-foreground hover:underline">Manage</a>
          </div>

          <div className="space-y-3.5">
            {vehicles.length > 0 ? (
              vehicles.map((v: any) => (
                <div key={v.id} className="flex justify-between items-center p-3.5 rounded-xl border border-border/60 bg-card/20">
                  <div className="space-y-1">
                    <span className="font-mono font-bold text-foreground text-sm tracking-wide">{v.licensePlate}</span>
                    <span className="text-[10px] text-muted-foreground block">Added {new Date(v.registeredAt).toLocaleDateString()}</span>
                  </div>
                  <span className={`inline-flex px-2 py-0.5 rounded text-[9px] font-bold ${
                    v.isVerified ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                  }`}>
                    {v.isVerified ? 'Verified' : 'Pending'}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">No vehicles registered yet.</p>
            )}
          </div>
        </div>

        {/* History list */}
        <div className="lg:col-span-2 bg-card/40 border border-border p-6 rounded-2xl">
          <h3 className="font-bold text-sm uppercase tracking-wider mb-6 text-muted-foreground">Parking History</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-muted-foreground font-semibold">
                  <th className="pb-3">Location</th>
                  <th className="pb-3">Plate</th>
                  <th className="pb-3">Space</th>
                  <th className="pb-3">Exit Date</th>
                  <th className="pb-3">Cost</th>
                  <th className="pb-3">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {history.length > 0 ? (
                  history.slice(0, 5).map((h: any) => (
                    <tr key={h.id} className="hover:bg-muted/10">
                      <td className="py-3 font-semibold text-foreground">{h.buildingName}</td>
                      <td className="py-3 font-mono text-muted-foreground">{h.vehiclePlate}</td>
                      <td className="py-3 text-muted-foreground">{h.spaceNumber}</td>
                      <td className="py-3 text-muted-foreground">
                        {h.exitTimeUtc ? new Date(h.exitTimeUtc).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3 font-bold">{h.cost.toFixed(2)} ETB</td>
                      <td className="py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                          h.isPaid ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                        }`}>
                          {h.isPaid ? 'Paid' : 'Unpaid'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-muted-foreground">No completed sessions.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Guard Overview (Gate monitor workspace!)
// ─────────────────────────────────────────────────────────────────────────────
function GuardOverview() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [plate, setPlate] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchGuardData = async () => {
    try {
      const data = await get('/api/vehicles'); // List of recently registered guard vehicles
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
        <div className="bg-card/40 border border-border p-8 rounded-3xl relative overflow-hidden h-fit">
          <h3 className="text-xl font-bold tracking-tight mb-1">Gate Arrival Registration</h3>
          <p className="text-xs text-muted-foreground mb-6">Instantly register and verify a vehicle on-site. If the driver number is unregistered, a provisional driver account will be set up.</p>
          
          {msg && (
            <div className={`p-3 rounded-lg border text-xs text-center mb-4 ${
              msg.startsWith('Error') 
                ? 'bg-destructive/10 border-destructive/20 text-destructive' 
                : 'bg-green-500/10 border-green-500/20 text-green-500'
            }`}>
              {msg}
            </div>
          )}

          <form onSubmit={handleRegisterOnSite} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">License Plate</label>
              <input
                type="text"
                required
                placeholder="e.g. 2|AA|B01243"
                value={plate}
                onChange={e => setPlate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Driver Phone Number (Ethiopian format)</label>
              <input
                type="tel"
                required
                placeholder="e.g. +251911223344"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all shadow-lg disabled:opacity-50"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <span>Verify & Permit Access</span>}
            </button>
          </form>
        </div>

        {/* Live Logs / Recent Arrivals */}
        <div className="bg-card/40 border border-border p-6 rounded-2xl h-fit">
          <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-6">Recent On-Site Registrations</h3>
          <div className="space-y-3.5">
            {vehicles.length > 0 ? (
              vehicles.slice(0, 6).map((v: any) => (
                <div key={v.id} className="flex justify-between items-center p-3.5 rounded-xl border border-border/60 bg-card/20">
                  <div className="space-y-1">
                    <span className="font-mono font-bold text-foreground text-sm tracking-wide">{v.licensePlate}</span>
                    <span className="text-[10px] text-muted-foreground block">Verified on-site</span>
                  </div>
                  <UserCheck size={18} className="text-green-500" />
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">No recent arrivals logged.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Loader2(props: any) {
  return (
    <svg className={`animate-spin ${props.className || ''}`} width={props.size || 16} height={props.size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
