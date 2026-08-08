package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Enrollment;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    List<Enrollment> findByLearner_UserId(int learnerId);

    int countByLearner_UserIdAndCategory(int learnerId, vn.sep490.backend.enums.CourseCategory category);

    int countByLearner_UserIdAndCategoryIn(int learnerId, java.util.List<vn.sep490.backend.enums.CourseCategory> categories);

    boolean existsByLearnerAndCourse(vn.sep490.backend.entity.User learner, vn.sep490.backend.entity.Course course);

    @Query("SELECT e FROM Enrollment e WHERE e.createdAt BETWEEN :start AND :end")
    List<Enrollment> findEnrollmentsInPeriod(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end);

    @Query("""
        SELECT e FROM Enrollment e
        JOIN FETCH e.learner u
        WHERE e.course.courseId = :courseId
          AND e.learningStatus = 'ACTIVE'
          AND e.batch IS NULL
          AND e.profileStatus = 'APPROVED_IDENTITY'
          AND (:search IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
               OR u.phone LIKE CONCAT('%', :search, '%')
               OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY e.enrolledAt ASC
    """)
    List<Enrollment> findEligibleLearnersForBatch(
            @Param("courseId") Long courseId,
            @Param("search") String search);
            
    Page<Enrollment> findByProfileStatus(vn.sep490.backend.enums.ProfileStatus status, Pageable pageable);
    
    Page<Enrollment> findByProfileStatusIn(List<vn.sep490.backend.enums.ProfileStatus> statuses, Pageable pageable);
    
    List<Enrollment> findByBatch_BatchIdAndLearningStatus(Long batchId, vn.sep490.backend.enums.LearnerCourseStatus learningStatus);

    @Query("SELECT e FROM Enrollment e WHERE e.profileStatus IN :statuses " +
           "AND (:assigned IS NULL OR (:assigned = true AND e.sale IS NOT NULL) OR (:assigned = false AND e.sale IS NULL)) " +
           "AND (:keyword IS NULL OR LOWER(e.learner.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR e.learner.phone LIKE CONCAT('%', :keyword, '%')) " +
           "AND (:category IS NULL OR e.category = :category)")
    Page<Enrollment> findByProfileStatusInAndAssigned(
            @Param("statuses") List<String> statuses, 
            @Param("assigned") Boolean assigned, 
            @Param("keyword") String keyword, 
            @Param("category") vn.sep490.backend.enums.CourseCategory category, 
            Pageable pageable);

    @Query("SELECT e FROM Enrollment e WHERE e.sale.userId = :saleId " +
           "AND e.profileStatus IN :statuses " +
           "AND (:keyword IS NULL OR LOWER(e.learner.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR e.learner.phone LIKE CONCAT('%', :keyword, '%')) " +
           "AND (:category IS NULL OR e.category = :category)")
    Page<Enrollment> findBySale_UserIdAndProfileStatusIn(
            @Param("saleId") Integer saleId, 
            @Param("statuses") List<String> statuses, 
            @Param("keyword") String keyword, 
            @Param("category") vn.sep490.backend.enums.CourseCategory category, 
            Pageable pageable);

    @Query("SELECT e FROM Enrollment e WHERE e.medicalExamDate < :expirationDate AND e.profileStatus IN :statuses")
    List<Enrollment> findExpiredMedicalExams(@Param("expirationDate") java.util.Date expirationDate, @Param("statuses") List<String> statuses);

    @Query("SELECT e FROM Enrollment e WHERE e.medicalExamDate BETWEEN :start AND :end")
    Page<Enrollment> findByMedicalExamDateBetween(@Param("start") java.util.Date start, @Param("end") java.util.Date end, Pageable pageable);

    @Query("SELECT e FROM Enrollment e WHERE e.learner.email = :keyword OR e.learner.phone = :keyword")
    List<Enrollment> findByEmailOrPhone(@Param("keyword") String keyword);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.learner JOIN FETCH e.course WHERE e.enrollmentId = :enrollmentId")
    Optional<Enrollment> findByIdWithDetails(@Param("enrollmentId") Long enrollmentId);

    Optional<Enrollment> findFirstByLearner_UserIdOrderByCreatedAtDesc(int userId);

    @Query("SELECT e FROM Enrollment e WHERE e.sale.userId = :saleId AND FUNCTION('MONTH', e.createdAt) = :month AND FUNCTION('YEAR', e.createdAt) = :year")
    List<Enrollment> findBySaleAndMonth(@Param("saleId") int saleId, @Param("month") int month, @Param("year") int year);
}
