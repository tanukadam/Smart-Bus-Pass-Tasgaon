package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.model.CategoryDocumentRequirement;
import com.tasgaon.smartbuspass.model.PassCategory;
import com.tasgaon.smartbuspass.repository.CategoryDocumentRequirementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/pass-categories")
@RequiredArgsConstructor
public class CategoryDocumentRequirementController {

    private final CategoryDocumentRequirementRepository repository;

    /**
     * Returns ONLY the three active supported bus pass categories:
     * 1. STUDENT
     * 2. SERVICE_PASS
     * 3. PHYSICALLY_DISABLED
     */
    @GetMapping
    public ResponseEntity<List<PassCategory>> getAllCategories() {
        return ResponseEntity.ok(List.of(
                PassCategory.STUDENT,
                PassCategory.SERVICE_PASS,
                PassCategory.PHYSICALLY_DISABLED
        ));
    }

    /**
     * Returns the required and optional documents for each category.
     */
    @GetMapping("/{category}/documents")
    public ResponseEntity<List<DocumentInfo>> getDocumentsForCategory(@PathVariable PassCategory category) {
        List<CategoryDocumentRequirement> reqs = repository.findByPassCategory(category);
        if (!reqs.isEmpty()) {
            List<DocumentInfo> docs = reqs.stream()
                    .map(r -> new DocumentInfo(r.getDocumentField(), r.isMandatory()))
                    .collect(Collectors.toList());
            return ResponseEntity.ok(docs);
        }

        // Standard Category-Wise Document Specifications
        List<DocumentInfo> defaults = switch (category) {
            case STUDENT -> List.of(
                    new DocumentInfo("studentIdFile", "Student ID Card", true),
                    new DocumentInfo("bonafideFile", "Bonafide Certificate", true),
                    new DocumentInfo("photoFile", "Recent Passport Size Photograph", true)
            );
            case SERVICE_PASS, EMPLOYEE_CORPORATE, EMPLOYEE, CORPORATE -> List.of(
                    new DocumentInfo("employeeIdFile", "Employee ID Card", true),
                    new DocumentInfo("employerCertificateFile", "Employer Certificate or Employment Proof", true),
                    new DocumentInfo("photoFile", "Recent Passport Size Photograph", true)
            );
            case PHYSICALLY_DISABLED, PHYSICALLY_CHALLENGED -> List.of(
                    new DocumentInfo("disabilityCertificateFile", "Disability Certificate from Medical Authority", true),
                    new DocumentInfo("udidCardFile", "UDID Card (Optional / If Available)", false),
                    new DocumentInfo("photoFile", "Recent Passport Size Photograph", true)
            );
            case SENIOR_CITIZEN -> List.of(
                    new DocumentInfo("govtPhotoIdFile", "Govt Photo ID (Age Proof >= 60 yrs)", true),
                    new DocumentInfo("photoFile", "Recent Passport Size Photograph", true)
            );
            case GENERAL -> List.of(
                    new DocumentInfo("govtPhotoIdFile", "Identity / Address Proof", true),
                    new DocumentInfo("photoFile", "Recent Passport Size Photograph", true)
            );
        };

        return ResponseEntity.ok(defaults);
    }

    public static class DocumentInfo {
        private String field;
        private String label;
        private boolean mandatory;

        public DocumentInfo(String field, boolean mandatory) {
            this(field, field, mandatory);
        }

        public DocumentInfo(String field, String label, boolean mandatory) {
            this.field = field;
            this.label = label;
            this.mandatory = mandatory;
        }

        public String getField() { return field; }
        public String getLabel() { return label; }
        public boolean isMandatory() { return mandatory; }
    }
}
