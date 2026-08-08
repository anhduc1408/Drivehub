package vn.sep490.backend.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DbSchemaDumper implements CommandLineRunner {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) throws Exception {
        System.out.println("====== FIXING DB SCHEMA ======");
        try {
            // Fix the ENUM for registrations
            jdbcTemplate.execute("ALTER TABLE registrations MODIFY COLUMN category ENUM('A1', 'A', 'B') NOT NULL");
            System.out.println("Successfully altered registrations category column.");
            
            // Fix the ENUM for transactions just in case
            jdbcTemplate.execute("ALTER TABLE transactions MODIFY COLUMN category ENUM('A1', 'A', 'B') NOT NULL");
            System.out.println("Successfully altered transactions category column.");

        } catch (Exception e) {
            System.err.println("Failed to alter table: " + e.getMessage());
        }
        System.out.println("====== END FIXING DB SCHEMA ======");
    }
}
