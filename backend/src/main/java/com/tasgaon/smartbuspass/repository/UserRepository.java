package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.Role;
import com.tasgaon.smartbuspass.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByPhoneNumber(String phoneNumber);
    Optional<User> findByUsername(String username);
    Optional<User> findByEmployeeId(String employeeId);
    Optional<User> findByUsernameIgnoreCase(String username);
    Optional<User> findByEmployeeIdIgnoreCase(String employeeId);
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByFullNameIgnoreCase(String fullName);
    List<User> findByRoleAndFullNameContainingIgnoreCase(Role role, String name);
    Optional<User> findByAadharNumber(String aadharNumber);
    boolean existsByEmail(String email);
    boolean existsByPhoneNumber(String phoneNumber);
    boolean existsByUsername(String username);
    boolean existsByEmployeeId(String employeeId);
    boolean existsByAadharNumber(String aadharNumber);
    List<User> findByRole(Role role);
}
