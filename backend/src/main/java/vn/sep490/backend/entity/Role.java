package vn.sep490.backend.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToMany;
import lombok.*;

import java.util.Set;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Role extends AuditModel {

    @Id
    private String name;

    private String description;

    @ManyToMany
    Set<Permission> permissions;
}
