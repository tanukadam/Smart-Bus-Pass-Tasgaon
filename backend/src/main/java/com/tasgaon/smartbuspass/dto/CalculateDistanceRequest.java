package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class CalculateDistanceRequest {

    @NotEmpty(message = "At least two bus stop IDs are required to calculate distance")
    private List<Long> stopIds;
}
