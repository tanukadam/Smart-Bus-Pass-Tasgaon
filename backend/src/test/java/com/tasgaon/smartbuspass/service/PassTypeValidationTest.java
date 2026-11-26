package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.FareBreakdown;
import com.tasgaon.smartbuspass.dto.PassApplicationRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class PassTypeValidationTest {

    @Mock
    private PassApplicationRepository applicationRepository;

    @Mock
    private ApplicationDocumentRepository documentRepository;

    @Mock
    private PassTypeRepository passTypeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private BusStopRepository busStopRepository;

    @Mock
    private RouteRepository routeRepository;

    @Mock
    private FileStorageService fileStorageService;

    @Mock
    private PassIdGeneratorService passIdGeneratorService;

    @Mock
    private FareCalculationService fareCalculationService;

    @InjectMocks
    private PassApplicationService applicationService;

    private User samplePassenger;
    private BusStop sourceStop;
    private BusStop destStop;
    private Route sampleRoute;
    private MockMultipartFile validPhoto;

    @BeforeEach
    void setUp() throws Exception {
        samplePassenger = User.builder().id(1L).fullName("Test Commuter").build();
        sourceStop = BusStop.builder().id(1L).stopName("Tasgaon Depot").build();
        destStop = BusStop.builder().id(2L).stopName("Savlaj Stand").build();
        sampleRoute = Route.builder().id(1L).routeCode("TSG-SVL-01").build();

        validPhoto = new MockMultipartFile("photoFile", "photo.jpg", "image/jpeg", "dummy_photo_data".getBytes());

        lenient().when(userRepository.findById(1L)).thenReturn(Optional.of(samplePassenger));
        lenient().when(busStopRepository.findById(1L)).thenReturn(Optional.of(sourceStop));
        lenient().when(busStopRepository.findById(2L)).thenReturn(Optional.of(destStop));
        lenient().when(routeRepository.findById(1L)).thenReturn(Optional.of(sampleRoute));
        lenient().when(passIdGeneratorService.generateNextPassId()).thenReturn("PASS-TSG-2026-9001");
        lenient().when(fareCalculationService.calculateFare(any(), any(), any(), any()))
                .thenReturn(FareBreakdown.builder().calculatedFare(new BigDecimal("150.00")).build());
        lenient().when(fileStorageService.storeDocument(any(), any())).thenReturn("/uploads/documents/doc_test.jpg");
        lenient().when(applicationRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
    }

    // =========================================================================
    // 1. STUDENT PASS VALIDATION RULES
    // Requires: Student ID & Bonafide Certificate upload
    // =========================================================================

    @Test
    @DisplayName("Student Pass: Rejects when Student ID card is missing")
    void testStudentPass_MissingStudentId_ThrowsException() throws Exception {
        PassType studentPassType = PassType.builder().id(10L).category(PassCategory.STUDENT).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(10L)).thenReturn(Optional.of(studentPassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(10L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .institutionName("GPD College").studentIdNumber("PRN-2026-001")
                .build();

        MockMultipartFile bonafideFile = new MockMultipartFile("bonafideFile", "bonafide.pdf", "application/pdf", "data".getBytes());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, null, bonafideFile, null, null, null, null));

        assertTrue(ex.getMessage().contains("Student Pass requires a valid Student ID Card upload"));
    }

    @Test
    @DisplayName("Student Pass: Rejects when Bonafide Certificate is missing")
    void testStudentPass_MissingBonafide_ThrowsException() throws Exception {
        PassType studentPassType = PassType.builder().id(10L).category(PassCategory.STUDENT).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(10L)).thenReturn(Optional.of(studentPassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(10L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .institutionName("GPD College").studentIdNumber("PRN-2026-001")
                .build();

        MockMultipartFile studentIdFile = new MockMultipartFile("studentIdFile", "student_id.jpg", "image/jpeg", "data".getBytes());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, studentIdFile, null, null, null, null, null));

        assertTrue(ex.getMessage().contains("Student Pass requires a Bonafide Certificate upload"));
    }

    @Test
    @DisplayName("Student Pass: Valid submission succeeds and stores Student ID + Bonafide Certificate")
    void testStudentPass_ValidInputs_Success() throws IOException {
        PassType studentPassType = PassType.builder().id(10L).category(PassCategory.STUDENT).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(10L)).thenReturn(Optional.of(studentPassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(10L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .institutionName("Padmabhushan Vasantraodada Patil College").studentIdNumber("PRN-99881")
                .build();

        MockMultipartFile studentIdFile = new MockMultipartFile("studentIdFile", "student_id.jpg", "image/jpeg", "id_data".getBytes());
        MockMultipartFile bonafideFile = new MockMultipartFile("bonafideFile", "bonafide.pdf", "application/pdf", "bonafide_data".getBytes());

        PassApplication app = applicationService.submitApplication(1L, req, null, null, validPhoto,
                studentIdFile, bonafideFile, null, null, null, null);

        assertNotNull(app);
        assertEquals(ApplicationStatus.PENDING_PAYMENT, app.getStatus());
        verify(documentRepository, times(1)).save(argThat(d -> d.getDocumentType() == DocumentType.STUDENT_ID));
        verify(documentRepository, times(1)).save(argThat(d -> d.getDocumentType() == DocumentType.BONAFIDE_CERTIFICATE));
    }

    // =========================================================================
    // 2. SENIOR CITIZEN PASS VALIDATION RULES
    // Requires: Govt Photo ID with DOB verification (Age >= 60)
    // =========================================================================

    @Test
    @DisplayName("Senior Citizen Pass: Rejects when Govt Photo ID with DOB is missing")
    void testSeniorCitizenPass_MissingGovtId_ThrowsException() throws Exception {
        PassType seniorPassType = PassType.builder().id(20L).category(PassCategory.SENIOR_CITIZEN).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(20L)).thenReturn(Optional.of(seniorPassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(20L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .dateOfBirth(LocalDate.now().minusYears(65))
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, null, null, null, null, null, null));

        assertTrue(ex.getMessage().contains("Senior Citizen Pass requires a Govt Photo ID"));
    }

    @Test
    @DisplayName("Senior Citizen Pass: Rejects when Applicant Age is under 60")
    void testSeniorCitizenPass_UnderAge60_ThrowsException() throws Exception {
        PassType seniorPassType = PassType.builder().id(20L).category(PassCategory.SENIOR_CITIZEN).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(20L)).thenReturn(Optional.of(seniorPassType));

        // Applicant is 54 years old
        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(20L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .dateOfBirth(LocalDate.now().minusYears(54))
                .build();

        MockMultipartFile aadharFile = new MockMultipartFile("govtPhotoIdFile", "aadhar.pdf", "application/pdf", "aadhar_data".getBytes());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, null, null, aadharFile, null, null, null));

        assertTrue(ex.getMessage().contains("Applicant must be at least 60 years old"));
    }

    @Test
    @DisplayName("Senior Citizen Pass: Valid submission succeeds when age >= 60 with Govt Photo ID")
    void testSeniorCitizenPass_ValidAgeAndGovtId_Success() throws IOException {
        PassType seniorPassType = PassType.builder().id(20L).category(PassCategory.SENIOR_CITIZEN).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(20L)).thenReturn(Optional.of(seniorPassType));

        // Applicant is 63 years old
        LocalDate dob = LocalDate.now().minusYears(63);
        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(20L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .dateOfBirth(dob)
                .build();

        MockMultipartFile govtPhotoId = new MockMultipartFile("govtPhotoIdFile", "voter_id.jpg", "image/jpeg", "voter_id_data".getBytes());

        PassApplication app = applicationService.submitApplication(1L, req, null, null, validPhoto,
                null, null, govtPhotoId, null, null, null);

        assertNotNull(app);
        assertEquals(dob, app.getDateOfBirth());
        verify(documentRepository, times(1)).save(argThat(d -> d.getDocumentType() == DocumentType.GOVT_PHOTO_ID));
    }

    // =========================================================================
    // 3. PHYSICALLY CHALLENGED PASS VALIDATION RULES
    // Requires: Disability Certificate / UDID card
    // =========================================================================

    @Test
    @DisplayName("Physically Challenged Pass: Rejects when Disability Certificate / UDID is missing")
    void testPhysicallyChallengedPass_MissingCertificate_ThrowsException() throws Exception {
        PassType divyangPassType = PassType.builder().id(30L).category(PassCategory.PHYSICALLY_CHALLENGED).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(30L)).thenReturn(Optional.of(divyangPassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(30L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .disabilityIdNumber("UDID-MH-19-2024-8841")
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, null, null, null, null, null, null));

        assertTrue(ex.getMessage().contains("Disability Certificate or UDID card upload"));
    }

    @Test
    @DisplayName("Physically Challenged Pass: Rejects when UDID / Registration number is blank")
    void testPhysicallyChallengedPass_MissingUdidNumber_ThrowsException() throws Exception {
        PassType divyangPassType = PassType.builder().id(30L).category(PassCategory.PHYSICALLY_CHALLENGED).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(30L)).thenReturn(Optional.of(divyangPassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(30L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .disabilityIdNumber("") // Missing
                .build();

        MockMultipartFile udidCard = new MockMultipartFile("disabilityCertificateFile", "udid_card.pdf", "application/pdf", "udid_data".getBytes());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, null, null, null, udidCard, null, null));

        assertTrue(ex.getMessage().contains("UDID / Disability Certificate registration number is required"));
    }

    @Test
    @DisplayName("Physically Challenged Pass: Valid submission succeeds with UDID card & number")
    void testPhysicallyChallengedPass_ValidInputs_Success() throws IOException {
        PassType divyangPassType = PassType.builder().id(30L).category(PassCategory.PHYSICALLY_CHALLENGED).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(30L)).thenReturn(Optional.of(divyangPassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(30L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .disabilityIdNumber("UDID-MH-2026-90412")
                .build();

        MockMultipartFile udidCard = new MockMultipartFile("disabilityCertificateFile", "udid_card.pdf", "application/pdf", "udid_data".getBytes());

        PassApplication app = applicationService.submitApplication(1L, req, null, null, validPhoto,
                null, null, null, udidCard, null, null);

        assertNotNull(app);
        assertEquals("UDID-MH-2026-90412", app.getDisabilityIdNumber());
        verify(documentRepository, times(1)).save(argThat(d -> d.getDocumentType() == DocumentType.DISABILITY_CERTIFICATE));
    }

    // =========================================================================
    // 4. EMPLOYEE / CORPORATE SHUTTLE PASS VALIDATION RULES
    // Requires: Employee ID & HR Verification Letter
    // =========================================================================

    @Test
    @DisplayName("Employee Pass: Rejects when Employee ID Card upload is missing")
    void testEmployeePass_MissingEmployeeId_ThrowsException() throws Exception {
        PassType employeePassType = PassType.builder().id(40L).category(PassCategory.EMPLOYEE_CORPORATE).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(40L)).thenReturn(Optional.of(employeePassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(40L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .organizationName("MIDC Tasgaon Agro Processing Pvt Ltd")
                .employeeIdNumber("EMP-8802")
                .build();

        MockMultipartFile hrLetter = new MockMultipartFile("hrLetterFile", "hr_letter.pdf", "application/pdf", "hr_letter_data".getBytes());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, null, null, null, null, null, hrLetter));

        assertTrue(ex.getMessage().contains("Employee Pass requires an official Employee ID Card"));
    }

    @Test
    @DisplayName("Employee Pass: Rejects when HR Verification Letter upload is missing")
    void testEmployeePass_MissingHrLetter_ThrowsException() throws Exception {
        PassType employeePassType = PassType.builder().id(40L).category(PassCategory.EMPLOYEE_CORPORATE).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(40L)).thenReturn(Optional.of(employeePassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(40L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .organizationName("MIDC Tasgaon Agro Processing Pvt Ltd")
                .employeeIdNumber("EMP-8802")
                .build();

        MockMultipartFile employeeId = new MockMultipartFile("employeeIdFile", "emp_id.jpg", "image/jpeg", "emp_id_data".getBytes());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                applicationService.submitApplication(1L, req, null, null, validPhoto, null, null, null, null, employeeId, null));

        assertTrue(ex.getMessage().contains("HR Verification Letter"));
    }

    @Test
    @DisplayName("Employee Pass: Valid submission succeeds with Employee ID + HR Letter")
    void testEmployeePass_ValidInputs_Success() throws IOException {
        PassType employeePassType = PassType.builder().id(40L).category(PassCategory.EMPLOYEE_CORPORATE).duration(PassDuration.MONTHLY).build();
        when(passTypeRepository.findById(40L)).thenReturn(Optional.of(employeePassType));

        PassApplicationRequest req = PassApplicationRequest.builder()
                .passTypeId(40L).sourceStopId(1L).destinationStopId(2L).routeId(1L)
                .organizationName("Tasgaon Sugar Mills Ltd")
                .employeeIdNumber("TSG-EMP-401")
                .build();

        MockMultipartFile employeeId = new MockMultipartFile("employeeIdFile", "emp_id.jpg", "image/jpeg", "emp_id_data".getBytes());
        MockMultipartFile hrLetter = new MockMultipartFile("hrLetterFile", "hr_letter.pdf", "application/pdf", "hr_letter_data".getBytes());

        PassApplication app = applicationService.submitApplication(1L, req, null, null, validPhoto,
                null, null, null, null, employeeId, hrLetter);

        assertNotNull(app);
        assertEquals("Tasgaon Sugar Mills Ltd", app.getOrganizationName());
        assertEquals("TSG-EMP-401", app.getEmployeeIdNumber());
        verify(documentRepository, times(1)).save(argThat(d -> d.getDocumentType() == DocumentType.EMPLOYEE_ID));
        verify(documentRepository, times(1)).save(argThat(d -> d.getDocumentType() == DocumentType.HR_VERIFICATION_LETTER || d.getDocumentType() == DocumentType.EMPLOYER_CERTIFICATE));
    }
}
