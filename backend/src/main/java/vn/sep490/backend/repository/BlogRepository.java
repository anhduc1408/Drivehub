package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Blog;

@Repository
public interface BlogRepository extends JpaRepository<Blog, Long> {

    @Query("SELECT b FROM Blog b WHERE b.isActive = true " +
           "AND (:search IS NULL OR LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(b.content) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "AND (:category IS NULL OR b.category = :category) " +
           "AND (:status IS NULL OR b.status = :status) " +
           "AND (:createdBy IS NULL OR b.createdBy = :createdBy)")
    Page<Blog> findBlogsWithFilters(
            @Param("search") String search,
            @Param("category") String category,
            @Param("status") String status,
            @Param("createdBy") String createdBy,
            Pageable pageable);

    @Query("SELECT b FROM Blog b WHERE b.isActive = true AND b.status = 'VISIBLE' " +
           "AND (:search IS NULL OR LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(b.content) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "AND (:category IS NULL OR b.category = :category)")
    Page<Blog> findPublishedBlogs(
            @Param("search") String search,
            @Param("category") String category,
            Pageable pageable);
}
