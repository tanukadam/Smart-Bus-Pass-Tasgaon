package com.tasgaon.smartbuspass.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "villages", uniqueConstraints = {
    @UniqueConstraint(name = "uk_village_name_taluka", columnNames = {"village_name", "taluka"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Village {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "village_name", nullable = false, length = 100)
    private String villageName;

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String taluka = "Tasgaon";

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String district = "Sangli";

    @Column(nullable = false, length = 10)
    private String pincode;

    @Column(nullable = false, precision = 10, scale = 7)
    private BigDecimal latitude;

    @Column(nullable = false, precision = 10, scale = 7)
    private BigDecimal longitude;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    /**
     * True if latitude and longitude represent a verified GPS coordinate rather than
     * 0,0 or generic Taluka centroid placeholder (17.0, 74.6).
     */
    @JsonProperty("gpsVerified")
    public boolean isGpsVerified() {
        if (latitude == null || longitude == null) {
            return false;
        }
        boolean isZero = latitude.compareTo(BigDecimal.ZERO) == 0 && longitude.compareTo(BigDecimal.ZERO) == 0;
        boolean isCentroid = Math.abs(latitude.doubleValue() - 17.0) < 0.0001
                && Math.abs(longitude.doubleValue() - 74.6) < 0.0001;
        return !isZero && !isCentroid;
    }
}
