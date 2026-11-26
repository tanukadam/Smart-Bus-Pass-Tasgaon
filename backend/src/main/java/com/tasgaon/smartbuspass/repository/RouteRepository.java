package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.Route;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RouteRepository extends JpaRepository<Route, Long> {
    Optional<Route> findByRouteCode(String routeCode);
    List<Route> findByIsActiveTrue();
    long countByIsActiveTrue();
    boolean existsByRouteCode(String routeCode);
    boolean existsByRouteCodeAndIdNot(String routeCode, Long id);
    List<Route> findBySourceStopIdOrDestinationStopId(Long sourceStopId, Long destinationStopId);

    @Query("SELECT r FROM Route r WHERE r.sourceStop.id = :sourceId AND r.destinationStop.id = :destId AND r.isActive = true")
    List<Route> findDirectRoutes(@Param("sourceId") Long sourceId, @Param("destId") Long destId);

    @Query("SELECT DISTINCT rs1.route FROM RouteStop rs1 JOIN RouteStop rs2 ON rs1.route.id = rs2.route.id " +
           "WHERE rs1.stop.id = :sourceId AND rs2.stop.id = :destId AND rs1.stopSequence < rs2.stopSequence AND rs1.route.isActive = true")
    List<Route> findRoutesPassingThrough(@Param("sourceId") Long sourceId, @Param("destId") Long destId);

    @Query("SELECT DISTINCT r FROM Route r " +
           "JOIN RouteStop rs1 ON r.id = rs1.route.id " +
           "JOIN RouteStop rs2 ON r.id = rs2.route.id " +
           "WHERE rs1.stop.id = :originStopId " +
           "  AND rs2.stop.id = :destinationStopId " +
           "  AND rs1.stopSequence < rs2.stopSequence " +
           "  AND r.isActive = true " +
           "ORDER BY r.routeCode ASC")
    List<Route> findRoutesBetweenStopsOrdered(
            @Param("originStopId") Long originStopId,
            @Param("destinationStopId") Long destinationStopId);
}
