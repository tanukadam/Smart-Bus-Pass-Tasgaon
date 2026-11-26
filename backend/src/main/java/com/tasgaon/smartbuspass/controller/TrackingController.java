package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.BusLocationDTO;
import com.tasgaon.smartbuspass.dto.LocationUpdateRequest;
import com.tasgaon.smartbuspass.dto.RouteDTO;
import com.tasgaon.smartbuspass.security.CustomUserDetails;
import com.tasgaon.smartbuspass.service.TrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tracking")
@RequiredArgsConstructor
public class TrackingController {

    private final TrackingService trackingService;

    /**
     * POST /api/v1/tracking/location
     * Secure location telemetry endpoint for conductors.
     * Validates coordinates, bus assignment, and active duty.
     */
    @PostMapping("/location")
    public ResponseEntity<BusLocationDTO> updateLocation(
            @Valid @RequestBody LocationUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(trackingService.updateBusLocation(
                request, userDetails != null ? userDetails.getUser() : null));
    }

    /**
     * GET /api/v1/tracking/active-buses
     * Returns buses currently on active duty with valid recent GPS telemetry.
     */
    @GetMapping("/active-buses")
    public ResponseEntity<List<BusLocationDTO>> getActiveBuses() {
        return ResponseEntity.ok(trackingService.getActiveBuses());
    }

    /**
     * GET /api/v1/tracking/buses
     * Returns all buses with telemetry status.
     */
    @GetMapping("/buses")
    public ResponseEntity<List<BusLocationDTO>> getAllBuses() {
        return ResponseEntity.ok(trackingService.getAllActiveBusLocations());
    }

    /**
     * GET /api/v1/tracking/bus/{busId}
     * Returns latest GPS telemetry and duty info for a specific bus.
     */
    @GetMapping("/bus/{busId}")
    public ResponseEntity<BusLocationDTO> getBusLocation(@PathVariable Long busId) {
        return ResponseEntity.ok(trackingService.getBusLocation(busId));
    }

    /**
     * GET /api/v1/tracking/route/{routeId}
     * Returns buses operating on a specific route.
     */
    @GetMapping("/route/{routeId}")
    public ResponseEntity<List<BusLocationDTO>> getBusesByRoute(@PathVariable Long routeId) {
        return ResponseEntity.ok(trackingService.getBusLocationsByRoute(routeId));
    }

    /**
     * GET /api/v1/tracking/buses/route/{routeId}
     * Alias endpoint for backwards compatibility.
     */
    @GetMapping("/buses/route/{routeId}")
    public ResponseEntity<List<BusLocationDTO>> getBusesByRouteLegacy(@PathVariable Long routeId) {
        return ResponseEntity.ok(trackingService.getBusLocationsByRoute(routeId));
    }

    /**
     * GET /api/v1/tracking/routes
     * Returns all active transit routes.
     */
    @GetMapping("/routes")
    public ResponseEntity<List<RouteDTO>> getAllRoutes() {
        return ResponseEntity.ok(trackingService.getAllActiveRoutes());
    }
}
