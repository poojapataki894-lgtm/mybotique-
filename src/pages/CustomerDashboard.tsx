import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CreditCard,
  Download,
  LogOut,
  Menu,
  RefreshCw,
  Ruler,
  Scissors,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { useAuth } from '../contexts/AuthContext';
import {
  listCustomersForClient,
  listInvoicesForClient,
  listMeasurementsForClient,
  listOrdersForClient,
  listPaymentsForClient,
  listProductionForClient,
  updateUserProfile,
  upsertSelfCustomerProfile,
} from '../lib/firestoreService';
import { downloadInvoicePdf, formatCurrency } from '../lib/pdfInvoice';
import {
  ORDER_STATUSES,
  type Customer,
  type Invoice,
  type Measurement,
  type Order,
  type Payment,
  type ProductionUpdate,
} from '../types/boutique';
import { BoutiqueLogoMark } from './LandingPage';

type CustomerTab = 'overview' | 'orders' | 'track' | 'measurements' | 'payments' | 'delivery' | 'profile';

const CUSTOMER_NAV: { id: CustomerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: ShoppingBag },
  { id: 'orders', label: 'My Orders', icon: ShoppingBag },
  { id: 'track', label: 'Track My Order', icon: Scissors },
  { id: 'measurements', label: 'My Measurements', icon: Ruler },
  { id: 'payments', label: 'Payment History', icon: CreditCard },
  { id: 'delivery', label: 'Delivery Info', icon: Calendar },
  { id: 'profile', label: 'My Profile', icon: User },
];

const MEASUREMENT_LABELS: { key: keyof Measurement; label: string }[] = [
  { key: 'shoulder', label: 'Shoulder' },
  { key: 'bust', label: 'Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hip', label: 'Hip' },
  { key: 'sleeveLength', label: 'Sleeve Length' },
  { key: 'armhole', label: 'Armhole' },
  { key: 'neck', label: 'Neck' },
  { key: 'shirtLength', label: 'Shirt Length' },
  { key: 'trouserLength', label: 'Trouser Length' },
  { key: 'inseam', label: 'Inseam' },
  { key: 'thigh', label: 'Thigh' },
  { key: 'knee', label: 'Knee' },
  { key: 'ankle', label: 'Ankle' },
];

