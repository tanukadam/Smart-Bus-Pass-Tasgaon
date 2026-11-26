package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.RouteSearchResult;
import com.tasgaon.smartbuspass.model.BusStop;
import com.tasgaon.smartbuspass.model.Route;
import com.tasgaon.smartbuspass.service.TransitMasterService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
public class RouteSearchController {

    private final TransitMasterService transitService;

    /**
     * Search bus routes between origin and destination stops where origin comes before destination.
     * Supports both snake_case (origin_stop_id, destination_stop_id) and camelCase (sourceStopId, destinationStopId).
     */
    @GetMapping({"/api/routes/search", "/api/v1/routes/search"})
    public ResponseEntity<List<RouteSearchResult>> searchRoutes(
            @RequestParam(value = "origin_stop_id", required = false) Long originStopIdParam,
            @RequestParam(value = "sourceStopId", required = false) Long sourceStopIdParam,
            @RequestParam(value = "destination_stop_id", required = false) Long destStopIdParam,
            @RequestParam(value = "destinationStopId", required = false) Long destStopIdCamelParam) {

        Long originId = originStopIdParam != null ? originStopIdParam : sourceStopIdParam;
        Long destId = destStopIdParam != null ? destStopIdParam : destStopIdCamelParam;

        if (originId == null || destId == null) {
            throw new IllegalArgumentException("origin_stop_id and destination_stop_id query parameters are required");
        }

        log.info("Searching routes from origin halt ID {} to destination halt ID {}", originId, destId);
        return ResponseEntity.ok(transitService.searchRoutesWithDetails(originId, destId));
    }

    /**
     * Fetch all active bus stops across Tasgaon Taluka.
     */
    @GetMapping({"/api/stops", "/api/v1/stops"})
    public ResponseEntity<List<BusStop>> getAllStops(@RequestParam(value = "village_id", required = false) Long villageId) {
        if (villageId != null) {
            return ResponseEntity.ok(transitService.getStopsByVillage(villageId));
        }
        return ResponseEntity.ok(transitService.getAllStops());
    }

    /**
     * Fetch all active bus routes across Tasgaon Taluka.
     */
    @GetMapping({"/api/routes", "/api/v1/routes"})
    public ResponseEntity<List<Route>> getAllRoutes() {
        return ResponseEntity.ok(transitService.getAllActiveRoutes());
    }
}
