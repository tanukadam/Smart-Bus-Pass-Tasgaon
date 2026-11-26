package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.PassVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PassVerificationRepository extends JpaRepository<PassVerification, Long> {
    List<PassVerification> findByConductorIdOrderByScannedAtDesc(Long conductorId);
    List<PassVerification> findByConductorIdAndScannedAtAfterOrderByScannedAtDesc(Long conductorId, LocalDateTime since);
    List<PassVerification> findByPassIdOrderByScannedAtDesc(Long passId);
    long countByBusId(Long busId);
}
