package com.tasgaon.smartbuspass.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Table(name = "pass_applications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PassApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "application_number", nullable = false, unique = true, length = 30)
    private String applicationNumber;

    @Column(name = "pass_id", unique = true, length = 30)
    private String passId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "passenger_id", nullable = false)
    private User passenger;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "pass_type_id", nullable = false)
    private PassType passType;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "source_stop_id", nullable = false)
    private BusStop sourceStop;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "destination_stop_id", nullable = false)
    private BusStop destinationStop;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "route_id", nullable = false)
    private Route route;

    @Column(name = "institution_name", length = 150)
    private String institutionName;

    @Column(name = "student_id_number", length = 50)
    private String studentIdNumber;

    @Column(name = "organization_name", length = 150)
    private String organizationName;

    @Column(name = "employee_id_number", length = 50)
    private String employeeIdNumber;

    @Column(name = "disability_id_number", length = 50)
    private String disabilityIdNumber;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private ApplicationStatus status = ApplicationStatus.PENDING_PAYMENT;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", length = 20)
    @Builder.Default
    private PaymentStatus paymentStatus = PaymentStatus.PENDING;

    @Column(name = "calculated_fare", nullable = false, precision = 8, scale = 2)
    private BigDecimal calculatedFare;

    @Column(name = "admin_remarks", columnDefinition = "TEXT")
    private String adminRemarks;

    @OneToMany(mappedBy = "application", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ApplicationDocument> documents = new ArrayList<>();

    @Column(name = "applied_at", updatable = false)
    private LocalDateTime appliedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @PrePersist
    protected void onCreate() {
        this.appliedAt = LocalDateTime.now();
    }
}
