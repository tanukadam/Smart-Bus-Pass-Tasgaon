package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.Complaint;
import com.tasgaon.smartbuspass.model.ComplaintStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Complaint> findByStatusOrderByCreatedAtDesc(ComplaintStatus status);
}
