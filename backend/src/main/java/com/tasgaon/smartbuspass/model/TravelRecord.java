package com.tasgaon.smartbuspass.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Travel Record representing a recorded bus trip for a digital pass.
 * Enforces authentic transit operations: TWO TRIPS PER CALENDAR DAY (IST)
 * - Trip 1: OUTWARD (Outward Commute)
 * - Trip 2: RETURN (Return Commute)
 */
@Entity
@Table(name = "travel_records", uniqueConstraints = {
        @UniqueConstraint(name = "uk_travel_pass_date_trip_type", columnNames = {"pass_id", "travel_date", "trip_type"})
})
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TravelRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "pass_id", nullable = false)
    private DigitalPass pass;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "conductor_id")
    private User conductor;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "bus_id")
    private Bus bus;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "route_id")
    private Route route;

    @Column(name = "travel_date", nullable = false)
    private LocalDate travelDate; // Indian Standard Time (Asia/Kolkata) calendar date

    @Column(name = "trip_time", nullable = false)
    private LocalDateTime tripTime; // Exact IST timestamp of recorded trip

    @Enumerated(EnumType.STRING)
    @Column(name = "trip_type", length = 20)
    private TripType tripType; // OUTWARD or RETURN

    @Column(name = "trip_number")
    private Integer tripNumber; // 1 (Outward Commute) or 2 (Return Commute)

    @Enumerated(EnumType.STRING)
    @Column(name = "scan_status", nullable = false, length = 30)
    private VerificationResult scanStatus;

    @Column(name = "remarks", length = 255)
    private String remarks;

    @PrePersist
    protected void onCreate() {
        if (this.tripTime == null) {
            this.tripTime = LocalDateTime.now();
        }
        if (this.travelDate == null) {
            this.travelDate = this.tripTime.toLocalDate();
        }
        if (this.tripType == null) {
            this.tripType = (this.tripNumber != null && this.tripNumber == 2) ? TripType.RETURN : TripType.OUTWARD;
        }
    }
}
