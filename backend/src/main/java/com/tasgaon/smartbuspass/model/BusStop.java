package com.tasgaon.smartbuspass.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bus_stops")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusStop {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "stop_name", nullable = false, length = 100)
    private String stopName;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "village_id", nullable = true)
    private Village village;

    @Column(nullable = false, precision = 10, scale = 7)
    private BigDecimal latitude;

    @Column(nullable = false, precision = 10, scale = 7)
    private BigDecimal longitude;

    @Column(length = 150)
    private String landmark;

    @Column(name = "is_major_hub")
    @Builder.Default
    private Boolean isMajorHub = false;

    /**
     * Legacy boolean field – kept for backward compatibility with existing
     * DataInitializer seeds. New stops use verificationStatus instead.
     */
    @Column(name = "verified", nullable = false)
    @Builder.Default
    private boolean verified = false;

    /**
     * Fine-grained lifecycle status for the bus stop location.
     * New stops from the admin UI start as PENDING_VERIFICATION.
     * Pre-seeded stops are set to VERIFIED by DataInitializer.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 30)
    @Builder.Default
    private StopVerificationStatus verificationStatus = StopVerificationStatus.PENDING_VERIFICATION;

    /** Optional note written by the admin when verifying or rejecting. */
    @Column(name = "verification_note", length = 255)
    private String verificationNote;

    /** Admin username / email who verified or rejected the halt. */
    @Column(name = "verified_by", length = 100)
    private String verifiedBy;

    /** Timestamp when the stop was verified or rejected. */
    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    /** Specific rejection reason if rejected. */
    @Column(name = "rejection_reason", length = 255)
    private String rejectionReason;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        // Sync legacy boolean with the enum on first persist
        if (this.verificationStatus == StopVerificationStatus.VERIFIED) {
            this.verified = true;
        }
    }
}
