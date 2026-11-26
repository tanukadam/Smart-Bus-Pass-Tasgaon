package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.BusDTO;
import com.tasgaon.smartbuspass.dto.BusSaveRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BusServiceFleetTest {

    @Mock
    private BusRepository busRepository;
    @Mock
    private RouteRepository routeRepository;
    @Mock
    private ConductorAssignmentRepository conductorAssignmentRepository;
    @Mock
    private TravelRecordRepository travelRecordRepository;
    @Mock
    private PassVerificationRepository passVerificationRepository;
    @Mock
    private BusLocationRepository busLocationRepository;

    @InjectMocks
    private BusService busService;

    private Route route1;
    private Route route2;
    private Bus bus1;

    @BeforeEach
    void setUp() {
        route1 = Route.builder()
                .id(101L)
                .routeCode("SVL-TSG-01")
                .routeName("Savlaj to Tasgaon Central Depot via Bastawade")
                .isActive(true)
                .build();

        route2 = Route.builder()
                .id(102L)
                .routeCode("TSG-MNR-02")
                .routeName("Tasgaon Central Depot to Manerajuri")
                .isActive(true)
                .build();

        bus1 = Bus.builder()
                .id(1L)
                .busNumber("MH-10-AZ-1001")
                .busType(BusType.ORDINARY)
                .totalSeats(50)
                .currentRoute(route1)
                .status(BusStatus.AT_DEPOT)
                .build();
    }

    @Test
    @DisplayName("1. Register a new bus successfully with default status AT_DEPOT")
    void testRegisterNewBus() {
        BusSaveRequest req = BusSaveRequest.builder()
                .busNumber("  MH-10-AZ-2001 ")
                .busType(BusType.EXPRESS)
                .totalSeats(45)
                .routeId(null)
                .build();

        when(busRepository.existsByBusNumberNormalized("MH-10-AZ-2001")).thenReturn(false);
        when(busRepository.save(any(Bus.class))).thenAnswer(inv -> {
            Bus b = inv.getArgument(0);
            b.setId(20L);
            return b;
        });

        BusDTO dto = busService.createBus(req);

        assertNotNull(dto);
        assertEquals("MH-10-AZ-2001", dto.getBusNumber());
        assertEquals(BusType.EXPRESS, dto.getBusType());
        assertEquals(45, dto.getTotalSeats());
        assertEquals(BusStatus.AT_DEPOT, dto.getStatus(), "New bus must start as AT_DEPOT");
        assertNull(dto.getRouteName(), "Route should be unassigned");
        verify(busRepository, times(1)).save(any(Bus.class));
    }

    @Test
    @DisplayName("2 & 3. Assign an existing route and confirm route name appears instead of Unassigned")
    void testAssignExistingRoute() {
        Bus unassignedBus = Bus.builder()
                .id(5L)
                .busNumber("MH-10-102")
                .busType(BusType.ORDINARY)
                .totalSeats(52)
                .currentRoute(null)
                .status(BusStatus.AT_DEPOT)
                .build();

        when(busRepository.findById(5L)).thenReturn(Optional.of(unassignedBus));
        when(routeRepository.findById(101L)).thenReturn(Optional.of(route1));
        when(busRepository.save(any(Bus.class))).thenAnswer(inv -> inv.getArgument(0));

        BusDTO dto = busService.assignRoute(5L, 101L);

        assertNotNull(dto);
        assertEquals("SVL-TSG-01: Savlaj to Tasgaon Central Depot via Bastawade", dto.getRouteName(),
                "Route name must be populated instead of Unassigned");
        assertNotNull(dto.getCurrentRoute());
        assertEquals(101L, dto.getCurrentRoute().getId());
        assertEquals("SVL-TSG-01", dto.getCurrentRoute().getRouteCode());
    }

    @Test
    @DisplayName("4. Verify route assignment persists when converting entity to DTO")
    void testAssignmentPersistsInDto() {
        BusDTO dto = busService.toDto(bus1);
        assertNotNull(dto.getRouteName());
        assertEquals("SVL-TSG-01: Savlaj to Tasgaon Central Depot via Bastawade", dto.getRouteName());
        assertEquals(101L, dto.getRouteId());
        assertNotNull(dto.getCurrentRoute());
        assertEquals("Savlaj to Tasgaon Central Depot via Bastawade", dto.getCurrentRoute().getRouteName());
    }

    @Test
    @DisplayName("5. Change assigned route to a different route")
    void testChangeAssignedRoute() {
        when(busRepository.findById(1L)).thenReturn(Optional.of(bus1));
        when(routeRepository.findById(102L)).thenReturn(Optional.of(route2));
        when(busRepository.save(any(Bus.class))).thenAnswer(inv -> inv.getArgument(0));

        BusDTO dto = busService.assignRoute(1L, 102L);

        assertNotNull(dto);
        assertEquals(102L, dto.getRouteId());
        assertTrue(dto.getRouteName().contains("TSG-MNR-02"));
    }

    @Test
    @DisplayName("6. Remove route assignment (unassign)")
    void testRemoveRouteAssignment() {
        when(busRepository.findById(1L)).thenReturn(Optional.of(bus1));
        when(busRepository.save(any(Bus.class))).thenAnswer(inv -> inv.getArgument(0));

        BusDTO dto = busService.assignRoute(1L, null);

        assertNotNull(dto);
        assertNull(dto.getRouteId());
        assertNull(dto.getRouteName());
        assertNull(dto.getCurrentRoute());
    }

    @Test
    @DisplayName("7. Edit bus details (registration, type, seats, status, route)")
    void testEditBusDetails() {
        when(busRepository.findById(1L)).thenReturn(Optional.of(bus1));
        when(busRepository.existsByBusNumberNormalizedAndIdNot("MH-10-AZ-9999", 1L)).thenReturn(false);
        when(routeRepository.findById(102L)).thenReturn(Optional.of(route2));
        when(busRepository.save(any(Bus.class))).thenAnswer(inv -> inv.getArgument(0));

        BusSaveRequest req = BusSaveRequest.builder()
                .busNumber("MH-10-AZ-9999")
                .busType(BusType.ELECTRIC)
                .totalSeats(40)
                .routeId(102L)
                .status(BusStatus.MAINTENANCE)
                .build();

        BusDTO updated = busService.updateBus(1L, req);

        assertNotNull(updated);
        assertEquals("MH-10-AZ-9999", updated.getBusNumber());
        assertEquals(BusType.ELECTRIC, updated.getBusType());
        assertEquals(40, updated.getTotalSeats());
        assertEquals(BusStatus.MAINTENANCE, updated.getStatus());
        assertEquals(102L, updated.getRouteId());
    }

    @Test
    @DisplayName("8. Delete a bus without linked records succeeds")
    void testDeleteBusWithoutLinkedRecords() {
        when(busRepository.findById(1L)).thenReturn(Optional.of(bus1));
        when(conductorAssignmentRepository.countByBusId(1L)).thenReturn(0L);
        when(travelRecordRepository.countByBusId(1L)).thenReturn(0L);
        when(passVerificationRepository.countByBusId(1L)).thenReturn(0L);
        when(busLocationRepository.findByBusId(1L)).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> busService.deleteBus(1L));
        verify(busRepository, times(1)).delete(bus1);
    }

    @Test
    @DisplayName("9. Prevent unsafe deletion of a bus with linked records and allow deactivation")
    void testPreventUnsafeDeletionOfBusWithLinkedRecords() {
        when(busRepository.findById(1L)).thenReturn(Optional.of(bus1));
        when(conductorAssignmentRepository.countByBusId(1L)).thenReturn(4L);
        when(travelRecordRepository.countByBusId(1L)).thenReturn(0L);
        when(passVerificationRepository.countByBusId(1L)).thenReturn(0L);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> busService.deleteBus(1L));
        assertTrue(ex.getReason().contains("linked operational records"));
        assertTrue(ex.getReason().contains("Deactivate the vehicle status to INACTIVE instead"));
        verify(busRepository, never()).delete(any(Bus.class));

        // Test that deactivating works safely instead
        when(busRepository.save(any(Bus.class))).thenAnswer(inv -> inv.getArgument(0));
        BusDTO deactivated = busService.updateStatus(1L, BusStatus.INACTIVE);
        assertEquals(BusStatus.INACTIVE, deactivated.getStatus());
    }

    @Test
    @DisplayName("10. Prevent duplicate registration numbers (case-insensitive and trimmed)")
    void testPreventDuplicateBusRegistration() {
        BusSaveRequest req = BusSaveRequest.builder()
                .busNumber("  mh-10-az-1001  ")
                .busType(BusType.ORDINARY)
                .totalSeats(50)
                .build();

        when(busRepository.existsByBusNumberNormalized("mh-10-az-1001")).thenReturn(true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> busService.createBus(req));
        assertTrue(ex.getReason().contains("already exists"));
        verify(busRepository, never()).save(any(Bus.class));
    }

    @Test
    @DisplayName("Prevent deleting a bus currently IN_TRANSIT")
    void testPreventDeletingInTransitBus() {
        bus1.setStatus(BusStatus.IN_TRANSIT);
        when(busRepository.findById(1L)).thenReturn(Optional.of(bus1));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> busService.deleteBus(1L));
        assertTrue(ex.getReason().contains("currently in transit"));
        verify(busRepository, never()).delete(any(Bus.class));
    }
}
