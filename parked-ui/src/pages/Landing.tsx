import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bell, Check, ChevronDown, CreditCard, MapPin, Moon, ScanLine, ShieldCheck, Sun } from 'lucide-react';
import { ParkedBrand } from '../components/Brand';
import { ParkingNetwork } from '../components/ParkingNetwork';

interface LandingProps { theme: 'light' | 'dark'; toggleTheme: () => void; }

const features = [
  { number: '01', icon: MapPin, name: 'Find', text: 'See parking that is actually available, not a list of maybes.' },
  { number: '02', icon: ScanLine, name: 'Arrive', text: 'Your verified plate handles entry while you keep moving.' },
  { number: '03', icon: CreditCard, name: 'Leave', text: 'Payment settles after your visit. Your receipt is already saved.' },
];
const faqs = [
  ['Do I need a ticket?', 'No. Your verified license plate connects your entry, parking session, and exit.'],
  ['When do I pay?', 'Only after you leave. Parked calculates the final parking time, settles the payment, and saves your receipt.'],
  ['What if my plate is not recognized?', 'The location team can verify your arrival, and the event remains visible in your parking history.'],
];

function SectionTitle({ kicker, children, copy }: { kicker: string; children: React.ReactNode; copy?: string }) {
  return <div className="max-w-2xl"><p className="eyebrow mb-4">{kicker}</p><h2 className="text-3xl font-semibold tracking-[-.05em] md:text-4xl">{children}</h2>{copy && <p className="mt-5 text-[15px] leading-7 text-muted-foreground">{copy}</p>}</div>;
}

