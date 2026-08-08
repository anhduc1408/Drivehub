package vn.sep490.backend.dto.response;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsResponse {
    private BigDecimal totalRevenue;
    private double revenueGrowth;
    private long totalEnrollments;
    private double enrollmentGrowth;
    private BigDecimal averageTransactionValue;
    private double averageTransactionGrowth;
    private long totalCourses;
    private List<RevenuePeriod> revenueByPeriod;
    private List<CourseEnrollment> enrollmentsByCourse;
    private List<RecentRegistration> recentRegistrations;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RevenuePeriod {
        private String label;
        private BigDecimal revenue;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CourseEnrollment {
        private String courseName;
        private long count;
        private double percentage;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RecentRegistration {
        private Long id;
        private String learner;
        private String phone;
        private String course;
        private String branch;
        private BigDecimal value;
        private String status; // "PAID" or "DEPOSIT"
    }
}
