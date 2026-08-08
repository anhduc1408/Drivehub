package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.ProfileApproveRequest;
import vn.sep490.backend.dto.request.ProfileRejectRequest;
import vn.sep490.backend.dto.response.LearnerProfileResponse;

public interface LearnerProfileService {
    LearnerProfileResponse getProfile(int id);
    LearnerProfileResponse approveProfile(int id, ProfileApproveRequest request);
    LearnerProfileResponse rejectProfile(int id, ProfileRejectRequest request);
    void updatePortrait(int id, String base64Image);
    vn.sep490.backend.dto.response.VneidExtractionResponse extractVneid(int id);
}
