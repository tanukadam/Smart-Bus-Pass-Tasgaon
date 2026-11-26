package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.model.Complaint;
import com.tasgaon.smartbuspass.model.ComplaintStatus;
import com.tasgaon.smartbuspass.model.User;
import com.tasgaon.smartbuspass.repository.ComplaintRepository;
import com.tasgaon.smartbuspass.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;

    public List<Complaint> getComplaintsByUser(Long userId) {
        return complaintRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Complaint> getAllComplaints(ComplaintStatus status) {
        if (status != null) {
            return complaintRepository.findByStatusOrderByCreatedAtDesc(status);
        }
        return complaintRepository.findAll();
    }

    @Transactional
    public Complaint submitComplaint(Long userId, String category, String subject, String description) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Complaint complaint = Complaint.builder()
                .user(user)
                .category(category)
                .subject(subject)
                .description(description)
                .status(ComplaintStatus.OPEN)
                .build();

        return complaintRepository.save(complaint);
    }

    @Transactional
    public Complaint resolveComplaint(Long complaintId, String resolutionNote) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));

        complaint.setStatus(ComplaintStatus.RESOLVED);
        complaint.setResolutionNote(resolutionNote);
        complaint.setResolvedAt(LocalDateTime.now());

        return complaintRepository.save(complaint);
    }
}
