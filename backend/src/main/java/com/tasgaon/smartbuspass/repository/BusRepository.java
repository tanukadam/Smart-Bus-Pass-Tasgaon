package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.Bus;
import com.tasgaon.smartbuspass.model.BusStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BusRepository extends JpaRepository<Bus, Long> {
    Optional<Bus> findByBusNumber(String busNumber);
    Optional<Bus> findByBusNumberIgnoreCase(String busNumber);
    boolean existsByBusNumberIgnoreCase(String busNumber);
    List<Bus> findByStatus(BusStatus status);
    List<Bus> findByCurrentRouteId(Long routeId);

    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM Bus b WHERE LOWER(TRIM(b.busNumber)) = LOWER(TRIM(:busNumber))")
    boolean existsByBusNumberNormalized(@Param("busNumber") String busNumber);

    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM Bus b WHERE LOWER(TRIM(b.busNumber)) = LOWER(TRIM(:busNumber)) AND b.id <> :id")
    boolean existsByBusNumberNormalizedAndIdNot(@Param("busNumber") String busNumber, @Param("id") Long id);
}
