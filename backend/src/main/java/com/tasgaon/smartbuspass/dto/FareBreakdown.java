package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.PassCategory;
import com.tasgaon.smartbuspass.model.PassDuration;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FareBreakdown {
    private Long routeId;
    private String routeCode;
    private String routeName;

    private Long sourceStopId;
    private String sourceStopName;
    private Integer sourceSequence;

    private Long destinationStopId;
    private String destinationStopName;
    private Integer destinationSequence;

    private BigDecimal distanceKm;
    private BigDecimal ratePerKm;
    private BigDecimal minimumFare;
    private BigDecimal singleJourneyFare;

    private Integer workingDays;
    private Integer totalTrips;
    private BigDecimal grossFare;
    private BigDecimal discountPercentage;
    private BigDecimal discountAmount;
    private BigDecimal calculatedFare;

    private Long passTypeId;
    private PassCategory passCategory;
    private PassDuration passDuration;
}

