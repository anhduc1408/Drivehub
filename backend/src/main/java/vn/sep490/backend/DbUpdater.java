package vn.sep490.backend;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DbUpdater implements CommandLineRunner {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute("ALTER TABLE batches MODIFY course_id BIGINT NULL");
            jdbcTemplate.execute("ALTER TABLE batches MODIFY max_learners INT NULL");
            jdbcTemplate.execute("ALTER TABLE batches MODIFY start_date DATE NULL");
            jdbcTemplate.execute("ALTER TABLE batches MODIFY end_date DATE NULL");
            System.out.println("DbUpdater: Successfully relaxed constraints on 'batches' table.");
        } catch (Exception e) {
            System.out.println("DbUpdater: " + e.getMessage());
        }

        // UC 3.3.1.82: Thưởng DAT Road theo loại xe (Xe Trung tâm / Xe Cá nhân)
        try {
            jdbcTemplate.execute(
                "ALTER TABLE instructor_salary_configs " +
                "ADD COLUMN IF NOT EXISTS private_vehicle_dat_bonus DECIMAL(12,2) NULL COMMENT 'Thưởng DAT khi học viên dùng xe Cá nhân'"
            );
            System.out.println("DbUpdater: Added private_vehicle_dat_bonus column.");
        } catch (Exception e) {
            System.out.println("DbUpdater [private_vehicle_dat_bonus]: " + e.getMessage());
        }

        try {
            jdbcTemplate.execute(
                "ALTER TABLE dat_completion_requests " +
                "ADD COLUMN IF NOT EXISTS vehicle_type VARCHAR(50) NULL COMMENT 'Loại xe học viên dùng khi chạy DAT'"
            );
            System.out.println("DbUpdater: Added vehicle_type column to dat_completion_requests.");
        } catch (Exception e) {
            System.out.println("DbUpdater [dat_completion_requests.vehicle_type]: " + e.getMessage());
        }
    }
}
