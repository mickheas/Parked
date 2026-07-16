import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Shield, Check, Loader2 } from 'lucide-react';
import { login, seedDemo } from '../lib/api';

interface LoginProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ROLES = [
  { id: 'Driver', label: 'Driver', desc: 'Find and pay for parking' },
  { id: 'BuildingOwner', label: 'Building Owner', desc: 'Manage parking locations' },
  { id: 'Guard', label: 'Security Guard', desc: 'Oversee vehicle arrivals' },
  { id: 'Admin', label: 'Administrator', desc: 'System management' },
];

export default function Login({ theme: _theme, toggleTheme: _toggleTheme }: LoginProps) {
  const [selectedRole, setSelectedRole] = useState('Driver');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [seeding, setSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState(false);

  const navigate = useNavigate();

  const handleSeedDemo = async () => {
    setSeeding(true);
    setSeedSuccess(false);
    setError(null);
    try {
      await seedDemo();
      setSeedSuccess(true);
      setTimeout(() => setSeedSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Seeding failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(email, password, selectedRole);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 dot-grid bg-background text-foreground relative">
      {/* Background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[80px] pointer-events-none -z-10" />

      <div className="w-full max-w-xl space-y-8 bg-card/60 backdrop-blur-md border border-border p-8 rounded-2xl shadow-xl shadow-black/10">
        {/* Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-xl tracking-tight select-none mb-4">
            <svg className="w-6 h-6 stroke-foreground" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
            </svg>
            <span>Parked</span>
          </Link>
          <h2 className="text-2xl font-bold tracking-tight">Access your workspace</h2>
          <p className="text-xs text-muted-foreground">Select your account type to proceed</p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          {/* Role selector cards */}
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map(role => {
              const isSelected = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  className={`flex flex-col text-left p-3 rounded-xl border text-xs transition-all relative ${
                    isSelected 
                      ? 'border-foreground bg-foreground/5 shadow-md' 
                      : 'border-border bg-card/20 text-muted-foreground hover:text-foreground hover:bg-muted/30'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-foreground text-background flex items-center justify-center">
                      <Check size={10} strokeWidth={3} />
                    </div>
                  )}
                  <span className="font-bold text-foreground mb-0.5">{role.label}</span>
                  <span className="text-[10px] text-muted-foreground line-clamp-1">{role.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {/* Email input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                <input
                  type="email"
                  required
                  placeholder="e.g. mikyasabebe76@gmail.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-sm transition-all"
                />
              </div>
            </div>

            {/* Password input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                <input
                  type="password"
                  required
                  placeholder="Enter account password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-sm transition-all"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all shadow-lg shadow-black/10 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Footer info */}
        <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border space-y-4">
          <div className="flex justify-between items-center text-xs">
            <span>
              New driver?{' '}
              <Link to="/register" className="font-bold text-foreground hover:underline">
                Register plate
              </Link>
            </span>
            <button
              type="button"
              onClick={handleSeedDemo}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all"
            >
              <span>{seeding ? 'Seeding...' : seedSuccess ? 'Environment Seeded!' : 'Seed Demo Data'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
