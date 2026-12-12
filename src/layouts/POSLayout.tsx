import React, { useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  RotateCcw,
  Ruler,
  ShoppingBag,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useErpData } from '../contexts/ErpDataContext';
import { BOUTIQUE_LOCATIONS, type AdminTab } from '../types/boutique';
import { BoutiqueLogoMark } from '../pages/LandingPage';

const POS_NAVY_ITEMS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'pos', label: 'POS Register', icon: ShoppingCart },
  { id: 'sales', label: 'Sales & Receipts', icon: FileText },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'clients', label: 'Customers', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'measurements', label: 'Tailor Studio', icon: Ruler },
  { id: 'dashboard', label: 'ERP Dashboard', icon: LayoutDashboard },
];

interface POSLayoutProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  selectedLocation: string;
  onChangeLocation: (loc: string) => void;
  children: React.ReactNode;
}

export const POSLayout: React.FC<POSLayoutProps> = ({
  activeTab,
  onSelectTab,
  selectedLocation,
  onChangeLocation,
  children,
}) => {
  const { user, profile, logout } = useAuth();
  const { data, isDemoMode, resetDemoData } = useErpData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const boutiqueTitle = data.settings.boutiqueName || 'BoutiqueEase';
  const cashierName = profile?.displayName || user?.displayName || 'POS Cashier';

  const renderNavySidebar = (isMobile = false) => (
    <>
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-orange-600 text-white flex items-center justify-center shrink-0">
            <BoutiqueLogoMark className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">{boutiqueTitle}</div>
            <div className="text-[10px] text-slate-400">Retail POS</div>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
        {POS_NAVY_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                if (isMobile) setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-orange-600 text-white font-semibold'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-2 shrink-0">
        <div className="text-[11px] px-1">
          <div className="font-semibold text-white truncate">{cashierName}</div>
          <div className="text-slate-400 truncate">Counter Active</div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium bg-slate-800 text-slate-200 rounded-lg hover:bg-slate-700 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#EEF2F6] text-slate-900 flex">
      {/* Dark Navy Left Sidebar */}
      <aside className="hidden lg:flex lg:w-52 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F172A] border-r border-slate-800 no-print z-30">
        {renderNavySidebar(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-60 bg-[#0F172A] h-full flex flex-col z-10">
            {renderNavySidebar(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 lg:pl-52 flex flex-col min-w-0">
        <header className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded border border-slate-200 text-slate-700 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded px-2 py-1">
              <MapPin className="w-3 h-3 text-orange-600" />
              <select
                value={selectedLocation}
                onChange={(e) => onChangeLocation(e.target.value)}
                className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">All Outlets</option>
                {BOUTIQUE_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isDemoMode && (
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-amber-100 text-amber-900 rounded cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Demo</span>
              </button>
            )}
            <span className="text-xs font-mono text-slate-500">INR (₹)</span>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
