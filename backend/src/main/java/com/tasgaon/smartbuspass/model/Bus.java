package com.tasgaon.smartbuspass.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "buses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Bus {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "bus_number", nullable = false, unique = true, length = 30)
    private String busNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "bus_type", nullable = false, length = 30)
    @Builder.Default
    private BusType busType = BusType.ORDINARY;

    @Column(name = "total_seats")
    @Builder.Default
    private Integer totalSeats = 50;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "current_route_id")
    private Route currentRoute;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private BusStatus status = BusStatus.AT_DEPOT;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}
