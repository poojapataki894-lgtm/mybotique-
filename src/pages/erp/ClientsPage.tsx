import React from 'react';
import { CustomersModule } from '../../components/admin/CustomersModule';

interface ClientsPageProps {
  onOpenDesignStudio: (customerId: string) => void;
}

export const ClientsPage: React.FC<ClientsPageProps> = ({ onOpenDesignStudio }) => {
  return <CustomersModule onOpenDesignStudio={onOpenDesignStudio} />;
};