export const CustomerDashboard: React.FC = () => {
  const { user, profile, logout, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<CustomerTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [customerRecords, setCustomerRecords] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [production, setProduction] = useState<ProductionUpdate[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [profileForm, setProfileForm] = useState({
    displayName: profile?.displayName || '',
    phone: profile?.phone || '',
    address: profile?.address || '',
  });

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((cur) => (cur?.text === text ? null : cur));
    }, 4500);
  }, []);

  const loadClientData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    const email = (user.email || '').toLowerCase();
    const verified = Boolean(user.emailVerified);
    try {
      const [custs, ords, meas, prod, invs, pays] = await Promise.all([
        listCustomersForClient(user.uid, email, verified),
        listOrdersForClient(user.uid, email, verified),
        listMeasurementsForClient(user.uid, email, verified),
        listProductionForClient(user.uid, email, verified),
        listInvoicesForClient(user.uid, email, verified),
        listPaymentsForClient(user.uid, email, verified),
      ]);
      setCustomerRecords(custs);
      setOrders(ords);
      setMeasurements(meas);
      setProduction(prod);
      setInvoices(invs);
      setPayments(pays);

      const primaryCust = custs[0];
      setProfileForm({
        displayName: profile?.displayName || primaryCust?.name || user.displayName || '',
        phone: profile?.phone || primaryCust?.phone || '',
        address: profile?.address || primaryCust?.address || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your client records.');
    } finally {
      setLoading(false);
    }
  }, [user, profile]);

  useEffect(() => {
    void loadClientData();
  }, [loadClientData]);

  const summary = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Delivered');
    const balanceDue = orders.reduce((s, o) => s + (o.remainingBalance || 0), 0);
    const nextDelivery = [...activeOrders]
      .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))[0];
    return { activeCount: activeOrders.length, balanceDue, nextDelivery };
  }, [orders]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!profileForm.displayName.trim() || !profileForm.phone.trim()) {
      notify('error', 'Name and phone number are required.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile(user.uid, {
        displayName: profileForm.displayName,
        phone: profileForm.phone,
        address: profileForm.address,
      });
      await upsertSelfCustomerProfile({
        uid: user.uid,
        name: profileForm.displayName,
        email: user.email || '',
        phone: profileForm.phone,
        address: profileForm.address,
      });
      await refreshProfile();
      await loadClientData();
      notify('success', 'Your profile details have been saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const clientName = profile?.displayName || user?.displayName || 'Valued Client';
  const activeNavLabel = CUSTOMER_NAV.find((n) => n.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#232023] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFDFB] border-r border-[#E5D9C8]">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-[#E5D9C8]">
          <BoutiqueLogoMark className="w-6 h-6" />
          <span className="font-display text-2xl font-semibold text-[#232023]">BoutiqueEase</span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {CUSTOMER_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F7E6E8] text-[#232023]'
                    : 'text-[#6E6566] hover:bg-[#FAF7F2] hover:text-[#232023]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#9E6367]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5D9C8] space-y-3">
          <div className="text-xs">
            <p className="font-medium text-[#232023] truncate">{clientName}</p>
            <p className="text-[#6E6566] truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-[#EFE7DC] text-[#232023] rounded-lg hover:bg-[#E5D9C8] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#232023]/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-[#FFFDFB] h-full flex flex-col border-r border-[#E5D9C8] z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5D9C8]">
              <span className="font-display text-xl font-semibold">BoutiqueEase</span>
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-1.5">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {CUSTOMER_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      activeTab === item.id ? 'bg-[#F7E6E8] text-[#232023]' : 'text-[#6E6566]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E5D9C8]">
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-[#EFE7DC] rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E5D9C8] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E5D9C8]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm text-[#6E6566]">
              <span>Client Portal</span>
              <span className="mx-2">/</span>
              <span className="font-medium text-[#232023]">{activeNavLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadClientData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg hover:bg-[#EFE7DC] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-[#FDF6F7] border border-[#E4B8BD] text-xs text-[#7D2830]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-24 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl animate-pulse" />
              <div className="h-48 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 sm:p-8 space-y-2">
                    <p className="text-xs text-[#9E6367] font-medium">Personal Atelier Portal</p>
                    <h1 className="text-3xl font-display font-semibold text-[#232023]">
                      Welcome, {clientName}
                    </h1>
                    <p className="text-sm text-[#6E6566]">
                      View your bespoke garment progress, official studio measurements in centimetres, and payment receipts.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
                      <span className="text-xs text-[#6E6566]">Active Garment Orders</span>
                      <p className="text-2xl font-display font-semibold tabular-nums mt-1">
                        {summary.activeCount}
                      </p>
                    </div>
                    <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
                      <span className="text-xs text-[#6E6566]">Next Expected Delivery</span>
                      <p className="text-2xl font-display font-semibold tabular-nums mt-1">
                        {summary.nextDelivery ? summary.nextDelivery.deliveryDate : 'None scheduled'}
                      </p>
                    </div>
                    <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
                      <span className="text-xs text-[#6E6566]">Outstanding Balance</span>
                      <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#9E3B42]">
                        {formatCurrency(summary.balanceDue)}
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('track')}
                      className="text-left bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 hover:border-[#B67B7E] transition-colors cursor-pointer"
                    >
                      <h2 className="text-xl font-display font-semibold text-[#232023]">
                        Track Stitching Progress
                      </h2>
                      <p className="text-xs text-[#6E6566] mt-1">
                        Follow your garments step-by-step from cutting to final quality check.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('measurements')}
                      className="text-left bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 hover:border-[#B67B7E] transition-colors cursor-pointer"
                    >
                      <h2 className="text-xl font-display font-semibold text-[#232023]">
                        Inspect Studio Measurements
                      </h2>
                      <p className="text-xs text-[#6E6566] mt-1">
                        Review your official boutique measurements recorded in centimetres.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <h1 className="text-3xl font-display font-semibold text-[#232023]">My Orders</h1>
                  {orders.length === 0 ? (
                    <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-10 text-center text-sm text-[#6E6566]">
                      No orders are currently linked to your account.
                    </div>
                  ) : (
                    <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-[#FAF7F2] border-b border-[#E5D9C8] text-[#6E6566]">
                            <th className="py-3 px-4 font-medium">Order #</th>
                            <th className="py-3 px-4 font-medium">Garment</th>
                            <th className="py-3 px-4 font-medium">Status</th>
                            <th className="py-3 px-4 font-medium">Trial Date</th>
                            <th className="py-3 px-4 font-medium">Delivery Date</th>
                            <th className="py-3 px-4 font-medium text-right">Total</th>
                            <th className="py-3 px-4 font-medium text-right">Balance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFE7DC]">
                          {orders.map((o) => (
                            <tr key={o.orderId}>
                              <td className="py-3.5 px-4 font-mono font-medium">{o.orderNumber}</td>
                              <td className="py-3.5 px-4">
                                <div>{o.garmentCategory}</div>
                                <div className="text-[11px] text-[#6E6566]">{o.fabricName || o.description}</div>
                              </td>
                              <td className="py-3.5 px-4 font-medium text-[#9E6367]">{o.status}</td>
                              <td className="py-3.5 px-4 font-mono">{o.trialDate || '—'}</td>
                              <td className="py-3.5 px-4 font-mono">{o.deliveryDate}</td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                                {formatCurrency(o.totalAmount)}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#9E3B42]">
                                {formatCurrency(o.remainingBalance)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'track' && (
                <div className="space-y-4">
                  <h1 className="text-3xl font-display font-semibold text-[#232023]">Track My Order</h1>
                  {orders.length === 0 ? (
                    <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-10 text-center text-sm text-[#6E6566]">
                      Once your boutique creates an order for your account, its live stitching timeline will appear here.
                    </div>
                  ) : (
                    orders.map((o) => {
                      const idx = ORDER_STATUSES.indexOf(o.status);
                      const prod = production.find((p) => p.orderId === o.orderId);
                      return (
                        <div
                          key={o.orderId}
                          className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h2 className="text-xl font-display font-semibold text-[#232023]">
                                {o.orderNumber} · {o.garmentCategory}
                              </h2>
                              <p className="text-xs text-[#6E6566]">
                                Expected Delivery: <span className="font-mono">{o.deliveryDate}</span>
                                {prod?.assignedTailor ? ` · Master Tailor: ${prod.assignedTailor}` : ''}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-[#9E6367]">{o.status}</span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                            {ORDER_STATUSES.map((st, sIdx) => {
                              const completed = sIdx <= idx;
                              const current = sIdx === idx;
                              return (
                                <div
                                  key={st}
                                  className={`p-2.5 rounded-lg border text-[11px] ${
                                    current
                                      ? 'bg-[#F7E6E8] border-[#B67B7E] font-semibold text-[#232023]'
                                      : completed
                                        ? 'bg-[#FAF7F2] border-[#E5D9C8] text-[#232023]'
                                        : 'bg-white border-[#EFE7DC] text-[#6E6566]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-mono text-[10px]">0{sIdx + 1}</span>
                                    {completed && <Check className="w-3 h-3 text-[#9E6367]" />}
                                  </div>
                                  <div>{st}</div>
                                </div>
                              );
                            })}
                          </div>

                          {prod?.notes && (
                            <p className="text-xs text-[#6E6566] border-t border-[#EFE7DC] pt-3">
                              Atelier Update: {prod.notes}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {activeTab === 'measurements' && (
                <div className="space-y-4">
                  <div>
                    <h1 className="text-3xl font-display font-semibold text-[#232023]">
                      My Measurements (cm)
                    </h1>
                    <p className="text-xs text-[#6E6566] mt-1">
                      Official studio measurements maintained by your tailor. Contact the boutique to request revisions.
                    </p>
                  </div>
                  {measurements.length === 0 ? (
                    <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-10 text-center text-sm text-[#6E6566]">
                      No measurement sheets recorded for your profile yet.
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      {measurements.map((m) => (
                        <div
                          key={m.measurementId}
                          className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4"
                        >
                          <div className="border-b border-[#EFE7DC] pb-3">
                            <h2 className="text-xl font-display font-semibold text-[#232023]">
                              {m.label}
                            </h2>
                            <p className="text-xs text-[#6E6566]">Unit: Centimetres (cm)</p>
                          </div>
                          <div className="grid grid-cols-3 gap-2.5 text-xs">
                            {MEASUREMENT_LABELS.map(({ key, label }) => {
                              const val = Number(m[key] ?? 0);
                              return (
                                <div key={String(key)} className="bg-[#FAF7F2] rounded-lg p-2.5">
                                  <span className="text-[11px] text-[#6E6566] block">{label}</span>
                                  <span className="font-mono tabular-nums font-medium text-[#232023]">
                                    {val > 0 ? `${val} cm` : '—'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          {m.notes && <p className="text-xs text-[#6E6566]">Notes: {m.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'payments' && (
                <div className="space-y-6">
                  <h1 className="text-3xl font-display font-semibold text-[#232023]">
                    Payment History &amp; Invoices
                  </h1>

                  <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-3">
                    <h2 className="text-xl font-display font-semibold text-[#232023]">My Invoices</h2>
                    {invoices.length === 0 ? (
                      <p className="text-xs text-[#6E6566]">No invoices generated yet.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#E5D9C8] text-[#6E6566]">
                              <th className="py-2.5 pr-3 font-medium">Invoice #</th>
                              <th className="py-2.5 px-3 font-medium">Order</th>
                              <th className="py-2.5 px-3 font-medium">Status</th>
                              <th className="py-2.5 px-3 font-medium text-right">Total</th>
                              <th className="py-2.5 px-3 font-medium text-right">Paid</th>
                              <th className="py-2.5 px-3 font-medium text-right">Remaining</th>
                              <th className="py-2.5 pl-3 font-medium text-right">PDF</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE7DC]">
                            {invoices.map((inv) => (
                              <tr key={inv.invoiceId}>
                                <td className="py-3 pr-3 font-mono font-medium">{inv.invoiceNumber}</td>
                                <td className="py-3 px-3 font-mono text-[#6E6566]">{inv.orderNumber}</td>
                                <td className="py-3 px-3 font-medium">{inv.paymentStatus}</td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums">
                                  {formatCurrency(inv.totalAmount)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums text-[#2F6B48]">
                                  {formatCurrency(inv.amountPaid)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums text-[#9E3B42]">
                                  {formatCurrency(inv.remainingBalance)}
                                </td>
                                <td className="py-3 pl-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadInvoicePdf(
                                        inv,
                                        payments.filter((p) => p.invoiceId === inv.invoiceId)
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-[#9E6367] hover:underline cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>PDF</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-3">
                    <h2 className="text-xl font-display font-semibold text-[#232023]">
                      Recorded Receipts
                    </h2>
                    {payments.length === 0 ? (
                      <p className="text-xs text-[#6E6566]">No recorded payments yet.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#E5D9C8] text-[#6E6566]">
                              <th className="py-2 pr-3 font-medium">Date</th>
                              <th className="py-2 px-3 font-medium">Invoice #</th>
                              <th className="py-2 px-3 font-medium">Method</th>
                              <th className="py-2 pl-3 font-medium text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE7DC]">
                            {payments.map((p) => (
                              <tr key={p.paymentId}>
                                <td className="py-2.5 pr-3 font-mono">{p.paymentDate}</td>
                                <td className="py-2.5 px-3 font-mono">{p.invoiceNumber}</td>
                                <td className="py-2.5 px-3">{p.method}</td>
                                <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#2F6B48]">
                                  {formatCurrency(p.amount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'delivery' && (
                <div className="space-y-4">
                  <h1 className="text-3xl font-display font-semibold text-[#232023]">
                    Delivery Information
                  </h1>
                  <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
                    <div className="text-xs">
                      <span className="text-[#6E6566] block">Delivery Address on File</span>
                      <span className="text-sm font-medium text-[#232023]">
                        {profile?.address || customerRecords[0]?.address || 'No address saved yet (update in My Profile).'}
                      </span>
                    </div>
                    <div className="border-t border-[#EFE7DC] pt-4 space-y-2.5">
                      <h2 className="text-lg font-display font-semibold text-[#232023]">
                        Trial &amp; Delivery Dates
                      </h2>
                      {orders.length === 0 ? (
                        <p className="text-xs text-[#6E6566]">No active deliveries scheduled.</p>
                      ) : (
                        orders.map((o) => (
                          <div
                            key={o.orderId}
                            className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E5D9C8] flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <span className="font-mono font-semibold">{o.orderNumber}</span> ·{' '}
                              {o.garmentCategory} ({o.status})
                            </div>
                            <div className="font-mono text-[#6E6566]">
                              Trial: {o.trialDate || 'TBD'} · Delivery: {o.deliveryDate}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="max-w-xl space-y-4">
                  <h1 className="text-3xl font-display font-semibold text-[#232023]">My Profile</h1>
                  <form
                    onSubmit={handleProfileSave}
                    className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-medium text-[#6E6566] mb-1">
                        Email Address (Verified Identity)
                      </label>
                      <input
                        type="email"
                        disabled
                        value={user?.email || ''}
                        className="w-full px-3.5 py-2 text-sm bg-[#EFE7DC] border border-[#E5D9C8] rounded-lg text-[#6E6566]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232023] mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={profileForm.displayName}
                        onChange={(e) =>
                          setProfileForm((f) => ({ ...f, displayName: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232023] mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232023] mb-1">
                        Delivery Address
                      </label>
                      <textarea
                        rows={2}
                        value={profileForm.address}
                        onChange={(e) => setProfileForm((f) => ({ ...f, address: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                      />
                    </div>
                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-50 cursor-pointer"
                      >
                        {savingProfile ? 'Saving...' : 'Save Profile'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};
