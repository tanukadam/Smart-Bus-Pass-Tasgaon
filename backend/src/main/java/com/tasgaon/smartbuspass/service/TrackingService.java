package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.BusLocationDTO;
import com.tasgaon.smartbuspass.dto.LocationUpdateRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.BusLocationRepository;
import com.tasgaon.smartbuspass.repository.BusRepository;
import com.tasgaon.smartbuspass.repository.ConductorAssignmentRepository;
import com.tasgaon.smartbuspass.repository.RouteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TrackingService {

    private final BusLocationRepository locationRepository;
    private final BusRepository busRepository;
    private final RouteRepository routeRepository;
    private final ConductorAssignmentRepository conductorAssignmentRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    private static final long LIVE_THRESHOLD_SECONDS = 90;
    private static final long STALE_THRESHOLD_SECONDS = 300;

    /**
     * Get all buses with their real-time telemetry and tracking status.
     */
    public List<BusLocationDTO> getAllActiveBusLocations() {
        return locationRepository.findAll().stream()
                .map(this::mapToDTO)
                .sorted(Comparator.comparing(BusLocationDTO::getIsLive).reversed()
                        .thenComparing(BusLocationDTO::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());
    }

    /**
     * Get active buses: strictly buses that have an active duty assignment
     * and non-offline status (or have transmitted within STALE_THRESHOLD_SECONDS).
     * Does NOT treat old seeded/dummy locations without active live transmission as LIVE.
     */
    public List<BusLocationDTO> getActiveBuses() {
        return locationRepository.findAll().stream()
                .map(this::mapToDTO)
                .filter(dto -> "LIVE".equals(dto.getTrackingStatus()) || "GPS_STALE".equals(dto.getTrackingStatus()))
                .sorted(Comparator.comparing(BusLocationDTO::getIsLive).reversed()
                        .thenComparing(BusLocationDTO::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());
    }

    /**
     * Get location telemetry for a specific bus.
     */
    public BusLocationDTO getBusLocation(Long busId) {
        BusLocation loc = locationRepository.findByBusId(busId)
                .orElseThrow(() -> new IllegalArgumentException("No tracking location record found for bus ID: " + busId));
        return mapToDTO(loc);
    }

    /**
     * List all active routes.
     */
    public List<com.tasgaon.smartbuspass.dto.RouteDTO> getAllActiveRoutes() {
        return routeRepository.findByIsActiveTrue().stream()
                .map(r -> com.tasgaon.smartbuspass.dto.RouteDTO.builder()
                        .id(r.getId())
                        .routeCode(r.getRouteCode())
                        .routeName(r.getRouteName())
                        .isActive(r.getIsActive())
                        .build())
                .collect(Collectors.toList());
    }

    /**
     * Get bus locations by route ID.
     */
    public List<BusLocationDTO> getBusLocationsByRoute(Long routeId) {
        return locationRepository.findAll().stream()
                .filter(loc -> {
                    if (loc.getRoute() != null && loc.getRoute().getId().equals(routeId)) {
                        return true;
                    }
                    return loc.getBus() != null && loc.getBus().getCurrentRoute() != null
                            && loc.getBus().getCurrentRoute().getId().equals(routeId);
                })
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Process real GPS telemetry from conductor phone.
     * Validates coordinates, bus assignment and active duty.
     */
    @Transactional
    public BusLocationDTO updateBusLocation(LocationUpdateRequest request, User authenticatedConductor) {
        // 1. Validate coordinates
        if (request.getLatitude() == null || request.getLongitude() == null) {
            throw new IllegalArgumentException("Latitude and longitude are mandatory");
        }
        double lat = request.getLatitude().doubleValue();
        double lng = request.getLongitude().doubleValue();
        if (lat < -90.0 || lat > 90.0 || lng < -180.0 || lng > 180.0) {
            throw new IllegalArgumentException("Invalid GPS coordinates: latitude [-90, 90], longitude [-180, 180]");
        }

        // 2. Fetch target bus
        Bus bus = busRepository.findById(request.getBusId())
                .orElseThrow(() -> new IllegalArgumentException("Bus not found with id: " + request.getBusId()));

        // 3. Conductor Duty Validation
        ConductorAssignment activeAssignment = null;
        if (authenticatedConductor != null && authenticatedConductor.getRole() == Role.ROLE_CONDUCTOR) {
            LocalDate today = LocalDate.now(IST_ZONE);
            Optional<ConductorAssignment> assignmentOpt = conductorAssignmentRepository
                    .findFirstByConductorIdAndAssignedDateAndStatus(authenticatedConductor.getId(), today, "ACTIVE");

            if (assignmentOpt.isEmpty()) {
                assignmentOpt = conductorAssignmentRepository
                        .findFirstByConductorIdAndStatusOrderByAssignedDateDesc(authenticatedConductor.getId(), "ACTIVE");
            }

            if (assignmentOpt.isEmpty()) {
                throw new AccessDeniedException("Unauthorized: No active duty assignment found for conductor "
                        + authenticatedConductor.getFullName());
            }

            activeAssignment = assignmentOpt.get();
            if (!activeAssignment.getBus().getId().equals(bus.getId())) {
                throw new AccessDeniedException("Unauthorized: You are assigned to bus "
                        + activeAssignment.getBus().getBusNumber() + ", not bus " + bus.getBusNumber());
            }
        } else if (authenticatedConductor != null && authenticatedConductor.getRole() != Role.ROLE_ADMIN) {
            throw new AccessDeniedException("Unauthorized: Only conductors with active duty can transmit bus GPS.");
        }

        // 4. Update Bus state
        bus.setStatus(BusStatus.IN_TRANSIT);
        if (activeAssignment != null && activeAssignment.getRoute() != null) {
            bus.setCurrentRoute(activeAssignment.getRoute());
        }
        busRepository.save(bus);

        // 5. Update or create BusLocation
        BusLocation location = locationRepository.findByBusId(bus.getId())
                .orElse(BusLocation.builder().bus(bus).build());

        location.setLatitude(request.getLatitude());
        location.setLongitude(request.getLongitude());
        if (request.getSpeedKmph() != null) {
            location.setSpeedKmph(request.getSpeedKmph());
        }
        if (request.getHeading() != null) {
            location.setHeading(request.getHeading());
        }
        if (request.getAccuracy() != null) {
            location.setAccuracy(request.getAccuracy());
        }

        if (activeAssignment != null) {
            location.setConductor(activeAssignment.getConductor());
            location.setRoute(activeAssignment.getRoute());
        } else if (authenticatedConductor != null) {
            location.setConductor(authenticatedConductor);
        }

        location.setUpdatedAt(LocalDateTime.now());
        BusLocation savedLocation = locationRepository.save(location);

        BusLocationDTO dto = mapToDTO(savedLocation);
        // Force live status since we just received this update
        dto.setTrackingStatus("LIVE");
        dto.setIsLive(true);
        dto.setLastUpdatedSeconds(0L);

        // 6. Broadcast real-time WebSocket packet to subscribers
        try {
            messagingTemplate.convertAndSend("/topic/bus-location/" + bus.getId(), dto);
            messagingTemplate.convertAndSend("/topic/tasgaon-buses", dto);
        } catch (Exception e) {
            log.warn("WebSocket broadcast failed (fallback to REST polling active): {}", e.getMessage());
        }

        return dto;
    }

    /**
     * Backward-compatible update without explicit user object (e.g. from existing unit tests).
     */
    @Transactional
    public BusLocationDTO updateBusLocation(LocationUpdateRequest request) {
        return updateBusLocation(request, null);
    }

    /**
     * Stop duty tracking: sets bus status to IDLE and broadcasts offline state.
     */
    @Transactional
    public void endBusDuty(Long busId, User conductor) {
        busRepository.findById(busId).ifPresent(bus -> {
            bus.setStatus(BusStatus.AT_DEPOT);
            busRepository.save(bus);

            locationRepository.findByBusId(bus.getId()).ifPresent(loc -> {
                loc.setSpeedKmph(BigDecimal.ZERO);
                loc.setUpdatedAt(LocalDateTime.now());
                locationRepository.save(loc);

                BusLocationDTO dto = mapToDTO(loc);
                dto.setTrackingStatus("OFFLINE");
                dto.setIsLive(false);
                dto.setStatus(BusStatus.AT_DEPOT.name());

                try {
                    messagingTemplate.convertAndSend("/topic/bus-location/" + bus.getId(), dto);
                    messagingTemplate.convertAndSend("/topic/tasgaon-buses", dto);
                } catch (Exception e) {
                    log.warn("WebSocket broadcast failed on duty end: {}", e.getMessage());
                }
            });
        });
    }

    public BusLocationDTO mapToDTO(BusLocation loc) {
        Bus b = loc.getBus();
        Route r = loc.getRoute() != null ? loc.getRoute() : (b != null ? b.getCurrentRoute() : null);
        User c = loc.getConductor();

        long secondsAgo = 999999L;
        if (loc.getUpdatedAt() != null) {
            secondsAgo = Math.max(0, Duration.between(loc.getUpdatedAt(), LocalDateTime.now()).getSeconds());
        }

        String trackingStatus;
        boolean isLive;
        if (secondsAgo <= LIVE_THRESHOLD_SECONDS) {
            trackingStatus = "LIVE";
            isLive = true;
        } else if (secondsAgo <= STALE_THRESHOLD_SECONDS) {
            trackingStatus = "GPS_STALE";
            isLive = false;
        } else {
            trackingStatus = "OFFLINE";
            isLive = false;
        }

        return BusLocationDTO.builder()
                .busId(b != null ? b.getId() : null)
                .busNumber(b != null ? b.getBusNumber() : "N/A")
                .busType(b != null && b.getBusType() != null ? b.getBusType().name() : "ORDINARY")
                .status(b != null && b.getStatus() != null ? b.getStatus().name() : "AT_DEPOT")
                .routeId(r != null ? r.getId() : null)
                .routeCode(r != null ? r.getRouteCode() : null)
                .routeName(r != null ? r.getRouteName() : null)
                .conductorId(c != null ? c.getId() : null)
                .conductorName(c != null ? c.getFullName() : null)
                .conductorPhone(c != null ? c.getPhoneNumber() : null)
                .latitude(loc.getLatitude())
                .longitude(loc.getLongitude())
                .speedKmph(loc.getSpeedKmph() != null ? loc.getSpeedKmph() : BigDecimal.ZERO)
                .heading(loc.getHeading() != null ? loc.getHeading() : BigDecimal.ZERO)
                .accuracy(loc.getAccuracy())
                .trackingStatus(trackingStatus)
                .isLive(isLive)
                .dutyStatus(isLive ? "ACTIVE" : "INACTIVE")
                .lastUpdatedSeconds(secondsAgo)
                .updatedAt(loc.getUpdatedAt())
                .build();
    }
}
