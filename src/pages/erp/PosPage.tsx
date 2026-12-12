import React from 'react';
import { PosModule } from '../../components/admin/PosModule';

interface PosPageProps {
  selectedLocation: string;
}

export const PosPage: React.FC<PosPageProps> = ({ selectedLocation }) => {
  return <PosModule selectedLocation={selectedLocation} />;
};
