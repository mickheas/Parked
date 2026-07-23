import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  UserPlus, 
  Wallet, 
  CreditCard, 
  AlertTriangle
} from 'lucide-react';
import { get, post, del, getCurrentUser, setCurrentUser } from '../lib/api';
import { Button } from '../components/Button';
import { Card, Modal, LoadingPage, ErrorBanner, SuccessBanner } from '../components/UI';
import { Input, Field, Select } from '../components/FormPrimitives';

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [showRegModal, setShowRegModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);

  // New vehicle form
  const [plate, setPlate] = useState('');

  // Associated driver form
  const [driverPhone, setDriverPhone] = useState('');

  // Wallet and Payment simulation states
  const [walletBalance, setWalletBalance] = useState(0);
  const [topUpAmount, setTopUpAmount] = useState('100');
  const [pendingPayments, setPendingPayments] = useState<any[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<any[]>([]);
  const [showAccountModal, setShowAccountModal] = useState(false);
  
  // Payment Account form
  const [provider, setProvider] = useState('TeleBirr');
  const [accountPhone, setAccountPhone] = useState('');
  const [isDefaultAccount, setIsDefaultAccount] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const user = getCurrentUser();
  const role = user?.role || 'Driver';

  const fetchData = async () => {
    try {
      const vehiclesData = await get('/api/vehicles');
      setVehicles(vehiclesData || []);

      if (role === 'Driver') {
        const [pendingData, accountsData] = await Promise.all([
          get('/api/PaymentsSimulator/pending'),
          get('/api/PaymentsSimulator/accounts')
        ]);
        setPendingPayments(pendingData || []);
        setPaymentAccounts(accountsData || []);
        
        const refreshedUser = getCurrentUser();
        setWalletBalance(refreshedUser?.walletBalance || 0);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRegisterVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);
    setError(null);
    setSuccess(null);

    const plateRegex = /^\d\|[A-Z]{2}\|[A-Z0-9]+$/;
    if (!plateRegex.test(plate.toUpperCase())) {
      setError('Plate format must be Code|Region|Serial (e.g. 2|AA|B01243)');
      setRegistering(false);
      return;
    }

    try {
      await post('/api/vehicles/register', { licensePlate: plate.toUpperCase() });
      setSuccess('Vehicle registered successfully!');
      setPlate('');
      setTimeout(() => setShowRegModal(false), 1500);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to register vehicle.');
    } finally {
      setRegistering(false);
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this vehicle?')) return;
    try {
      await del(`/api/vehicles/${id}`);
      fetchData();
    } catch (err: any) {
      alert(`Deactivation failed: ${err.message}`);
    }
  };

  const handleAddAssociatedDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleId) return;
    setRegistering(true);
    setError(null);
    setSuccess(null);
    try {
      await post(`/api/vehicles/${selectedVehicleId}/drivers`, { phone: driverPhone });
      setSuccess('Driver associated successfully!');
      setDriverPhone('');
      setTimeout(() => setShowDriverModal(false), 1500);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to associate driver.');
    } finally {
      setRegistering(false);
    }
  };

  // Wallet Simulation Actions
  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const amountNum = parseFloat(topUpAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Enter a valid positive top up amount.');
      return;
    }
    try {
      const res = await post(`/api/PaymentsSimulator/topup?amount=${amountNum}`);
      setWalletBalance(res.newBalance);
      
      const curr = getCurrentUser();
      if (curr) {
        curr.walletBalance = res.newBalance;
        setCurrentUser(curr);
      }
      setSuccess(`Topped up ${amountNum} ETB successfully.`);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Top up failed.');
    }
  };

  const handleApprovePayment = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await post(`/api/PaymentsSimulator/approve/${id}`);
      if (res.success) {
        setSuccess('Payment approved and settled successfully!');
        fetchData();
      } else {
        setError(res.errorMessage || 'Payment approval failed.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to approve payment.');
    }
  };

  const handleRejectPayment = async (id: string) => {
    if (!confirm('Are you sure you want to reject this payment?')) return;
    setError(null);
    setSuccess(null);
    try {
      await post(`/api/PaymentsSimulator/reject/${id}?reason=DriverDeclined`);
      setSuccess('Payment request rejected.');
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to reject payment.');
    }
  };

  const handleLinkAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);
    setError(null);
    setSuccess(null);
    try {
      await post('/api/PaymentsSimulator/accounts', {
        provider,
        phoneNumber: accountPhone,
        isDefault: isDefaultAccount
      });
      setSuccess('Payment account linked successfully!');
      setAccountPhone('');
      setTimeout(() => setShowAccountModal(false), 1500);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to link account.');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <LoadingPage />;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title">Vehicles & Wallet Simulator</h2>
          <p className="page-sub">Manage license plates, link mobile money accounts, and simulate automated transactions.</p>
        </div>
        
        {role === 'Driver' && (
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowRegModal(true)}>
            Add Vehicle Plate
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}
      {success && <SuccessBanner message={success} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Vehicles list */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="space-y-4">
            <h3 className="section-title">Registered License Plates</h3>
            
            <div className="space-y-3">
              {vehicles.length > 0 ? (
                vehicles.map(v => (
                  <div key={v.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[var(--radius-md)] border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-data font-bold text-[15px]" style={{ color: 'var(--ink)' }}>{v.licensePlate}</span>
                        <span className={v.isVerified ? 'badge-success text-[10px]' : 'badge-warning text-[10px]'}>
                          {v.isVerified ? 'Verified' : 'Pending Verification'}
                        </span>
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Registered on {new Date(v.registeredAt).toLocaleDateString()}</p>
                    </div>

                    {role === 'Driver' && (
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<UserPlus size={12} />}
                          onClick={() => {
                            setSelectedVehicleId(v.id);
                            setShowDriverModal(true);
                          }}
                        >
                          Link Driver
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          icon={<Trash2 size={12} />}
                          onClick={() => handleDeleteVehicle(v.id)}
                          title="Deactivate Plate"
                        />
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-[12px] py-4 text-center" style={{ color: 'var(--ink-muted)' }}>No license plates linked to this account.</p>
              )}
            </div>
          </Card>

          {/* Wallet push simulation notifications */}
          {role === 'Driver' && (
            <Card className="space-y-4">
              <h3 className="section-title">Pending Payment Requests</h3>
              
              <div className="space-y-3">
                {pendingPayments.length > 0 ? (
                  pendingPayments.map(p => (
                    <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[var(--radius-md)] border" style={{ background: 'color-mix(in srgb, var(--caution) 8%, transparent)', borderColor: 'color-mix(in srgb, var(--caution) 25%, transparent)' }}>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--caution)' }}>
                          <AlertTriangle size={13} />
                          <span>Billed to Phone (Awaiting Approval)</span>
                        </div>
                        <h4 className="font-bold text-[14px]" style={{ color: 'var(--ink)' }}>Exit charge at {p.buildingName}</h4>
                        <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Plate: {p.licensePlate} &bull; Amount: {p.amount.toFixed(2)} ETB</p>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleApprovePayment(p.id)}
                        >
                          Approve ({p.amount.toFixed(0)} ETB)
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleRejectPayment(p.id)}
                        >
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[12px] py-4 text-center" style={{ color: 'var(--ink-muted)' }}>All payment notifications are settled. No pending actions.</p>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Wallet sidebar simulator */}
        {role === 'Driver' && (
          <div className="lg:col-span-1 space-y-6">
            <Card className="space-y-4">
              <h3 className="section-title flex items-center gap-2">
                <Wallet size={15} />
                <span>Simulated Phone Balance (TeleBirr)</span>
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Parked has no built-in wallet. Parking fees are billed directly to your phone's mobile wallet as an external charge.
              </p>

              <div className="p-4 rounded-[var(--radius-md)] border text-center" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
                <span className="section-title block mb-1">TeleBirr Balance</span>
                <span className="text-[26px] font-extrabold font-mono-data tracking-tight" style={{ color: 'var(--ink)' }}>{walletBalance.toFixed(2)} ETB</span>
              </div>

              <form onSubmit={handleTopUp} className="space-y-3 pt-1">
                <Field label="Simulate Top Up (TeleBirr)">
                  <Input
                    type="number"
                    required
                    placeholder="100"
                    value={topUpAmount}
                    onChange={e => setTopUpAmount(e.target.value)}
                    className="font-mono-data font-bold"
                  />
                </Field>
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                >
                  Top Up External Account
                </Button>
              </form>
            </Card>

            {/* Mobile money account linkage */}
            <Card className="space-y-4">
              <div className="flex justify-between items-center pb-2 divider">
                <h3 className="section-title flex items-center gap-2">
                  <CreditCard size={15} />
                  <span>Linked Providers</span>
                </h3>
                <button
                  onClick={() => setShowAccountModal(true)}
                  className="text-[12px] font-semibold hover:underline"
                  style={{ color: 'var(--ink)' }}
                >
                  Link New
                </button>
              </div>

              <div className="space-y-2.5">
                {paymentAccounts.length > 0 ? (
                  paymentAccounts.map(acc => (
                    <div key={acc.id} className="flex justify-between items-center p-3 rounded-[var(--radius-md)] border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
                      <div className="space-y-0.5">
                        <span className="font-bold text-[12px]" style={{ color: 'var(--ink)' }}>{acc.provider}</span>
                        <span className="text-[10px] block" style={{ color: 'var(--ink-muted)' }}>{acc.phoneNumber}</span>
                      </div>
                      {acc.isDefault ? (
                        <span className="badge-default text-[9px]">Primary</span>
                      ) : (
                        <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>Secondary</span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-[12px] py-2 text-center" style={{ color: 'var(--ink-muted)' }}>No payment accounts linked.</p>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Register Vehicle Modal */}
      <Modal
        open={showRegModal}
        onClose={() => setShowRegModal(false)}
        title="Add License Plate"
        description="Register your vehicle plate identifier for smart entry/exits."
      >
        <form onSubmit={handleRegisterVehicle} className="space-y-4">
          <Field
            label="License Plate Number"
            hint="Format: Code|Region|Serial (e.g. 2|AA|B01243)."
          >
            <Input
              type="text"
              required
              placeholder="e.g. 2|AA|B01243"
              value={plate}
              onChange={e => setPlate(e.target.value)}
              className="font-mono-data"
            />
          </Field>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            loading={registering}
          >
            Add Plate
          </Button>
        </form>
      </Modal>

      {/* Link Associated Driver Modal */}
      <Modal
        open={showDriverModal}
        onClose={() => setShowDriverModal(false)}
        title="Link Associated Driver"
        description="Permit another driver account (by phone number) to access and pay for this plate."
      >
        <form onSubmit={handleAddAssociatedDriver} className="space-y-4">
          <Field label="Driver Phone Number">
            <Input
              type="tel"
              required
              placeholder="e.g. +251911223344"
              value={driverPhone}
              onChange={e => setDriverPhone(e.target.value)}
              className="font-mono"
            />
          </Field>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            loading={registering}
          >
            Link Driver
          </Button>
        </form>
      </Modal>

      {/* Link Payment Account Modal */}
      <Modal
        open={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        title="Link Payment Account"
        description="Enable auto billing exits via Telebirr or CBE Birr."
      >
        <form onSubmit={handleLinkAccount} className="space-y-4">
          <Field label="Mobile Money Provider">
            <Select
              value={provider}
              onChange={e => setProvider(e.target.value)}
            >
              <option value="TeleBirr">TeleBirr</option>
              <option value="CBEBirr">CBE Birr</option>
            </Select>
          </Field>

          <Field label="Account Phone Number">
            <Input
              type="tel"
              required
              placeholder="e.g. +251900112233"
              value={accountPhone}
              onChange={e => setAccountPhone(e.target.value)}
              className="font-mono"
            />
          </Field>

          <div className="flex items-center justify-between text-[12px] pt-1">
            <span className="font-medium" style={{ color: 'var(--ink-muted)' }}>Set as Primary Method</span>
            <input
              type="checkbox"
              checked={isDefaultAccount}
              onChange={e => setIsDefaultAccount(e.target.checked)}
              className="cursor-pointer"
              style={{ accentColor: 'var(--ink)' }}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            loading={registering}
          >
            Link Account
          </Button>
        </form>
      </Modal>
    </div>
  );
}
