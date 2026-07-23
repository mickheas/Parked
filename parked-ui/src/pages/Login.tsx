import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Check, Loader2 } from 'lucide-react';
import { login, seedDemo } from '../lib/api';
import { ParkedBrand } from '../components/Brand';
import { Input, Field } from '../components/FormPrimitives';
import { Button } from '../components/Button';

interface LoginProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ROLES = [
  { id: 'Driver',        label: 'Driver',        desc: 'Find and pay for parking' },
  { id: 'BuildingOwner', label: 'Building Owner', desc: 'Manage parking locations' },
  { id: 'Guard',         label: 'Security Guard', desc: 'Oversee vehicle arrivals' },
  { id: 'Admin',         label: 'Administrator',  desc: 'System management' },
];

export default function Login({ theme: _theme, toggleTheme: _t }: LoginProps) {
  const [selectedRole, setSelectedRole] = useState('Driver');
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState<string | null>(null);
  const [seeding,      setSeeding]      = useState(false);
  const [seedSuccess,  setSeedSuccess]  = useState(false);
  const navigate = useNavigate();

  const handleSeedDemo = async () => {
    setSeeding(true); setSeedSuccess(false); setError(null);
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
    setLoading(true); setError(null);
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
    <div className="auth-bg min-h-screen flex flex-col items-center justify-center px-4 py-14">
      {/* Radial glow */}
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full blur-[100px] -z-10"
        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 70%)' }}
      />

      <div className="w-full max-w-[440px] space-y-7">
        {/* Brand */}
        <div className="flex flex-col items-center gap-2 text-center">
          <Link to="/">
            <ParkedBrand />
          </Link>
          <h1 className="text-[20px] font-semibold mt-2" style={{ color: 'var(--ink)' }}>
            Sign in to Parked
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--ink-muted)' }}>
            Select your account role to continue
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-[var(--radius-lg)] border p-6 space-y-5 shadow-[0_0_40px_rgba(0,0,0,0.4)]"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {/* Error */}
          {error && (
            <div className="alert-error text-[12px] animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Role selector */}
            <div>
              <p className="section-title mb-3">Account Type</p>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map(role => {
                  const active = selectedRole === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRole(role.id)}
                      className="relative flex flex-col text-left p-3 rounded-[var(--radius-md)] border text-[12px] transition"
                      style={{
                        background:   active ? 'color-mix(in srgb, var(--ink) 8%, transparent)' : 'var(--surface-sunken)',
                        borderColor:  active ? 'var(--border-strong)' : 'var(--border)',
                        color:        active ? 'var(--ink)' : 'var(--ink-muted)',
                      }}
                    >
                      {active && (
                        <span
                          className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full flex items-center justify-center"
                          style={{ background: 'var(--ink)', color: 'var(--void)' }}
                        >
                          <Check size={9} strokeWidth={3} />
                        </span>
                      )}
                      <span className="font-semibold mb-0.5 pr-5" style={{ color: 'var(--ink)' }}>
                        {role.label}
                      </span>
                      <span className="text-[11px] line-clamp-1" style={{ color: 'var(--ink-faint)' }}>
                        {role.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Email */}
            <Field label="Email Address">
              <Input
                type="email"
                required
                placeholder="e.g. mikyasabebe76@gmail.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                icon={<Mail size={14} />}
              />
            </Field>

            {/* Password */}
            <Field label="Password">
              <Input
                type="password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                icon={<Lock size={14} />}
              />
            </Field>

            {/* Submit */}
            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              loading={loading}
              iconRight={<ArrowRight size={14} />}
            >
              Sign In
            </Button>
          </form>

          {/* Footer */}
          <div
            className="flex items-center justify-between pt-4 text-[12px]"
            style={{ borderTop: '1px solid var(--border)', color: 'var(--ink-muted)' }}
          >
            <span>
              New driver?{' '}
              <Link
                to="/register"
                className="font-semibold transition hover:opacity-80"
                style={{ color: 'var(--ink)' }}
              >
                Register
              </Link>
            </span>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={seeding}
              onClick={handleSeedDemo}
            >
              {seedSuccess ? '✓ Seeded!' : 'Seed Demo'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
