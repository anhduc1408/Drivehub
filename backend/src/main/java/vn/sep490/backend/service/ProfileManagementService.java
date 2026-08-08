package vn.sep490.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.AssignSaleRequest;
import vn.sep490.backend.dto.request.CancelApprovalRequest;
import vn.sep490.backend.dto.response.ManagerProfileResponse;
import vn.sep490.backend.enums.ProfileStatus;

import java.util.List;

public interface ProfileManagementService {
    Page<ManagerProfileResponse> getProfilesByStatus(List<ProfileStatus> statuses, Boolean assigned, String keyword, String classType, Pageable pageable);
    Page<ManagerProfileResponse> getProfilesBySale(Integer saleId, List<ProfileStatus> statuses, String keyword, String classType, Pageable pageable);
    ManagerProfileResponse delegateProfile(int learnerProfileId, AssignSaleRequest request, String ipAddress, Integer managerId);
    ManagerProfileResponse reassignProfile(int learnerProfileId, AssignSaleRequest request, String ipAddress, Integer managerId);
    ManagerProfileResponse cancelApproval(int learnerProfileId, CancelApprovalRequest request, String ipAddress, Integer managerId);
    java.util.List<vn.sep490.backend.dto.response.ProfileAuditLogResponse> getAuditLogs(int enrollmentId);
}