export default function Landing({ theme, toggleTheme }: LandingProps) {
  return <div className="min-h-screen bg-background text-foreground selection:bg-foreground selection:text-background">
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-7"><ParkedBrand /><nav className="hidden items-center gap-6 text-[13px] text-muted-foreground md:flex"><a href="#how" className="hover:text-foreground">How it works</a><a href="#experience" className="hover:text-foreground">Experience</a><a href="#faq" className="hover:text-foreground">FAQ</a></nav><div className="flex items-center gap-2"><button onClick={toggleTheme} className="grid h-8 w-8 place-items-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>{theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}</button><Link to="/login" className="hidden px-2 text-[13px] font-medium text-muted-foreground hover:text-foreground sm:block">Sign in</Link><Link to="/register" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-foreground px-3 text-[12px] font-medium text-background hover:opacity-85">Get started <ArrowRight size={13} /></Link></div></div>
    </header>

    <main>
      <section className="route-grid relative isolate overflow-hidden border-b border-border">
        <div className="pointer-events-auto absolute left-1/2 top-1/2 w-[760px] -translate-x-1/2 -translate-y-1/2 opacity-40 md:w-[900px]"><ParkingNetwork compact className="w-full" /></div>
        <div className="pointer-events-none relative mx-auto flex min-h-[620px] max-w-4xl flex-col items-center justify-center px-5 py-24 text-center md:px-7">
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center gap-2 text-[11px] font-medium text-muted-foreground"><span className="h-1.5 w-1.5 bg-foreground" /> AVAILABLE WHEN YOU ARE</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .06 }} className="max-w-3xl text-[44px] font-semibold leading-[1.01] tracking-[-.065em] sm:text-[64px]">The easier way to park.</motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .13 }} className="mt-6 max-w-xl text-[16px] leading-7 text-muted-foreground">Find a space, drive in, and leave. Parked handles the parking around your journey—using the one thing you already have: your license plate.</motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }} className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-3"><Link to="/register" className="inline-flex h-10 items-center gap-2 rounded-md bg-foreground px-4 text-[13px] font-medium text-background hover:opacity-85">Create a driver account <ArrowRight size={14} /></Link><a href="#how" className="inline-flex h-10 items-center rounded-md border border-border bg-background/60 px-4 text-[13px] font-medium hover:bg-muted">Explore the flow</a></motion.div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-24 md:px-7 md:py-28"><SectionTitle kicker="One parking experience" copy="Parked quietly connects the moments that normally make parking feel slow, uncertain, and manual.">Nothing to manage. Just somewhere to be.</SectionTitle><div className="mt-12 grid border-l border-t border-border md:grid-cols-3">{features.map(({ number, icon: Icon, name, text }) => <article key={name} className="min-h-[230px] border-b border-r border-border p-6 md:p-7"><div className="flex items-start justify-between"><span className="font-mono text-[11px] text-muted-foreground">{number}</span><Icon size={17} strokeWidth={1.5} /></div><h3 className="mt-12 text-[17px] font-medium tracking-[-.035em]">{name} parking.</h3><p className="mt-3 max-w-[230px] text-[13px] leading-6 text-muted-foreground">{text}</p></article>)}</div></section>

      <section id="experience" className="border-y border-border bg-muted/[.28]"><div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 md:px-7 md:py-28 lg:grid-cols-[.85fr_1.15fr] lg:items-center"><SectionTitle kicker="Built for the drive" copy="A calm record of every parking moment—whether you are checking an arrival, a receipt, or the status of a vehicle.">Clear at every turn.</SectionTitle><div className="border border-border bg-background p-4 shadow-sm"><div className="flex items-center justify-between border-b border-border pb-3"><div><p className="text-[12px] font-medium">Your latest parking session</p><p className="mt-1 text-[10px] text-muted-foreground">Civic Center · Today at 09:42</p></div><span className="text-[10px] text-muted-foreground">COMPLETE</span></div><div className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0"><Data label="Vehicle" value="2 · AA · B 01243" /><Data label="Duration" value="1 hr 24 min" /><Data label="Final charge" value="46.00 ETB" /></div><div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px]"><span className="flex items-center gap-2 text-muted-foreground"><Check size={13} /> Payment settled after exit</span><span className="font-medium">View receipt →</span></div></div></div></section>

      <section className="mx-auto max-w-6xl px-5 py-24 md:px-7 md:py-28"><div className="grid gap-4 md:grid-cols-2"><div className="border border-border p-7"><ShieldCheck size={18} strokeWidth={1.5} /><h3 className="mt-9 text-[18px] font-medium tracking-[-.035em]">Verified where it counts.</h3><p className="mt-3 max-w-sm text-[13px] leading-6 text-muted-foreground">Plate recognition events, parking activity, payments, and receipts are all connected in one clear history.</p></div><div className="border border-border p-7"><Bell size={18} strokeWidth={1.5} /><h3 className="mt-9 text-[18px] font-medium tracking-[-.035em]">Only useful updates.</h3><p className="mt-3 max-w-sm text-[13px] leading-6 text-muted-foreground">Get notified when a reservation, arrival, exit, or receipt actually needs your attention.</p></div></div></section>

      <section id="faq" className="border-t border-border"><div className="mx-auto grid max-w-6xl gap-10 px-5 py-24 md:px-7 md:py-28 lg:grid-cols-[.7fr_1.3fr]"><SectionTitle kicker="FAQ">The practical details.</SectionTitle><div className="divide-y divide-border">{faqs.map(([question, answer]) => <details key={question} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-medium">{question}<ChevronDown size={16} className="text-muted-foreground transition group-open:rotate-180" /></summary><p className="max-w-xl pt-3 text-[13px] leading-6 text-muted-foreground">{answer}</p></details>)}</div></div></section>

      <section className="border-t border-border"><div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:px-7"><div><p className="eyebrow">Parked is ready</p><h2 className="mt-3 text-3xl font-semibold tracking-[-.055em]">Go where you need to go.</h2></div><Link to="/register" className="inline-flex h-10 items-center gap-2 rounded-md bg-foreground px-4 text-[13px] font-medium text-background hover:opacity-85">Get started <ArrowRight size={14} /></Link></div></section>
    </main>
    <footer className="border-t border-border"><div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-8 text-[11px] text-muted-foreground md:flex-row md:items-center md:justify-between md:px-7"><ParkedBrand /><div className="flex gap-5"><a href="#how">Product</a><a href="#faq">Help</a><Link to="/login">Sign in</Link></div><span>© {new Date().getFullYear()} Parked</span></div></footer>
  </div>;
}

function Data({ label, value }: { label: string; value: string }) { return <div className="px-1 py-5 first:pl-0 sm:px-5 sm:first:pl-0"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-2 font-mono text-[11px] font-medium">{value}</p></div>; }
