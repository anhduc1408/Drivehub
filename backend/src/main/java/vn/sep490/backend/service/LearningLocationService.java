// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\LearningLocationService.java
package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.InstructorAssignmentRequest;
import vn.sep490.backend.dto.request.LearningLocationRequest;
import vn.sep490.backend.dto.response.InstructorProfileResponse;
import vn.sep490.backend.dto.response.LearningLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;

import java.util.List;

public interface LearningLocationService {
    LearningLocationResponse createLocation(LearningLocationRequest request);
    LearningLocationResponse updateLocation(Long id, LearningLocationRequest request);
    void deleteLocation(Long id);
    LearningLocationResponse getLocationById(Long id);
    PageResponse<LearningLocationResponse> getAllLocations(String search, Pageable pageable);
    List<LearningLocationResponse> getAllActiveLocations();
    List<InstructorProfileResponse> getAssignedInstructors(Long locationId);
    List<InstructorProfileResponse> getAllAssignments();
    void assignInstructor(Long locationId, InstructorAssignmentRequest request);
    void unassignInstructor(Long locationId, Integer instructorId);
    String resolveMapUrl(String url);
}
