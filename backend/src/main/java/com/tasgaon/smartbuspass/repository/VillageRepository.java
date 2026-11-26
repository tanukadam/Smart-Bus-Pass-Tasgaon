package com.tasgaon.smartbuspass.repository;

import com.tasgaon.smartbuspass.model.Village;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VillageRepository extends JpaRepository<Village, Long> {
    List<Village> findByTalukaIgnoreCase(String taluka);
    boolean existsByVillageNameIgnoreCase(String villageName);
    Optional<Village> findByVillageNameIgnoreCase(String villageName);

    @Query("SELECT COUNT(DISTINCT LOWER(TRIM(v.villageName))) FROM Village v")
    long countDistinctVillages();

    @Query("SELECT COUNT(DISTINCT LOWER(TRIM(v.villageName))) FROM Village v WHERE LOWER(TRIM(v.taluka)) = LOWER(TRIM(:taluka))")
    long countDistinctByTalukaNormalized(@Param("taluka") String taluka);

    @Query("SELECT CASE WHEN COUNT(v) > 0 THEN true ELSE false END FROM Village v " +
           "WHERE LOWER(TRIM(v.villageName)) = LOWER(TRIM(:name)) " +
           "AND LOWER(TRIM(v.taluka)) = LOWER(TRIM(:taluka))")
    boolean existsByVillageNameAndTalukaNormalized(@Param("name") String name, @Param("taluka") String taluka);

    @Query("SELECT CASE WHEN COUNT(v) > 0 THEN true ELSE false END FROM Village v " +
           "WHERE LOWER(TRIM(v.villageName)) = LOWER(TRIM(:name)) " +
           "AND LOWER(TRIM(v.taluka)) = LOWER(TRIM(:taluka)) " +
           "AND v.id <> :id")
    boolean existsByVillageNameAndTalukaNormalizedAndIdNot(@Param("name") String name, @Param("taluka") String taluka, @Param("id") Long id);

    @Query("SELECT v FROM Village v " +
           "WHERE LOWER(TRIM(v.villageName)) = LOWER(TRIM(:name)) " +
           "AND LOWER(TRIM(v.taluka)) = LOWER(TRIM(:taluka))")
    Optional<Village> findByVillageNameAndTalukaNormalized(@Param("name") String name, @Param("taluka") String taluka);

    @Query("SELECT v FROM Village v ORDER BY v.villageName ASC")
    List<Village> findAllOrderedByName();
}
