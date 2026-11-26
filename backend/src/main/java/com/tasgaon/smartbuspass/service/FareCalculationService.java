package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.FareBreakdown;
import com.tasgaon.smartbuspass.model.PassType;
import com.tasgaon.smartbuspass.model.Route;
import com.tasgaon.smartbuspass.model.RouteStop;
import com.tasgaon.smartbuspass.repository.PassTypeRepository;
import com.tasgaon.smartbuspass.repository.RouteRepository;
import com.tasgaon.smartbuspass.repository.RouteStopRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class FareCalculationService {

    private final RouteRepository routeRepository;
    private final RouteStopRepository routeStopRepository;
    private final PassTypeRepository passTypeRepository;

    @Value("${app.fare.rate-per-km:1.50}")
    private BigDecimal ratePerKm = new BigDecimal("1.50");

    @Value("${app.fare.minimum-fare:10.00}")
    private BigDecimal minimumFare = new BigDecimal("10.00");

    @Value("${app.fare.single-journey-rounding:CEILING}")
    private String singleJourneyRounding = "CEILING";

    @Transactional(readOnly = true)
    public FareBreakdown calculateFare(Long passTypeId, Long routeId, Long sourceStopId, Long destStopId) {
        if (passTypeId == null || routeId == null || sourceStopId == null || destStopId == null) {
            throw new IllegalArgumentException("passTypeId, routeId, sourceStopId, and destStopId must all be provided");
        }

        if (sourceStopId.equals(destStopId)) {
            throw new IllegalArgumentException("Boarding stop and destination stop cannot be the same");
        }

        // 1. Fetch Route
        Route route = routeRepository.findById(routeId)
                .orElseThrow(() -> new IllegalArgumentException("Route not found with id: " + routeId));

        if (Boolean.FALSE.equals(route.getIsActive())) {
            throw new IllegalStateException("Route " + route.getRouteCode() + " is currently inactive");
        }

        // 2. Fetch Pass Type
        PassType passType = passTypeRepository.findById(passTypeId)
                .orElseThrow(() -> new IllegalArgumentException("Pass type not found with id: " + passTypeId));

        if (Boolean.FALSE.equals(passType.getIsActive())) {
            throw new IllegalStateException("Pass type " + passType.getCategory() + " is currently inactive");
        }

        // 3. Fetch Route Stops for Validation
        RouteStop sourceRouteStop = routeStopRepository.findByRouteIdAndStopId(routeId, sourceStopId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Source stop (ID: " + sourceStopId + ") does not belong to route " + route.getRouteCode()));

        RouteStop destRouteStop = routeStopRepository.findByRouteIdAndStopId(routeId, destStopId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Destination stop (ID: " + destStopId + ") does not belong to route " + route.getRouteCode()));

        // 4. Validate Sequence (Source must precede Destination)
        if (sourceRouteStop.getStopSequence() >= destRouteStop.getStopSequence()) {
            throw new IllegalArgumentException(String.format(
                    "Invalid stop sequence: Boarding halt '%s' (seq %d) must precede destination '%s' (seq %d) on route %s",
                    sourceRouteStop.getStop().getStopName(), sourceRouteStop.getStopSequence(),
                    destRouteStop.getStop().getStopName(), destRouteStop.getStopSequence(),
                    route.getRouteCode()));
        }

        // 5. Cumulative Distance Validation (Reject missing distances; do not invent)
        BigDecimal sourceDist = sourceRouteStop.getDistanceFromSourceKm();
        BigDecimal destDist = destRouteStop.getDistanceFromSourceKm();

        if (sourceDist == null || destDist == null) {
            throw new IllegalStateException(String.format(
                    "Distance data is missing for stops on route %s (source seq %d: %s, dest seq %d: %s)",
                    route.getRouteCode(), sourceRouteStop.getStopSequence(), sourceDist,
                    destRouteStop.getStopSequence(), destDist));
        }

        List<RouteStop> allRouteStops = routeStopRepository.findByRouteIdOrderByStopSequenceAsc(routeId);
        int maxSeq = allRouteStops.isEmpty() ? destRouteStop.getStopSequence()
                : allRouteStops.get(allRouteStops.size() - 1).getStopSequence();

        BigDecimal segmentDistance;
        // If complete end-to-end route, use route's configured totalDistanceKm if available and valid
        if (sourceRouteStop.getStopSequence() == 1
                && destRouteStop.getStopSequence() == maxSeq
                && route.getTotalDistanceKm() != null
                && route.getTotalDistanceKm().compareTo(BigDecimal.ZERO) > 0) {
            segmentDistance = route.getTotalDistanceKm();
        } else {
            segmentDistance = destDist.subtract(sourceDist);
        }

        if (segmentDistance.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(String.format(
                    "Calculated segment distance must be strictly greater than 0 km (computed: %s km)", segmentDistance));
        }

        // 6. Calculate Single-Journey Base Fare
        BigDecimal distanceCost = segmentDistance.multiply(ratePerKm);
        BigDecimal singleBase = distanceCost.compareTo(minimumFare) < 0 ? minimumFare : distanceCost;

        // Rounding rule
        BigDecimal singleJourneyFare;
        if ("CEILING".equalsIgnoreCase(singleJourneyRounding)) {
            singleJourneyFare = singleBase.setScale(0, RoundingMode.CEILING).setScale(2, RoundingMode.HALF_UP);
        } else {
            singleJourneyFare = singleBase.setScale(2, RoundingMode.HALF_UP);
        }

        // 7. Multi-day / Pass Type Duration Semantics
        int workingDays = switch (passType.getDuration()) {
            case MONTHLY -> 25;
            case THREE_MONTHS, QUARTERLY -> 75;
            case ACADEMIC_YEAR -> 200;
        };
        int totalTrips = workingDays * 2; // 2 trips per working day (to & fro)

        BigDecimal grossFare = singleJourneyFare.multiply(BigDecimal.valueOf(totalTrips)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal discountPct = passType.getDiscountPercentage();
        BigDecimal discountMultiplier = discountPct.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        BigDecimal discountAmount = grossFare.multiply(discountMultiplier).setScale(2, RoundingMode.HALF_UP);
        BigDecimal calculatedFare = grossFare.subtract(discountAmount).setScale(2, RoundingMode.HALF_UP);

        log.debug("Fare computed for route {}: dist={} km, singleFare=Rs. {}, gross=Rs. {}, discount={}% (Rs. {}), net=Rs. {}",
                route.getRouteCode(), segmentDistance, singleJourneyFare, grossFare, discountPct, discountAmount, calculatedFare);

        return FareBreakdown.builder()
                .routeId(route.getId())
                .routeCode(route.getRouteCode())
                .routeName(route.getRouteName())
                .sourceStopId(sourceRouteStop.getStop().getId())
                .sourceStopName(sourceRouteStop.getStop().getStopName())
                .sourceSequence(sourceRouteStop.getStopSequence())
                .destinationStopId(destRouteStop.getStop().getId())
                .destinationStopName(destRouteStop.getStop().getStopName())
                .destinationSequence(destRouteStop.getStopSequence())
                .distanceKm(segmentDistance)
                .ratePerKm(ratePerKm)
                .minimumFare(minimumFare)
                .singleJourneyFare(singleJourneyFare)
                .workingDays(workingDays)
                .totalTrips(totalTrips)
                .grossFare(grossFare)
                .discountPercentage(discountPct)
                .discountAmount(discountAmount)
                .calculatedFare(calculatedFare)
                .passTypeId(passType.getId())
                .passCategory(passType.getCategory())
                .passDuration(passType.getDuration())
                .build();
    }
}

