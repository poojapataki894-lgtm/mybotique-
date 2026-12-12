import React, { useState } from 'react';
import { NotificationsModule, RolesModule } from '../components/admin/ErpOperationsModules';
import { FirebaseSetupModal } from '../components/FirebaseSetupGuide';
import { ToastBanner } from '../components/ToastBanner';
import { useErpData } from '../contexts/ErpDataContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { MeasurementLayout } from '../layouts/MeasurementLayout';
import { POSLayout } from '../layouts/POSLayout';
import type { AdminTab } from '../types/boutique';
import { AnalyticsPage } from './erp/AnalyticsPage';
import { ClientsPage } from './erp/ClientsPage';
import { DashboardPage } from './erp/DashboardPage';
import { ExpensesPage } from './erp/ExpensesPage';
import { FabricsPage } from './erp/FabricsPage';
import { FinancePage } from './erp/FinancePage';
import { InventoryPage } from './erp/InventoryPage';
import { MeasurementsPage } from './erp/MeasurementsPage';
import { OrdersPage } from './erp/OrdersPage';
import { PosPage } from './erp/PosPage';
import { PurchasesPage } from './erp/PurchasesPage';
import { SalesPage } from './erp/SalesPage';
import { SettingsPage } from './erp/SettingsPage';
import { SuppliersPage } from './erp/SuppliersPage';
import { UsersPage } from './erp/UsersPage';

export const AdminDashboard: React.FC = () => {
  const { loading, error, toast, dismissToast } = useErpData();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [setupOpen, setSetupOpen] = useState(false);

  const [studioTarget, setStudioTarget] = useState<{
    customerId?: string;
    orderId?: string;
  }>({});

  const openDesignStudio = (customerId?: string, orderId?: string) => {
    setStudioTarget({ customerId, orderId });
    setActiveTab('measurements');
  };

  const handleSelectTab = (tab: AdminTab) => {
    if (tab === 'design-studio') {
      setActiveTab('measurements');
      return;
    }
    setActiveTab(tab);
  };

  const loadingFallback = (
    <div className="space-y-4">
      <div className="h-9 w-64 bg-slate-200 rounded-lg animate-pulse" />
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse"
          />
        ))}
      </div>
      <div className="h-72 bg-white border border-slate-200 rounded-lg animate-pulse" />
    </div>
  );

  const errorBanner = error ? (
    <div className="mb-4 p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
      {error}
    </div>
  ) : null;

  const isMeasurementView = activeTab === 'measurements' || activeTab === 'design-studio';
  const isPosView = activeTab === 'pos';

  let workspace: React.ReactNode;

  if (isPosView) {
    workspace = (
      <POSLayout
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        selectedLocation={selectedLocation}
        onChangeLocation={setSelectedLocation}
      >
        {errorBanner}
        {loading ? loadingFallback : <PosPage selectedLocation={selectedLocation} />}
      </POSLayout>
    );
  } else if (isMeasurementView) {
    workspace = (
      <MeasurementLayout activeTab={activeTab} onSelectTab={handleSelectTab}>
        {errorBanner}
        {loading ? (
          loadingFallback
        ) : (
          <MeasurementsPage
            initialCustomerId={studioTarget.customerId}
            initialOrderId={studioTarget.orderId}
            onCancel={() => handleSelectTab('dashboard')}
          />
        )}
      </MeasurementLayout>
    );
  } else {
    workspace = (
      <AdminLayout
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        selectedLocation={selectedLocation}
        onChangeLocation={setSelectedLocation}
        onOpenSetupGuide={() => setSetupOpen(true)}
      >
        {errorBanner}
        {loading ? (
          loadingFallback
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardPage
                selectedLocation={selectedLocation}
                onNavigateTab={handleSelectTab}
              />
            )}
            {activeTab === 'clients' && (
              <ClientsPage onOpenDesignStudio={(customerId) => openDesignStudio(customerId)} />
            )}
            {activeTab === 'inventory' && <InventoryPage />}
            {activeTab === 'fabrics' && <FabricsPage />}
            {activeTab === 'orders' && (
              <OrdersPage
                selectedLocation={selectedLocation}
                onOpenDesignStudio={(customerId, orderId) =>
                  openDesignStudio(customerId, orderId)
                }
              />
            )}
            {activeTab === 'suppliers' && <SuppliersPage />}
            {activeTab === 'purchases' && <PurchasesPage />}
            {activeTab === 'sales' && <SalesPage />}
            {activeTab === 'expenses' && <ExpensesPage />}
            {activeTab === 'finance' && <FinancePage onNavigateTab={handleSelectTab} />}
            {activeTab === 'analytics' && <AnalyticsPage selectedLocation={selectedLocation} />}
            {activeTab === 'users' && <UsersPage />}
            {activeTab === 'roles' && <RolesModule />}
            {activeTab === 'notifications' && (
              <NotificationsModule onNavigateTab={handleSelectTab} />
            )}
            {activeTab === 'settings' && <SettingsPage />}
          </>
        )}
      </AdminLayout>
    );
  }

  return (
    <>
      {workspace}
      <FirebaseSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
      <ToastBanner toast={toast} onDismiss={dismissToast} />
    </>
  );
};
