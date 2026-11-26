package com.tasgaon.smartbuspass.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.tasgaon.smartbuspass.model.CategoryDocumentRequirement;
import java.util.List;

public interface CategoryDocumentRequirementRepository extends JpaRepository<CategoryDocumentRequirement, Long> {
    List<CategoryDocumentRequirement> findByPassCategory(com.tasgaon.smartbuspass.model.PassCategory passCategory);
}
