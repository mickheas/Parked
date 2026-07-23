import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun, Check, Terminal } from 'lucide-react';
import { ParkedBrand } from '../components/Brand';
import { LiveGrid } from '../components/LiveGrid';

interface LandingProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export default function Landing({ theme, toggleTheme }: LandingProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-[var(--void)] text-[var(--ink)] font-sans selection:bg-[var(--ink)] selection:text-[var(--void)]">

      {/* ─── Topbar ─── */}
      <header className="fixed top-0 inset-x-0 z-50 h-14 border-b border-[var(--border)] bg-[var(--void)]/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <ParkedBrand />
            <nav className="hidden md:flex items-center gap-6 font-mono text-[12px] uppercase tracking-wider text-[var(--ink-muted)]">
              <a href="#how" className="hover:text-[var(--ink)] transition">How it works</a>
              <a href="#features" className="hover:text-[var(--ink)] transition">Features</a>
              <a href="#faq" className="hover:text-[var(--ink)] transition">FAQ</a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="grid h-8 w-8 place-items-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink)] transition"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <Link to="/login" className="font-mono text-[12px] uppercase tracking-wider text-[var(--ink-muted)] hover:text-[var(--ink)] transition px-3 py-2">
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex h-8 items-center px-4 bg-[var(--ink)] text-[var(--void)] font-mono text-[12px] uppercase tracking-wider hover:opacity-90 transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-14">

        {/* ─── Hero ─── */}
        <section className="relative border-b border-[var(--border)]">
          <LiveGrid />

          <div className="relative z-10 mx-auto max-w-6xl px-6">
            <div className="flex flex-col lg:flex-row">

              {/* Left: Headline */}
              <div className="w-full lg:w-[45%] py-24 lg:py-40 lg:pr-12 lg:border-r border-[var(--border)]">
                <h1 className="text-[32px] sm:text-[40px] lg:text-[44px] font-medium tracking-tight leading-[1.1] text-[var(--ink)]">
                  Automatic parking{' '}
                  <span className="text-[var(--ink-muted)]">via license plate recognition</span>
                </h1>

                <div className="flex flex-wrap items-center gap-3 mt-8">
                  <Link
                    to="/register"
                    className="inline-flex h-10 items-center gap-2 px-5 bg-[var(--ink)] text-[var(--void)] text-[13px] font-medium hover:opacity-90 transition"
                  >
                    Get Started <ArrowRight size={14} />
                  </Link>
                  <Link
                    to="/login"
                    className="relative inline-flex h-10 items-center px-5 text-[var(--ink-muted)] text-[13px] font-medium transition hover:text-[var(--ink)] group"
                  >
                    {/* Cross-hatch border like better-auth */}
                    <span className="absolute inset-0 opacity-[0.06] group-hover:opacity-[0.1] transition-opacity"
                      style={{backgroundImage: 'repeating-linear-gradient(-45deg, transparent, transparent 4px, currentColor 4px, currentColor 5px)'}}
                    />
                    <span className="absolute top-0 -left-1.5 -right-1.5 h-px bg-[var(--border-strong)] group-hover:bg-[var(--ink-muted)] transition" />
                    <span className="absolute bottom-0 -left-1.5 -right-1.5 h-px bg-[var(--border-strong)] group-hover:bg-[var(--ink-muted)] transition" />
                    <span className="absolute left-0 -top-1.5 -bottom-1.5 w-px bg-[var(--border-strong)] group-hover:bg-[var(--ink-muted)] transition" />
                    <span className="absolute right-0 -top-1.5 -bottom-1.5 w-px bg-[var(--border-strong)] group-hover:bg-[var(--ink-muted)] transition" />
                    <span className="absolute -bottom-1.5 -right-1.5 font-mono text-[8px] text-[var(--ink-faint)] leading-none select-none translate-x-1/2 translate-y-1/2">+</span>
                    <span className="relative">Sign In →</span>
                  </Link>
                </div>

                {/* Bottom meta */}
                <div className="hidden lg:flex items-center justify-between mt-auto pt-24 text-[11px] font-mono text-[var(--ink-faint)]">
                  <div className="flex items-center gap-3">
                    <span>TeleBirr</span>
                    <span className="text-[var(--border-strong)]">/</span>
                    <span>CBE Birr</span>
                    <span className="text-[var(--border-strong)]">/</span>
                    <span>Zero tickets</span>
                  </div>
                </div>
              </div>

              {/* Right: README-style content */}
              <div className="w-full lg:w-[55%] py-12 lg:py-24 lg:pl-12">
                <h2 className="flex items-center gap-3 text-[14px] font-mono text-[var(--ink)] mb-5">
                  README
                  <span className="flex-1 h-px bg-[var(--border)]" />
                </h2>

                <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed mb-6">
                  Your car is the credential. Drive up to any connected building — the camera reads the plate, 
                  the barrier opens, and when you leave, your <span className="text-[var(--ink)] font-medium">TeleBirr or CBE Birr</span> wallet 
                  is charged automatically. No tickets, no buttons, no staff at the gate.
                </p>

                {/* Code block */}
                <div className="rounded-md border border-[var(--border)] mb-6">
                  <div className="flex items-center border-b border-[var(--border)] px-4 py-2">
                    <span className="text-[12px] font-mono text-[var(--ink-muted)]">
                      <Terminal size={12} className="inline mr-1.5 -mt-0.5" />
                      Camera event pipeline
                    </span>
                  </div>
                  <div className="bg-[var(--surface-sunken)] px-4 py-3 font-mono text-[13px] space-y-1">
                    <p><span className="text-[var(--ink-muted)]">POST</span> /api/cameras/CAM-014/detect</p>
                    <p className="text-[var(--ink-faint)]">Idempotency-Key: 7f9e2a1c-4b3d-…</p>
                    <p className="text-[var(--ink)]">{`{ "plate": "2|AA|B01243", "direction": "entry" }`}</p>
                    <p className="text-[var(--ink-muted)] pt-1">→ 200 OK · session started · gate open · 0.4s</p>
                  </div>
                </div>

                {/* Roles strip */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1 border-t border-[var(--border)]" />
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-faint)]">Built for</span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center font-mono text-[11px] text-[var(--ink-muted)]">
                  <div className="p-3 border border-[var(--border)] rounded-md hover:border-[var(--border-strong)] transition">
                    <span className="text-[var(--ink)] font-medium block">Drivers</span>
                    <span className="text-[10px]">map · wallet · session</span>
                  </div>
                  <div className="p-3 border border-[var(--border)] rounded-md hover:border-[var(--border-strong)] transition">
                    <span className="text-[var(--ink)] font-medium block">Building Owners</span>
                    <span className="text-[10px]">cameras · analytics · spaces</span>
                  </div>
                  <div className="p-3 border border-[var(--border)] rounded-md hover:border-[var(--border-strong)] transition">
                    <span className="text-[var(--ink)] font-medium block">Security Guards</span>
                    <span className="text-[10px]">gate monitor · manual entry</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── How it works ─── */}
        <section id="how" className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="flex items-center gap-3 text-[14px] font-mono text-[var(--ink)] mb-12">
              HOW IT WORKS
              <span className="flex-1 h-px bg-[var(--border)]" />
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-[var(--border)]">
              {[
                { num: '01', title: 'Drive up', desc: 'Camera reads the plate on approach.' },
                { num: '02', title: 'Gate lifts', desc: 'Idempotency-checked. Opens in under a second.' },
                { num: '03', title: 'Session runs', desc: 'Live timer and running cost. Grace period included.' },
                { num: '04', title: 'Auto-settle', desc: 'TeleBirr / CBE Birr charged on exit. Gate opens.' }
              ].map(step => (
                <div key={step.num} className="bg-[var(--void)] p-6">
                  <span className="font-mono text-[12px] text-[var(--ink-faint)]">{step.num}</span>
                  <h3 className="text-[17px] font-medium text-[var(--ink)] mt-2">{step.title}</h3>
                  <p className="text-[13px] text-[var(--ink-muted)] mt-2 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Features ─── */}
        <section id="features" className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="flex items-center gap-3 text-[14px] font-mono text-[var(--ink)] mb-12">
              CAPABILITIES
              <span className="flex-1 h-px bg-[var(--border)]" />
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[var(--border)]">
              {[
                {
                  title: 'Plate recognition',
                  desc: 'High-speed optical cameras identify Ethiopian plate codes at the gate. No app needed.',
                  meta: '2|AA|B01243 → matched'
                },
                {
                  title: 'Idempotent by design',
                  desc: 'Camera retries and duplicate signals resolve to exactly one session.',
                  meta: 'POST retry → cached (200)'
                },
                {
                  title: 'Live billing',
                  desc: 'Running cost updates in real time while the car is parked, not after exit.',
                  meta: 'ETB 42.00 · 00:18:32'
                },
                {
                  title: 'Map search & routing',
                  desc: 'Drivers see availability and rates before arriving. Turn-by-turn via OSRM.',
                  meta: 'Leaflet + OSRM'
                },
                {
                  title: 'Bulk space generator',
                  desc: 'Index hundreds of parking spaces from one prefix — A-1 through A-100 in one click.',
                  meta: 'A-1 → A-100'
                },
                {
                  title: 'Wallet payments',
                  desc: 'Top up once. Every exit charges automatically via TeleBirr or CBE Birr.',
                  meta: 'Auto-debit on exit'
                }
              ].map(f => (
                <div key={f.title} className="bg-[var(--void)] p-6 group">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[15px] font-medium text-[var(--ink)]">{f.title}</h3>
                  </div>
                  <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed mb-3">{f.desc}</p>
                  <span className="font-mono text-[11px] text-[var(--ink-faint)] group-hover:text-[var(--ink-muted)] transition">{f.meta}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Reliability ─── */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="flex items-center gap-3 text-[14px] font-mono text-[var(--ink)] mb-6">
              RELIABILITY
              <span className="flex-1 h-px bg-[var(--border)]" />
            </h2>

            <h3 className="text-[28px] sm:text-[36px] font-medium tracking-tight text-[var(--ink)] mb-4">
              Exactly once. Every time.
            </h3>
            <p className="text-[15px] text-[var(--ink-muted)] leading-relaxed max-w-2xl mb-8">
              Camera retries, dropped connections, duplicate signals — all of it resolves to a single correct session and a single correct charge.
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                'Duplicate Detection',
                'Idempotency Keys',
                'Detection Ledger',
                'Grace-Period Accrual',
                'Payment Fallback Queue',
                'Camera Health Monitoring',
                'Manual Override Audit',
                'Provisional Accounts'
              ].map(tag => (
                <span
                  key={tag}
                  className="border border-[var(--border)] px-3 py-1.5 font-mono text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Ecosystem ─── */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="flex items-center gap-3 text-[14px] font-mono text-[var(--ink)] mb-12">
              ECOSYSTEM
              <span className="flex-1 h-px bg-[var(--border)]" />
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[var(--border)]">
              {[
                { heading: 'Payments', items: ['TeleBirr Direct', 'CBE Birr Instant', 'Wallet Top-up'] },
                { heading: 'Automation', items: ['LPR Detection', 'SignalR Live Push', 'Bulk Generator'] },
                { heading: 'Maps', items: ['Leaflet Layer', 'OSRM Routing', 'Geocoder Pin Drop'] },
                { heading: 'Access', items: ['Role Policies', 'Provisional Accounts', 'Refresh Tokens'] }
              ].map(col => (
                <div key={col.heading} className="bg-[var(--void)] p-5 space-y-3">
                  <h3 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ink-faint)]">{col.heading}</h3>
                  <div className="space-y-1.5">
                    {col.items.map(item => (
                      <div key={item} className="font-mono text-[12px] text-[var(--ink-muted)] px-2.5 py-1.5 border border-[var(--border)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] transition">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── FAQ ─── */}
        <section id="faq" className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="flex items-center gap-3 text-[14px] font-mono text-[var(--ink)] mb-12">
              FAQ
              <span className="flex-1 h-px bg-[var(--border)]" />
            </h2>

            <div className="max-w-2xl space-y-0 divide-y divide-[var(--border)]">
              {[
                {
                  q: 'How does payment work?',
                  a: 'Parked is a pay-for-use service. When your vehicle exits the barrier, parking duration is calculated at the building\'s hourly rate and automatically debited via your linked TeleBirr or CBE Birr wallet.'
                },
                {
                  q: 'Are there physical tickets or cards?',
                  a: 'No. Your vehicle\'s license plate is the credential. High-speed LPR cameras handle entry, session tracking, and barrier opening with sub-second response time.'
                },
                {
                  q: 'What happens during a grace period?',
                  a: 'Buildings configure an initial grace period (e.g. 5 minutes). If you exit within the grace window, the charge is ETB 0.00 and the gate lifts immediately.'
                },
                {
                  q: 'What if my plate is unreadable?',
                  a: 'The security guard at the barrier can manually verify the plate on their Gate Monitor tablet or create a 10-second provisional driver account so entry is never blocked.'
                }
              ].map((item, i) => (
                <button
                  key={i}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full text-left py-5 group"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-medium text-[var(--ink)] group-hover:opacity-80 transition">{item.q}</h3>
                    <span className="font-mono text-[14px] text-[var(--ink-faint)] ml-4 shrink-0 transition-transform"
                      style={{ transform: openFaq === i ? 'rotate(45deg)' : 'none' }}
                    >+</span>
                  </div>
                  {openFaq === i && (
                    <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed mt-3 pr-8">{item.a}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Final CTA ─── */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-6 py-28 text-center">
            <h2 className="text-[28px] sm:text-[40px] font-medium tracking-tight text-[var(--ink)] mb-6">
              Stop staffing the barrier.
            </h2>
            <Link
              to="/register"
              className="inline-flex h-11 items-center gap-2 px-6 bg-[var(--ink)] text-[var(--void)] text-[13px] font-medium hover:opacity-90 transition"
            >
              Get started <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      </main>

      {/* ─── Footer ─── */}
      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-6 py-12 flex flex-col md:flex-row items-start justify-between gap-8 text-[12px] text-[var(--ink-muted)]">
          <div className="space-y-3">
            <ParkedBrand />
            <p className="max-w-xs text-[12px] text-[var(--ink-faint)]">
              License plate recognition parking platform for Ethiopian buildings.
            </p>
          </div>
          <div className="flex gap-12 font-mono text-[11px]">
            <div className="space-y-2">
              <h4 className="uppercase tracking-wider text-[var(--ink)] font-medium">Product</h4>
              <a href="#features" className="block hover:text-[var(--ink)] transition">Features</a>
              <a href="#how" className="block hover:text-[var(--ink)] transition">How it works</a>
              <a href="#faq" className="block hover:text-[var(--ink)] transition">FAQ</a>
            </div>
            <div className="space-y-2">
              <h4 className="uppercase tracking-wider text-[var(--ink)] font-medium">Roles</h4>
              <Link to="/login" className="block hover:text-[var(--ink)] transition">Drivers</Link>
              <Link to="/login" className="block hover:text-[var(--ink)] transition">Building Owners</Link>
              <Link to="/login" className="block hover:text-[var(--ink)] transition">Security Guards</Link>
            </div>
          </div>
          <div className="font-mono text-[10px] text-[var(--ink-faint)] md:text-right">
            © 2026 Parked
          </div>
        </div>
      </footer>
    </div>
  );
}
