package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.*;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.DigitalPassRepository;
import com.tasgaon.smartbuspass.security.CustomUserDetails;
import com.tasgaon.smartbuspass.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminDashboardService dashboardService;
    private final PassApplicationService applicationService;
    private final TransitMasterService transitService;
    private final DigitalPassRepository digitalPassRepository;
    private final ComplaintService complaintService;
    private final com.tasgaon.smartbuspass.repository.TravelRecordRepository travelRecordRepository;
    private final com.tasgaon.smartbuspass.repository.UserRepository userRepository;
    private final com.tasgaon.smartbuspass.repository.PaymentRepository paymentRepository;
    private final com.tasgaon.smartbuspass.repository.ConductorAssignmentRepository conductorAssignmentRepository;
    private final ConductorService conductorService;
    private final com.tasgaon.smartbuspass.service.BusService busService;

    @GetMapping("/dashboard/stats")
    public ResponseEntity<AdminDashboardStats> getStats() {
        return ResponseEntity.ok(dashboardService.getDashboardStats());
    }

    @GetMapping("/applications")
    public ResponseEntity<List<PassApplication>> getApplications(@RequestParam(required = false) ApplicationStatus status) {
        return ResponseEntity.ok(applicationService.getAllApplications(status));
    }

    @PutMapping("/applications/{id}/review")
    public ResponseEntity<PassApplication> reviewApplication(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody Map<String, String> body) {
        ApplicationStatus status = ApplicationStatus.valueOf(body.get("status"));
        String remarks = body.getOrDefault("remarks", "");
        PassApplication app = applicationService.reviewApplication(id, userDetails.getUser().getId(), status, remarks);
        return ResponseEntity.ok(app);
    }

    // --- Transit Topology Dashboard Stats ---
    @GetMapping("/transit/topology-stats")
    public ResponseEntity<TransitTopologyStats> getTopologyStats() {
        return ResponseEntity.ok(transitService.getTopologyStats());
    }

    @PostMapping("/villages")
    public ResponseEntity<Village> createVillage(@Validated @RequestBody VillageRequest req) {
        return new ResponseEntity<>(transitService.createVillage(req), HttpStatus.CREATED);
    }

    @PutMapping("/villages/{id}")
    public ResponseEntity<Village> updateVillage(@PathVariable Long id,
                                                 @Validated @RequestBody VillageRequest req) {
        return ResponseEntity.ok(transitService.updateVillage(id, req));
    }

    @DeleteMapping("/villages/{id}")
    public ResponseEntity<Void> deleteVillage(@PathVariable Long id,
                                              @RequestParam(defaultValue = "false") boolean force) {
        transitService.deleteVillage(id, force);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/stops")
    public ResponseEntity<BusStop> createStop(@Validated @RequestBody BusStopRequest req) {
        return new ResponseEntity<>(transitService.createStop(req), HttpStatus.CREATED);
    }

    @GetMapping("/stops")
    public ResponseEntity<List<BusStop>> getAllStops(@RequestParam(required = false) Long villageId,
                                                      @RequestParam(required = false) Boolean verifiedOnly) {
        return ResponseEntity.ok(transitService.getStops(villageId, verifiedOnly));
    }

    @GetMapping("/stops/{id}")
    public ResponseEntity<BusStop> getStop(@PathVariable Long id) {
        return ResponseEntity.ok(transitService.getStopById(id));
    }

    @PutMapping("/stops/{id}")
    public ResponseEntity<BusStop> updateStop(@PathVariable Long id,
                                              @Validated @RequestBody BusStopRequest req) {
        return ResponseEntity.ok(transitService.updateStop(id, req));
    }

    @PatchMapping("/stops/{id}/verify")
    public ResponseEntity<BusStop> verifyStop(@PathVariable Long id,
                                               @AuthenticationPrincipal CustomUserDetails userDetails,
                                               @Validated @RequestBody BusStopVerifyRequest req) {
        String verifier = userDetails != null ? userDetails.getUsername() : "ADMIN";
        return ResponseEntity.ok(transitService.verifyStop(id, req, verifier));
    }

    @DeleteMapping("/stops/{id}")
    public ResponseEntity<Void> deleteStop(@PathVariable Long id,
                                           @RequestParam(defaultValue = "false") boolean force) {
        transitService.deleteStop(id, force);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stops/{id}/routes")
    public ResponseEntity<List<Route>> getRoutesForStop(@PathVariable Long id) {
        return ResponseEntity.ok(transitService.getRoutesForStop(id));
    }

    @GetMapping("/stops/{id}/verification-history")
    public ResponseEntity<List<BusStopVerificationHistory>> getStopVerificationHistory(@PathVariable Long id) {
        return ResponseEntity.ok(transitService.getStopVerificationHistory(id));
    }

    @GetMapping("/routes")
    public ResponseEntity<List<Route>> getAllRoutes() {
        return ResponseEntity.ok(transitService.getAllRoutes());
    }

    @PostMapping("/routes")
    public ResponseEntity<Route> createRoute(@Validated @RequestBody RouteSaveRequest req) {
        return new ResponseEntity<>(transitService.createRoute(req), HttpStatus.CREATED);
    }

    @PutMapping("/routes/{id}")
    public ResponseEntity<Route> updateRoute(@PathVariable Long id,
                                             @Validated @RequestBody RouteSaveRequest req) {
        return new ResponseEntity<>(transitService.updateRoute(id, req), HttpStatus.OK);
    }

    @DeleteMapping("/routes/{id}")
    public ResponseEntity<Void> deleteRoute(@PathVariable Long id) {
        transitService.deleteRoute(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/routes/calculate-distance")
    public ResponseEntity<CalculateDistanceResponse> calculateRouteDistance(@Validated @RequestBody CalculateDistanceRequest req) {
        return ResponseEntity.ok(transitService.calculateRouteDistance(req.getStopIds()));
    }

    @PostMapping("/buses")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.BusDTO> createBus(@Validated @RequestBody com.tasgaon.smartbuspass.dto.BusSaveRequest req) {
        return new ResponseEntity<>(busService.createBus(req), HttpStatus.CREATED);
    }

    @GetMapping("/buses")
    public ResponseEntity<List<com.tasgaon.smartbuspass.dto.BusDTO>> getAllBuses() {
        return ResponseEntity.ok(busService.getAllBuses());
    }

    @PutMapping("/buses/{id}")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.BusDTO> updateBus(@PathVariable Long id,
                                                                         @Validated @RequestBody com.tasgaon.smartbuspass.dto.BusSaveRequest req) {
        return ResponseEntity.ok(busService.updateBus(id, req));
    }

    @PatchMapping("/buses/{id}/route")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.BusDTO> assignBusRoute(@PathVariable Long id,
                                                                              @RequestBody(required = false) Map<String, Object> body) {
        Long routeId = null;
        if (body != null && body.containsKey("routeId") && body.get("routeId") != null && !body.get("routeId").toString().isBlank()) {
            routeId = Long.valueOf(body.get("routeId").toString());
        }
        return ResponseEntity.ok(busService.assignRoute(id, routeId));
    }

    @DeleteMapping("/buses/{id}/route")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.BusDTO> removeBusRoute(@PathVariable Long id) {
        return ResponseEntity.ok(busService.assignRoute(id, null));
    }

    @DeleteMapping("/buses/{id}")
    public ResponseEntity<Void> deleteBus(@PathVariable Long id) {
        busService.deleteBus(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/buses/{id}/deactivate")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.BusDTO> deactivateBus(@PathVariable Long id) {
        return ResponseEntity.ok(busService.updateStatus(id, com.tasgaon.smartbuspass.model.BusStatus.INACTIVE));
    }

    @PostMapping("/conductors/assign")
    public ResponseEntity<ConductorAssignment> assignConductor(@RequestBody ConductorAssignment assignment) {
        return new ResponseEntity<>(transitService.assignConductor(assignment), HttpStatus.CREATED);
    }

    @GetMapping("/passes")
    public ResponseEntity<List<DigitalPass>> getAllPasses() {
        return ResponseEntity.ok(digitalPassRepository.findAll());
    }

    @GetMapping("/travel-history")
    public ResponseEntity<List<TravelRecord>> getTravelHistory() {
        return ResponseEntity.ok(travelRecordRepository.findAllByOrderByTripTimeDesc());
    }

    @GetMapping("/passengers")
    public ResponseEntity<List<User>> getPassengers() {
        return ResponseEntity.ok(userRepository.findByRole(Role.ROLE_PASSENGER));
    }

    @GetMapping("/conductors")
    public ResponseEntity<List<ConductorDTO>> getConductors() {
        return ResponseEntity.ok(conductorService.getAllConductors());
    }

    @GetMapping("/conductors/{id}")
    public ResponseEntity<ConductorDTO> getConductorById(@PathVariable Long id) {
        return ResponseEntity.ok(conductorService.getConductorById(id));
    }

    @PostMapping("/conductors")
    public ResponseEntity<ConductorDTO> createConductor(@Validated @RequestBody ConductorSaveRequest req) {
        return new ResponseEntity<>(conductorService.createConductor(req), HttpStatus.CREATED);
    }

    @PutMapping("/conductors/{id}")
    public ResponseEntity<ConductorDTO> updateConductor(@PathVariable Long id, @Validated @RequestBody ConductorSaveRequest req) {
        return ResponseEntity.ok(conductorService.updateConductor(id, req));
    }

    @PatchMapping("/conductors/{id}/status")
    public ResponseEntity<Void> toggleConductorStatus(@PathVariable Long id, @RequestParam(required = false) Boolean active) {
        conductorService.toggleStatus(id, active);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/conductors/{id}/reset-password")
    public ResponseEntity<Map<String, String>> resetConductorPassword(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String newPassword = body.get("newPassword");
        conductorService.resetPassword(id, newPassword);
        return ResponseEntity.ok(Map.of("message", "Password reset successfully"));
    }

    @GetMapping("/conductors/{id}/duties")
    public ResponseEntity<List<ConductorAssignment>> getConductorDutyHistory(@PathVariable Long id) {
        return ResponseEntity.ok(conductorService.getDutyHistory(id));
    }

    @DeleteMapping("/conductors/{id}")
    public ResponseEntity<Void> deleteConductor(@PathVariable Long id) {
        conductorService.deleteConductor(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/conductors/assignments")
    public ResponseEntity<List<ConductorAssignment>> getConductorAssignments() {
        return ResponseEntity.ok(conductorAssignmentRepository.findAllByOrderByAssignedDateDescIdDesc());
    }

    @GetMapping("/payments")
    public ResponseEntity<List<Payment>> getPayments() {
        return ResponseEntity.ok(paymentRepository.findAllByOrderByPaymentTimestampDesc());
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<Complaint>> getComplaints(@RequestParam(required = false) ComplaintStatus status) {
        return ResponseEntity.ok(complaintService.getAllComplaints(status));
    }

    @PutMapping("/complaints/{id}/resolve")
    public ResponseEntity<Complaint> resolveComplaint(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String note = body.getOrDefault("resolutionNote", "Resolved by Admin");
        return ResponseEntity.ok(complaintService.resolveComplaint(id, note));
    }
}
