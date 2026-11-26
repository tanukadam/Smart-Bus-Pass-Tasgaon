package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.AdminDashboardStats;
import com.tasgaon.smartbuspass.model.ApplicationStatus;
import com.tasgaon.smartbuspass.model.BusStatus;
import com.tasgaon.smartbuspass.model.PassStatus;
import com.tasgaon.smartbuspass.model.Role;
import com.tasgaon.smartbuspass.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class AdminDashboardService {

    private final DigitalPassRepository digitalPassRepository;
    private final PassApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final BusRepository busRepository;
    private final PaymentRepository paymentRepository;

    public AdminDashboardStats getDashboardStats() {
        long totalPasses = digitalPassRepository.count();
        long activePasses = digitalPassRepository.countByStatus(PassStatus.ACTIVE);
        long pendingApps = applicationRepository.countByStatus(ApplicationStatus.PENDING_APPROVAL)
                + applicationRepository.countByStatus(ApplicationStatus.PAID_PENDING_APPROVAL)
                + applicationRepository.countByStatus(ApplicationStatus.PENDING_REVIEW)
                + applicationRepository.countByStatus(ApplicationStatus.PENDING_PAYMENT);
        long approvedApps = applicationRepository.countByStatus(ApplicationStatus.APPROVED)
                + applicationRepository.countByStatus(ApplicationStatus.ISSUED);
        long rejectedApps = applicationRepository.countByStatus(ApplicationStatus.REJECTED)
                + applicationRepository.countByStatus(ApplicationStatus.DOCS_REJECTED);
        long totalPassengers = userRepository.findByRole(Role.ROLE_PASSENGER).size();
        long totalConductors = userRepository.findByRole(Role.ROLE_CONDUCTOR).size();
        long totalBuses = busRepository.count();
        long activeBuses = busRepository.findByStatus(BusStatus.IN_TRANSIT).size();
        BigDecimal revenue = paymentRepository.calculateTotalRevenue();

        return AdminDashboardStats.builder()
                .totalPassesIssued(totalPasses)
                .activePasses(activePasses)
                .pendingApplications(pendingApps)
                .approvedApplications(approvedApps)
                .rejectedApplications(rejectedApps)
                .totalPassengers(totalPassengers)
                .totalConductors(totalConductors)
                .totalBuses(totalBuses)
                .activeBusesOnRoute(activeBuses)
                .totalRevenue(revenue != null ? revenue : BigDecimal.ZERO)
                .build();
    }
}
