package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.model.DigitalPass;
import com.tasgaon.smartbuspass.model.PassStatus;
import com.tasgaon.smartbuspass.repository.DigitalPassRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Service handling DigitalPass lookup and QR payload validation.
 */
@Service
@RequiredArgsConstructor
public class DigitalPassService {

    private final DigitalPassRepository digitalPassRepository;

    /**
     * Find a DigitalPass by its pass number (the value generated during issuance).
     */
    public Optional<DigitalPass> findByPassId(String passId) {
        return digitalPassRepository.findByPassNumber(passId);
    }

    /**
     * Validate a raw QR payload string coming from the conductor scanner.
     * The payload format (generated in PassApplicationService) is:
     *   TSG#<passNumber>#UID<passengerId>#RT<routeId>#SRC<sourceId>#DST<destId>#EXP<expiryDate>#SIG<hash>
     * Validation currently checks that the passNumber exists and is ACTIVE.
     */
    public boolean validateQrPayload(String payload) {
        if (payload == null || payload.isBlank()) {
            return false;
        }
        String[] parts = payload.split("#");
        if (parts.length < 2) {
            return false;
        }
        String passNumber = parts[1];
        Optional<DigitalPass> opt = digitalPassRepository.findByPassNumber(passNumber);
        return opt.filter(p -> p.getStatus() == PassStatus.ACTIVE).isPresent();
    }
}
