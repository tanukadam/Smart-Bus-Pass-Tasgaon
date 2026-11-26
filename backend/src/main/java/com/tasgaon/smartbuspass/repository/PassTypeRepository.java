package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.PassCategory;
import com.tasgaon.smartbuspass.model.PassType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PassTypeRepository extends JpaRepository<PassType, Long> {
    List<PassType> findByIsActiveTrue();
    List<PassType> findByCategoryAndIsActiveTrue(PassCategory category);
    java.util.Optional<PassType> findByCategoryAndDuration(PassCategory category, com.tasgaon.smartbuspass.model.PassDuration duration);
}
