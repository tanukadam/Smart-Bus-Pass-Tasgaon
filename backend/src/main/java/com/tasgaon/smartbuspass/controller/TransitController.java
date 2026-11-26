package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.service.TransitMasterService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/transit")
@RequiredArgsConstructor
public class TransitController {

    private final TransitMasterService transitService;
    private final com.tasgaon.smartbuspass.service.FareCalculationService fareCalculationService;

    @GetMapping("/villages")
    public ResponseEntity<List<Village>> getVillages() {
        return ResponseEntity.ok(transitService.getAllVillages());
    }

    @GetMapping("/stops")
    public ResponseEntity<List<BusStop>> getStops(
            @RequestParam(required = false) Long villageId,
            @RequestParam(required = false) Boolean verifiedOnly) {
        return ResponseEntity.ok(transitService.getStops(villageId, verifiedOnly));
    }

    @GetMapping("/routes")
    public ResponseEntity<List<Route>> getRoutes() {
        return ResponseEntity.ok(transitService.getAllActiveRoutes());
    }

    @GetMapping("/buses")
    public ResponseEntity<List<Bus>> getBuses() {
        return ResponseEntity.ok(transitService.getAllBuses());
    }

    @GetMapping("/routes/{id}")
    public ResponseEntity<Route> getRouteById(@PathVariable Long id) {
        return ResponseEntity.ok(transitService.getRouteById(id));
    }

    @GetMapping("/routes/{id}/stops")
    public ResponseEntity<List<RouteStop>> getRouteStops(@PathVariable Long id) {
        return ResponseEntity.ok(transitService.getRouteStops(id));
    }

    @GetMapping("/routes/search")
    public ResponseEntity<List<com.tasgaon.smartbuspass.dto.RouteSearchResult>> searchRoutes(
            @RequestParam(value = "origin_stop_id", required = false) Long originStopId,
            @RequestParam(value = "sourceStopId", required = false) Long sourceStopId,
            @RequestParam(value = "destination_stop_id", required = false) Long destinationStopId,
            @RequestParam(value = "destStopId", required = false) Long destStopId) {
        Long orig = originStopId != null ? originStopId : sourceStopId;
        Long dest = destinationStopId != null ? destinationStopId : destStopId;
        return ResponseEntity.ok(transitService.searchRoutesWithDetails(orig, dest));
    }

    @GetMapping("/pass-types")
    public ResponseEntity<List<PassType>> getPassTypes() {
        return ResponseEntity.ok(transitService.getActivePassTypes());
    }

    @GetMapping("/fare-estimate")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.FareBreakdown> getFareEstimate(
            @RequestParam Long passTypeId,
            @RequestParam Long routeId,
            @RequestParam Long sourceStopId,
            @RequestParam Long destinationStopId) {
        return ResponseEntity.ok(fareCalculationService.calculateFare(passTypeId, routeId, sourceStopId, destinationStopId));
    }
}
