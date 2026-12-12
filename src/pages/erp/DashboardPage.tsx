import React from 'react';
import { AdminOverview } from '../../components/admin/AdminOverview';
import type { AdminTab } from '../../types/boutique';

interface DashboardPageProps {
  selectedLocation: string;
  onNavigateTab: (tab: AdminTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  selectedLocation,
  onNavigateTab,
}) => {
  return <AdminOverview selectedLocation={selectedLocation} onNavigateTab={onNavigateTab} />;
};
