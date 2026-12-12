import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CreditCard,
  Download,
  LogOut,
  Menu,
  RefreshCw,
  RotateCcw,
  Ruler,
  Scissors,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { ToastBanner } from '../components/ToastBanner';
import { useAuth } from '../contexts/AuthContext';
import { useErpData } from '../contexts/ErpDataContext';
import { downloadInvoicePdf, formatCurrency } from '../lib/pdfInvoice';
import { ORDER_STATUSES, type Measurement } from '../types/boutique';
import { BoutiqueLogoMark } from './LandingPage';

type CustomerTab =
  | 'overview'
  | 'orders'
  | 'track'
  | 'measurements'
  | 'payments'
  | 'delivery'
  | 'profile';

const CUSTOMER_NAV: {
  id: CustomerTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: ShoppingBag },
  { id: 'orders', label: 'My Orders', icon: ShoppingBag },
  { id: 'track', label: 'Track My Order', icon: Scissors },
  { id: 'measurements', label: 'My Measurements', icon: Ruler },
  { id: 'payments', label: 'Payment History', icon: CreditCard },
  { id: 'delivery', label: 'Delivery Info', icon: Calendar },
  { id: 'profile', label: 'My Profile', icon: User },
];

const MEASUREMENT_LABELS: { key: keyof Measurement; label: string }[] = [
  { key: 'chest', label: 'Chest' },
  { key: 'bust', label: 'Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hip', label: 'Hip' },
  { key: 'shoulder', label: 'Shoulder Width' },
  { key: 'sleeveLength', label: 'Sleeve Length' },
  { key: 'garmentLength', label: 'Garment Length' },
  { key: 'neck', label: 'Neck' },
  { key: 'wrist', label: 'Wrist' },
  { key: 'ankle', label: 'Ankle' },
  { key: 'armhole', label: 'Armhole' },
  { key: 'shirtLength', label: 'Top Length' },
  { key: 'trouserLength', label: 'Trouser Length' },
  { key: 'inseam', label: 'Inseam' },
  { key: 'thigh', label: 'Thigh' },
  { key: 'knee', label: 'Knee' },
];

