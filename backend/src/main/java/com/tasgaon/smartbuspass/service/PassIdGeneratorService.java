package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.model.PassIdSequence;
import com.tasgaon.smartbuspass.repository.PassApplicationRepository;
import com.tasgaon.smartbuspass.repository.PassIdSequenceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;

@Slf4j
@Service
@RequiredArgsConstructor
public class PassIdGeneratorService {

    private final PassIdSequenceRepository sequenceRepository;
    private final PassApplicationRepository applicationRepository;

    /**
     * Atomically generates the next unique Pass ID in the format TBP-YYYY-000001.
     * Uses row-level pessimistic locking in a dedicated transaction to ensure concurrency safety.
     *
     * @return Formatted unique Bus Pass ID (e.g. TBP-2026-000001)
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public synchronized String generateNextPassId() {
        int currentYear = Year.now().getValue();
        return generateNextPassIdForYear(currentYear);
    }

    /**
     * Package-private helper allowing year-specific generation for unit testing.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public synchronized String generateNextPassIdForYear(int year) {
        PassIdSequence sequence = sequenceRepository.findBySequenceYearForUpdate(year)
                .orElseGet(() -> {
                    // Initialize sequence for the year if not already present
                    PassIdSequence newSeq = PassIdSequence.builder()
                            .sequenceYear(year)
                            .lastSequence(0L)
                            .build();
                    return sequenceRepository.saveAndFlush(newSeq);
                });

        long nextSequence = sequence.getLastSequence();
        String passId;
        do {
            nextSequence++;
            passId = String.format("TBP-%d-%06d", year, nextSequence);
        } while (applicationRepository.existsByPassId(passId));

        sequence.setLastSequence(nextSequence);
        sequenceRepository.saveAndFlush(sequence);

        log.info("Generated new unique Pass ID: {}", passId);
        return passId;
    }
}
