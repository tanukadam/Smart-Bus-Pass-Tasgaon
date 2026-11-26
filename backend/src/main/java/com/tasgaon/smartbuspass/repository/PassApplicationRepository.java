package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.ApplicationStatus;
import com.tasgaon.smartbuspass.model.PassApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PassApplicationRepository extends JpaRepository<PassApplication, Long> {
    Optional<PassApplication> findByApplicationNumber(String applicationNumber);
    Optional<PassApplication> findByPassId(String passId);
    boolean existsByPassId(String passId);
    List<PassApplication> findByPassengerIdOrderByAppliedAtDesc(Long passengerId);
    List<PassApplication> findByStatusOrderByAppliedAtAsc(ApplicationStatus status);
    long countByStatus(ApplicationStatus status);
}
