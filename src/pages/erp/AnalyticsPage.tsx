import React from 'react';
import { ReportsModule } from '../../components/admin/ReportsModule';

interface AnalyticsPageProps {
  selectedLocation: string;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ selectedLocation }) => {
  return <ReportsModule selectedLocation={selectedLocation} />;
};
