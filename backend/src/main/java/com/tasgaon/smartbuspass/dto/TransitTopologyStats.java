package com.tasgaon.smartbuspass.dto;

import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class TransitTopologyStats {
    private long activeRoutesCount;
    private long totalStopsCount;
    private long verifiedStopsCount;
    private long pendingStopsCount;
    private long rejectedStopsCount;
    private long totalVillagesCount;
}
