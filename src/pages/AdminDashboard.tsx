import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Ruler,
  Scissors,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { AdminOverview, type AdminTab } from '../components/admin/AdminOverview';
import { BillingModule } from '../components/admin/BillingModule';
import { CustomersModule } from '../components/admin/CustomersModule';
import { InventoryModule } from '../components/admin/InventoryModule';
import { MeasurementsModule } from '../components/admin/MeasurementsModule';
import { OrdersModule } from '../components/admin/OrdersModule';
import { ProductionModule } from '../components/admin/ProductionModule';
import { ReportsModule } from '../components/admin/ReportsModule';
import { FirebaseSetupModal } from '../components/FirebaseSetupGuide';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { useAuth } from '../contexts/AuthContext';
import {
  listCustomersAdmin,
  listFabricsAdmin,
  listInventoryTransactionsAdmin,
  listInvoicesAdmin,
  listMeasurementsAdmin,
  listOrdersAdmin,
  listPaymentsAdmin,
  listProductionUpdatesAdmin,
  seedDemoBoutiqueData,
} from '../lib/firestoreService';
import type {
  Customer,
  Fabric,
  InventoryTransaction,
  Invoice,
  Measurement,
  Order,
  Payment,
  ProductionUpdate,
} from '../types/boutique';
import { BoutiqueLogoMark } from './LandingPage';

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'measurements', label: 'Measurements', icon: Ruler },
  { id: 'inventory', label: 'Fabric Inventory', icon: Package },
  { id: 'production', label: 'Production Tracker', icon: Scissors },
  { id: 'billing', label: 'Billing & Invoices', icon: FileText },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
];

export const AdminDashboard: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [productionUpdates, setProductionUpdates] = useState<ProductionUpdate[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((cur) => (cur?.text === text ? null : cur));
    }, 4500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [c, o, m, f, tx, p, inv, pay] = await Promise.all([
        listCustomersAdmin(),
        listOrdersAdmin(),
        listMeasurementsAdmin(),
        listFabricsAdmin(),
        listInventoryTransactionsAdmin(),
        listProductionUpdatesAdmin(),
        listInvoicesAdmin(),
        listPaymentsAdmin(),
      ]);
      setCustomers(c);
      setOrders(o);
      setMeasurements(m);
      setFabrics(f);
      setTransactions(tx);
      setProductionUpdates(p);
      setInvoices(inv);
      setPayments(pay);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to fetch Firestore boutique records.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await seedDemoBoutiqueData(user?.email || 'Admin');
      await loadAll();
      notify('success', 'Demo boutique records saved to Cloud Firestore.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load demo data.');
    } finally {
      setSeeding(false);
    }
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Overview';
  const adminEmail = user?.email || profile?.email || 'Admin';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#232023] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFDFB] border-r border-[#E5D9C8] no-print">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-[#E5D9C8]">
          <BoutiqueLogoMark className="w-6 h-6" />
          <span className="font-display text-2xl font-semibold text-[#232023]">BoutiqueEase</span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
            <p className="font-medium text-[#232023] truncate">
              {profile?.displayName || 'Boutique Owner'}
            </p>
            <p className="text-[#6E6566] truncate">{adminEmail}</p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-[#EFE7DC] text-[#232023] rounded-lg hover:bg-[#E5D9C8] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#232023]/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FFFDFB] h-full flex flex-col border-r border-[#E5D9C8] z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5D9C8]">
              <div className="flex items-center gap-2">
                <BoutiqueLogoMark className="w-6 h-6" />
                <span className="font-display text-xl font-semibold">BoutiqueEase</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-lg text-[#6E6566]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      active ? 'bg-[#F7E6E8] text-[#232023]' : 'text-[#6E6566]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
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

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E5D9C8] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg border border-[#E5D9C8] text-[#232023]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm text-[#6E6566] truncate">
              <span>Admin Studio</span>
              <span className="mx-2">/</span>
              <span className="font-medium text-[#232023]">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg hover:bg-[#EFE7DC] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setSetupOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg hover:bg-[#EFE7DC] transition-colors cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Firebase Guide</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {loadError && (
            <div className="mb-6 p-4 rounded-xl bg-[#FDF6F7] border border-[#E4B8BD] text-xs text-[#7D2830] break-words">
              {loadError}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-10 w-64 bg-[#EFE7DC] rounded-lg animate-pulse" />
              <div className="grid sm:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl animate-pulse" />
                ))}
              </div>
              <div className="h-64 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <AdminOverview
                  customers={customers}
                  orders={orders}
                  fabrics={fabrics}
                  invoices={invoices}
                  onNavigateTab={setActiveTab}
                  onSeedDemo={handleSeedDemo}
                  seeding={seeding}
                />
              )}
              {activeTab === 'customers' && (
                <CustomersModule
                  customers={customers}
                  orders={orders}
                  measurements={measurements}
                  onRefresh={loadAll}
                  onNotify={notify}
                />
              )}
              {activeTab === 'orders' && (
                <OrdersModule
                  orders={orders}
                  customers={customers}
                  fabrics={fabrics}
                  adminEmail={adminEmail}
                  onRefresh={loadAll}
                  onNotify={notify}
                />
              )}
              {activeTab === 'measurements' && (
                <MeasurementsModule
                  measurements={measurements}
                  customers={customers}
                  adminEmail={adminEmail}
                  onRefresh={loadAll}
                  onNotify={notify}
                />
              )}
              {activeTab === 'inventory' && (
                <InventoryModule
                  fabrics={fabrics}
                  transactions={transactions}
                  orders={orders}
                  adminEmail={adminEmail}
                  onRefresh={loadAll}
                  onNotify={notify}
                />
              )}
              {activeTab === 'production' && (
                <ProductionModule
                  productionUpdates={productionUpdates}
                  orders={orders}
                  adminEmail={adminEmail}
                  onRefresh={loadAll}
                  onNotify={notify}
                />
              )}
              {activeTab === 'billing' && (
                <BillingModule
                  invoices={invoices}
                  payments={payments}
                  orders={orders}
                  adminEmail={adminEmail}
                  onRefresh={loadAll}
                  onNotify={notify}
                />
              )}
              {activeTab === 'reports' && (
                <ReportsModule orders={orders} invoices={invoices} fabrics={fabrics} />
              )}
            </>
          )}
        </main>
      </div>

      <FirebaseSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};
