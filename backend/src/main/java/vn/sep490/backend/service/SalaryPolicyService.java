package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.SalaryPolicyRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.SalaryPolicyResponse;

public interface SalaryPolicyService {

    /** Tạo mới / cập nhật cấu hình lương cho khóa học */
    SalaryPolicyResponse configure(SalaryPolicyRequest request);

    /** Lấy danh sách cấu hình lương có phân trang */
    PageResponse<SalaryPolicyResponse> getAll(Long courseId, Pageable pageable);

    /** Lấy cấu hình lương hiện tại (mới nhất) của một khóa học */
    SalaryPolicyResponse getLatestByCourse(Long courseId);

    /** Xóa mềm một cấu hình lương */
    void delete(Long id);
}
