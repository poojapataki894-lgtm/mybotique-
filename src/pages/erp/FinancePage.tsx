import React from 'react';
import { FinanceModule } from '../../components/admin/ErpOperationsModules';
import type { AdminTab } from '../../types/boutique';

interface FinancePageProps {
  onNavigateTab: (tab: AdminTab) => void;
}

export const FinancePage: React.FC<FinancePageProps> = ({ onNavigateTab }) => {
  return <FinanceModule onNavigateTab={onNavigateTab} />;
};
