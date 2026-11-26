package com.tasgaon.smartbuspass.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentConfigResponse {
    private boolean demoEnabled;
    private boolean razorpayEnabled;
    private String razorpayKeyId;
    private String currency;
    private String message;
}

