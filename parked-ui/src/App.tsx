import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import {
  Bell, Building2, Camera, Car, Command, History, LayoutDashboard,
  LogOut, MapPin, Menu, Search, Settings, ScrollText, Wallet, X,
  ShieldAlert, Moon, Sun,
} from 'lucide-react';
import { getCurrentUser, clearAuth, UserInfo } from './lib/api';
import { ParkedBrand } from './components/Brand';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Overview from './pages/Overview';
import Buildings from './pages/Buildings';
import Cameras from './pages/Cameras';
import Sessions from './pages/Sessions';
import Vehicles from './pages/Vehicles';
import FindParking from './pages/FindParking';
import AuditLogs from './pages/AuditLogs';
import SettingsPage from './pages/SettingsPage';
import { GuardGateMonitor } from './pages/GuardGateMonitor';

// ── Root ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('dark',  theme === 'dark');
    // Sync body background immediately
    document.body.style.backgroundColor = theme === 'dark' ? '#09090b' : '#ffffff';
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"            element={<Landing  theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="/login"       element={<Login    theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="/register"    element={<Register theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="/dashboard/*" element={<DashboardLayout theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="*"            element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

// ── Navigation config ─────────────────────────────────────────────────────────

const NAV = [
  { name: 'Dashboard',         path: '/dashboard',               icon: LayoutDashboard, roles: ['Admin', 'BuildingOwner', 'Driver'] },
  { name: 'Gate Monitor',      path: '/dashboard/gate-monitor',  icon: ShieldAlert,     roles: ['Guard'] },
  { name: 'Find Parking',      path: '/dashboard/find-parking',  icon: MapPin,          roles: ['Driver'] },
  { name: 'Parking History',   path: '/dashboard/sessions',      icon: History,         roles: ['Admin', 'BuildingOwner', 'Driver'] },
  { name: 'Vehicles & Wallet', path: '/dashboard/vehicles',      icon: Car,             roles: ['Driver', 'Admin'] },
  { name: 'Locations',         path: '/dashboard/buildings',     icon: Building2,       roles: ['Admin'] },
  { name: 'Camera Network',    path: '/dashboard/cameras',       icon: Camera,          roles: ['Admin'] },
  { name: 'Activity Log',      path: '/dashboard/audit-logs',    icon: ScrollText,      roles: ['Admin', 'BuildingOwner', 'Guard'] },
  { name: 'Settings',          path: '/dashboard/settings',      icon: Settings,        roles: ['Admin', 'BuildingOwner', 'Driver', 'Guard'] },
];

// ── Dashboard Layout ──────────────────────────────────────────────────────────

function DashboardLayout({ theme, toggleTheme }: { theme: 'light' | 'dark'; toggleTheme: () => void }) {
  const [user,              setUser]              = useState<UserInfo | null>(getCurrentUser());
  const [sidebarOpen,       setSidebarOpen]       = useState(false);
  const [paletteOpen,       setPaletteOpen]       = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const role   = user?.role || 'Driver';
  const items  = NAV.filter(item => item.roles.includes(role));
  const active = items.find(item => item.path === location.pathname);

  useEffect(() => { if (!user) navigate('/login'); }, [user, navigate]);

  // Cmd+K keyboard shortcut
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(v => !v);
      }
      if (e.key === 'Escape') { setPaletteOpen(false); setNotificationsOpen(false); }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);

  if (!user) return null;

  const go = (path: string) => { navigate(path); setPaletteOpen(false); setSidebarOpen(false); };

  // Guard redirect
  if (role === 'Guard' && location.pathname === '/dashboard') {
    return <Navigate to="/dashboard/gate-monitor" replace />;
  }

  return (
    <div
      className="min-h-screen lg:flex"
      style={{ background: 'var(--void)', color: 'var(--ink)', fontFamily: 'var(--font-sans)' }}
    >
      {/* ── Sidebar ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[220px] flex-col p-3 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}
      >
        {/* Brand */}
        <div className="flex h-11 items-center justify-between px-1">
          <ParkedBrand />
          <button
            className="p-1 lg:hidden transition"
            style={{ color: 'var(--ink-muted)' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search trigger */}
        <button
          onClick={() => setPaletteOpen(true)}
          className="mt-4 flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 text-left text-[12px] transition"
          style={{
            background:   'var(--surface-sunken)',
            border:       '1px solid var(--border)',
            color:        'var(--ink-muted)',
          }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border-strong)')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
        >
          <Search size={13} />
          <span className="flex-1">Search</span>
          <kbd
            className="rounded px-1.5 py-0.5 font-mono text-[10px]"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--ink-faint)' }}
          >
            ⌘K
          </kbd>
        </button>

        {/* Nav */}
        <nav className="mt-6 space-y-0.5">
          <p className="mb-2 px-2 font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-faint)' }}>
            {role}
          </p>
          {items.map(({ name, path, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <button
                key={path}
                onClick={() => go(path)}
                className="flex h-9 w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 text-left text-[13px] font-medium transition"
                style={{
                  background:  isActive ? 'var(--surface-sunken)' : 'transparent',
                  color:       isActive ? 'var(--ink)' : 'var(--ink-muted)',
                  border:      isActive ? '1px solid var(--border)' : '1px solid transparent',
                  fontWeight:  isActive ? 600 : 400,
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'var(--surface-sunken)';
                    e.currentTarget.style.color      = 'var(--ink)';
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color      = 'var(--ink-muted)';
                  }
                }}
              >
                <Icon size={15} strokeWidth={1.8} />
                {name}
              </button>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="mt-auto pt-3" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2.5 px-1 py-2">
            <div
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-bold text-[11px]"
              style={{ background: 'var(--ink)', color: 'var(--void)' }}
            >
              {(user.fullName || user.email || 'P').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>
                {user.fullName || 'Parked User'}
              </p>
              <p className="truncate font-mono text-[10px]" style={{ color: 'var(--ink-faint)' }}>
                {role}
              </p>
            </div>
            <button
              onClick={() => { clearAuth(); setUser(null); navigate('/'); }}
              className="p-1.5 rounded-[var(--radius-sm)] transition"
              style={{ color: 'var(--ink-muted)' }}
              onMouseEnter={e => { e.currentTarget.style.color = 'var(--alert)'; e.currentTarget.style.background = 'color-mix(in srgb, var(--alert) 10%, transparent)'; }}
              onMouseLeave={e => { e.currentTarget.style.color = 'var(--ink-muted)'; e.currentTarget.style.background = 'transparent'; }}
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main ── */}
      <div className="min-w-0 flex-1">
        {/* Topbar */}
        <header
          className="sticky top-0 z-30 flex h-14 items-center justify-between px-4 md:px-6 backdrop-blur-md"
          style={{
            background:  'color-mix(in srgb, var(--surface) 90%, transparent)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              className="p-1 lg:hidden"
              style={{ color: 'var(--ink-muted)' }}
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <p className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>
              {active?.name || 'Parked'}
            </p>
          </div>

          <div className="relative flex items-center gap-2">
            {/* Wallet balance indicator (Driver only) */}
            {role === 'Driver' && user.walletBalance !== undefined && (
              <Link
                to="/dashboard/vehicles"
                className="hidden sm:flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 font-mono-data text-[12px] font-medium transition"
                style={{
                  background:  'var(--surface-sunken)',
                  border:      '1px solid var(--border)',
                  color:       'var(--ink)',
                }}
              >
                <Wallet size={12} style={{ color: 'var(--signal)' }} />
                ETB {user.walletBalance.toFixed(2)}
              </Link>
            )}

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="grid h-8 w-8 place-items-center rounded-[var(--radius-sm)] transition"
              style={{ border: '1px solid var(--border)', color: 'var(--ink-muted)' }}
              onMouseEnter={e => { e.currentTarget.style.color = 'var(--ink)'; }}
              onMouseLeave={e => { e.currentTarget.style.color = 'var(--ink-muted)'; }}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            {/* Notifications */}
            <button
              onClick={() => setNotificationsOpen(v => !v)}
              className="relative grid h-8 w-8 place-items-center rounded-[var(--radius-sm)] transition"
              style={{ color: 'var(--ink-muted)' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-sunken)'; e.currentTarget.style.color = 'var(--ink)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--ink-muted)'; }}
              aria-label="Notifications"
            >
              <Bell size={16} />
              <span
                className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full"
                style={{ background: 'var(--signal)' }}
              />
            </button>

            {notificationsOpen && <NotificationPanel onClose={() => setNotificationsOpen(false)} />}
          </div>
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-[1540px] p-4 md:p-6 lg:p-8">
          <Routes>
            <Route path="/"             element={<Overview />} />
            <Route path="/gate-monitor" element={<GuardGateMonitor theme={theme} toggleTheme={toggleTheme} />} />
            <Route path="/buildings"    element={<Buildings />} />
            <Route path="/cameras"      element={<Cameras />} />
            <Route path="/sessions"     element={<Sessions />} />
            <Route path="/vehicles"     element={<Vehicles />} />
            <Route path="/find-parking" element={<FindParking />} />
            <Route path="/audit-logs"   element={<AuditLogs />} />
            <Route path="/settings"     element={<SettingsPage />} />
          </Routes>
        </main>
      </div>

      {/* Command Palette */}
      {paletteOpen && (
        <CommandPalette items={items} go={go} close={() => setPaletteOpen(false)} />
      )}
    </div>
  );
}

// ── Notification Panel ────────────────────────────────────────────────────────

function NotificationPanel({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="absolute right-0 top-10 z-50 w-[300px] rounded-[var(--radius-lg)] p-4 shadow-2xl space-y-3 animate-fade-in"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center justify-between pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>Notifications</span>
        <button
          onClick={onClose}
          className="text-[11px] font-mono transition"
          style={{ color: 'var(--signal)' }}
        >
          Mark all read
        </button>
      </div>
      <div
        className="rounded-[var(--radius-md)] p-3"
        style={{ background: 'var(--surface-sunken)', border: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--signal)' }} />
          <p className="text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>Plate Verified for Entry</p>
        </div>
        <p className="font-mono text-[11px]" style={{ color: 'var(--ink-muted)' }}>
          2 · AA · B01243 ready for Kazanchis Plaza.
        </p>
      </div>
    </div>
  );
}

// ── Command Palette ───────────────────────────────────────────────────────────

function CommandPalette({ items, go, close }: { items: typeof NAV; go: (path: string) => void; close: () => void }) {
  const [query, setQuery] = useState('');
  const found = items.filter(item => item.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[15vh] backdrop-blur-sm"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onMouseDown={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-[500px] overflow-hidden rounded-[var(--radius-lg)] shadow-2xl animate-fade-in"
        style={{ background: 'var(--surface)', border: '1px solid var(--border-strong)' }}
        onMouseDown={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-2.5 px-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <Search size={15} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search pages…"
            className="h-12 flex-1 bg-transparent text-[14px] outline-none"
            style={{ color: 'var(--ink)' }}
          />
          <kbd
            className="rounded px-1.5 py-0.5 font-mono text-[10px]"
            style={{ background: 'var(--surface-sunken)', border: '1px solid var(--border)', color: 'var(--ink-faint)' }}
          >
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="p-2">
          <p
            className="px-2 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--ink-faint)' }}
          >
            Navigation
          </p>
          {found.map(({ name, path, icon: Icon }) => (
            <button
              key={path}
              onClick={() => go(path)}
              className="flex w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-left text-[13px] transition"
              style={{ color: 'var(--ink)' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-sunken)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
            >
              <Icon size={15} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
              {name}
            </button>
          ))}
          {found.length === 0 && (
            <p className="px-3 py-4 text-center text-[12px]" style={{ color: 'var(--ink-muted)' }}>
              No matching destinations.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
