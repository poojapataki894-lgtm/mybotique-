import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  FileText,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Receipt,
  RefreshCw,
  RotateCcw,
  Ruler,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useErpData } from '../contexts/ErpDataContext';
import { BOUTIQUE_LOCATIONS, type AdminTab } from '../types/boutique';
import { BoutiqueLogoMark } from '../pages/LandingPage';

export const ADMIN_SIDEBAR_ITEMS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', label: 'POS', icon: ShoppingCart },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'measurements', label: 'Measurements', icon: Ruler },
  { id: 'fabrics', label: 'Fabrics', icon: Layers },
  { id: 'suppliers', label: 'Suppliers', icon: Building2 },
  { id: 'purchases', label: 'Purchases', icon: Truck },
  { id: 'sales', label: 'Sales', icon: FileText },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'finance', label: 'Finance', icon: Wallet },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'users', label: 'Users', icon: UserCog },
  { id: 'roles', label: 'Roles & Permissions', icon: ShieldCheck },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface AdminLayoutProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  selectedLocation: string;
  onChangeLocation: (loc: string) => void;
  onOpenSetupGuide: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  onSelectTab,
  selectedLocation,
  onChangeLocation,
  onOpenSetupGuide,
  children,
}) => {
  const { user, profile, logout } = useAuth();
  const { data, loading, isDemoMode, refreshData, resetDemoData } = useErpData();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const alertCount = useMemo(() => {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekIso = nextWeek.toISOString().slice(0, 10);

    const lowFabrics = data.fabrics.filter((f) => f.availableQuantity <= f.minStockLevel).length;
    const lowProducts = data.products.filter((p) => p.stock <= 3).length;
    const upcomingDeliveries = data.orders.filter(
      (o) => o.status !== 'Delivered' && o.deliveryDate <= nextWeekIso
    ).length;
    const unpaidInvoices = data.invoices.filter((i) => i.remainingBalance > 0).length;

    return lowFabrics + lowProducts + upcomingDeliveries + unpaidInvoices;
  }, [data.fabrics, data.products, data.orders, data.invoices]);

  const searchResults = useMemo(() => {
    const term = globalQuery.trim().toLowerCase();
    if (term.length < 2) return [];
    const results: {
      id: string;
      kind: string;
      title: string;
      subtitle: string;
      tab: AdminTab;
    }[] = [];

    data.customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.phone.toLowerCase().includes(term) ||
          c.email.toLowerCase().includes(term)
      )
      .slice(0, 3)
      .forEach((c) => {
        results.push({
          id: `c_${c.customerId}`,
          kind: 'Client',
          title: c.name,
          subtitle: c.phone,
          tab: 'clients',
        });
      });

    data.orders
      .filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(term) ||
          o.customerName.toLowerCase().includes(term) ||
          o.garmentCategory.toLowerCase().includes(term)
      )
      .slice(0, 3)
      .forEach((o) => {
        results.push({
          id: `o_${o.orderId}`,
          kind: 'Order',
          title: `${o.orderNumber} · ${o.customerName}`,
          subtitle: `${o.garmentCategory} (${o.status})`,
          tab: 'orders',
        });
      });

    data.fabrics
      .filter(
        (f) =>
          f.name.toLowerCase().includes(term) ||
          f.fabricCode.toLowerCase().includes(term)
      )
      .slice(0, 2)
      .forEach((f) => {
        results.push({
          id: `f_${f.fabricId}`,
          kind: 'Fabric',
          title: f.name,
          subtitle: `${f.fabricCode} · ${f.availableQuantity} ${f.unit}`,
          tab: 'fabrics',
        });
      });

    data.products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.sku.toLowerCase().includes(term)
      )
      .slice(0, 2)
      .forEach((p) => {
        results.push({
          id: `p_${p.productId}`,
          kind: 'POS SKU',
          title: p.name,
          subtitle: `${p.sku} · Stock: ${p.stock}`,
          tab: 'pos',
        });
      });

    return results.slice(0, 8);
  }, [globalQuery, data]);

  const boutiqueTitle = data.settings.boutiqueName || 'BoutiqueEase';
  const adminName = profile?.displayName || user?.displayName || 'Boutique Owner';
  const adminEmail = user?.email || profile?.email || 'Admin';

  const renderSidebar = (isMobile = false) => (
    <>
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 shrink-0 bg-white">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-orange-500 text-white flex items-center justify-center shrink-0">
            <BoutiqueLogoMark className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-900 truncate whitespace-nowrap">
            {boutiqueTitle}
          </span>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto bg-white">
        {ADMIN_SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                if (isMobile) setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-orange-500 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'notifications' && alertCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded ${
                    active
                      ? 'bg-white text-orange-600'
                      : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 bg-slate-50/70 space-y-2 shrink-0">
        <div className="px-1">
          <p className="text-xs font-semibold text-slate-900 truncate">{adminName}</p>
          <p className="text-[11px] text-slate-500 truncate">{adminEmail}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 flex">
      {/* Fixed White Left Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-56 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 no-print z-30">
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-56 flex flex-col min-w-0">
        {/* Crisp White Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-md border border-slate-200 text-slate-700 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Location Selector */}
            <div className="hidden md:flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 shrink-0">
              <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <select
                aria-label="Select Boutique Location"
                value={selectedLocation}
                onChange={(e) => onChangeLocation(e.target.value)}
                className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">All Boutique Locations</option>
                {BOUTIQUE_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Global Search */}
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={globalQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search clients, orders, fabrics, SKUs..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
              {searchFocused && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-9 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onMouseDown={() => {
                        onSelectTab(res.tab);
                        setGlobalQuery('');
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center justify-between gap-3 border-b border-slate-100 last:border-0 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {res.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{res.subtitle}</div>
                      </div>
                      <span className="text-[10px] font-semibold text-orange-600 shrink-0">
                        {res.kind}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={loading}
              title="Refresh Data"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden xl:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('notifications')}
              aria-label="Notifications"
              className="relative p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {alertCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSetupGuide}
              title="Firebase Setup Guide"
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-7 h-7 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {adminName.slice(0, 1).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-slate-800 truncate max-w-[120px]">
                {adminName}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {isDemoMode && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="text-xs text-amber-950 font-medium">
              <span className="font-bold">DEMO DATA – Sample Records</span> · Isolated in local
              browser storage.
            </div>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-amber-600 text-white rounded-md hover:bg-amber-700 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
