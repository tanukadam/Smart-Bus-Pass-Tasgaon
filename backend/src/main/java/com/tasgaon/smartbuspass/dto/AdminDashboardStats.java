package com.tasgaon.smartbuspass.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardStats {
    private long totalPassesIssued;
    private long activePasses;
    private long pendingApplications;
    private long approvedApplications;
    private long rejectedApplications;
    private long totalPassengers;
    private long totalConductors;
    private long totalBuses;
    private long activeBusesOnRoute;
    private BigDecimal totalRevenue;
}
