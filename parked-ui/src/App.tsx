import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Bell, Building2, Camera, Car, ChevronDown, Command, History, LayoutDashboard, LogOut, MapPin, Menu, Plus, Search, Settings, ScrollText, Wallet, X } from 'lucide-react';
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

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  useEffect(() => { document.documentElement.classList.toggle('light', theme === 'light'); document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
  return <BrowserRouter><Routes><Route path="/" element={<Landing theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />} /><Route path="/login" element={<Login theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />} /><Route path="/register" element={<Register theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />} /><Route path="/dashboard/*" element={<DashboardLayout />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></BrowserRouter>;
}

const NAV = [
  { name: 'Overview', path: '/dashboard', icon: LayoutDashboard, roles: ['Admin', 'BuildingOwner', 'Driver'] },
  { name: 'Find parking', path: '/dashboard/find-parking', icon: MapPin, roles: ['Driver'] },
  { name: 'Parking history', path: '/dashboard/sessions', icon: History, roles: ['Admin', 'BuildingOwner', 'Driver'] },
  { name: 'Vehicles & payments', path: '/dashboard/vehicles', icon: Car, roles: ['Driver', 'Guard', 'Admin'] },
  { name: 'Locations', path: '/dashboard/buildings', icon: Building2, roles: ['Admin', 'BuildingOwner'] },
  { name: 'Camera network', path: '/dashboard/cameras', icon: Camera, roles: ['Admin', 'BuildingOwner'] },
  { name: 'Activity log', path: '/dashboard/audit-logs', icon: ScrollText, roles: ['Admin'] },
  { name: 'Settings', path: '/dashboard/settings', icon: Settings, roles: ['Admin', 'BuildingOwner'] },
];

function DashboardLayout() {
  const [user, setUser] = useState<UserInfo | null>(getCurrentUser());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const navigate = useNavigate(); const location = useLocation();
  const role = user?.role || 'Driver'; const items = NAV.filter(item => item.roles.includes(role));
  const active = items.find(item => item.path === location.pathname);
  useEffect(() => { if (!user) navigate('/login'); }, [user, navigate]);
  useEffect(() => { const keydown = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteOpen(value => !value); } if (event.key === 'Escape') { setPaletteOpen(false); setNotificationsOpen(false); } }; window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown); }, []);
  if (!user) return null;
  const go = (path: string) => { navigate(path); setPaletteOpen(false); setSidebarOpen(false); };
  return <div className="min-h-screen bg-background text-foreground lg:flex">
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-border bg-background/95 p-3 backdrop-blur-xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-11 items-center justify-between px-2"><ParkedBrand /><button className="p-1 text-muted-foreground lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <button onClick={() => setPaletteOpen(true)} className="mt-3 flex h-9 w-full items-center gap-2 rounded-md border border-border bg-muted/30 px-2.5 text-left text-[11px] text-muted-foreground hover:bg-muted"><Search size={14} /><span className="flex-1">Search Parked</span><kbd className="rounded border border-border px-1 py-.5 text-[9px]">⌘ K</kbd></button>
      <nav className="mt-6 space-y-1"><p className="mb-2 px-2 text-[9px] font-semibold uppercase tracking-[.14em] text-muted-foreground/65">Workspace</p>{items.map(({ name, path, icon: Icon }) => <button key={path} onClick={() => go(path)} className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[12px] transition ${location.pathname === path ? 'bg-muted text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,.05)]' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}><Icon size={15} strokeWidth={1.8} />{name}</button>)}</nav>
      <div className="mt-auto border-t border-border pt-3"><Link to="/dashboard/settings" className="mb-3 flex items-center gap-2 rounded-md px-2.5 py-2 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"><Settings size={14} />Workspace settings</Link><div className="flex items-center gap-2 px-2"><div className="grid h-7 w-7 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground">{(user.fullName || user.email || 'P').slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-medium">{user.fullName || 'Parked user'}</p><p className="truncate text-[9px] text-muted-foreground">{role}</p></div><button onClick={() => { clearAuth(); setUser(null); navigate('/'); }} className="p-1 text-muted-foreground hover:text-red-300" aria-label="Sign out"><LogOut size={14} /></button></div></div>
    </aside>
    {sidebarOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}
    <div className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex h-[57px] items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-xl md:px-6"><div className="flex items-center gap-3"><button className="p-1 text-muted-foreground lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu size={18} /></button><div><p className="text-[13px] font-medium tracking-[-.02em]">{active?.name || 'Parked'}</p><p className="hidden text-[9px] text-muted-foreground sm:block">{role === 'Driver' ? 'Your parking, in one calm place.' : 'Live parking network'}</p></div></div><div className="relative flex items-center gap-2">{role === 'Driver' && user.walletBalance !== undefined && <Link to="/dashboard/vehicles" className="hidden items-center gap-1.5 rounded-md border border-border bg-muted/30 px-2.5 py-1.5 text-[10px] font-medium text-muted-foreground sm:flex"><Wallet size={12} />{user.walletBalance.toFixed(2)} ETB</Link>}<button onClick={() => setPaletteOpen(true)} className="hidden h-8 items-center gap-2 rounded-md border border-border px-2.5 text-[11px] text-muted-foreground hover:bg-muted md:flex"><Command size={13} />Search</button><button onClick={() => setNotificationsOpen(value => !value)} className="relative grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Notifications"><Bell size={16} /><span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-foreground" /></button><button className="grid h-7 w-7 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground">{(user.fullName || user.email || 'P').slice(0, 1).toUpperCase()}</button>{notificationsOpen && <NotificationPanel />}</div></header><main className="mx-auto w-full max-w-[1540px] p-4 md:p-6 lg:p-7"><Routes><Route path="/" element={<Overview />} /><Route path="/buildings" element={<Buildings />} /><Route path="/cameras" element={<Cameras />} /><Route path="/sessions" element={<Sessions />} /><Route path="/vehicles" element={<Vehicles />} /><Route path="/find-parking" element={<FindParking />} /><Route path="/audit-logs" element={<AuditLogs />} /><Route path="/settings" element={<SettingsPage />} /></Routes></main></div>
    {paletteOpen && <CommandPalette items={items} go={go} close={() => setPaletteOpen(false)} />}
  </div>;
}

