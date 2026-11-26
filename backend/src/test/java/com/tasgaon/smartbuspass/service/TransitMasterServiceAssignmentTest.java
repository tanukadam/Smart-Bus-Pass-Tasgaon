package com.tasgaon.smartbuspass.service;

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

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TransitMasterServiceAssignmentTest {

    @Mock
    private VillageRepository villageRepository;
    @Mock
    private BusStopRepository busStopRepository;
    @Mock
    private RouteRepository routeRepository;
    @Mock
    private RouteStopRepository routeStopRepository;
    @Mock
    private BusRepository busRepository;
    @Mock
    private ConductorAssignmentRepository conductorAssignmentRepository;
    @Mock
    private PassTypeRepository passTypeRepository;
    @Mock
    private BusStopVerificationHistoryRepository busStopVerificationHistoryRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private TransitMasterService transitService;

    private User activeConductor;
    private User inactiveConductor;
    private Bus bus1;
    private Route route1;

    @BeforeEach
    void setUp() {
        activeConductor = User.builder()
                .id(10L)
                .fullName("Suresh Patil")
                .employeeId("COND001")
                .role(Role.ROLE_CONDUCTOR)
                .isActive(true)
                .build();

        inactiveConductor = User.builder()
                .id(11L)
                .fullName("Inactive Conductor")
                .employeeId("COND999")
                .role(Role.ROLE_CONDUCTOR)
                .isActive(false)
                .build();

        bus1 = Bus.builder()
                .id(20L)
                .busNumber("MH-10-AZ-1001")
                .busType(BusType.ORDINARY)
                .status(BusStatus.IN_TRANSIT)
                .build();

        route1 = Route.builder()
                .id(30L)
                .routeCode("SVL-TSG-01")
                .routeName("Savlaj to Tasgaon")
                .isActive(true)
                .build();
    }

    @Test
    @DisplayName("Assign Conductor: Successfully saves valid assignment and updates bus route")
    void testAssignConductor_Success() {
        LocalDate dutyDate = LocalDate.now();
        ConductorAssignment req = ConductorAssignment.builder()
                .conductor(User.builder().id(10L).build())
                .bus(Bus.builder().id(20L).build())
                .route(Route.builder().id(30L).build())
                .shift(ShiftType.MORNING)
                .assignedDate(dutyDate)
                .build();

        when(userRepository.findById(10L)).thenReturn(Optional.of(activeConductor));
        when(busRepository.findById(20L)).thenReturn(Optional.of(bus1));
        when(routeRepository.findById(30L)).thenReturn(Optional.of(route1));
        when(conductorAssignmentRepository.findByConductorIdAndAssignedDate(10L, dutyDate)).thenReturn(List.of());
        when(conductorAssignmentRepository.findByBusIdAndAssignedDate(20L, dutyDate)).thenReturn(List.of());
        when(busRepository.save(any(Bus.class))).thenReturn(bus1);
        when(conductorAssignmentRepository.save(any(ConductorAssignment.class))).thenAnswer(i -> i.getArgument(0));

        ConductorAssignment result = transitService.assignConductor(req);

        assertNotNull(result);
        assertEquals(activeConductor, result.getConductor());
        assertEquals(bus1, result.getBus());
        assertEquals(route1, result.getRoute());
        assertEquals("ACTIVE", result.getStatus());
        assertEquals(ShiftType.MORNING, result.getShift());
        verify(busRepository).save(argThat(b -> b.getCurrentRoute() == route1));
        verify(conductorAssignmentRepository).save(any(ConductorAssignment.class));
    }

    @Test
    @DisplayName("Assign Conductor: Rejects inactive conductor with BAD_REQUEST")
    void testAssignConductor_InactiveConductor_ThrowsBadRequest() {
        LocalDate dutyDate = LocalDate.now();
        ConductorAssignment req = ConductorAssignment.builder()
                .conductor(User.builder().id(11L).build())
                .bus(Bus.builder().id(20L).build())
                .route(Route.builder().id(30L).build())
                .shift(ShiftType.MORNING)
                .assignedDate(dutyDate)
                .build();

        when(userRepository.findById(11L)).thenReturn(Optional.of(inactiveConductor));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> transitService.assignConductor(req));
        assertTrue(ex.getReason().contains("INACTIVE"));
    }

    @Test
    @DisplayName("Assign Conductor: Detects conductor schedule conflict and throws CONFLICT (409)")
    void testAssignConductor_ConductorConflict_ThrowsConflict() {
        LocalDate dutyDate = LocalDate.now();
        ConductorAssignment req = ConductorAssignment.builder()
                .conductor(User.builder().id(10L).build())
                .bus(Bus.builder().id(20L).build())
                .route(Route.builder().id(30L).build())
                .shift(ShiftType.MORNING)
                .assignedDate(dutyDate)
                .build();

        ConductorAssignment existingAssignment = ConductorAssignment.builder()
                .id(100L)
                .conductor(activeConductor)
                .bus(bus1)
                .route(route1)
                .shift(ShiftType.MORNING)
                .assignedDate(dutyDate)
                .status("ACTIVE")
                .build();

        when(userRepository.findById(10L)).thenReturn(Optional.of(activeConductor));
        when(busRepository.findById(20L)).thenReturn(Optional.of(bus1));
        when(routeRepository.findById(30L)).thenReturn(Optional.of(route1));
        when(conductorAssignmentRepository.findByConductorIdAndAssignedDate(10L, dutyDate))
                .thenReturn(List.of(existingAssignment));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> transitService.assignConductor(req));
        assertEquals(org.springframework.http.HttpStatus.CONFLICT, ex.getStatusCode());
        assertTrue(ex.getReason().contains("already has active duty"));
    }

    @Test
    @DisplayName("Assign Conductor: Detects bus assignment conflict and throws CONFLICT (409)")
    void testAssignConductor_BusConflict_ThrowsConflict() {
        LocalDate dutyDate = LocalDate.now();
        ConductorAssignment req = ConductorAssignment.builder()
                .conductor(User.builder().id(10L).build())
                .bus(Bus.builder().id(20L).build())
                .route(Route.builder().id(30L).build())
                .shift(ShiftType.MORNING)
                .assignedDate(dutyDate)
                .build();

        User anotherConductor = User.builder().id(12L).fullName("Ramesh Shinde").build();
        ConductorAssignment existingBusAssignment = ConductorAssignment.builder()
                .id(101L)
                .conductor(anotherConductor)
                .bus(bus1)
                .route(route1)
                .shift(ShiftType.FULL_DAY)
                .assignedDate(dutyDate)
                .status("ACTIVE")
                .build();

        when(userRepository.findById(10L)).thenReturn(Optional.of(activeConductor));
        when(busRepository.findById(20L)).thenReturn(Optional.of(bus1));
        when(routeRepository.findById(30L)).thenReturn(Optional.of(route1));
        when(conductorAssignmentRepository.findByConductorIdAndAssignedDate(10L, dutyDate)).thenReturn(List.of());
        when(conductorAssignmentRepository.findByBusIdAndAssignedDate(20L, dutyDate))
                .thenReturn(List.of(existingBusAssignment));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> transitService.assignConductor(req));
        assertEquals(org.springframework.http.HttpStatus.CONFLICT, ex.getStatusCode());
        assertTrue(ex.getReason().contains("already assigned to Ramesh Shinde"));
    }

    @Test
    @DisplayName("Get Buses: returns bus list from repository")
    void testGetAllBuses() {
        when(busRepository.findAll()).thenReturn(List.of(bus1));
        List<Bus> buses = transitService.getAllBuses();
        assertEquals(1, buses.size());
        assertEquals("MH-10-AZ-1001", buses.get(0).getBusNumber());
    }
}
