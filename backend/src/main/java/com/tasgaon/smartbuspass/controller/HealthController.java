package com.tasgaon.smartbuspass.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    @GetMapping
    public ResponseEntity<?> checkHealth() {
        return ResponseEntity.ok(Map.of(
            "status", "UP",
            "message", "Smart Bus Pass & Real-Time Bus Tracking API (Tasgaon Taluka) is running",
            "service", "backend-spring-boot",
            "timestamp", System.currentTimeMillis()
        ));
    }
}
