package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.BusStopRequest;
import com.tasgaon.smartbuspass.dto.TransitTopologyStats;
import com.tasgaon.smartbuspass.dto.VillageRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TransitVillageServiceTest {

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

    private Village existingVillage;

    @BeforeEach
    void setUp() {
        existingVillage = Village.builder()
                .id(1L)
                .villageName("Tasgaon")
                .taluka("Tasgaon")
                .district("Sangli")
                .pincode("416505")
                .latitude(new BigDecimal("17.0345000"))
                .longitude(new BigDecimal("74.6012000"))
                .build();
    }

    @Test
    @DisplayName("Topology stats calculates unique village count from countDistinctVillages")
    void testCountDistinctVillagesInStats() {
        when(routeRepository.countByIsActiveTrue()).thenReturn(3L);
        when(busStopRepository.count()).thenReturn(7L);
        when(busStopRepository.countByVerificationStatus(StopVerificationStatus.VERIFIED)).thenReturn(5L);
        when(busStopRepository.countByVerificationStatus(StopVerificationStatus.PENDING_VERIFICATION)).thenReturn(2L);
        when(busStopRepository.countByVerificationStatus(StopVerificationStatus.REJECTED)).thenReturn(0L);
        when(villageRepository.countDistinctVillages()).thenReturn(67L);

        TransitTopologyStats stats = transitService.getTopologyStats();

        assertNotNull(stats);
        assertEquals(67L, stats.getTotalVillagesCount(), "Total villages count must match distinct unique count");
        verify(villageRepository, times(1)).countDistinctVillages();
    }

    @Test
    @DisplayName("Create genuinely new village succeeds and trims inputs")
    void testCreateVillageSuccess() {
        VillageRequest req = new VillageRequest();
        req.setVillageName("  New Village  ");
        req.setTaluka("  Tasgaon ");
        req.setDistrict("Sangli");
        req.setPincode("416599");
        req.setLatitude(new BigDecimal("17.0500000"));
        req.setLongitude(new BigDecimal("74.6200000"));

        when(villageRepository.existsByVillageNameAndTalukaNormalized("New Village", "Tasgaon")).thenReturn(false);
        when(villageRepository.save(any(Village.class))).thenAnswer(invocation -> {
            Village v = invocation.getArgument(0);
            v.setId(68L);
            return v;
        });

        Village created = transitService.createVillage(req);

        assertNotNull(created);
        assertEquals("New Village", created.getVillageName());
        assertEquals("Tasgaon", created.getTaluka());
        verify(villageRepository, times(1)).save(any(Village.class));
    }

    @Test
    @DisplayName("Create village fails with 'Village already exists' for duplicate (case and whitespace ignored)")
    void testCreateDuplicateVillageRejected() {
        VillageRequest req = new VillageRequest();
        req.setVillageName(" tasgaon ");
        req.setTaluka("Tasgaon");
        req.setDistrict("Sangli");
        req.setPincode("416505");
        req.setLatitude(new BigDecimal("17.0345000"));
        req.setLongitude(new BigDecimal("74.6012000"));

        when(villageRepository.existsByVillageNameAndTalukaNormalized("tasgaon", "Tasgaon")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> transitService.createVillage(req));
        assertTrue(ex.getMessage().contains("Village already exists"), "Error must state 'Village already exists'");
        verify(villageRepository, never()).save(any(Village.class));
    }

    @Test
    @DisplayName("Update village fails with 'Village already exists' if another village has same name")
    void testUpdateVillageDuplicateRejected() {
        when(villageRepository.findById(1L)).thenReturn(Optional.of(existingVillage));
        when(villageRepository.existsByVillageNameAndTalukaNormalizedAndIdNot("Bastawade", "Tasgaon", 1L)).thenReturn(true);

        VillageRequest req = new VillageRequest();
        req.setVillageName("Bastawade");
        req.setTaluka("Tasgaon");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> transitService.updateVillage(1L, req));
        assertTrue(ex.getMessage().contains("Village already exists"));
        verify(villageRepository, never()).save(any(Village.class));
    }

    @Test
    @DisplayName("Update village succeeds when valid and not conflicting")
    void testUpdateVillageSuccess() {
        when(villageRepository.findById(1L)).thenReturn(Optional.of(existingVillage));
        when(villageRepository.existsByVillageNameAndTalukaNormalizedAndIdNot("Tasgaon Urban", "Tasgaon", 1L)).thenReturn(false);
        when(villageRepository.save(any(Village.class))).thenAnswer(invocation -> invocation.getArgument(0));

        VillageRequest req = new VillageRequest();
        req.setVillageName("Tasgaon Urban");
        req.setTaluka("Tasgaon");
        req.setPincode("416505");
        req.setLatitude(new BigDecimal("17.0350000"));
        req.setLongitude(new BigDecimal("74.6020000"));

        Village updated = transitService.updateVillage(1L, req);

        assertNotNull(updated);
        assertEquals("Tasgaon Urban", updated.getVillageName());
        verify(villageRepository, times(1)).save(existingVillage);
    }

    @Test
    @DisplayName("Delete village fails when referenced by existing bus stops and force=false")
    void testDeleteVillageWithStopsFails() {
        when(villageRepository.findById(1L)).thenReturn(Optional.of(existingVillage));
        BusStop stop = BusStop.builder().id(101L).stopName("Tasgaon Central Depot").village(existingVillage).build();
        when(busStopRepository.findByVillageId(1L)).thenReturn(List.of(stop));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> transitService.deleteVillage(1L, false));
        assertTrue(ex.getMessage().contains("Cannot delete village: referenced by 1 bus stops"));
        verify(villageRepository, never()).delete(any(Village.class));
    }

    @Test
    @DisplayName("Delete unreferenced village succeeds")
    void testDeleteVillageSuccess() {
        when(villageRepository.findById(1L)).thenReturn(Optional.of(existingVillage));
        when(busStopRepository.findByVillageId(1L)).thenReturn(List.of());

        assertDoesNotThrow(() -> transitService.deleteVillage(1L, false));
        verify(villageRepository, times(1)).delete(existingVillage);
    }

    @Test
    @DisplayName("Creating a bus stop links to existing village and does not create/increment villages")
    void testCreateStopDoesNotIncreaseVillageCount() {
        when(busStopRepository.existsByStopNameIgnoreCase("Tasgaon Market Yard")).thenReturn(false);
        when(villageRepository.findById(1L)).thenReturn(Optional.of(existingVillage));
        when(busStopRepository.save(any(BusStop.class))).thenAnswer(invocation -> {
            BusStop s = invocation.getArgument(0);
            s.setId(200L);
            return s;
        });

        BusStopRequest req = new BusStopRequest();
        req.setStopName("Tasgaon Market Yard");
        req.setVillageId(1L);
        req.setLatitude(new BigDecimal("17.0360000"));
        req.setLongitude(new BigDecimal("74.6030000"));

        BusStop createdStop = transitService.createStop(req);

        assertNotNull(createdStop);
        assertEquals("Tasgaon Market Yard", createdStop.getStopName());
        assertEquals(existingVillage, createdStop.getVillage());
        // Verify villageRepository was NOT called to create/save any new village
        verify(villageRepository, never()).save(any(Village.class));
    }

    @Test
    @DisplayName("GPS verification helper properly discriminates (0,0) and centroid placeholder from verified GPS")
    void testGpsVerificationLogic() {
        Village zero = Village.builder().latitude(BigDecimal.ZERO).longitude(BigDecimal.ZERO).build();
        assertFalse(zero.isGpsVerified(), "(0,0) must not be verified");

        Village centroid = Village.builder()
                .latitude(new BigDecimal("17.0000000"))
                .longitude(new BigDecimal("74.6000000"))
                .build();
        assertFalse(centroid.isGpsVerified(), "Taluka centroid (17.0, 74.6) must not be treated as verified GPS");

        Village verified = Village.builder()
                .latitude(new BigDecimal("17.0345000"))
                .longitude(new BigDecimal("74.6012000"))
                .build();
        assertTrue(verified.isGpsVerified(), "Distinct actual coordinates must be treated as verified GPS");
    }
}
