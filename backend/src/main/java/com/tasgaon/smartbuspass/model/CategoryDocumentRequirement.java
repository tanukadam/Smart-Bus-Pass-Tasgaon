package com.tasgaon.smartbuspass.model;

import jakarta.persistence.*;

@Entity
@Table(name = "category_document_requirements")
public class CategoryDocumentRequirement {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "pass_category", nullable = false)
    private PassCategory passCategory;

    @Column(name = "document_field", nullable = false)
    private String documentField;

    @Column(name = "mandatory", nullable = false)
    private boolean mandatory;

    public CategoryDocumentRequirement() {}

    public CategoryDocumentRequirement(PassCategory passCategory, String documentField, boolean mandatory) {
        this.passCategory = passCategory;
        this.documentField = documentField;
        this.mandatory = mandatory;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public PassCategory getPassCategory() { return passCategory; }
    public void setPassCategory(PassCategory passCategory) { this.passCategory = passCategory; }
    public String getDocumentField() { return documentField; }
    public void setDocumentField(String documentField) { this.documentField = documentField; }
    public boolean isMandatory() { return mandatory; }
    public void setMandatory(boolean mandatory) { this.mandatory = mandatory; }
}
