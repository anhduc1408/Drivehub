package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "learning_locations")
public class LearningLocation extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "learning_location_id")
    private Long learningLocationId;

    @Column(name = "area_name", nullable = false, length = 100)
    private String areaName;

    @Column(name = "yard_name", length = 100)
    private String yardName;

    @Column(name = "address", length = 255)
    private String address;

    @Column(name = "google_map_url", length = 1000)
    private String googleMapUrl;

    @Column(name = "morning_shift", length = 50)
    private String morningShift;

    @Column(name = "afternoon_shift", length = 50)
    private String afternoonShift;
}