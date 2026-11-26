package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.BusLocationDTO;
import com.tasgaon.smartbuspass.dto.LocationUpdateRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.BusLocationRepository;
import com.tasgaon.smartbuspass.repository.BusRepository;
import com.tasgaon.smartbuspass.repository.ConductorAssignmentRepository;
import com.tasgaon.smartbuspass.repository.RouteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TrackingServiceTest {

    @Mock private BusLocationRepository locationRepository;
    @Mock private BusRepository busRepository;
    @Mock private RouteRepository routeRepository;
    @Mock private ConductorAssignmentRepository conductorAssignmentRepository;
    @Mock private SimpMessagingTemplate messagingTemplate;

    @InjectMocks private TrackingService trackingService;

    private Bus sampleBus;
    private Route sampleRoute;
    private User sampleConductor;
    private ConductorAssignment sampleAssignment;

    @BeforeEach
    void setUp() {
        sampleRoute = Route.builder()
                .id(1L)
                .routeCode("SVL-TSG-01")
                .routeName("Tasgaon to Savlaj")
                .isActive(true)
                .build();

        sampleBus = Bus.builder()
                .id(10L)
                .busNumber("MH-10-AZ-1001")
                .busType(BusType.ORDINARY)
                .status(BusStatus.AT_DEPOT)
                .currentRoute(sampleRoute)
                .build();

        sampleConductor = User.builder()
                .id(50L)
                .fullName("Ramesh Jadhav")
                .phoneNumber("9876543210")
                .role(Role.ROLE_CONDUCTOR)
                .build();

        sampleAssignment = ConductorAssignment.builder()
                .id(100L)
                .bus(sampleBus)
                .route(sampleRoute)
                .conductor(sampleConductor)
                .assignedDate(LocalDate.now())
                .status("ACTIVE")
                .build();
    }

    @Test
    @DisplayName("Should successfully update location when conductor has active duty assignment")
    void testUpdateBusLocation_Success() {
        LocationUpdateRequest request = LocationUpdateRequest.builder()
                .busId(10L)
                .latitude(new BigDecimal("17.0345000"))
                .longitude(new BigDecimal("74.6033000"))
                .speedKmph(new BigDecimal("35.5"))
                .heading(new BigDecimal("60.0"))
                .accuracy(new BigDecimal("4.5"))
                .build();

        when(busRepository.findById(10L)).thenReturn(Optional.of(sampleBus));
        when(conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(eq(50L), any(), eq("ACTIVE")))
                .thenReturn(Optional.of(sampleAssignment));

        when(locationRepository.findByBusId(10L)).thenReturn(Optional.empty());
        when(locationRepository.save(any(BusLocation.class))).thenAnswer(inv -> {
            BusLocation loc = inv.getArgument(0);
            loc.setId(1L);
            loc.setUpdatedAt(LocalDateTime.now());
            return loc;
        });

        BusLocationDTO dto = trackingService.updateBusLocation(request, sampleConductor);

        assertNotNull(dto);
        assertEquals("MH-10-AZ-1001", dto.getBusNumber());
        assertEquals("LIVE", dto.getTrackingStatus());
        assertTrue(dto.getIsLive());
        assertEquals(new BigDecimal("17.0345000"), dto.getLatitude());
        assertEquals(new BigDecimal("74.6033000"), dto.getLongitude());
        assertEquals(new BigDecimal("4.5"), dto.getAccuracy());

        // Verify WebSocket broadcast
        verify(messagingTemplate, atLeastOnce()).convertAndSend(eq("/topic/tasgaon-buses"), any(BusLocationDTO.class));
        verify(messagingTemplate, atLeastOnce()).convertAndSend(eq("/topic/bus-location/10"), any(BusLocationDTO.class));
    }

    @Test
    @DisplayName("Should reject invalid GPS coordinates (latitude > 90)")
    void testUpdateBusLocation_InvalidCoordinates() {
        LocationUpdateRequest request = LocationUpdateRequest.builder()
                .busId(10L)
                .latitude(new BigDecimal("95.0"))
                .longitude(new BigDecimal("74.0"))
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                trackingService.updateBusLocation(request, sampleConductor));
        assertTrue(ex.getMessage().contains("Invalid GPS coordinates"));
    }

    @Test
    @DisplayName("Should reject update if conductor is assigned to a different bus")
    void testUpdateBusLocation_WrongBusAssigned() {
        Bus otherBus = Bus.builder().id(99L).busNumber("MH-10-AZ-9999").build();
        ConductorAssignment otherAssignment = ConductorAssignment.builder()
                .id(101L)
                .bus(otherBus)
                .route(sampleRoute)
                .conductor(sampleConductor)
                .status("ACTIVE")
                .build();

        LocationUpdateRequest request = LocationUpdateRequest.builder()
                .busId(10L)
                .latitude(new BigDecimal("17.0345"))
                .longitude(new BigDecimal("74.6033"))
                .build();

        when(busRepository.findById(10L)).thenReturn(Optional.of(sampleBus));
        when(conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(eq(50L), any(), eq("ACTIVE")))
                .thenReturn(Optional.of(otherAssignment));

        AccessDeniedException ex = assertThrows(AccessDeniedException.class, () ->
                trackingService.updateBusLocation(request, sampleConductor));
        assertTrue(ex.getMessage().contains("Unauthorized"));
    }

    @Test
    @DisplayName("Should classify recent location as LIVE, older as STALE, and ancient as OFFLINE")
    void testStalenessClassification() {
        BusLocation recentLoc = BusLocation.builder()
                .id(1L)
                .bus(sampleBus)
                .latitude(new BigDecimal("17.034"))
                .longitude(new BigDecimal("74.603"))
                .updatedAt(LocalDateTime.now().minusSeconds(20))
                .build();

        BusLocationDTO liveDto = trackingService.mapToDTO(recentLoc);
        assertEquals("LIVE", liveDto.getTrackingStatus());
        assertTrue(liveDto.getIsLive());

        BusLocation staleLoc = BusLocation.builder()
                .id(2L)
                .bus(sampleBus)
                .latitude(new BigDecimal("17.034"))
                .longitude(new BigDecimal("74.603"))
                .updatedAt(LocalDateTime.now().minusSeconds(150))
                .build();

        BusLocationDTO staleDto = trackingService.mapToDTO(staleLoc);
        assertEquals("GPS_STALE", staleDto.getTrackingStatus());
        assertFalse(staleDto.getIsLive());

        BusLocation offlineLoc = BusLocation.builder()
                .id(3L)
                .bus(sampleBus)
                .latitude(new BigDecimal("17.034"))
                .longitude(new BigDecimal("74.603"))
                .updatedAt(LocalDateTime.now().minusMinutes(10))
                .build();

        BusLocationDTO offlineDto = trackingService.mapToDTO(offlineLoc);
        assertEquals("OFFLINE", offlineDto.getTrackingStatus());
        assertFalse(offlineDto.getIsLive());
    }
}
