package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.RouteStop;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RouteStopRepository extends JpaRepository<RouteStop, Long> {
    List<RouteStop> findByRouteIdOrderByStopSequenceAsc(Long routeId);
    Optional<RouteStop> findByRouteIdAndStopId(Long routeId, Long stopId);
    List<RouteStop> findByStopId(Long stopId);
    void deleteByRouteId(Long routeId);
}
