package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.PassApplicationRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.Year;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PassApplicationService {

    private final PassApplicationRepository applicationRepository;
    private final ApplicationDocumentRepository documentRepository;
    private final PassTypeRepository passTypeRepository;
    private final BusStopRepository busStopRepository;
    private final RouteRepository routeRepository;
    private final RouteStopRepository routeStopRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final FareCalculationService fareCalculationService;
    private final PassIdGeneratorService passIdGeneratorService;
    private final DigitalPassRepository digitalPassRepository;
    private final QrCodeGeneratorService qrCodeGeneratorService;

    public List<PassApplication> getApplicationsForPassenger(Long passengerId) {
        return applicationRepository.findByPassengerIdOrderByAppliedAtDesc(passengerId);
    }

    public List<PassApplication> getAllApplications(ApplicationStatus status) {
        if (status != null) {
            return applicationRepository.findByStatusOrderByAppliedAtAsc(status);
        }
        return applicationRepository.findAll();
    }

    public PassApplication getApplicationById(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with id: " + id));
    }

    public PassApplication findApplicationByIdOrPassId(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            throw new IllegalArgumentException("Application identifier cannot be empty");
        }
        try {
            Long numericId = Long.parseLong(identifier.trim());
            Optional<PassApplication> byId = applicationRepository.findById(numericId);
            if (byId.isPresent()) {
                return byId.get();
            }
        } catch (NumberFormatException ignored) {}

        return applicationRepository.findByPassId(identifier.trim())
                .or(() -> applicationRepository.findByApplicationNumber(identifier.trim()))
                .orElseThrow(() -> new IllegalArgumentException("Application not found with identifier: " + identifier));
    }

    public com.tasgaon.smartbuspass.dto.FareBreakdown getFareEstimate(Long passTypeId, Long routeId, Long sourceStopId, Long destStopId) {
        return fareCalculationService.calculateFare(passTypeId, routeId, sourceStopId, destStopId);
    }

    public BigDecimal calculateFare(Long passTypeId, Long routeId, Long sourceStopId, Long destStopId) {
        return fareCalculationService.calculateFare(passTypeId, routeId, sourceStopId, destStopId).getCalculatedFare();
    }

    @Transactional
    public PassApplication submitApplication(Long passengerId, PassApplicationRequest request,
                                            MultipartFile aadharFile,
                                            MultipartFile idFile,
                                            MultipartFile photoFile) throws IOException {
        return submitApplication(passengerId, request, aadharFile, idFile, photoFile, null, null, null, null, null, null);
    }

    @Transactional
    public PassApplication submitApplication(Long passengerId, PassApplicationRequest request,
                                            MultipartFile aadharFile,
                                            MultipartFile idFile,
                                            MultipartFile photoFile,
                                            MultipartFile studentIdFile,
                                            MultipartFile bonafideFile,
                                            MultipartFile govtPhotoIdFile,
                                            MultipartFile disabilityCertificateFile,
                                            MultipartFile employeeIdFile,
                                            MultipartFile hrLetterFile) throws IOException {

        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new IllegalArgumentException("Passenger not found"));

        PassType passType = passTypeRepository.findById(request.getPassTypeId())
                .orElseThrow(() -> new IllegalArgumentException("Pass type not found"));

        BusStop sourceStop = busStopRepository.findById(request.getSourceStopId())
                .orElseThrow(() -> new IllegalArgumentException("Source stop not found"));

        BusStop destStop = busStopRepository.findById(request.getDestinationStopId())
                .orElseThrow(() -> new IllegalArgumentException("Destination stop not found"));

        Route route = routeRepository.findById(request.getRouteId())
                .orElseThrow(() -> new IllegalArgumentException("Route not found"));

        // Resolve files with backward compatibility fallbacks
        MultipartFile resolvedStudentId = (studentIdFile != null && !studentIdFile.isEmpty()) ? studentIdFile : idFile;
        MultipartFile resolvedBonafide = (bonafideFile != null && !bonafideFile.isEmpty()) ? bonafideFile : aadharFile;
        MultipartFile resolvedGovtId = (govtPhotoIdFile != null && !govtPhotoIdFile.isEmpty()) ? govtPhotoIdFile
                : ((aadharFile != null && !aadharFile.isEmpty()) ? aadharFile : idFile);
        MultipartFile resolvedDisability = (disabilityCertificateFile != null && !disabilityCertificateFile.isEmpty())
                ? disabilityCertificateFile : idFile;
        MultipartFile resolvedEmployeeId = (employeeIdFile != null && !employeeIdFile.isEmpty()) ? employeeIdFile : idFile;
        MultipartFile resolvedHrLetter = (hrLetterFile != null && !hrLetterFile.isEmpty()) ? hrLetterFile : aadharFile;

        // 1. Strict Backend Validation Rules for the 4 supported pass types
        validatePassTypeRequirements(passType.getCategory(), request,
                resolvedStudentId, resolvedBonafide,
                resolvedGovtId, resolvedDisability,
                resolvedEmployeeId, resolvedHrLetter,
                photoFile);

        BigDecimal fare = calculateFare(passType.getId(), route.getId(), sourceStop.getId(), destStop.getId());

        String passId = passIdGeneratorService.generateNextPassId();
        String appNumber = "APP-TSG-" + Year.now().getValue() + "-" + String.format("%04d", new Random().nextInt(10000));

        PassApplication application = PassApplication.builder()
                .applicationNumber(appNumber)
                .passId(passId)
                .passenger(passenger)
                .passType(passType)
                .sourceStop(sourceStop)
                .destinationStop(destStop)
                .route(route)
                .institutionName(request.getInstitutionName())
                .studentIdNumber(request.getStudentIdNumber())
                .organizationName(request.getOrganizationName())
                .employeeIdNumber(request.getEmployeeIdNumber())
                .disabilityIdNumber(request.getDisabilityIdNumber())
                .dateOfBirth(request.getDateOfBirth())
                .calculatedFare(fare)
                .status(ApplicationStatus.PENDING_PAYMENT)
                .paymentStatus(PaymentStatus.PENDING)
                .build();

        PassApplication savedApp = applicationRepository.save(application);

        // 2. Upload and store verification documents based on pass category
        switch (passType.getCategory()) {
            case STUDENT -> {
                if (resolvedStudentId != null && !resolvedStudentId.isEmpty()) {
                    saveDocument(savedApp, resolvedStudentId, DocumentType.STUDENT_ID);
                }
                if (resolvedBonafide != null && !resolvedBonafide.isEmpty()) {
                    saveDocument(savedApp, resolvedBonafide, DocumentType.BONAFIDE_CERTIFICATE);
                }
            }
            case SERVICE_PASS, EMPLOYEE_CORPORATE, EMPLOYEE, CORPORATE -> {
                if (resolvedEmployeeId != null && !resolvedEmployeeId.isEmpty()) {
                    saveDocument(savedApp, resolvedEmployeeId, DocumentType.EMPLOYEE_ID);
                }
                if (resolvedHrLetter != null && !resolvedHrLetter.isEmpty()) {
                    saveDocument(savedApp, resolvedHrLetter, DocumentType.EMPLOYER_CERTIFICATE);
                }
            }
            case PHYSICALLY_DISABLED, PHYSICALLY_CHALLENGED -> {
                if (resolvedDisability != null && !resolvedDisability.isEmpty()) {
                    saveDocument(savedApp, resolvedDisability, DocumentType.DISABILITY_CERTIFICATE);
                }
                if (resolvedGovtId != null && !resolvedGovtId.isEmpty()) {
                    saveDocument(savedApp, resolvedGovtId, DocumentType.UDID_CARD);
                }
            }
            case SENIOR_CITIZEN -> {
                if (resolvedGovtId != null && !resolvedGovtId.isEmpty()) {
                    saveDocument(savedApp, resolvedGovtId, DocumentType.GOVT_PHOTO_ID);
                }
            }
            case GENERAL -> {
                if (resolvedGovtId != null && !resolvedGovtId.isEmpty()) {
                    saveDocument(savedApp, resolvedGovtId, DocumentType.ADDRESS_PROOF);
                }
            }
        }

        // Passport photograph (mandatory across all issued passes)
        if (photoFile != null && !photoFile.isEmpty()) {
            saveDocument(savedApp, photoFile, DocumentType.PASSPORT_PHOTO);
        }

        log.info("Application #{} created for category {} with Pass ID: {}",
                savedApp.getApplicationNumber(), passType.getCategory(), savedApp.getPassId());
        return savedApp;
    }

    private void saveDocument(PassApplication application, MultipartFile file, DocumentType docType) throws IOException {
        String path = fileStorageService.storeDocument(file, "documents");
        documentRepository.save(ApplicationDocument.builder()
                .application(application)
                .documentType(docType)
                .filePath(path)
                .originalFileName(file.getOriginalFilename())
                .status(DocumentVerificationStatus.PENDING)
                .build());
    }

    /**
     * Exact Backend Validation Rules for the 4 supported pass types:
     * - Student Pass -> Requires: Student ID & Bonafide Certificate upload.
     * - Senior Citizen Pass -> Requires: Govt Photo ID with DOB verification (age >= 60).
     * - Physically Challenged Pass -> Requires: Disability Certificate / UDID card.
     * - Employee / Corporate Shuttle Pass -> Requires: Employee ID & HR Verification Letter.
     */
    private void validateFile(MultipartFile file, String fieldName) {
        if (file == null || file.isEmpty()) return;
        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException(fieldName + " exceeds the maximum allowed file size of 10MB.");
        }
        String filename = file.getOriginalFilename();
        if (filename != null && !filename.isBlank()) {
            String lower = filename.toLowerCase();
            if (!lower.endsWith(".jpg") && !lower.endsWith(".jpeg") && !lower.endsWith(".png") && !lower.endsWith(".pdf")) {
                throw new IllegalArgumentException(fieldName + " must be a valid file format (PDF, JPG, JPEG, or PNG).");
            }
        }
    }

    private void validatePassTypeRequirements(PassCategory category, PassApplicationRequest request,
                                             MultipartFile studentIdFile,
                                             MultipartFile bonafideFile,
                                             MultipartFile govtPhotoIdFile,
                                             MultipartFile disabilityCertificateFile,
                                             MultipartFile employeeIdFile,
                                             MultipartFile hrLetterFile,
                                             MultipartFile photoFile) {

        if (photoFile == null || photoFile.isEmpty()) {
            throw new IllegalArgumentException("A recent passport-size photograph is required for bus pass issuance.");
        }

        validateFile(photoFile, "Passport Photograph");
        validateFile(studentIdFile, "Student ID Card");
        validateFile(bonafideFile, "Bonafide Certificate");
        validateFile(govtPhotoIdFile, "Govt Photo ID");
        validateFile(disabilityCertificateFile, "Disability Certificate");
        validateFile(employeeIdFile, "Employee ID Card");
        validateFile(hrLetterFile, "Employer Certificate");

        switch (category) {
            case STUDENT -> {
                if (studentIdFile == null || studentIdFile.isEmpty()) {
                    throw new IllegalArgumentException("Student Pass requires a valid Student ID Card upload.");
                }
                if (bonafideFile == null || bonafideFile.isEmpty()) {
                    throw new IllegalArgumentException("Student Pass requires a Bonafide Certificate upload from your school/college.");
                }
                if (request.getInstitutionName() == null || request.getInstitutionName().trim().isEmpty()) {
                    throw new IllegalArgumentException("Educational Institution / College Name is required for Student Pass.");
                }
                if (request.getStudentIdNumber() == null || request.getStudentIdNumber().trim().isEmpty()) {
                    throw new IllegalArgumentException("Student Roll / PRN Number is required for Student Pass.");
                }
            }
            case SERVICE_PASS, EMPLOYEE_CORPORATE, EMPLOYEE, CORPORATE -> {
                if (employeeIdFile == null || employeeIdFile.isEmpty()) {
                    throw new IllegalArgumentException("Employee Pass requires an official Employee ID Card");
                }
                if (hrLetterFile == null || hrLetterFile.isEmpty()) {
                    throw new IllegalArgumentException("Employee Pass requires an HR Verification Letter");
                }
                String orgName = request.getOrganizationName() != null && !request.getOrganizationName().trim().isEmpty()
                        ? request.getOrganizationName() : request.getInstitutionName();
                if (orgName == null || orgName.trim().isEmpty()) {
                    throw new IllegalArgumentException("Employer / Company Name is required for Corporate Shuttle Pass.");
                }
                String empId = request.getEmployeeIdNumber() != null && !request.getEmployeeIdNumber().trim().isEmpty()
                        ? request.getEmployeeIdNumber() : request.getStudentIdNumber();
                if (empId == null || empId.trim().isEmpty()) {
                    throw new IllegalArgumentException("Employee ID Number is required for Corporate Shuttle Pass.");
                }
            }
            case PHYSICALLY_DISABLED, PHYSICALLY_CHALLENGED -> {
                if (disabilityCertificateFile == null || disabilityCertificateFile.isEmpty()) {
                    throw new IllegalArgumentException("Physically Challenged Pass requires a valid Disability Certificate or UDID card upload.");
                }
                if (request.getDisabilityIdNumber() == null || request.getDisabilityIdNumber().trim().isEmpty()) {
                    throw new IllegalArgumentException("UDID / Disability Certificate registration number is required.");
                }
            }
            case SENIOR_CITIZEN -> {
                if (govtPhotoIdFile == null || govtPhotoIdFile.isEmpty()) {
                    throw new IllegalArgumentException("Senior Citizen Pass requires a Govt Photo ID with Date of Birth upload (e.g., Aadhar Card, Voter ID, PAN).");
                }
                if (request.getDateOfBirth() == null) {
                    throw new IllegalArgumentException("Date of Birth is required for Senior Citizen verification.");
                }
                int age = Period.between(request.getDateOfBirth(), LocalDate.now()).getYears();
                if (age < 60) {
                    throw new IllegalArgumentException(String.format("Senior Citizen Pass requires DOB verification: Applicant must be at least 60 years old (calculated age: %d years based on DOB %s).", age, request.getDateOfBirth()));
                }
            }
            case GENERAL -> {
                // General pass has no special restriction
            }
        }
    }

    @Transactional
    public PassApplication reviewApplication(Long applicationId, Long adminId, ApplicationStatus newStatus, String remarks) {
        PassApplication app = getApplicationById(applicationId);
        User admin = userRepository.findById(adminId).orElse(null);

        app.setStatus(newStatus);
        app.setAdminRemarks(remarks);
        app.setReviewedBy(admin);
        app.setReviewedAt(LocalDateTime.now());

        PassApplication savedApp = applicationRepository.save(app);

        // If approved or issued and fee is already paid, generate and activate the DigitalPass!
        if ((newStatus == ApplicationStatus.APPROVED || newStatus == ApplicationStatus.ISSUED)
                && savedApp.getPaymentStatus() == PaymentStatus.SUCCESS) {
            try {
                issueDigitalPassForApplication(savedApp);
            } catch (IOException e) {
                log.error("Failed to generate digital pass for approved application {}: {}", savedApp.getApplicationNumber(), e.getMessage());
            }
        }

        return savedApp;
    }

    /**
     * Issues and saves DigitalPass with the exact Pass ID allocated during application submission.
     */
    public DigitalPass issueDigitalPassForApplication(PassApplication application) throws IOException {
        Optional<DigitalPass> existing = digitalPassRepository.findByApplicationId(application.getId());
        if (existing.isPresent()) {
            return existing.get();
        }

        application.setStatus(ApplicationStatus.ISSUED);
        applicationRepository.save(application);

        LocalDate startDate = LocalDate.now();
        int days = switch (application.getPassType().getDuration()) {
            case MONTHLY -> 30;
            case THREE_MONTHS, QUARTERLY -> 90;
            case ACADEMIC_YEAR -> 300;
        };
        LocalDate expiryDate = startDate.plusDays(days);

        String passNumber = application.getPassId() != null ? application.getPassId()
                : ("PASS-TSG-" + Year.now().getValue() + "-" + String.format("%04d", new Random().nextInt(10000)));

        String qrPayload = String.format("TSG#%s#UID%d#RT%d#SRC%d#DST%d#EXP%s#SIG%s",
                passNumber,
                application.getPassenger().getId(),
                application.getRoute().getId(),
                application.getSourceStop().getId(),
                application.getDestinationStop().getId(),
                expiryDate,
                UUID.randomUUID().toString().substring(0, 8));

        String qrImageUrl = qrCodeGeneratorService.generateQrCodeImage(passNumber, qrPayload);

        DigitalPass pass = DigitalPass.builder()
                .passNumber(passNumber)
                .application(application)
                .passenger(application.getPassenger())
                .route(application.getRoute())
                .sourceStop(application.getSourceStop())
                .destinationStop(application.getDestinationStop())
                .startDate(startDate)
                .expiryDate(expiryDate)
                .qrPayloadHash(qrPayload)
                .qrImageUrl(qrImageUrl)
                .status(PassStatus.ACTIVE)
                .build();

        log.info("Issued digital pass {} for application #{}", passNumber, application.getApplicationNumber());
        return digitalPassRepository.save(pass);
    }
}
