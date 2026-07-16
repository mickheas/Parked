import React, { useState, useEffect } from 'react';
import { 
  Car, 
  Plus, 
  Trash2, 
  UserPlus, 
  Wallet, 
  CreditCard, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Settings,
  PhoneCall,
  X
} from 'lucide-react';
import { get, post, del, getCurrentUser, setCurrentUser } from '../lib/api';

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
        
        // Update local wallet balance state from global user context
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
      
      // Update local storage user balance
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

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Vehicles & Wallet Simulator</h2>
          <p className="text-xs text-muted-foreground">Manage license plates, link mobile money accounts, and simulate automated transactions.</p>
        </div>
        
        {role === 'Driver' && (
          <button
            onClick={() => setShowRegModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all shadow-lg"
          >
            <Plus size={14} />
            <span>Add Vehicle Plate</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive max-w-xl">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-xs text-green-500 max-w-xl">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Vehicles list */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card/40 border border-border p-6 rounded-2xl">
            <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-6">Registered License Plates</h3>
            
            <div className="space-y-4">
              {vehicles.length > 0 ? (
                vehicles.map(v => (
                  <div key={v.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card/20 hover:border-foreground/10 transition-all">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-foreground text-base tracking-wide">{v.licensePlate}</span>
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-bold ${
                          v.isVerified ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                        }`}>{v.isVerified ? 'Verified' : 'Pending Verification'}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">Registered on {new Date(v.registeredAt).toLocaleDateString()}</p>
                    </div>

                    {role === 'Driver' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedVehicleId(v.id);
                            setShowDriverModal(true);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-[10px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all"
                        >
                          <UserPlus size={12} />
                          <span>Link Driver</span>
                        </button>
                        <button
                          onClick={() => handleDeleteVehicle(v.id)}
                          className="p-2 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                          title="Deactivate Plate"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground py-4 text-center">No license plates linked to this account.</p>
              )}
            </div>
          </div>

          {/* Wallet push simulation notifications */}
          {role === 'Driver' && (
            <div className="bg-card/40 border border-border p-6 rounded-2xl">
              <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-6">Pending Payment Requests</h3>
              
              <div className="space-y-4">
                {pendingPayments.length > 0 ? (
                  pendingPayments.map(p => (
                    <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-yellow-500 font-semibold">
                          <AlertTriangle size={12} />
                          <span>Awaiting Balance Settlement</span>
                        </div>
                        <h4 className="font-bold text-sm">Exit charge at {p.buildingName}</h4>
                        <p className="text-[10px] text-muted-foreground">Plate: {p.licensePlate} &bull; Amount: {p.amount.toFixed(2)} ETB</p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprovePayment(p.id)}
                          className="px-3.5 py-1.5 rounded-lg text-[10px] font-bold bg-foreground text-background hover:bg-foreground/90 transition-all"
                        >
                          Approve ({p.amount.toFixed(0)} ETB)
                        </button>
                        <button
                          onClick={() => handleRejectPayment(p.id)}
                          className="px-3.5 py-1.5 rounded-lg text-[10px] font-bold border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground py-4 text-center">All payment notifications are settled. No pending actions.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Wallet sidebar simulator */}
        {role === 'Driver' && (
          <div className="lg:col-span-1 space-y-6">
            {/* Wallet balance & topup */}
            <div className="bg-card/40 border border-border p-6 rounded-2xl backdrop-blur-md space-y-4">
              <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Wallet size={16} />
                <span>Simulated Wallet</span>
              </h3>

              <div className="p-4 rounded-xl border border-border/80 bg-muted/20 text-center">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block mb-1">Available Balance</span>
                <span className="text-3xl font-extrabold tracking-tight text-foreground">{walletBalance.toFixed(2)} ETB</span>
              </div>

              <form onSubmit={handleTopUp} className="space-y-3 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Top Up Amount (ETB)</label>
                  <input
                    type="number"
                    required
                    placeholder="100"
                    value={topUpAmount}
                    onChange={e => setTopUpAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all shadow-md"
                >
                  Load Simulation Funds
                </button>
              </form>
            </div>

            {/* Mobile money account linkage */}
            <div className="bg-card/40 border border-border p-6 rounded-2xl backdrop-blur-md space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <CreditCard size={16} />
                  <span>Linked Providers</span>
                </h3>
                <button
                  onClick={() => setShowAccountModal(true)}
                  className="text-xs font-semibold text-foreground hover:underline"
                >
                  Link New
                </button>
              </div>

              <div className="space-y-3">
                {paymentAccounts.length > 0 ? (
                  paymentAccounts.map(acc => (
                    <div key={acc.id} className="flex justify-between items-center p-3.5 rounded-xl border border-border/60 bg-card/20">
                      <div className="space-y-0.5">
                        <span className="font-bold text-foreground text-xs">{acc.provider}</span>
                        <span className="text-[10px] text-muted-foreground block">{acc.phoneNumber}</span>
                      </div>
                      {acc.isDefault ? (
                        <span className="inline-flex px-1.5 py-0.5 rounded bg-foreground/10 text-[8px] font-bold text-foreground capitalize">
                          Primary
                        </span>
                      ) : (
                        <span className="text-[9px] text-muted-foreground">Secondary</span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground py-2 text-center">No payment accounts linked.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Register Vehicle Modal */}
      {showRegModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-card border border-border max-w-md w-full rounded-2xl p-6 md:p-8 space-y-4 shadow-2xl relative">
            <button onClick={() => setShowRegModal(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
              <X size={18} />
            </button>

            <div className="space-y-1 pb-2 border-b border-border">
              <h3 className="font-bold text-lg">Add License Plate</h3>
              <p className="text-xs text-muted-foreground">Register your vehicle plate identifier for smart entry exits.</p>
            </div>

            <form onSubmit={handleRegisterVehicle} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">License Plate Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2|AA|B01243"
                  value={plate}
                  onChange={e => setPlate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all font-mono"
                />
                <p className="text-[9px] text-muted-foreground">Format: Code|Region|Serial (e.g. 2|AA|B01243). Replaced automatically on entry OCR matches.</p>
              </div>

              <button
                type="submit"
                disabled={registering}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all disabled:opacity-50"
              >
                {registering ? <Loader2 size={14} className="animate-spin" /> : <span>Add Plate</span>}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Link Associated Driver Modal */}
      {showDriverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-card border border-border max-w-md w-full rounded-2xl p-6 md:p-8 space-y-4 shadow-2xl relative">
            <button onClick={() => setShowDriverModal(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
              <X size={18} />
            </button>

            <div className="space-y-1 pb-2 border-b border-border">
              <h3 className="font-bold text-lg">Link Associated Driver</h3>
              <p className="text-xs text-muted-foreground">Permit another driver account (by phone number) to access and pay for this plate.</p>
            </div>

            <form onSubmit={handleAddAssociatedDriver} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Driver Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +251911223344"
                  value={driverPhone}
                  onChange={e => setDriverPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={registering}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all disabled:opacity-50"
              >
                {registering ? <Loader2 size={14} className="animate-spin" /> : <span>Link Driver</span>}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Link Payment Account Modal */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-card border border-border max-w-md w-full rounded-2xl p-6 md:p-8 space-y-4 shadow-2xl relative">
            <button onClick={() => setShowAccountModal(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
              <X size={18} />
            </button>

            <div className="space-y-1 pb-2 border-b border-border">
              <h3 className="font-bold text-lg">Link payment account</h3>
              <p className="text-xs text-muted-foreground">Enable auto billing exits via Telebirr or CBE Birr.</p>
            </div>

            <form onSubmit={handleLinkAccount} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Mobile Money Provider</label>
                <select
                  value={provider}
                  onChange={e => setProvider(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                >
                  <option value="TeleBirr">TeleBirr</option>
                  <option value="CBEBirr">CBE Birr</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Account Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +251900112233"
                  value={accountPhone}
                  onChange={e => setAccountPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-2">
                <span className="font-semibold text-muted-foreground">Set as Primary Method</span>
                <input
                  type="checkbox"
                  checked={isDefaultAccount}
                  onChange={e => setIsDefaultAccount(e.target.checked)}
                  className="rounded border-border text-foreground focus:ring-0"
                />
              </div>

              <button
                type="submit"
                disabled={registering}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all disabled:opacity-50"
              >
                {registering ? <Loader2 size={14} className="animate-spin" /> : <span>Link Account</span>}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Loader2(props: any) {
  return (
    <svg className={`animate-spin ${props.className || ''}`} width={props.size || 16} height={props.size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
