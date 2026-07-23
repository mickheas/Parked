import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, Mail, Phone, User } from 'lucide-react';
import { post, setTokens, setCurrentUser, UserInfo } from '../lib/api';
import { ParkedBrand } from '../components/Brand';
import { Input, Field } from '../components/FormPrimitives';
import { Button } from '../components/Button';

interface RegisterProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export default function Register({ theme: _theme, toggleTheme: _t }: RegisterProps) {
  const [fullName,   setFullName]   = useState('');
  const [email,      setEmail]      = useState('');
  const [phone,      setPhone]      = useState('');
  const [plate,      setPlate]      = useState('');
  const [password,   setPassword]   = useState('');
  const [otpCode,    setOtpCode]    = useState('');
  const [otpSent,    setOtpSent]    = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleRequestOtp = async () => {
    if (!phone) { setError('Please enter a phone number first.'); return; }
    setSendingOtp(true); setError(null); setSuccessMsg(null);
    try {
      await post('/api/auth/send-otp', { phone });
      setOtpSent(true);
      setSuccessMsg('OTP sent — check the dev console for the mock code.');
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);

    const plateRegex = /^\d\|[A-Z]{2}\|[A-Z0-9]+$/;
    if (plate && !plateRegex.test(plate.toUpperCase())) {
      setError('Plate format must be Code|Region|Number (e.g. 2|AA|B01243)');
      setLoading(false);
      return;
    }

    try {
      const data = await post('/api/auth/register', {
        fullName,
        email,
        phone,
        otpCode,
        vehiclePlateNumber: plate.toUpperCase(),
        password,
      });

      setTokens(data.accessToken, data.refreshToken);

      let parsedUser: UserInfo = { email };
      try {
        const parts = data.accessToken.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          parsedUser = {
            id:       payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
            email:    payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || email,
            fullName: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
            phone:    payload['phone'],
            role:     payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
          };
        }
      } catch {}

      setCurrentUser(parsedUser);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-bg min-h-screen flex flex-col items-center justify-center px-4 py-14">
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full blur-[100px] -z-10"
        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 70%)' }}
      />

      <div className="w-full max-w-[460px] space-y-7">
        {/* Brand */}
        <div className="flex flex-col items-center gap-2 text-center">
          <Link to="/"><ParkedBrand /></Link>
          <h1 className="text-[20px] font-semibold mt-2" style={{ color: 'var(--ink)' }}>
            Create your account
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--ink-muted)' }}>
            Register your vehicle for automated entry and exits
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-[var(--radius-lg)] border p-6 shadow-[0_0_40px_rgba(0,0,0,0.4)] space-y-5"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {error && (
            <div className="alert-error text-[12px] animate-fade-in">{error}</div>
          )}
          {successMsg && (
            <div className="alert-success text-[12px] animate-fade-in">{successMsg}</div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Name + Email row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Full Name">
                <Input
                  type="text" required
                  placeholder="Abebe Kebede"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  icon={<User size={13} />}
                />
              </Field>
              <Field label="Email Address">
                <Input
                  type="email" required
                  placeholder="abebe@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  icon={<Mail size={13} />}
                />
              </Field>
            </div>

            {/* Phone + OTP button */}
            <Field label="Phone Number (Ethiopian)">
              <div className="flex gap-2">
                <div className="flex-1 min-w-0">
                  <Input
                    type="tel" required
                    placeholder="+251911223344"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    icon={<Phone size={13} />}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={sendingOtp}
                  onClick={handleRequestOtp}
                  style={{ flexShrink: 0 }}
                >
                  {otpSent ? 'Resend' : 'Send OTP'}
                </Button>
              </div>
            </Field>

            {/* OTP code */}
            {otpSent && (
              <Field
                label="OTP Verification Code"
                hint="In prototype mode the code is logged to the .NET console."
              >
                <Input
                  type="text" required
                  placeholder="6-digit OTP"
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value)}
                  icon={<KeyRound size={13} />}
                />
              </Field>
            )}

            {/* Plate */}
            <Field
              label="License Plate Number"
              hint="Format: Code|Region|Serial — e.g. 2|AA|B01243"
            >
              <Input
                type="text" required
                placeholder="2|AA|B01243"
                value={plate}
                onChange={e => setPlate(e.target.value)}
                className="font-mono-data"
              />
            </Field>

            {/* Password */}
            <Field label="Password">
              <Input
                type="password" required
                placeholder="Choose a strong password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                icon={<Lock size={13} />}
              />
            </Field>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              loading={loading}
              iconRight={<ArrowRight size={14} />}
            >
              Register Vehicle & Account
            </Button>
          </form>

          {/* Footer */}
          <div
            className="pt-4 text-center text-[12px]"
            style={{ borderTop: '1px solid var(--border)', color: 'var(--ink-muted)' }}
          >
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold transition hover:opacity-80"
              style={{ color: 'var(--ink)' }}
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
