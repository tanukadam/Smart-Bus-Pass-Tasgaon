package com.tasgaon.smartbuspass.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "pass_verifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PassVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "pass_id", nullable = false)
    private DigitalPass pass;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "conductor_id", nullable = false)
    private User conductor;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "bus_id", nullable = false)
    private Bus bus;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_result", nullable = false, length = 30)
    private VerificationResult verificationResult;

    @Column(name = "scan_latitude", precision = 10, scale = 7)
    private BigDecimal scanLatitude;

    @Column(name = "scan_longitude", precision = 10, scale = 7)
    private BigDecimal scanLongitude;

    @Column(name = "scanned_at", updatable = false)
    private LocalDateTime scannedAt;

    @Column(length = 255)
    private String remarks;

    @PrePersist
    protected void onCreate() {
        this.scannedAt = LocalDateTime.now();
    }
}
