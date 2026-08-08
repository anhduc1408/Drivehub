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
@Table(name = "exam_locations")
public class ExamLocation extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "exam_location_id")
    private Long examLocationId;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "address", length = 255)
    private String address;

    @Column(name = "google_map_url", length = 1000)
    private String googleMapUrl;

    @Column(name = "image", length = 1000)
    private String image;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    private vn.sep490.backend.enums.ExamLocationStatus status = vn.sep490.backend.enums.ExamLocationStatus.ACTIVE;
}