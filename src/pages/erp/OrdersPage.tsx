import React from 'react';
import { OrdersModule } from '../../components/admin/OrdersModule';

interface OrdersPageProps {
  selectedLocation: string;
  onOpenDesignStudio: (customerId: string, orderId?: string) => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  selectedLocation,
  onOpenDesignStudio,
}) => {
  return (
    <OrdersModule
      selectedLocation={selectedLocation}
      onOpenDesignStudio={onOpenDesignStudio}
    />
  );
};
