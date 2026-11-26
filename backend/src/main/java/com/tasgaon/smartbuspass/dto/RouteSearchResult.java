package com.tasgaon.smartbuspass.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RouteSearchResult {
    private Long routeId;
    private String routeNumber; // routeCode (e.g. TSG-SVL-01)
    private String routeName;
    private BigDecimal totalDistanceKm;
    private Integer approxDurationMinutes;

    // Origin Halt Info
    private Long originStopId;
    private String originStopName;
    private Integer originStopSequence;

    // Destination Halt Info
    private Long destinationStopId;
    private String destinationStopName;
    private Integer destinationStopSequence;

    // Travel Segment Details
    private BigDecimal segmentDistanceKm;
    private Integer estimatedDurationMinutes;
    private BigDecimal estimatedFare;

    // All stops along the route with sequence and distance
    private List<RouteStopDetail> intermediateStops;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RouteStopDetail {
        private Long stopId;
        private String stopName;
        private String villageName;
        private Integer stopSequence;
        private BigDecimal distanceFromSourceKm;
        private BigDecimal standardFare;
        private Boolean isOrigin;
        private Boolean isDestination;
        private Boolean isInSegment;
    }
}
