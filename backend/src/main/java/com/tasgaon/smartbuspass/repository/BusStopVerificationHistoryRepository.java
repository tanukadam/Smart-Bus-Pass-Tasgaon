package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.BusStopVerificationHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BusStopVerificationHistoryRepository extends JpaRepository<BusStopVerificationHistory, Long> {
    List<BusStopVerificationHistory> findByStopIdOrderByVerifiedAtDesc(Long stopId);
}
