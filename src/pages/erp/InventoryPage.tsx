import React from 'react';
import { InventoryModule } from '../../components/admin/InventoryModule';

export const InventoryPage: React.FC = () => {
  return (
    <InventoryModule
      initialTab="products"
      title="Inventory & Stock Control"
      subtitle="Manage ready-made POS garments, fabric yardage, SKUs, and real-time low-stock alerts."
    />
  );
};
