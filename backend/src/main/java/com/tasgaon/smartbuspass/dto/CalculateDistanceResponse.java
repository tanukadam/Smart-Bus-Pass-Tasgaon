package com.tasgaon.smartbuspass.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class CalculateDistanceResponse {
    private BigDecimal totalDistanceKm;
    private Integer approxDurationMinutes;
    private List<StopDistanceDetail> segments;

    @Getter
    @Setter
    @AllArgsConstructor
    @NoArgsConstructor
    @Builder
    public static class StopDistanceDetail {
        private Long stopId;
        private String stopName;
        private int sequence;
        private BigDecimal cumulativeKm;
        private BigDecimal segmentKm;
        private BigDecimal standardFare;
    }
}
