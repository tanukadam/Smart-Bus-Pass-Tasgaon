package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.*;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TransitMasterService {

    private final VillageRepository villageRepository;
    private final BusStopRepository busStopRepository;
    private final RouteRepository routeRepository;
    private final RouteStopRepository routeStopRepository;
    private final BusRepository busRepository;
    private final ConductorAssignmentRepository conductorAssignmentRepository;
    private final PassTypeRepository passTypeRepository;
    private final BusStopVerificationHistoryRepository busStopVerificationHistoryRepository;
    private final UserRepository userRepository;

    // --- Transit Topology Dashboard Stats ---
    public TransitTopologyStats getTopologyStats() {
        return TransitTopologyStats.builder()
                .activeRoutesCount(routeRepository.countByIsActiveTrue())
                .totalStopsCount(busStopRepository.count())
                .verifiedStopsCount(busStopRepository.countByVerificationStatus(StopVerificationStatus.VERIFIED))
                .pendingStopsCount(busStopRepository.countByVerificationStatus(StopVerificationStatus.PENDING_VERIFICATION))
                .rejectedStopsCount(busStopRepository.countByVerificationStatus(StopVerificationStatus.REJECTED))
                .totalVillagesCount(villageRepository.countDistinctVillages())
                .build();
    }

    // --- Villages ---
    public List<Village> getAllVillages() {
        return villageRepository.findAllOrderedByName();
    }

    public Village getVillageById(Long id) {
        return villageRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Village not found with id: " + id));
    }

    @Transactional
    public Village saveVillage(Village village) {
        String name = village.getVillageName() != null ? village.getVillageName().trim() : "";
        String taluka = (village.getTaluka() != null && !village.getTaluka().isBlank()) ? village.getTaluka().trim() : "Tasgaon";
        if (village.getId() == null) {
            if (villageRepository.existsByVillageNameAndTalukaNormalized(name, taluka)) {
                throw new IllegalArgumentException("Village already exists");
            }
        } else {
            if (villageRepository.existsByVillageNameAndTalukaNormalizedAndIdNot(name, taluka, village.getId())) {
                throw new IllegalArgumentException("Village already exists");
            }
        }
        village.setVillageName(name);
        village.setTaluka(taluka);
        return villageRepository.save(village);
    }

    @Transactional
    public Village createVillage(VillageRequest req) {
        String name = req.getVillageName() != null ? req.getVillageName().trim() : "";
        String taluka = (req.getTaluka() != null && !req.getTaluka().isBlank()) ? req.getTaluka().trim() : "Tasgaon";

        if (name.isBlank()) {
            throw new IllegalArgumentException("Village name is required");
        }

        if (villageRepository.existsByVillageNameAndTalukaNormalized(name, taluka)) {
            throw new IllegalArgumentException("Village already exists");
        }

        Village v = Village.builder()
                .villageName(name)
                .taluka(taluka)
                .district(req.getDistrict() != null && !req.getDistrict().isBlank() ? req.getDistrict().trim() : "Sangli")
                .pincode(req.getPincode() != null ? req.getPincode().trim() : "")
                .latitude(req.getLatitude())
                .longitude(req.getLongitude())
                .build();
        return villageRepository.save(v);
    }

    @Transactional
    public Village updateVillage(Long id, VillageRequest req) {
        Village village = villageRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Village not found with id: " + id));

        String name = req.getVillageName() != null ? req.getVillageName().trim() : "";
        String taluka = (req.getTaluka() != null && !req.getTaluka().isBlank()) ? req.getTaluka().trim() : "Tasgaon";

        if (name.isBlank()) {
            throw new IllegalArgumentException("Village name is required");
        }

        if (villageRepository.existsByVillageNameAndTalukaNormalizedAndIdNot(name, taluka, id)) {
            throw new IllegalArgumentException("Village already exists");
        }

        village.setVillageName(name);
        village.setTaluka(taluka);
        if (req.getDistrict() != null && !req.getDistrict().isBlank()) {
            village.setDistrict(req.getDistrict().trim());
        }
        if (req.getPincode() != null && !req.getPincode().isBlank()) {
            village.setPincode(req.getPincode().trim());
        }
        if (req.getLatitude() != null) {
            village.setLatitude(req.getLatitude());
        }
        if (req.getLongitude() != null) {
            village.setLongitude(req.getLongitude());
        }
        return villageRepository.save(village);
    }

    @Transactional
    public void deleteVillage(Long id, boolean force) {
        Village village = villageRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Village not found with id: " + id));

        List<BusStop> stops = busStopRepository.findByVillageId(id);
        if (!stops.isEmpty() && !force) {
            throw new IllegalArgumentException("Cannot delete village: referenced by " + stops.size() + " bus stops. Reassign or delete related stops first.");
        }

        if (!stops.isEmpty() && force) {
            for (BusStop stop : stops) {
                stop.setVillage(null);
                busStopRepository.save(stop);
            }
        }

        villageRepository.delete(village);
    }

    // --- Bus Stops ---
    public List<BusStop> getAllStops() {
        return busStopRepository.findAll();
    }

    public List<BusStop> getStops(Long villageId, Boolean verifiedOnly) {
        if (villageId != null) {
            if (Boolean.TRUE.equals(verifiedOnly)) {
                return busStopRepository.findByVillageIdAndVerificationStatus(villageId, StopVerificationStatus.VERIFIED);
            }
            return busStopRepository.findByVillageId(villageId);
        }
        if (Boolean.TRUE.equals(verifiedOnly)) {
            return busStopRepository.findByVerificationStatus(StopVerificationStatus.VERIFIED);
        }
        return busStopRepository.findAll();
    }

    public List<BusStop> getStopsByVillage(Long villageId) {
        return busStopRepository.findByVillageId(villageId);
    }

    public BusStop getStopById(Long id) {
        return busStopRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bus stop not found with id: " + id));
    }

    @Transactional
    public BusStop saveStop(BusStop stop) {
        return busStopRepository.save(stop);
    }

    /**
     * Create a brand-new bus stop from the validated admin request DTO.
     * The stop always starts in PENDING_VERIFICATION state – an admin must
     * physically confirm the GPS coordinates before the stop becomes VERIFIED.
     */
    @Transactional
    public BusStop createStop(BusStopRequest req) {
        if (busStopRepository.existsByStopNameIgnoreCase(req.getStopName().trim())) {
            throw new IllegalArgumentException("A bus stop named '" + req.getStopName().trim() + "' already exists");
        }

        Village village = villageRepository.findById(req.getVillageId())
                .orElseThrow(() -> new IllegalArgumentException("Village not found with id: " + req.getVillageId()));

        BusStop stop = BusStop.builder()
                .stopName(req.getStopName().trim())
                .village(village)
                .latitude(req.getLatitude())
                .longitude(req.getLongitude())
                .landmark(req.getLandmark() != null ? req.getLandmark().trim() : null)
                .isMajorHub(req.isMajorHub())
                .verified(false)
                .verificationStatus(StopVerificationStatus.PENDING_VERIFICATION)
                .build();

        BusStop saved = busStopRepository.save(stop);

        // Record initial history
        busStopVerificationHistoryRepository.save(BusStopVerificationHistory.builder()
                .stop(saved)
                .status(StopVerificationStatus.PENDING_VERIFICATION)
                .verifiedBy("ADMIN")
                .note("Created via Transit Topology, pending on-site location verification")
                .verifiedAt(LocalDateTime.now())
                .build());

        return saved;
    }

    @Transactional
    public BusStop updateStop(Long id, BusStopRequest req) {
        BusStop stop = busStopRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bus stop not found with id: " + id));

        if (busStopRepository.existsByStopNameIgnoreCaseAndIdNot(req.getStopName().trim(), id)) {
            throw new IllegalArgumentException("Another bus stop with name '" + req.getStopName().trim() + "' already exists");
        }

        Village village = villageRepository.findById(req.getVillageId())
                .orElseThrow(() -> new IllegalArgumentException("Village not found with id: " + req.getVillageId()));

        stop.setStopName(req.getStopName().trim());
        stop.setVillage(village);
        stop.setLatitude(req.getLatitude());
        stop.setLongitude(req.getLongitude());
        stop.setLandmark(req.getLandmark() != null ? req.getLandmark().trim() : null);
        stop.setIsMajorHub(req.isMajorHub());

        return busStopRepository.save(stop);
    }

    /**
     * Verify or reject a pending bus stop.
     * Allows Admin to correct coordinates before approval and logs audit history.
     */
    @Transactional
    public BusStop verifyStop(Long stopId, BusStopVerifyRequest req, String verifier) {
        BusStop stop = busStopRepository.findById(stopId)
                .orElseThrow(() -> new IllegalArgumentException("Bus stop not found with id: " + stopId));

        if (req.getStatus() == null) {
            throw new IllegalArgumentException("Verification status must be VERIFIED or REJECTED");
        }

        // Allow Admin to correct location during review
        if (req.getCorrectedLatitude() != null && req.getCorrectedLongitude() != null) {
            stop.setLatitude(req.getCorrectedLatitude());
            stop.setLongitude(req.getCorrectedLongitude());
        }

        stop.setVerificationStatus(req.getStatus());
        stop.setVerificationNote(req.getNote());
        stop.setVerifiedBy(verifier != null && !verifier.isBlank() ? verifier : "Admin");
        stop.setVerifiedAt(LocalDateTime.now());
        stop.setVerified(req.getStatus() == StopVerificationStatus.VERIFIED);

        if (req.getStatus() == StopVerificationStatus.REJECTED) {
            stop.setRejectionReason(req.getNote() != null && !req.getNote().isBlank() ? req.getNote() : "Location verification failed");
        } else {
            stop.setRejectionReason(null);
        }

        BusStop saved = busStopRepository.save(stop);

        // Audit Log
        busStopVerificationHistoryRepository.save(BusStopVerificationHistory.builder()
                .stop(saved)
                .status(req.getStatus())
                .verifiedBy(stop.getVerifiedBy())
                .note(req.getNote())
                .verifiedAt(LocalDateTime.now())
                .build());

        return saved;
    }

    public List<BusStopVerificationHistory> getStopVerificationHistory(Long stopId) {
        return busStopVerificationHistoryRepository.findByStopIdOrderByVerifiedAtDesc(stopId);
    }

    /**
     * Find all routes passing through this stop (as source, destination, or intermediate halt).
     */
    public List<Route> getRoutesForStop(Long stopId) {
        List<Route> routes = new ArrayList<>();
        List<Route> asEndpoints = routeRepository.findBySourceStopIdOrDestinationStopId(stopId, stopId);
        routes.addAll(asEndpoints);

        List<RouteStop> asIntermediates = routeStopRepository.findByStopId(stopId);
        for (RouteStop rs : asIntermediates) {
            if (rs.getRoute() != null && routes.stream().noneMatch(r -> r.getId().equals(rs.getRoute().getId()))) {
                routes.add(rs.getRoute());
            }
        }
        return routes;
    }

    /**
     * Delete a bus stop safely.
     * Checks if the stop is used by any existing route; if so, rejects deletion with route codes.
     */
    @Transactional
    public void deleteStop(Long stopId, boolean force) {
        BusStop stop = busStopRepository.findById(stopId)
                .orElseThrow(() -> new IllegalArgumentException("Bus stop not found with id: " + stopId));

        List<Route> connectedRoutes = getRoutesForStop(stopId);
        if (!connectedRoutes.isEmpty() && !force) {
            String routeCodes = connectedRoutes.stream()
                    .map(r -> r.getRouteCode() + " (" + r.getRouteName() + ")")
                    .distinct()
                    .collect(Collectors.joining(", "));
            throw new IllegalStateException("Cannot delete bus stop '" + stop.getStopName() +
                    "' because it is used by active route(s): " + routeCodes +
                    ". Please remove the stop from these routes first.");
        }

        busStopRepository.delete(stop);
    }

    // --- Routes ---
    public List<Route> getAllActiveRoutes() {
        return routeRepository.findByIsActiveTrue();
    }

    public List<Route> getAllRoutes() {
        return routeRepository.findAll();
    }

    public Route getRouteById(Long id) {
        return routeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Route not found with id: " + id));
    }

    public List<Route> findRoutesBetweenStops(Long sourceStopId, Long destStopId) {
        List<Route> direct = routeRepository.findDirectRoutes(sourceStopId, destStopId);
        if (!direct.isEmpty()) {
            return direct;
        }
        return routeRepository.findRoutesPassingThrough(sourceStopId, destStopId);
    }

    @Transactional
    public Route saveRoute(Route route) {
        return routeRepository.save(route);
    }

    /**
     * Create a route with complete sequence of intermediate stops.
     */
    @Transactional
    public Route createRoute(RouteSaveRequest req) {
        if (routeRepository.existsByRouteCode(req.getRouteCode().trim())) {
            throw new IllegalArgumentException("Route with code '" + req.getRouteCode().trim() + "' already exists");
        }

        BusStop source = busStopRepository.findById(req.getSourceStopId())
                .orElseThrow(() -> new IllegalArgumentException("Source stop not found with id: " + req.getSourceStopId()));
        BusStop dest = busStopRepository.findById(req.getDestinationStopId())
                .orElseThrow(() -> new IllegalArgumentException("Destination stop not found with id: " + req.getDestinationStopId()));

        if (source.getId().equals(dest.getId())) {
            throw new IllegalArgumentException("Source and destination bus stops cannot be the same");
        }

        Route route = Route.builder()
                .routeCode(req.getRouteCode().trim().toUpperCase())
                .routeName(req.getRouteName().trim())
                .sourceStop(source)
                .destinationStop(dest)
                .totalDistanceKm(req.getTotalDistanceKm())
                .approxDurationMinutes(req.getApproxDurationMinutes())
                .isActive(req.getIsActive() != null ? req.getIsActive() : true)
                .build();

        Route saved = routeRepository.save(route);
        saveIntermediateStops(saved, req.getStops(), source, dest, req.getTotalDistanceKm());
        return saved;
    }

    /**
     * Update an existing route and its intermediate stop sequence.
     */
    @Transactional
    public Route updateRoute(Long id, RouteSaveRequest req) {
        Route route = routeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Route not found with id: " + id));

        if (routeRepository.existsByRouteCodeAndIdNot(req.getRouteCode().trim(), id)) {
            throw new IllegalArgumentException("Another route with code '" + req.getRouteCode().trim() + "' already exists");
        }

        BusStop source = busStopRepository.findById(req.getSourceStopId())
                .orElseThrow(() -> new IllegalArgumentException("Source stop not found with id: " + req.getSourceStopId()));
        BusStop dest = busStopRepository.findById(req.getDestinationStopId())
                .orElseThrow(() -> new IllegalArgumentException("Destination stop not found with id: " + req.getDestinationStopId()));

        if (source.getId().equals(dest.getId())) {
            throw new IllegalArgumentException("Source and destination bus stops cannot be the same");
        }

        route.setRouteCode(req.getRouteCode().trim().toUpperCase());
        route.setRouteName(req.getRouteName().trim());
        route.setSourceStop(source);
        route.setDestinationStop(dest);
        route.setTotalDistanceKm(req.getTotalDistanceKm());
        route.setApproxDurationMinutes(req.getApproxDurationMinutes());
        if (req.getIsActive() != null) {
            route.setIsActive(req.getIsActive());
        }

        Route saved = routeRepository.save(route);
        // Replace existing intermediate stops
        routeStopRepository.deleteByRouteId(saved.getId());
        saveIntermediateStops(saved, req.getStops(), source, dest, req.getTotalDistanceKm());
        return saved;
    }

    private void saveIntermediateStops(Route route, List<RouteStopItemRequest> stops, BusStop source, BusStop dest, BigDecimal totalDist) {
        if (stops != null && !stops.isEmpty()) {
            for (RouteStopItemRequest item : stops) {
                BusStop st = busStopRepository.findById(item.getStopId())
                        .orElseThrow(() -> new IllegalArgumentException("Bus stop not found with id: " + item.getStopId()));

                BigDecimal dist = item.getDistanceFromSourceKm() != null ? item.getDistanceFromSourceKm() : BigDecimal.ZERO;
                BigDecimal fare = item.getStandardFare() != null
                        ? item.getStandardFare()
                        : dist.multiply(new BigDecimal("1.50")).setScale(0, RoundingMode.CEILING).max(new BigDecimal("10.00"));

                if (dist.compareTo(BigDecimal.ZERO) == 0) {
                    fare = BigDecimal.ZERO;
                }

                routeStopRepository.save(RouteStop.builder()
                        .route(route)
                        .stop(st)
                        .stopSequence(item.getSequence())
                        .distanceFromSourceKm(dist)
                        .standardFare(fare)
                        .build());
            }
        } else {
            // Auto default: Source (seq 1, 0 km) and Destination (seq 2, totalDist)
            routeStopRepository.save(RouteStop.builder()
                    .route(route)
                    .stop(source)
                    .stopSequence(1)
                    .distanceFromSourceKm(BigDecimal.ZERO)
                    .standardFare(BigDecimal.ZERO)
                    .build());
            routeStopRepository.save(RouteStop.builder()
                    .route(route)
                    .stop(dest)
                    .stopSequence(2)
                    .distanceFromSourceKm(totalDist)
                    .standardFare(totalDist.multiply(new BigDecimal("1.50")).setScale(0, RoundingMode.CEILING).max(new BigDecimal("10.00")))
                    .build());
        }
    }

    @Transactional
    public void deleteRoute(Long id) {
        Route route = routeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Route not found with id: " + id));

        routeStopRepository.deleteByRouteId(id);
        routeRepository.delete(route);
    }

    /**
     * Calculate route distance and intermediate distances from actual geographic coordinates (Haversine Formula).
     */
    public CalculateDistanceResponse calculateRouteDistance(List<Long> stopIds) {
        if (stopIds == null || stopIds.size() < 2) {
            throw new IllegalArgumentException("At least two bus stops are required to calculate route distance");
        }

        List<BusStop> stops = new ArrayList<>();
        for (Long id : stopIds) {
            stops.add(busStopRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Bus stop not found with id: " + id)));
        }

        double totalKm = 0.0;
        List<CalculateDistanceResponse.StopDistanceDetail> segments = new ArrayList<>();

        for (int i = 0; i < stops.size(); i++) {
            BusStop current = stops.get(i);
            double segmentKm = 0.0;
            if (i > 0) {
                BusStop prev = stops.get(i - 1);
                segmentKm = calculateHaversineKm(
                        prev.getLatitude().doubleValue(), prev.getLongitude().doubleValue(),
                        current.getLatitude().doubleValue(), current.getLongitude().doubleValue()
                );
                // Road curvature factor for rural Taluka roads (+15%)
                segmentKm = segmentKm * 1.15;
                totalKm += segmentKm;
            }

            BigDecimal cumulativeKm = BigDecimal.valueOf(totalKm).setScale(2, RoundingMode.HALF_UP);
            BigDecimal segmentKmBd = BigDecimal.valueOf(segmentKm).setScale(2, RoundingMode.HALF_UP);

            BigDecimal standardFare = cumulativeKm.multiply(new BigDecimal("1.50"))
                    .setScale(0, RoundingMode.CEILING)
                    .max(new BigDecimal("10.00"));

            if (i == 0) {
                standardFare = BigDecimal.ZERO;
            }

            segments.add(CalculateDistanceResponse.StopDistanceDetail.builder()
                    .stopId(current.getId())
                    .stopName(current.getStopName())
                    .sequence(i + 1)
                    .cumulativeKm(cumulativeKm)
                    .segmentKm(segmentKmBd)
                    .standardFare(standardFare)
                    .build());
        }

        BigDecimal finalTotalKm = BigDecimal.valueOf(totalKm).setScale(2, RoundingMode.HALF_UP);
        // Average rural bus speed ~ 25 km/h
        int approxMinutes = Math.max(5, (int) Math.round((totalKm / 25.0) * 60.0));

        return CalculateDistanceResponse.builder()
                .totalDistanceKm(finalTotalKm)
                .approxDurationMinutes(approxMinutes)
                .segments(segments)
                .build();
    }

    private double calculateHaversineKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth radius in km
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    @Transactional
    public List<RouteStop> getRouteStops(Long routeId) {
        List<RouteStop> stops = routeStopRepository.findByRouteIdOrderByStopSequenceAsc(routeId);
        if (stops.isEmpty()) {
            Route r = routeRepository.findById(routeId).orElse(null);
            if (r != null && r.getSourceStop() != null && r.getDestinationStop() != null) {
                if ("SVL-TSG-01".equalsIgnoreCase(r.getRouteCode())) {
                    BusStop savlaj = r.getSourceStop();
                    BusStop depot = r.getDestinationStop();
                    BusStop bastawade = busStopRepository.findAll().stream().filter(s -> s.getStopName().contains("Bastawade")).findFirst().orElse(null);
                    BusStop college = busStopRepository.findAll().stream().filter(s -> s.getStopName().contains("College")).findFirst().orElse(null);

                    int seq = 1;
                    routeStopRepository.save(RouteStop.builder().route(r).stop(savlaj).stopSequence(seq++).distanceFromSourceKm(BigDecimal.ZERO).standardFare(BigDecimal.ZERO).build());
                    if (bastawade != null) routeStopRepository.save(RouteStop.builder().route(r).stop(bastawade).stopSequence(seq++).distanceFromSourceKm(new BigDecimal("10.00")).standardFare(new BigDecimal("18.00")).build());
                    if (college != null) routeStopRepository.save(RouteStop.builder().route(r).stop(college).stopSequence(seq++).distanceFromSourceKm(new BigDecimal("16.40")).standardFare(new BigDecimal("25.00")).build());
                    routeStopRepository.save(RouteStop.builder().route(r).stop(depot).stopSequence(seq).distanceFromSourceKm(r.getTotalDistanceKm() != null ? r.getTotalDistanceKm() : new BigDecimal("18.50")).standardFare(new BigDecimal("30.00")).build());
                } else if ("TSG-MNR-02".equalsIgnoreCase(r.getRouteCode())) {
                    BusStop depot = r.getSourceStop();
                    BusStop manerajuri = r.getDestinationStop();
                    BusStop college = busStopRepository.findAll().stream().filter(s -> s.getStopName().contains("College")).findFirst().orElse(null);

                    int seq = 1;
                    routeStopRepository.save(RouteStop.builder().route(r).stop(depot).stopSequence(seq++).distanceFromSourceKm(BigDecimal.ZERO).standardFare(BigDecimal.ZERO).build());
                    if (college != null) routeStopRepository.save(RouteStop.builder().route(r).stop(college).stopSequence(seq++).distanceFromSourceKm(new BigDecimal("2.10")).standardFare(new BigDecimal("10.00")).build());
                    routeStopRepository.save(RouteStop.builder().route(r).stop(manerajuri).stopSequence(seq).distanceFromSourceKm(r.getTotalDistanceKm() != null ? r.getTotalDistanceKm() : new BigDecimal("14.20")).standardFare(new BigDecimal("25.00")).build());
                } else if ("TSG-VSP-03".equalsIgnoreCase(r.getRouteCode())) {
                    BusStop depot = r.getSourceStop();
                    BusStop visapur = r.getDestinationStop();
                    routeStopRepository.save(RouteStop.builder().route(r).stop(depot).stopSequence(1).distanceFromSourceKm(BigDecimal.ZERO).standardFare(BigDecimal.ZERO).build());
                    routeStopRepository.save(RouteStop.builder().route(r).stop(visapur).stopSequence(2).distanceFromSourceKm(new BigDecimal("12.00")).standardFare(new BigDecimal("20.00")).build());
                } else {
                    routeStopRepository.save(RouteStop.builder().route(r).stop(r.getSourceStop()).stopSequence(1).distanceFromSourceKm(BigDecimal.ZERO).standardFare(BigDecimal.ZERO).build());
                    routeStopRepository.save(RouteStop.builder().route(r).stop(r.getDestinationStop()).stopSequence(2).distanceFromSourceKm(r.getTotalDistanceKm() != null ? r.getTotalDistanceKm() : new BigDecimal("15.00")).standardFare(new BigDecimal("25.00")).build());
                }
                return routeStopRepository.findByRouteIdOrderByStopSequenceAsc(routeId);
            }
        }
        return stops;
    }

    // --- Pass Types ---
    public List<PassType> getActivePassTypes() {
        List<PassCategory> activeCategories = List.of(
                PassCategory.STUDENT,
                PassCategory.SERVICE_PASS,
                PassCategory.PHYSICALLY_DISABLED
        );
        return passTypeRepository.findByIsActiveTrue().stream()
                .filter(pt -> activeCategories.contains(pt.getCategory()))
                .collect(Collectors.toList());
    }

    // --- Buses ---
    public List<Bus> getAllBuses() {
        return busRepository.findAll();
    }

    public Bus getBusById(Long id) {
        return busRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bus not found with id: " + id));
    }

    @Transactional
    public Bus saveBus(Bus bus) {
        return busRepository.save(bus);
    }

    // --- Conductor Duty ---
    public List<ConductorAssignment> getAssignmentsForDate(LocalDate date) {
        return conductorAssignmentRepository.findByAssignedDate(date);
    }

    @Transactional
    public ConductorAssignment assignConductor(ConductorAssignment assignment) {
        if (assignment == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Assignment data is required");
        }
        if (assignment.getConductor() == null || assignment.getConductor().getId() == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Conductor selection is required");
        }
        if (assignment.getBus() == null || assignment.getBus().getId() == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Bus selection is required");
        }
        if (assignment.getRoute() == null || assignment.getRoute().getId() == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Route selection is required");
        }
        if (assignment.getAssignedDate() == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Duty date is required");
        }
        if (assignment.getShift() == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Shift selection is required");
        }

        // 1. Validate Conductor exists and is ACTIVE
        User conductor = userRepository.findById(assignment.getConductor().getId())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Conductor not found with ID: " + assignment.getConductor().getId()));

        if (conductor.getRole() != Role.ROLE_CONDUCTOR) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Selected user is not a conductor");
        }

        if (!Boolean.TRUE.equals(conductor.getIsActive())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Cannot assign duty: Conductor " + conductor.getFullName() + " is INACTIVE. Please activate the account first.");
        }

        // 2. Validate Bus exists
        Bus bus = busRepository.findById(assignment.getBus().getId())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Bus not found with ID: " + assignment.getBus().getId()));

        // 3. Validate Route exists
        Route route = routeRepository.findById(assignment.getRoute().getId())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Route not found with ID: " + assignment.getRoute().getId()));

        LocalDate date = assignment.getAssignedDate();
        ShiftType newShift = assignment.getShift();

        // 4. Conductor conflict check on date
        List<ConductorAssignment> conductorExisting = conductorAssignmentRepository.findByConductorIdAndAssignedDate(conductor.getId(), date);
        for (ConductorAssignment ca : conductorExisting) {
            if ("ACTIVE".equalsIgnoreCase(ca.getStatus())) {
                boolean conflict = (newShift == ShiftType.FULL_DAY)
                        || (ca.getShift() == ShiftType.FULL_DAY)
                        || (ca.getShift() == newShift);
                if (conflict) {
                    throw new org.springframework.web.server.ResponseStatusException(
                            org.springframework.http.HttpStatus.CONFLICT,
                            "Conductor " + conductor.getFullName() + " already has active duty on " + date + " (" + ca.getShift() + " on Bus " + (ca.getBus() != null ? ca.getBus().getBusNumber() : "N/A") + ").");
                }
            }
        }

        // 5. Bus conflict check on date
        List<ConductorAssignment> busExisting = conductorAssignmentRepository.findByBusIdAndAssignedDate(bus.getId(), date);
        for (ConductorAssignment ba : busExisting) {
            if ("ACTIVE".equalsIgnoreCase(ba.getStatus())) {
                boolean conflict = (newShift == ShiftType.FULL_DAY)
                        || (ba.getShift() == ShiftType.FULL_DAY)
                        || (ba.getShift() == newShift);
                if (conflict) {
                    throw new org.springframework.web.server.ResponseStatusException(
                            org.springframework.http.HttpStatus.CONFLICT,
                            "Bus " + bus.getBusNumber() + " is already assigned to " + (ba.getConductor() != null ? ba.getConductor().getFullName() : "another conductor") + " on " + date + " (" + ba.getShift() + ").");
                }
            }
        }

        // Update bus's current route to match assigned route
        bus.setCurrentRoute(route);
        busRepository.save(bus);

        // Populate managed entities on assignment
        assignment.setConductor(conductor);
        assignment.setBus(bus);
        assignment.setRoute(route);
        assignment.setStatus("ACTIVE");

        return conductorAssignmentRepository.save(assignment);
    }

    public List<RouteSearchResult> searchRoutesWithDetails(Long originStopId, Long destinationStopId) {
        if (originStopId == null || destinationStopId == null) {
            throw new IllegalArgumentException("origin_stop_id and destination_stop_id must both be provided");
        }
        if (originStopId.equals(destinationStopId)) {
            throw new IllegalArgumentException("Origin stop and destination stop cannot be the same");
        }

        List<Route> routes = routeRepository.findRoutesBetweenStopsOrdered(originStopId, destinationStopId);
        List<RouteSearchResult> results = new ArrayList<>();

        for (Route r : routes) {
            List<RouteStop> allStops = routeStopRepository.findByRouteIdOrderByStopSequenceAsc(r.getId());
            RouteStop originStop = allStops.stream().filter(rs -> rs.getStop().getId().equals(originStopId)).findFirst().orElse(null);
            RouteStop destStop = allStops.stream().filter(rs -> rs.getStop().getId().equals(destinationStopId)).findFirst().orElse(null);

            if (originStop == null || destStop == null || originStop.getStopSequence() >= destStop.getStopSequence()) {
                continue;
            }

            BigDecimal originDist = originStop.getDistanceFromSourceKm() != null ? originStop.getDistanceFromSourceKm() : BigDecimal.ZERO;
            BigDecimal destDist = destStop.getDistanceFromSourceKm() != null ? destStop.getDistanceFromSourceKm() : (r.getTotalDistanceKm() != null ? r.getTotalDistanceKm() : BigDecimal.ZERO);
            BigDecimal segmentDist = destDist.subtract(originDist).max(BigDecimal.ZERO);

            int durationMinutes = 15;
            if (r.getTotalDistanceKm() != null && r.getTotalDistanceKm().compareTo(BigDecimal.ZERO) > 0 && r.getApproxDurationMinutes() != null) {
                double ratio = segmentDist.doubleValue() / r.getTotalDistanceKm().doubleValue();
                durationMinutes = Math.max(5, (int) Math.round(ratio * r.getApproxDurationMinutes()));
            }

            BigDecimal estFare = segmentDist.multiply(new BigDecimal("1.50")).setScale(0, RoundingMode.CEILING).max(new BigDecimal("10.00"));

            List<RouteSearchResult.RouteStopDetail> stopDetails = allStops.stream().map(st -> {
                boolean isOrigin = st.getStop().getId().equals(originStopId);
                boolean isDest = st.getStop().getId().equals(destinationStopId);
                boolean inSegment = st.getStopSequence() >= originStop.getStopSequence() && st.getStopSequence() <= destStop.getStopSequence();

                return RouteSearchResult.RouteStopDetail.builder()
                        .stopId(st.getStop().getId())
                        .stopName(st.getStop().getStopName())
                        .villageName(st.getStop().getVillage() != null ? st.getStop().getVillage().getVillageName() : "")
                        .stopSequence(st.getStopSequence())
                        .distanceFromSourceKm(st.getDistanceFromSourceKm())
                        .standardFare(st.getStandardFare())
                        .isOrigin(isOrigin)
                        .isDestination(isDest)
                        .isInSegment(inSegment)
                        .build();
            }).collect(Collectors.toList());

            results.add(RouteSearchResult.builder()
                    .routeId(r.getId())
                    .routeNumber(r.getRouteCode())
                    .routeName(r.getRouteName())
                    .originStopId(originStop.getStop().getId())
                    .originStopName(originStop.getStop().getStopName())
                    .originStopSequence(originStop.getStopSequence())
                    .destinationStopId(destStop.getStop().getId())
                    .destinationStopName(destStop.getStop().getStopName())
                    .destinationStopSequence(destStop.getStopSequence())
                    .totalDistanceKm(r.getTotalDistanceKm())
                    .segmentDistanceKm(segmentDist)
                    .estimatedDurationMinutes(durationMinutes)
                    .estimatedFare(estFare)
                    .intermediateStops(stopDetails)
                    .build());
        }

        return results;
    }
}
