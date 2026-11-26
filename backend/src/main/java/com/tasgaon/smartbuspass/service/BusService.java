package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.BusDTO;
import com.tasgaon.smartbuspass.dto.BusSaveRequest;
import com.tasgaon.smartbuspass.model.Bus;
import com.tasgaon.smartbuspass.model.BusStatus;
import com.tasgaon.smartbuspass.model.BusType;
import com.tasgaon.smartbuspass.model.Route;
import com.tasgaon.smartbuspass.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BusService {

    private final BusRepository busRepository;
    private final RouteRepository routeRepository;
    private final ConductorAssignmentRepository conductorAssignmentRepository;
    private final TravelRecordRepository travelRecordRepository;
    private final PassVerificationRepository passVerificationRepository;
    private final BusLocationRepository busLocationRepository;

    /** Convert entity to DTO */
    public BusDTO toDto(Bus bus) {
        String routeName = null;
        Long routeId = null;
        BusDTO.SimpleRouteDTO simpleRoute = null;

        if (bus.getCurrentRoute() != null) {
            routeName = bus.getCurrentRoute().getRouteCode() + ": " + bus.getCurrentRoute().getRouteName();
            routeId = bus.getCurrentRoute().getId();
            simpleRoute = BusDTO.SimpleRouteDTO.builder()
                    .id(bus.getCurrentRoute().getId())
                    .routeCode(bus.getCurrentRoute().getRouteCode())
                    .routeName(bus.getCurrentRoute().getRouteName())
                    .build();
        }

        return BusDTO.builder()
                .id(bus.getId())
                .busNumber(bus.getBusNumber())
                .busType(bus.getBusType())
                .totalSeats(bus.getTotalSeats())
                .status(bus.getStatus())
                .routeName(routeName)
                .routeId(routeId)
                .currentRoute(simpleRoute)
                .build();
    }

    public List<BusDTO> getAllBuses() {
        return busRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public BusDTO getBusById(Long id) {
        Bus bus = busRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bus not found with id: " + id));
        return toDto(bus);
    }

    @Transactional
    public BusDTO createBus(BusSaveRequest req) {
        String regNumber = req.getBusNumber() != null ? req.getBusNumber().trim() : "";
        if (regNumber.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bus registration number is required");
        }

        // normalized case-insensitive check
        if (busRepository.existsByBusNumberNormalized(regNumber)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bus registration number already exists");
        }

        if (req.getTotalSeats() == null || req.getTotalSeats() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seating capacity must be greater than zero");
        }

        Route route = null;
        if (req.getRouteId() != null) {
            route = routeRepository.findById(req.getRouteId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assigned route does not exist"));
            if (Boolean.FALSE.equals(route.getIsActive())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assigned route is not active");
            }
        }

        // Newly registered buses default to AT_DEPOT unless specified
        BusStatus status = req.getStatus() != null ? req.getStatus() : BusStatus.AT_DEPOT;
        BusType busType = req.getBusType() != null ? req.getBusType() : BusType.ORDINARY;

        Bus bus = Bus.builder()
                .busNumber(regNumber)
                .busType(busType)
                .totalSeats(req.getTotalSeats())
                .currentRoute(route)
                .status(status)
                .build();

        Bus saved = busRepository.save(bus);
        return toDto(saved);
    }

    @Transactional
    public BusDTO updateBus(Long id, BusSaveRequest req) {
        Bus bus = busRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bus not found with id: " + id));

        String regNumber = req.getBusNumber() != null ? req.getBusNumber().trim() : "";
        if (regNumber.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bus registration number is required");
        }

        if (busRepository.existsByBusNumberNormalizedAndIdNot(regNumber, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bus registration number already exists");
        }

        if (req.getTotalSeats() == null || req.getTotalSeats() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seating capacity must be greater than zero");
        }

        bus.setBusNumber(regNumber);
        if (req.getBusType() != null) {
            bus.setBusType(req.getBusType());
        }
        bus.setTotalSeats(req.getTotalSeats());

        if (req.getStatus() != null) {
            bus.setStatus(req.getStatus());
        }

        if (req.getRouteId() != null) {
            Route route = routeRepository.findById(req.getRouteId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assigned route does not exist"));
            if (Boolean.FALSE.equals(route.getIsActive())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assigned route is not active");
            }
            bus.setCurrentRoute(route);
        } else {
            bus.setCurrentRoute(null);
        }

        Bus saved = busRepository.save(bus);
        return toDto(saved);
    }

    @Transactional
    public BusDTO assignRoute(Long busId, Long routeId) {
        Bus bus = busRepository.findById(busId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bus not found with id: " + busId));

        if (routeId == null) {
            bus.setCurrentRoute(null);
        } else {
            Route route = routeRepository.findById(routeId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected route does not exist"));
            if (Boolean.FALSE.equals(route.getIsActive())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected route is not active");
            }
            bus.setCurrentRoute(route);
        }

        Bus saved = busRepository.save(bus);
        return toDto(saved);
    }

    @Transactional
    public BusDTO updateStatus(Long busId, BusStatus status) {
        Bus bus = busRepository.findById(busId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bus not found with id: " + busId));
        bus.setStatus(status);
        Bus saved = busRepository.save(bus);
        return toDto(saved);
    }

    @Transactional
    public void deleteBus(Long id) {
        Bus bus = busRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bus not found with id: " + id));

        // Safety 1: Prevent deletion while in transit
        if (bus.getStatus() == BusStatus.IN_TRANSIT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete bus '" + bus.getBusNumber() + "' while it is currently in transit. Return it to depot or mark inactive first.");
        }

        // Safety 2: Check linked foreign key records
        long conductorDuties = conductorAssignmentRepository.countByBusId(id);
        long tripRecords = travelRecordRepository.countByBusId(id);
        long verifications = passVerificationRepository.countByBusId(id);
        long totalLinked = conductorDuties + tripRecords + verifications;

        if (totalLinked > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete bus '" + bus.getBusNumber() + "' because it has " + totalLinked +
                    " linked operational records (" + conductorDuties + " conductor duties, " +
                    tripRecords + " trip records, " + verifications + " ticket verifications). " +
                    "Deactivate the vehicle status to INACTIVE instead to preserve audit history.");
        }

        // Clean up ephemeral live GPS location if present
        busLocationRepository.findByBusId(id).ifPresent(busLocationRepository::delete);

        busRepository.delete(bus);
    }
}
