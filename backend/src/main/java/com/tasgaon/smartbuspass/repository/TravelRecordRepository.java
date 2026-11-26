package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.TravelRecord;
import com.tasgaon.smartbuspass.model.TripType;
import com.tasgaon.smartbuspass.model.VerificationResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface TravelRecordRepository extends JpaRepository<TravelRecord, Long> {

    /**
     * Checks if a trip record already exists for the given pass on this specific IST calendar date.
     */
    Optional<TravelRecord> findFirstByPassIdAndTravelDate(Long passId, LocalDate travelDate);

    List<TravelRecord> findByPassIdAndTravelDateOrderByTripTimeAsc(Long passId, LocalDate travelDate);

    /**
     * Find trips for a pass on a date filtered by trip direction (OUTWARD or RETURN).
     */
    List<TravelRecord> findByPassIdAndTravelDateAndTripTypeOrderByTripTimeAsc(Long passId, LocalDate travelDate, TripType tripType);

    long countByPassIdAndTravelDate(Long passId, LocalDate travelDate);

    boolean existsByPassIdAndTravelDate(Long passId, LocalDate travelDate);

    List<TravelRecord> findByPassIdOrderByTripTimeDesc(Long passId);

    List<TravelRecord> findByConductorIdOrderByTripTimeDesc(Long conductorId);

    List<TravelRecord> findByPassPassengerIdOrderByTripTimeDesc(Long passengerId);

    List<TravelRecord> findAllByOrderByTripTimeDesc();

    long countByTravelDate(LocalDate travelDate);

    long countByConductorIdAndTravelDate(Long conductorId, LocalDate travelDate);

    long countByConductorIdAndTravelDateAndScanStatus(Long conductorId, LocalDate travelDate, VerificationResult scanStatus);

    long countByConductorIdAndTravelDateAndTripType(Long conductorId, LocalDate travelDate, TripType tripType);

    long countByBusId(Long busId);

    /**
     * Count expired-pass rejections for a conductor today.
     */
    long countByConductorIdAndTravelDateAndScanStatusNot(Long conductorId, LocalDate travelDate, VerificationResult scanStatus);
}
