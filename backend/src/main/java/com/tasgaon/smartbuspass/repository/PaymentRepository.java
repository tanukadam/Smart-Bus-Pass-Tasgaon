package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByTransactionReference(String transactionReference);
    Optional<Payment> findByApplicationId(Long applicationId);
    List<Payment> findByApplicationIdOrderByPaymentTimestampDesc(Long applicationId);
    Optional<Payment> findByGatewayOrderId(String gatewayOrderId);
    Optional<Payment> findByGatewayPaymentId(String gatewayPaymentId);
    Optional<Payment> findFirstByApplicationIdAndPaymentStatus(Long applicationId, com.tasgaon.smartbuspass.model.PaymentStatus paymentStatus);
    boolean existsByApplicationIdAndPaymentStatus(Long applicationId, com.tasgaon.smartbuspass.model.PaymentStatus paymentStatus);
    List<Payment> findByApplicationPassengerIdOrderByPaymentTimestampDesc(Long passengerId);
    List<Payment> findAllByOrderByPaymentTimestampDesc();

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.paymentStatus = 'SUCCESS'")
    BigDecimal calculateTotalRevenue();
}
