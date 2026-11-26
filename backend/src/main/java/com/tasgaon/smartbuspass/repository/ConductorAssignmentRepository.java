package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.ConductorAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ConductorAssignmentRepository extends JpaRepository<ConductorAssignment, Long> {
    List<ConductorAssignment> findByConductorIdAndAssignedDate(Long conductorId, LocalDate assignedDate);
    Optional<ConductorAssignment> findFirstByConductorIdAndAssignedDateAndStatus(Long conductorId, LocalDate assignedDate, String status);
    Optional<ConductorAssignment> findFirstByConductorIdAndStatusOrderByAssignedDateDesc(Long conductorId, String status);
    Optional<ConductorAssignment> findFirstByConductorIdOrderByAssignedDateDesc(Long conductorId);
    List<ConductorAssignment> findByConductorIdOrderByAssignedDateDesc(Long conductorId);
    List<ConductorAssignment> findByAssignedDate(LocalDate date);
    List<ConductorAssignment> findByBusIdAndAssignedDate(Long busId, LocalDate assignedDate);
    long countByBusId(Long busId);
    List<ConductorAssignment> findAllByOrderByAssignedDateDescIdDesc();
}
