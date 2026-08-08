package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.Date;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "invalid_tokens")
public class InvalidToken extends AuditModel {
    @Id
    private String id;

    private Date expiryTime;
}