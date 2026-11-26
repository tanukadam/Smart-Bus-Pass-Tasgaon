package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.BusStatus;
import com.tasgaon.smartbuspass.model.BusType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusDTO {
    private Long id;
    private String busNumber;
    private BusType busType;
    private Integer totalSeats;
    private String routeName;
    private Long routeId;
    private BusStatus status;
    private SimpleRouteDTO currentRoute;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SimpleRouteDTO {
        private Long id;
        private String routeCode;
        private String routeName;
    }
}
