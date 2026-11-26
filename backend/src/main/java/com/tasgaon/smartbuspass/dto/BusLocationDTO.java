package com.tasgaon.smartbuspass.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BusLocationDTO {
    private Long busId;
    private String busNumber;
    private String busType;
    private String status;
    private Long routeId;
    private String routeCode;
    private String routeName;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal speedKmph;
    private BigDecimal heading;
    private BigDecimal accuracy;
    private Long conductorId;
    private String conductorName;
    private String conductorPhone;
    private String trackingStatus;
    private Boolean isLive;
    private String dutyStatus;
    private Long lastUpdatedSeconds;
    private LocalDateTime updatedAt;
}