function NotificationPanel() { return <div className="absolute right-0 top-10 z-50 w-[320px] rounded-lg border border-border bg-popover p-3 shadow-2xl"><div className="flex items-center justify-between px-1 pb-3"><span className="text-[12px] font-medium">Notifications</span><span className="text-[10px] text-muted-foreground">Mark all read</span></div><div className="space-y-1"><div className="rounded-md bg-muted/60 p-3"><p className="text-[11px] font-medium">Your plate is ready for entry</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">2 · AA · B 01243 is verified for your next arrival.</p></div><div className="p-3"><p className="text-[11px] font-medium">Receipt available</p><p className="mt-1 text-[10px] text-muted-foreground">Civic Center · 46.00 ETB · Today</p></div></div></div>; }

function CommandPalette({ items, go, close }: { items: typeof NAV; go: (path: string) => void; close: () => void }) { const [query, setQuery] = useState(''); const found = items.filter(item => item.name.toLowerCase().includes(query.toLowerCase())); return <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/55 px-4 pt-[15vh] backdrop-blur-sm" onMouseDown={close}><div role="dialog" aria-modal="true" aria-label="Command palette" className="w-full max-w-[520px] overflow-hidden rounded-xl border border-border bg-popover shadow-2xl" onMouseDown={event => event.stopPropagation()}><div className="flex items-center gap-2 border-b border-border px-3"><Search size={16} className="text-muted-foreground" /><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search pages and actions…" className="h-12 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground" /><kbd className="text-[10px] text-muted-foreground">ESC</kbd></div><div className="p-2"><p className="px-2 py-2 text-[9px] font-semibold uppercase tracking-[.13em] text-muted-foreground">Go to</p>{found.map(({ name, path, icon: Icon }) => <button key={path} onClick={() => go(path)} className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2.5 text-left text-[12px] hover:bg-muted"><Icon size={15} className="text-muted-foreground" />{name}</button>)}{found.length === 0 && <p className="px-2 py-5 text-center text-[11px] text-muted-foreground">No matching destinations.</p>}</div><div className="flex items-center justify-between border-t border-border px-3 py-2 text-[9px] text-muted-foreground"><span><span className="mr-1 rounded border border-border px-1">↵</span>to select</span><span>Parked command center</span></div></div></div>; }
