package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.model.PassIdSequence;
import com.tasgaon.smartbuspass.repository.PassIdSequenceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PassIdGeneratorServiceTest {

    @Mock
    private PassIdSequenceRepository sequenceRepository;

    @Mock
    private com.tasgaon.smartbuspass.repository.PassApplicationRepository applicationRepository;

    @InjectMocks
    private PassIdGeneratorService generatorService;

    @BeforeEach
    void setUp() {
        lenient().when(applicationRepository.existsByPassId(anyString())).thenReturn(false);
    }

    @Test
    @DisplayName("Should generate first Pass ID in TBP-YYYY-000001 format when sequence is empty")
    void testGenerateNextPassId_FirstSequence() {
        when(sequenceRepository.findBySequenceYearForUpdate(2026)).thenReturn(Optional.empty());
        when(sequenceRepository.saveAndFlush(any(PassIdSequence.class))).thenAnswer(inv -> inv.getArgument(0));

        String passId = generatorService.generateNextPassIdForYear(2026);

        assertNotNull(passId);
        assertEquals("TBP-2026-000001", passId);
        assertTrue(passId.matches("^TBP-\\d{4}-\\d{6}$"));
    }

    @Test
    @DisplayName("Should increment sequence monotonically and format with 6 zero-padded digits")
    void testGenerateNextPassId_IncrementSequence() {
        PassIdSequence existing = PassIdSequence.builder()
                .sequenceYear(2026)
                .lastSequence(42L)
                .build();

        when(sequenceRepository.findBySequenceYearForUpdate(2026)).thenReturn(Optional.of(existing));
        when(sequenceRepository.saveAndFlush(any(PassIdSequence.class))).thenAnswer(inv -> inv.getArgument(0));

        String passId = generatorService.generateNextPassIdForYear(2026);

        assertEquals("TBP-2026-000043", passId);
        assertEquals(43L, existing.getLastSequence());
    }

    @Test
    @DisplayName("Should guarantee uniqueness across concurrent requests without producing duplicates")
    void testConcurrentPassIdGeneration() throws InterruptedException, ExecutionException {
        final PassIdSequence state = PassIdSequence.builder()
                .sequenceYear(2026)
                .lastSequence(0L)
                .build();

        // Simulate synchronized DB atomic updates
        when(sequenceRepository.findBySequenceYearForUpdate(eq(2026))).thenAnswer(inv -> Optional.of(state));
        when(sequenceRepository.saveAndFlush(any(PassIdSequence.class))).thenAnswer(inv -> inv.getArgument(0));

        int threadCount = 20;
        ExecutorService executor = Executors.newFixedThreadPool(10);
        List<Callable<String>> tasks = new ArrayList<>();

        for (int i = 0; i < threadCount; i++) {
            tasks.add(() -> generatorService.generateNextPassIdForYear(2026));
        }

        List<Future<String>> futures = executor.invokeAll(tasks);
        Set<String> generatedIds = new HashSet<>();

        for (Future<String> future : futures) {
            String id = future.get();
            assertNotNull(id);
            assertTrue(id.startsWith("TBP-2026-"));
            generatedIds.add(id);
        }

        executor.shutdown();
        assertEquals(threadCount, generatedIds.size(), "Every concurrently generated Pass ID must be unique");
    }
}
