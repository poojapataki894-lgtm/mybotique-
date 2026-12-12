import React, { useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Ruler,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useErpData } from '../contexts/ErpDataContext';
import type { AdminTab } from '../types/boutique';
import { BoutiqueLogoMark } from '../pages/LandingPage';

const PURPLE_RAIL_ITEMS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'ERP', icon: LayoutDashboard },
  { id: 'measurements', label: 'Studio', icon: Ruler },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'fabrics', label: 'Fabrics', icon: Layers },
  { id: 'inventory', label: 'Stock', icon: Boxes },
  { id: 'pos', label: 'POS', icon: ShoppingCart },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface MeasurementLayoutProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  children: React.ReactNode;
}

export const MeasurementLayout: React.FC<MeasurementLayoutProps> = ({
  activeTab,
  onSelectTab,
  children,
}) => {
  const { user, profile, logout } = useAuth();
  const { data, isDemoMode, resetDemoData } = useErpData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const boutiqueTitle = data.settings.boutiqueName || 'BoutiqueEase';
  const adminName = profile?.displayName || user?.displayName || 'Master Tailor';

  return (
    <div className="min-h-screen bg-[#F3F4F8] text-slate-900 flex">
      {/* Purple Vertical Left Icon Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-[76px] lg:flex-col lg:fixed lg:inset-y-0 bg-[#4C1D95] text-white border-r border-purple-900/60 no-print z-30">
        <div className="h-14 flex items-center justify-center border-b border-purple-800/70 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            title="Return to Main Dashboard"
            className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
          >
            <BoutiqueLogoMark className="w-5 h-5 text-white" />
          </button>
        </div>

        <nav className="flex-1 py-3 px-1.5 space-y-1.5 overflow-y-auto flex flex-col items-center">
          {PURPLE_RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.id === 'measurements'
                ? activeTab === 'measurements' || activeTab === 'design-studio'
                : activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                className={`w-full py-2 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#4C1D95] font-semibold shadow-xs'
                    : 'text-purple-100 hover:bg-purple-800/70 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-2 border-t border-purple-800/70 flex flex-col items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void logout()}
            title="Logout"
            className="w-full py-2 rounded-lg text-purple-100 hover:bg-purple-800/80 flex flex-col items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-[10px] leading-none">Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-60 bg-[#4C1D95] text-white h-full flex flex-col z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-purple-800">
              <span className="font-bold text-sm">{boutiqueTitle} Studio</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1 text-purple-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {PURPLE_RAIL_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-purple-100 hover:bg-purple-800 cursor-pointer"
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Light Studio Workspace */}
      <div className="flex-1 lg:pl-[76px] flex flex-col min-w-0">
        <header className="h-12 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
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
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-purple-800 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to ERP Dashboard</span>
            </button>
            <span className="text-slate-300 hidden sm:inline">|</span>
            <span className="text-xs font-semibold text-[#4C1D95] hidden sm:inline">
              {boutiqueTitle} · Garment Measurement &amp; Design Studio
            </span>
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
            <span className="text-xs text-slate-500 hidden md:inline">{adminName}</span>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
