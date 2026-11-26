package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.DigitalPass;
import com.tasgaon.smartbuspass.model.PassStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DigitalPassRepository extends JpaRepository<DigitalPass, Long> {
    Optional<DigitalPass> findByPassNumber(String passNumber);
    Optional<DigitalPass> findByApplicationId(Long applicationId);
    List<DigitalPass> findByPassengerIdOrderByIssuedAtDesc(Long passengerId);
    Optional<DigitalPass> findFirstByPassengerIdAndStatus(Long passengerId, PassStatus status);
    List<DigitalPass> findByStatusAndExpiryDateBefore(PassStatus status, LocalDate date);
    long countByStatus(PassStatus status);
}
