package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Role;

@Repository
public interface RoleRepository extends JpaRepository<Role, String> {
}