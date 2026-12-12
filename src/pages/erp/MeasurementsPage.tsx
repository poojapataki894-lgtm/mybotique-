import React from 'react';
import { DesignMeasurementStudio } from '../../components/admin/DesignMeasurementStudio';

interface MeasurementsPageProps {
  initialCustomerId?: string;
  initialOrderId?: string;
  onCancel?: () => void;
}

export const MeasurementsPage: React.FC<MeasurementsPageProps> = ({
  initialCustomerId,
  initialOrderId,
  onCancel,
}) => {
  return (
    <DesignMeasurementStudio
      initialCustomerId={initialCustomerId}
      initialOrderId={initialOrderId}
      onCancel={onCancel}
    />
  );
};
