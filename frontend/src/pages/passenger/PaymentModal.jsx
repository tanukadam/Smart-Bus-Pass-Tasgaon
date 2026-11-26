import React from 'react';
import RealTimePaymentGatewayModal from './RealTimePaymentGatewayModal';

/**
 * Universal payment gateway modal for SmartBusPass Tasgaon.
 * Wraps RealTimePaymentGatewayModal to ensure seamless, error-free checkout
 * for all routes, renewals, and pass applications.
 */
const PaymentModal = ({ application, onClose, onSuccess }) => {
  return (
    <RealTimePaymentGatewayModal
      application={application}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
};

export default PaymentModal;