export const CustomerDashboard: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const {
    data,
    loading,
    error,
    toast,
    isDemoMode,
    notify,
    dismissToast,
    refreshData,
    resetDemoData,
    saveClientProfile,
  } = useErpData();

  const [activeTab, setActiveTab] = useState<CustomerTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const primaryCust = data.customers[0];

  const [profileForm, setProfileForm] = useState({
    displayName: profile?.displayName || primaryCust?.name || user?.displayName || '',
    phone: profile?.phone || primaryCust?.phone || '',
    address: profile?.address || primaryCust?.address || '',
  });

  useEffect(() => {
    setProfileForm({
      displayName: profile?.displayName || primaryCust?.name || user?.displayName || '',
      phone: profile?.phone || primaryCust?.phone || '',
      address: profile?.address || primaryCust?.address || '',
    });
  }, [profile, primaryCust, user]);

  const summary = useMemo(() => {
    const activeOrders = data.orders.filter((o) => o.status !== 'Delivered');
    const balanceDue = data.orders.reduce((s, o) => s + (o.remainingBalance || 0), 0);
    const nextDelivery = [...activeOrders].sort((a, b) =>
      a.deliveryDate.localeCompare(b.deliveryDate)
    )[0];
    return { activeCount: activeOrders.length, balanceDue, nextDelivery };
  }, [data.orders]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.displayName.trim() || !profileForm.phone.trim()) {
      notify('error', 'Name and phone number are required.');
      return;
    }
    setSavingProfile(true);
    try {
      await saveClientProfile({
        displayName: profileForm.displayName.trim(),
        phone: profileForm.phone.trim(),
        address: profileForm.address.trim(),
      });
      notify('success', 'Your profile details have been saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const clientName =
    profile?.displayName || primaryCust?.name || user?.displayName || 'Valued Client';
  const activeNavLabel = CUSTOMER_NAV.find((n) => n.id === activeTab)?.label || 'Overview';

  const renderSidebarNav = (mobile = false) => (
    <>
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-orange-600/20 border border-orange-500/30 flex items-center justify-center">
            <BoutiqueLogoMark className="w-4 h-4 text-orange-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">
              {data.settings.boutiqueName || 'BoutiqueEase'}
            </div>
            <div className="text-[10px] text-slate-400">Client Atelier Portal</div>
          </div>
        </div>
        {mobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {CUSTOMER_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (mobile) setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-2.5">
        <div className="px-2 text-xs">
          <p className="font-semibold text-white truncate">{clientName}</p>
          <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-slate-800 text-slate-200 rounded-lg hover:bg-slate-700 hover:text-white cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Dark Navy Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F172A] border-r border-slate-800 no-print">
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-[#0F172A] h-full flex flex-col border-r border-slate-800 z-10">
            {renderSidebarNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500">
              <span>Client Portal</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-900">{activeNavLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refreshData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        {isDemoMode && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="text-xs text-amber-950 font-medium">
              <span className="font-bold">DEMO DATA – Sample Records</span> · Viewing sample client
              account ({clientName}) in isolated local browser storage.
            </div>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-amber-600 text-white rounded-md hover:bg-amber-700 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-2">
                    <p className="text-xs text-orange-600 font-semibold">Personal Atelier Portal</p>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                      Welcome, {clientName}
                    </h1>
                    <p className="text-sm text-slate-500">
                      Track bespoke stitching progress, inspect saved garment measurements in
                      centimetres, and download tax invoice PDFs.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <span className="text-xs font-medium text-slate-500">
                        Active Garment Orders
                      </span>
                      <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
                        {summary.activeCount}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <span className="text-xs font-medium text-slate-500">
                        Next Expected Delivery
                      </span>
                      <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
                        {summary.nextDelivery ? summary.nextDelivery.deliveryDate : 'None scheduled'}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <span className="text-xs font-medium text-slate-500">
                        Outstanding Balance
                      </span>
                      <p className="text-2xl font-bold tabular-nums mt-1 text-rose-700">
                        {formatCurrency(summary.balanceDue)}
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('track')}
                      className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-indigo-400 transition-colors cursor-pointer"
                    >
                      <h2 className="text-lg font-bold text-slate-900">
                        Track Stitching Progress
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Follow your bespoke garments step-by-step from cutting to final quality check.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('measurements')}
                      className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-indigo-400 transition-colors cursor-pointer"
                    >
                      <h2 className="text-lg font-bold text-slate-900">
                        Inspect Studio Measurements
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Review official boutique measurement silhouettes and style specifications.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Orders</h1>
                  {data.orders.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                      No orders are currently linked to your account.
                    </div>
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <th className="py-3 px-4 font-semibold">Order #</th>
                            <th className="py-3 px-4 font-semibold">Garment &amp; Design</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold">Trial Date</th>
                            <th className="py-3 px-4 font-semibold">Delivery Date</th>
                            <th className="py-3 px-4 font-semibold text-right">Total</th>
                            <th className="py-3 px-4 font-semibold text-right">Balance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.orders.map((o) => (
                            <tr key={o.orderId} className="hover:bg-slate-50">
                              <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                                {o.orderNumber}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-medium text-slate-900">{o.garmentCategory}</div>
                                <div className="text-[11px] text-slate-500">
                                  {o.fabricName || o.description}
                                </div>
                                {o.designSpecs?.neckDesign && (
                                  <div className="text-[11px] text-indigo-600 mt-0.5">
                                    {o.designSpecs.neckDesign} · {o.designSpecs.sleeveDesign}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-orange-600">
                                {o.status}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-600">
                                {o.trialDate || '—'}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-600">
                                {o.deliveryDate}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium">
                                {formatCurrency(o.totalAmount)}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-rose-700">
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
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Track My Order
                  </h1>
                  {data.orders.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                      Once your boutique creates an order for your account, its live stitching
                      timeline will appear here.
                    </div>
                  ) : (
                    data.orders.map((o) => {
                      const idx = ORDER_STATUSES.indexOf(o.status);
                      const prod = data.productionUpdates.find((p) => p.orderId === o.orderId);
                      return (
                        <div
                          key={o.orderId}
                          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h2 className="text-lg font-bold text-slate-900">
                                {o.orderNumber} · {o.garmentCategory}
                              </h2>
                              <p className="text-xs text-slate-500">
                                Expected Delivery:{' '}
                                <span className="font-mono font-medium">{o.deliveryDate}</span>
                                {prod?.assignedTailor
                                  ? ` · Master Tailor: ${prod.assignedTailor}`
                                  : ''}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-orange-600">
                              {o.status}
                            </span>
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
                                      ? 'bg-orange-50 border-orange-400 font-semibold text-slate-900'
                                      : completed
                                        ? 'bg-slate-50 border-slate-300 text-slate-800'
                                        : 'bg-white border-slate-200 text-slate-400'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-mono text-[10px]">0{sIdx + 1}</span>
                                    {completed && <Check className="w-3 h-3 text-orange-600" />}
                                  </div>
                                  <div>{st}</div>
                                </div>
                              );
                            })}
                          </div>

                          {prod?.notes && (
                            <p className="text-xs text-slate-600 border-t border-slate-100 pt-3">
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
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      My Measurements (cm)
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Official studio measurement models maintained by your tailor.
                    </p>
                  </div>
                  {data.measurements.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                      No measurement sheets recorded for your profile yet.
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      {data.measurements.map((m) => (
                        <div
                          key={m.measurementId}
                          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                        >
                          <div className="border-b border-slate-200 pb-3">
                            <h2 className="text-lg font-bold text-slate-900">{m.label}</h2>
                            <p className="text-xs text-slate-500">
                              Unit: Centimetres (cm) · Recorded by {m.recordedBy}
                            </p>
                          </div>
                          <div className="grid grid-cols-3 gap-2.5 text-xs">
                            {MEASUREMENT_LABELS.map(({ key, label }) => {
                              const val = Number(m[key] ?? 0);
                              if (!val || val <= 0) return null;
                              return (
                                <div key={String(key)} className="bg-slate-50 rounded-lg p-2.5">
                                  <span className="text-[11px] text-slate-500 block">{label}</span>
                                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                                    {val} cm
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          {(m.neckDesign || m.sleeveDesign || m.frontDesign) && (
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                              <div className="font-semibold text-slate-800">Saved Style Specs</div>
                              <div className="text-slate-600">
                                {[m.neckDesign, m.sleeveDesign, m.frontDesign, m.sideDesign]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            </div>
                          )}
                          {m.additionalMeasurements && (
                            <p className="text-xs text-slate-600">
                              Additional: {m.additionalMeasurements}
                            </p>
                          )}
                          {m.notes && <p className="text-xs text-slate-500">Notes: {m.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'payments' && (
                <div className="space-y-6">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Payment History &amp; Invoices
                  </h1>

                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                    <h2 className="text-base font-bold text-slate-900">My Invoices</h2>
                    {data.invoices.length === 0 ? (
                      <p className="text-xs text-slate-500">No invoices generated yet.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-2.5 pr-3 font-semibold">Invoice #</th>
                              <th className="py-2.5 px-3 font-semibold">Order</th>
                              <th className="py-2.5 px-3 font-semibold">Status</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Paid</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Remaining</th>
                              <th className="py-2.5 pl-3 font-semibold text-right">PDF</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {data.invoices.map((inv) => (
                              <tr key={inv.invoiceId}>
                                <td className="py-3 pr-3 font-mono font-semibold text-slate-900">
                                  {inv.invoiceNumber}
                                </td>
                                <td className="py-3 px-3 font-mono text-slate-500">
                                  {inv.orderNumber}
                                </td>
                                <td className="py-3 px-3 font-medium text-slate-800">
                                  {inv.paymentStatus}
                                </td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums">
                                  {formatCurrency(inv.totalAmount)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">
                                  {formatCurrency(inv.amountPaid)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums text-rose-700">
                                  {formatCurrency(inv.remainingBalance)}
                                </td>
                                <td className="py-3 pl-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadInvoicePdf(
                                        inv,
                                        data.payments.filter((p) => p.invoiceId === inv.invoiceId)
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline cursor-pointer"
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

                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                    <h2 className="text-base font-bold text-slate-900">Recorded Receipts</h2>
                    {data.payments.length === 0 ? (
                      <p className="text-xs text-slate-500">No recorded payments yet.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-2 pr-3 font-semibold">Date</th>
                              <th className="py-2 px-3 font-semibold">Invoice #</th>
                              <th className="py-2 px-3 font-semibold">Method</th>
                              <th className="py-2 pl-3 font-semibold text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {data.payments.map((p) => (
                              <tr key={p.paymentId}>
                                <td className="py-2.5 pr-3 font-mono text-slate-500">
                                  {p.paymentDate}
                                </td>
                                <td className="py-2.5 px-3 font-mono font-medium">
                                  {p.invoiceNumber}
                                </td>
                                <td className="py-2.5 px-3">{p.method}</td>
                                <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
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
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Delivery Information
                  </h1>
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="text-xs">
                      <span className="text-slate-500 block">Delivery Address on File</span>
                      <span className="text-sm font-semibold text-slate-900">
                        {profile?.address ||
                          primaryCust?.address ||
                          'No address saved yet (update in My Profile).'}
                      </span>
                    </div>
                    <div className="border-t border-slate-200 pt-4 space-y-2.5">
                      <h2 className="text-base font-bold text-slate-900">
                        Trial &amp; Delivery Dates
                      </h2>
                      {data.orders.length === 0 ? (
                        <p className="text-xs text-slate-500">No active deliveries scheduled.</p>
                      ) : (
                        data.orders.map((o) => (
                          <div
                            key={o.orderId}
                            className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <span className="font-mono font-semibold text-slate-900">
                                {o.orderNumber}
                              </span>{' '}
                              · {o.garmentCategory} ({o.status})
                            </div>
                            <div className="font-mono text-slate-600">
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
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
                  <form
                    onSubmit={handleProfileSave}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        disabled
                        value={user?.email || ''}
                        className="w-full px-3.5 py-2 text-sm bg-slate-100 border border-slate-200 rounded-lg text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.displayName}
                        onChange={(e) =>
                          setProfileForm((f) => ({ ...f, displayName: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Delivery Address
                      </label>
                      <textarea
                        rows={2}
                        value={profileForm.address}
                        onChange={(e) =>
                          setProfileForm((f) => ({ ...f, address: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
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

      <ToastBanner toast={toast} onDismiss={dismissToast} />
    </div>
  );
};
