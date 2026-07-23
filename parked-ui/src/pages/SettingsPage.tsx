import React, { useState } from 'react';
import { CheckCircle2, Lock, Sliders, User, Building2, ShieldCheck } from 'lucide-react';
import { getCurrentUser } from '../lib/api';
import { Button } from '../components/Button';
import { Input, Field } from '../components/FormPrimitives';

export default function SettingsPage() {
  const currentUser = getCurrentUser();
  const role    = currentUser?.role || 'Driver';
  const isAdmin = role === 'Admin';
  const isOwner = role === 'BuildingOwner' || isAdmin;

  const [activeTab,   setActiveTab]   = useState<'profile' | 'building' | 'global'>(isOwner ? 'building' : 'profile');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading,     setLoading]     = useState(false);

  // Profile
  const [fullName, setFullName] = useState(currentUser?.fullName || 'Parked User');
  const [email,    setEmail]    = useState(currentUser?.email    || 'user@parked.com');
  const [phone,    setPhone]    = useState(currentUser?.phone    || '+251 911 000 000');
  const [plate,    setPlate]    = useState(currentUser?.vehiclePlateNumber || '2|AA|B01243');

  // Building
  const [selectedBuilding,       setSelectedBuilding]       = useState('Bole Medhanialem Mall');
  const [useCustomBuildingConfig, setUseCustomBuildingConfig] = useState(true);
  const [buildingHourlyRate,     setBuildingHourlyRate]     = useState('40.00');
  const [buildingGracePeriod,    setBuildingGracePeriod]    = useState('5');
  const [buildingOcrThreshold,   setBuildingOcrThreshold]   = useState('85');
  const [autoGateOpen,           setAutoGateOpen]           = useState(true);

  // Global admin
  const [globalDefaultRate,             setGlobalDefaultRate]             = useState('40.00');
  const [globalDefaultGrace,            setGlobalDefaultGrace]            = useState('5');
  const [globalIdempotencyWindow,       setGlobalIdempotencyWindow]       = useState('300');
  const [globalCameraReconnectLimit,    setGlobalCameraReconnectLimit]    = useState('3');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaveSuccess(false);
    setTimeout(() => {
      setLoading(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    }, 700);
  };

  // Shared input class (reuses .input from CSS)
  const inputCls = 'input font-mono-data text-[13px]';
  const labelCls = 'section-title mb-1.5 block';

  const tabs: { id: 'profile' | 'building' | 'global'; label: string; icon: React.ReactNode; show: boolean }[] = [
    { id: 'profile',  label: 'Account Profile',        icon: <User size={14} />,       show: true },
    { id: 'building', label: 'Building Configuration', icon: <Building2 size={14} />,  show: isOwner },
    { id: 'global',   label: 'Platform Defaults',      icon: <Sliders size={14} />,    show: isAdmin },
  ];

  return (
    <div className="space-y-6 max-w-3xl animate-fade-in">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Settings</h2>
          <p className="page-sub">Configure profile information, property rules, and admin defaults.</p>
        </div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold"
          style={{
            background:   'var(--surface-sunken)',
            border:       '1px solid var(--border)',
            color:        'var(--signal)',
          }}
        >
          <ShieldCheck size={13} /> Role: {role}
        </span>
      </div>

      {/* Success banner */}
      {saveSuccess && (
        <div className="alert-success animate-fade-in">
          <CheckCircle2 size={15} />
          <span>Configuration saved. Changes applied immediately.</span>
        </div>
      )}

      {/* Tab strip */}
      <div className="tab-strip">
        {tabs.filter(t => t.show).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab-item ${activeTab === tab.id ? 'active' : ''}`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Profile ── */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSave} className="card space-y-5">
          <h3 className="text-[14px] font-semibold pb-3 divider" style={{ color: 'var(--ink)' }}>
            Personal Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name">
              <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Email Address">
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Phone Number">
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Default Vehicle Plate">
              <input type="text" value={plate} onChange={e => setPlate(e.target.value)} placeholder="2|AA|B01243" className={inputCls} />
            </Field>
          </div>

          <Button type="submit" variant="primary" loading={loading}>
            Save Profile Changes
          </Button>
        </form>
      )}

      {/* ── Tab: Building ── */}
      {activeTab === 'building' && isOwner && (
        <form onSubmit={handleSave} className="card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 divider">
            <div>
              <h3 className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>Building Platform Overrides</h3>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>Configure parameters for properties you own.</p>
            </div>
            <select
              value={selectedBuilding}
              onChange={e => setSelectedBuilding(e.target.value)}
              className="input w-auto text-[13px] font-semibold"
            >
              <option>Bole Medhanialem Mall</option>
              <option>Kazanchis Plaza Tower</option>
            </select>
          </div>

          {/* Toggle custom config */}
          <div
            className="flex items-center justify-between p-4 rounded-[var(--radius-md)]"
            style={{ background: 'var(--surface-sunken)', border: '1px solid var(--border)' }}
          >
            <div>
              <p className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>Use Custom Building Configuration</p>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                Disabled = inherit Global Admin defaults.
              </p>
            </div>
            <input
              type="checkbox"
              checked={useCustomBuildingConfig}
              onChange={e => setUseCustomBuildingConfig(e.target.checked)}
              className="h-4 w-4 cursor-pointer"
              style={{ accentColor: 'var(--signal)' }}
            />
          </div>

          {useCustomBuildingConfig ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Hourly Parking Rate (ETB)">
                <input type="number" step="0.50" value={buildingHourlyRate} onChange={e => setBuildingHourlyRate(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Grace Period (Minutes)">
                <input type="number" value={buildingGracePeriod} onChange={e => setBuildingGracePeriod(e.target.value)} className={inputCls} />
              </Field>
              <Field label="OCR Accuracy Threshold (%)">
                <input type="number" min="50" max="100" value={buildingOcrThreshold} onChange={e => setBuildingOcrThreshold(e.target.value)} className={inputCls} />
              </Field>
              <div
                className="flex items-center justify-between p-3 rounded-[var(--radius-sm)]"
                style={{ background: 'var(--surface-sunken)', border: '1px solid var(--border)' }}
              >
                <span className="text-[12px] font-medium" style={{ color: 'var(--ink)' }}>Auto-Lift Gate on Match</span>
                <input
                  type="checkbox"
                  checked={autoGateOpen}
                  onChange={e => setAutoGateOpen(e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                  style={{ accentColor: 'var(--signal)' }}
                />
              </div>
            </div>
          ) : (
            <div
              className="p-4 rounded-[var(--radius-md)] font-mono text-[12px] space-y-1"
              style={{ background: 'var(--surface-sunken)', border: '1px solid var(--border)', color: 'var(--ink-muted)' }}
            >
              <p className="font-bold" style={{ color: 'var(--signal)' }}>● INHERITING ADMIN DEFAULTS:</p>
              <p>• Global Rate: ETB {globalDefaultRate}/hr</p>
              <p>• Grace Period: {globalDefaultGrace} min</p>
              <p>• Idempotency Window: {globalIdempotencyWindow}s</p>
            </div>
          )}

          <Button type="submit" variant="primary" loading={loading}>
            Save Building Configuration
          </Button>
        </form>
      )}

      {/* ── Tab: Global Admin ── */}
      {activeTab === 'global' && isAdmin && (
        <form onSubmit={handleSave} className="card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 divider">
            <div>
              <h3 className="text-[14px] font-semibold flex items-center gap-2" style={{ color: 'var(--ink)' }}>
                <Lock size={15} style={{ color: 'var(--signal)' }} />
                Global Admin Platform Configuration
              </h3>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                System-wide defaults inherited by all buildings unless overridden.
              </p>
            </div>
            <span
              className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-[var(--radius-sm)]"
              style={{
                background:   'color-mix(in srgb, var(--caution) 12%, transparent)',
                border:       '1px solid color-mix(in srgb, var(--caution) 25%, transparent)',
                color:        'var(--caution)',
              }}
            >
              STRICTLY ADMIN ONLY
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Global Default Rate (ETB / hr)">
              <input type="number" step="0.50" value={globalDefaultRate} onChange={e => setGlobalDefaultRate(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Global Grace Period (min)">
              <input type="number" value={globalDefaultGrace} onChange={e => setGlobalDefaultGrace(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Idempotency Window (seconds)">
              <input type="number" value={globalIdempotencyWindow} onChange={e => setGlobalIdempotencyWindow(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Camera Reconnect Limit">
              <input type="number" value={globalCameraReconnectLimit} onChange={e => setGlobalCameraReconnectLimit(e.target.value)} className={inputCls} />
            </Field>
          </div>

          <Button type="submit" variant="primary" loading={loading}>
            Apply System Defaults
          </Button>
        </form>
      )}
    </div>
  );
}
