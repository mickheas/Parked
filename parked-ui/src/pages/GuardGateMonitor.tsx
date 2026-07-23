import React, { useState, useEffect } from 'react';
import { Check, ShieldAlert, UserPlus, Lock, Unlock, RefreshCw } from 'lucide-react';
import { ParkedMark } from '../components/Brand';
import { Button } from '../components/Button';
import { Card, Modal } from '../components/UI';
import { Input, Field } from '../components/FormPrimitives';

interface ShiftLogItem {
  id: string;
  time: string;
  action: string;
  plate: string;
  details: string;
}

export function GuardGateMonitor({ toggleTheme }: { theme?: string; toggleTheme?: () => void }) {
  useEffect(() => {
    document.documentElement.classList.add('light');
    document.documentElement.classList.remove('dark');
  }, []);

  const [gateOpen, setGateOpen] = useState(false);
  const [detectedPlate, setDetectedPlate] = useState('2|AA|B01243');
  const [driverMatch, setDriverMatch] = useState<{ name: string; type: string } | null>({
    name: 'Abebe Bikila',
    type: 'Registered Driver'
  });
  const [provisionalModalOpen, setProvisionalModalOpen] = useState(false);
  const [provName, setProvName] = useState('');
  const [provPhone, setProvPhone] = useState('');
  const [manualPlate, setManualPlate] = useState('');
  const [shiftLogs, setShiftLogs] = useState<ShiftLogItem[]>([
    { id: '1', time: '14:28', action: 'Auto Gate Open', plate: '2|AA|B01243', details: 'OCR Match 99.4%' },
    { id: '2', time: '14:15', action: 'Manual Verification', plate: '3|AA|C88210', details: 'Dirty plate verified by Guard' },
    { id: '3', time: '13:52', action: 'Provisional Created', plate: '2|ET|A99412', details: 'Driver: Dawit T. (+251911223344)' }
  ]);

  const handleOpenGate = () => {
    setGateOpen(true);
    const newLog: ShiftLogItem = {
      id: Date.now().toString(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action: 'Manual Gate Open',
      plate: detectedPlate,
      details: 'Guard manual gate override trigger'
    };
    setShiftLogs(prev => [newLog, ...prev]);
    setTimeout(() => setGateOpen(false), 4000);
  };

  const handleCreateProvisional = (e: React.FormEvent) => {
    e.preventDefault();
    if (!provName || !provPhone) return;
    const newLog: ShiftLogItem = {
      id: Date.now().toString(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action: 'Provisional Created',
      plate: detectedPlate || 'NEW-PLATE',
      details: `Driver: ${provName} (${provPhone})`
    };
    setShiftLogs(prev => [newLog, ...prev]);
    setProvisionalModalOpen(false);
    setProvName('');
    setProvPhone('');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualPlate) return;
    setDetectedPlate(manualPlate);
    setDriverMatch({ name: 'Verified Driver', type: 'Manual Match' });
    setManualPlate('');
  };

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto sm:max-w-xl p-4 space-y-4 font-sans" style={{ background: 'var(--void)', color: 'var(--ink)' }}>
      {/* Guard Header */}
      <header className="flex items-center justify-between pb-3 divider">
        <div className="flex items-center gap-2.5">
          <ParkedMark size={30} />
          <div>
            <h1 className="text-[15px] font-bold tracking-tight" style={{ color: 'var(--ink)' }}>Kazanchis Plaza — Gate 1</h1>
            <p className="text-[11px] font-mono font-semibold flex items-center gap-1.5" style={{ color: 'var(--vacant)' }}>
              <span className="dot-live" />
              LPR SYSTEM ONLINE
            </p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={toggleTheme}>
          Toggle Theme
        </Button>
      </header>

      {/* Live Video Feed Simulation */}
      <div className="relative rounded-[var(--radius-lg)] bg-black overflow-hidden aspect-video flex flex-col justify-between p-4 text-white border" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between z-10">
          <span className="font-mono text-[10px] bg-red-600 px-2 py-0.5 rounded text-white font-bold tracking-wider">
            LIVE CAM-01
          </span>
          <span className="font-mono text-[10px] bg-black/60 px-2 py-0.5 rounded backdrop-blur">
            FPS 30 · 1080p
          </span>
        </div>

        {/* Gate State Overlay */}
        <div className="text-center z-10 my-auto">
          {gateOpen ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500 text-white font-bold text-[15px] shadow-lg animate-bounce">
              <Unlock size={18} />
              GATE ARM OPEN
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/70 border border-white/20 text-white font-medium text-[13px] backdrop-blur">
              <Lock size={15} />
              GATE BARRIER CLOSED
            </div>
          )}
        </div>

        {/* Detection Bounding Box Overlay */}
        <div className="border-2 border-emerald-400 bg-emerald-500/10 rounded p-2 flex items-center justify-between text-[12px] font-mono font-bold z-10">
          <span>PLATE DETECTED</span>
          <span className="bg-emerald-400 text-black px-2 py-0.5 rounded">{detectedPlate}</span>
        </div>
      </div>

      {/* Plate Result Card */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="section-title">Detected Vehicle</p>
            <p className="font-mono-data text-[24px] font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
              {detectedPlate}
            </p>
          </div>
          {driverMatch ? (
            <div className="text-right">
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold" style={{ color: 'var(--vacant)' }}>
                <Check size={14} /> Match Found
              </span>
              <p className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>{driverMatch.name}</p>
            </div>
          ) : (
            <span className="badge-warning">Unregistered Plate</span>
          )}
        </div>

        {/* Action Button Row */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <Button
            variant="primary"
            size="lg"
            onClick={handleOpenGate}
            icon={<Unlock size={18} />}
            className="h-12 text-[15px] font-bold"
          >
            Open Gate
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={() => setProvisionalModalOpen(true)}
            icon={<UserPlus size={16} />}
            className="h-12 text-[13px]"
          >
            Add Provisional
          </Button>
        </div>
      </Card>

      {/* Manual Verification Form */}
      <Card className="space-y-3">
        <h3 className="text-[14px] font-bold flex items-center gap-2" style={{ color: 'var(--ink)' }}>
          <RefreshCw size={15} /> Manual Plate Verification
        </h3>
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <Input
            type="text"
            value={manualPlate}
            onChange={e => setManualPlate(e.target.value)}
            placeholder="e.g. 2|AA|B01243"
            className="flex-1 font-mono-data"
          />
          <Button type="submit" variant="primary">
            Verify
          </Button>
        </form>
      </Card>

      {/* Guard Shift Log */}
      <Card className="space-y-3 flex-1">
        <div className="flex items-center justify-between pb-2 divider">
          <h3 className="text-[13px] font-bold" style={{ color: 'var(--ink)' }}>Guard Shift Audit Log</h3>
          <span className="font-mono text-[11px]" style={{ color: 'var(--ink-muted)' }}>{shiftLogs.length} events</span>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {shiftLogs.map(log => (
            <div key={log.id} className="flex items-center justify-between text-[12px] p-2.5 rounded border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
              <div>
                <span className="font-mono text-[11px] font-bold" style={{ color: 'var(--signal)' }}>{log.time}</span>
                <span className="font-semibold ml-2" style={{ color: 'var(--ink)' }}>{log.action}</span>
                <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>{log.details}</p>
              </div>
              <span className="font-mono-data font-semibold" style={{ color: 'var(--ink)' }}>{log.plate}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Provisional Account Modal */}
      <Modal
        open={provisionalModalOpen}
        onClose={() => setProvisionalModalOpen(false)}
        title="Create Provisional Account"
        description="Provisional account allows driver to pass immediately. Driver can claim full account later."
      >
        <form onSubmit={handleCreateProvisional} className="space-y-4">
          <Field label="Driver Name">
            <Input
              type="text"
              required
              value={provName}
              onChange={e => setProvName(e.target.value)}
              placeholder="Full Name"
            />
          </Field>
          <Field label="Phone Number">
            <Input
              type="tel"
              required
              value={provPhone}
              onChange={e => setProvPhone(e.target.value)}
              placeholder="+251 911 000 000"
              className="font-mono"
            />
          </Field>
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => setProvisionalModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              fullWidth
            >
              Save & Lift Gate
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
