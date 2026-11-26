package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.FareBreakdown;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.PassTypeRepository;
import com.tasgaon.smartbuspass.repository.RouteRepository;
import com.tasgaon.smartbuspass.repository.RouteStopRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FareCalculationServiceTest {

    @Mock
    private RouteRepository routeRepository;

    @Mock
    private RouteStopRepository routeStopRepository;

    @Mock
    private PassTypeRepository passTypeRepository;

    @InjectMocks
    private FareCalculationService fareCalculationService;

    private Route route;
    private BusStop stop1;
    private BusStop stop2;
    private BusStop stop3;
    private RouteStop routeStop1;
    private RouteStop routeStop2;
    private RouteStop routeStop3;
    private PassType studentMonthlyPass;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(fareCalculationService, "ratePerKm", new BigDecimal("1.50"));
        ReflectionTestUtils.setField(fareCalculationService, "minimumFare", new BigDecimal("10.00"));
        ReflectionTestUtils.setField(fareCalculationService, "singleJourneyRounding", "CEILING");

        stop1 = BusStop.builder().id(1L).stopName("Tasgaon Depot").build();
        stop2 = BusStop.builder().id(2L).stopName("Tasgaon College Corner").build();
        stop3 = BusStop.builder().id(3L).stopName("Manerajuri ST Stand").build();

        route = Route.builder()
                .id(10L)
                .routeCode("TSG-MNR-02")
                .routeName("Tasgaon Depot to Manerajuri")
                .sourceStop(stop1)
                .destinationStop(stop3)
                .totalDistanceKm(new BigDecimal("14.20"))
                .isActive(true)
                .build();

        routeStop1 = RouteStop.builder()
                .id(101L)
                .route(route)
                .stop(stop1)
                .stopSequence(1)
                .distanceFromSourceKm(new BigDecimal("0.00"))
                .standardFare(new BigDecimal("0.00"))
                .build();

        routeStop2 = RouteStop.builder()
                .id(102L)
                .route(route)
                .stop(stop2)
                .stopSequence(2)
                .distanceFromSourceKm(new BigDecimal("2.10"))
                .standardFare(new BigDecimal("10.00"))
                .build();

        routeStop3 = RouteStop.builder()
                .id(103L)
                .route(route)
                .stop(stop3)
                .stopSequence(3)
                .distanceFromSourceKm(new BigDecimal("14.20"))
                .standardFare(new BigDecimal("25.00"))
                .build();

        studentMonthlyPass = PassType.builder()
                .id(1L)
                .category(PassCategory.STUDENT)
                .duration(PassDuration.MONTHLY)
                .discountPercentage(new BigDecimal("66.67"))
                .isActive(true)
                .build();
    }

    @Test
    @DisplayName("Should correctly calculate segment distance and fare with student monthly concession")
    void testCalculateFare_IntermediateSegment() {
        when(routeRepository.findById(10L)).thenReturn(Optional.of(route));
        when(passTypeRepository.findById(1L)).thenReturn(Optional.of(studentMonthlyPass));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 1L)).thenReturn(Optional.of(routeStop1));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 2L)).thenReturn(Optional.of(routeStop2));
        when(routeStopRepository.findByRouteIdOrderByStopSequenceAsc(10L))
                .thenReturn(List.of(routeStop1, routeStop2, routeStop3));

        FareBreakdown result = fareCalculationService.calculateFare(1L, 10L, 1L, 2L);

        assertNotNull(result);
        assertEquals(new BigDecimal("2.10"), result.getDistanceKm());
        // 2.10 km * 1.50 = 3.15, floor minimum is 10.00 -> single fare is Rs 10.00
        assertEquals(new BigDecimal("10.00"), result.getSingleJourneyFare());
        assertEquals(50, result.getTotalTrips());
        // Gross: 10.00 * 50 = 500.00
        assertEquals(new BigDecimal("500.00"), result.getGrossFare());
        // Concession: 66.67% of 500 = 333.35, Net = 166.65
        assertEquals(new BigDecimal("66.67"), result.getDiscountPercentage());
        assertEquals(new BigDecimal("166.65"), result.getCalculatedFare());
    }

    @Test
    @DisplayName("Should use configured route total distance for complete end-to-end trip")
    void testCalculateFare_CompleteRoute() {
        when(routeRepository.findById(10L)).thenReturn(Optional.of(route));
        when(passTypeRepository.findById(1L)).thenReturn(Optional.of(studentMonthlyPass));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 1L)).thenReturn(Optional.of(routeStop1));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 3L)).thenReturn(Optional.of(routeStop3));
        when(routeStopRepository.findByRouteIdOrderByStopSequenceAsc(10L))
                .thenReturn(List.of(routeStop1, routeStop2, routeStop3));

        FareBreakdown result = fareCalculationService.calculateFare(1L, 10L, 1L, 3L);

        assertNotNull(result);
        assertEquals(new BigDecimal("14.20"), result.getDistanceKm());
        // 14.20 * 1.50 = 21.30, ceil to Rs 22.00
        assertEquals(new BigDecimal("22.00"), result.getSingleJourneyFare());
        assertEquals(50, result.getTotalTrips());
        // Gross: 22.00 * 50 = 1100.00
        assertEquals(new BigDecimal("1100.00"), result.getGrossFare());
        // Discount: 1100 * 0.6667 = 733.37, Net = 366.63
        assertEquals(new BigDecimal("366.63"), result.getCalculatedFare());
    }

    @Test
    @DisplayName("Should reject invalid stop sequence (Source stop after Destination stop)")
    void testCalculateFare_InvalidStopSequence() {
        when(routeRepository.findById(10L)).thenReturn(Optional.of(route));
        when(passTypeRepository.findById(1L)).thenReturn(Optional.of(studentMonthlyPass));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 3L)).thenReturn(Optional.of(routeStop3)); // seq 3
        when(routeStopRepository.findByRouteIdAndStopId(10L, 1L)).thenReturn(Optional.of(routeStop1)); // seq 1

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                fareCalculationService.calculateFare(1L, 10L, 3L, 1L));

        assertTrue(ex.getMessage().contains("must precede destination"));
    }

    @Test
    @DisplayName("Should reject stop that does not belong to selected route")
    void testCalculateFare_StopNotOnRoute() {
        when(routeRepository.findById(10L)).thenReturn(Optional.of(route));
        when(passTypeRepository.findById(1L)).thenReturn(Optional.of(studentMonthlyPass));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 999L)).thenReturn(Optional.empty());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                fareCalculationService.calculateFare(1L, 10L, 999L, 3L));

        assertTrue(ex.getMessage().contains("does not belong to route"));
    }

    @Test
    @DisplayName("Should reject missing cumulative distance rather than inventing data")
    void testCalculateFare_MissingDistance() {
        RouteStop missingDistStop = RouteStop.builder()
                .id(104L)
                .route(route)
                .stop(stop2)
                .stopSequence(2)
                .distanceFromSourceKm(null) // Missing distance!
                .build();

        when(routeRepository.findById(10L)).thenReturn(Optional.of(route));
        when(passTypeRepository.findById(1L)).thenReturn(Optional.of(studentMonthlyPass));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 1L)).thenReturn(Optional.of(routeStop1));
        when(routeStopRepository.findByRouteIdAndStopId(10L, 2L)).thenReturn(Optional.of(missingDistStop));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                fareCalculationService.calculateFare(1L, 10L, 1L, 2L));

        assertTrue(ex.getMessage().contains("Distance data is missing"));
    }

    @Test
    @DisplayName("Should reject identical source and destination halts")
    void testCalculateFare_IdenticalStops() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                fareCalculationService.calculateFare(1L, 10L, 1L, 1L));

        assertTrue(ex.getMessage().contains("cannot be the same"));
    }
}

