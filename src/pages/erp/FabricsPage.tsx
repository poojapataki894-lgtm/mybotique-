import React from 'react';
import { InventoryModule } from '../../components/admin/InventoryModule';

export const FabricsPage: React.FC = () => {
  return (
    <InventoryModule
      lockedTab="fabrics"
      title="Fabrics & Textile Rolls"
      subtitle="Track yardage, fabric supplier costs, roll reorder thresholds, and tailoring consumption."
    />
  );
};
