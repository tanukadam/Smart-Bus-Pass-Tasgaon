package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.BusStop;
import com.tasgaon.smartbuspass.model.StopVerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BusStopRepository extends JpaRepository<BusStop, Long> {
    List<BusStop> findByVillageId(Long villageId);
    List<BusStop> findByIsMajorHubTrue();
    List<BusStop> findByVerificationStatus(StopVerificationStatus status);
    List<BusStop> findByVillageIdAndVerificationStatus(Long villageId, StopVerificationStatus status);
    long countByVerificationStatus(StopVerificationStatus status);
    boolean existsByStopNameIgnoreCase(String stopName);
    boolean existsByStopNameIgnoreCaseAndIdNot(String stopName, Long id);
}
