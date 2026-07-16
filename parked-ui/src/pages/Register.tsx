import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Loader2, Lock, Mail, Phone, User } from 'lucide-react';
import { post, setTokens, setCurrentUser, UserInfo } from '../lib/api';

interface RegisterProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export default function Register({ theme: _theme, toggleTheme: _toggleTheme }: RegisterProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [plate, setPlate] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const navigate = useNavigate();

  const handleRequestOtp = async () => {
    if (!phone) {
      setError('Please enter a phone number first.');
      return;
    }
    setSendingOtp(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await post('/api/auth/send-otp', { phone });
      setOtpSent(true);
      setSuccessMsg('OTP code sent. Check your SMS logs in the dev console/mock database.');
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate plate format roughly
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
        password
      });

      setTokens(data.accessToken, data.refreshToken);

      // Set user details
      let parsedUser: UserInfo = { email };
      try {
        const parts = data.accessToken.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          parsedUser = {
            id: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
            email: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || email,
            fullName: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
            phone: payload['phone'],
            role: payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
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
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 dot-grid bg-background text-foreground relative">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[80px] pointer-events-none -z-10" />

      <div className="w-full max-w-xl space-y-6 bg-card/60 backdrop-blur-md border border-border p-8 rounded-2xl shadow-xl shadow-black/10">
        {/* Header */}
        <div className="text-center space-y-1">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-xl tracking-tight select-none mb-3">
            <svg className="w-6 h-6 stroke-foreground" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
            </svg>
            <span>Parked</span>
          </Link>
          <h2 className="text-xl font-bold tracking-tight">Create Driver Account</h2>
          <p className="text-xs text-muted-foreground">Register your vehicle for automated entry and exits</p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive text-center">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-xs text-green-500 text-center">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full name */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                <input
                  type="text"
                  required
                  placeholder="Abebe Kebede"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                <input
                  type="email"
                  required
                  placeholder="abebe@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                />
              </div>
            </div>
          </div>

          {/* Phone (with Send OTP button) */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Phone Number (Ethiopian format)</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                <input
                  type="tel"
                  required
                  placeholder="e.g. +251911223344"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                />
              </div>
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={sendingOtp}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold border border-border bg-card/20 hover:text-foreground hover:bg-muted/30 transition-all disabled:opacity-50"
              >
                {sendingOtp ? <Loader2 size={12} className="animate-spin" /> : otpSent ? 'Resend OTP' : 'Request OTP'}
              </button>
            </div>
          </div>

          {/* OTP Code */}
          {otpSent && (
            <div className="space-y-1 animate-fade-in">
              <label className="text-xs font-semibold text-muted-foreground">OTP Verification Code</label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                <input
                  type="text"
                  required
                  placeholder="Enter 6-digit OTP code"
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all animate-pulse-slow"
                />
              </div>
              <p className="text-[10px] text-muted-foreground">Note: In prototype mode, the code is always logged to the .NET console or seeded scenario logs.</p>
            </div>
          )}

          {/* Vehicle Plate Number */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">License Plate Number</label>
            <input
              type="text"
              required
              placeholder="e.g. 2|AA|B01243"
              value={plate}
              onChange={e => setPlate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
            />
            <p className="text-[10px] text-muted-foreground">Format: Code|Region|Serial (Code: 2, 3, etc. Region: AA, AM, etc.)</p>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
              <input
                type="password"
                required
                placeholder="Choose a strong password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 mt-4 rounded-lg text-sm font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all shadow-lg shadow-black/10 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Register Vehicle & Account</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border">
          <span>Already have an account? </span>
          <Link to="/login" className="font-bold text-foreground hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
