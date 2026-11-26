package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.BusDTO;
import com.tasgaon.smartbuspass.dto.BusSaveRequest;
import com.tasgaon.smartbuspass.model.BusStatus;
import com.tasgaon.smartbuspass.service.BusService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/fleet/vehicles")
@RequiredArgsConstructor
public class BusController {

    private final BusService busService;

    @GetMapping
    public List<BusDTO> listAll() {
        return busService.getAllBuses();
    }

    @GetMapping("/{id}")
    public ResponseEntity<BusDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(busService.getBusById(id));
    }

    @PostMapping
    public ResponseEntity<BusDTO> create(@Valid @RequestBody BusSaveRequest request) {
        BusDTO created = busService.createBus(request);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BusDTO> update(@PathVariable Long id,
                                          @Valid @RequestBody BusSaveRequest request) {
        BusDTO updated = busService.updateBus(id, request);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/{id}/route")
    public ResponseEntity<BusDTO> assignRoute(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        Long routeId = null;
        if (body != null && body.containsKey("routeId") && body.get("routeId") != null && !body.get("routeId").toString().isBlank()) {
            routeId = Long.valueOf(body.get("routeId").toString());
        }
        return ResponseEntity.ok(busService.assignRoute(id, routeId));
    }

    @DeleteMapping("/{id}/route")
    public ResponseEntity<BusDTO> removeRoute(@PathVariable Long id) {
        return ResponseEntity.ok(busService.assignRoute(id, null));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<BusDTO> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String statusStr = body != null ? body.get("status") : null;
        if (statusStr == null || statusStr.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required");
        }
        try {
            BusStatus status = BusStatus.valueOf(statusStr.trim().toUpperCase());
            return ResponseEntity.ok(busService.updateStatus(id, status));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid vehicle status: " + statusStr);
        }
    }

    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<BusDTO> deactivate(@PathVariable Long id) {
        return ResponseEntity.ok(busService.updateStatus(id, BusStatus.INACTIVE));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        busService.deleteBus(id);
        return ResponseEntity.noContent().build();
    }
}
