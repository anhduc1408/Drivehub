// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\impl\LearningLocationServiceImpl.java
package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.constant.PredefinedRole;
import vn.sep490.backend.dto.request.InstructorAssignmentRequest;
import vn.sep490.backend.dto.request.LearningLocationRequest;
import vn.sep490.backend.dto.response.InstructorProfileResponse;
import vn.sep490.backend.dto.response.LearningLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.InstructorProfile;
import vn.sep490.backend.entity.LearningLocation;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.LearningLocationMapper;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.InstructorProfileRepository;
import vn.sep490.backend.repository.LearningLocationRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.LearningLocationService;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional
public class LearningLocationServiceImpl implements LearningLocationService {

    LearningLocationRepository learningLocationRepository;
    InstructorProfileRepository instructorProfileRepository;
    UserRepository userRepository;
    CourseRepository courseRepository;
    LearningLocationMapper learningLocationMapper;

    @Override
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public LearningLocationResponse createLocation(LearningLocationRequest request) {
        if (learningLocationRepository.existsByYardNameAndIsActiveTrue(request.yardName())) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_EXISTED);
        }

        validateShifts(request.morningShift(), request.afternoonShift());

        LearningLocation location = learningLocationMapper.toEntity(request);
        location.setGoogleMapUrl(resolveGoogleMapUrl(request.googleMapUrl()));
        location.setIsActive(true);
        return learningLocationMapper.toResponse(learningLocationRepository.save(location));
    }

    @Override
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public LearningLocationResponse updateLocation(Long id, LearningLocationRequest request) {
        LearningLocation location = learningLocationRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND));

        if (!location.getIsActive()) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND);
        }

        if (!location.getYardName().equalsIgnoreCase(request.yardName().trim()) &&
                learningLocationRepository.existsByYardNameAndIsActiveTrue(request.yardName())) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_EXISTED);
        }

        validateShifts(request.morningShift(), request.afternoonShift());

        learningLocationMapper.updateEntityFromRequest(request, location);
        location.setGoogleMapUrl(resolveGoogleMapUrl(request.googleMapUrl()));
        return learningLocationMapper.toResponse(learningLocationRepository.save(location));
    }

    @Override
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public void deleteLocation(Long id) {
        LearningLocation location = learningLocationRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND));

        if (!location.getIsActive()) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND);
        }

        location.setIsActive(false);
        learningLocationRepository.save(location);

        // Clear assignments for instructors at this location
        List<InstructorProfile> profiles = instructorProfileRepository.findByLearningLocation_LearningLocationId(id);
        for (InstructorProfile profile : profiles) {
            profile.setLearningLocation(null);
            profile.setCourse(null);
            instructorProfileRepository.save(profile);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public LearningLocationResponse getLocationById(Long id) {
        LearningLocation location = learningLocationRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND));

        if (!location.getIsActive()) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND);
        }

        return learningLocationMapper.toResponse(location);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<LearningLocationResponse> getAllLocations(String search, Pageable pageable) {
        Page<LearningLocation> page = learningLocationRepository.findActiveLocations(search, pageable);
        PageResponse<LearningLocationResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(learningLocationMapper::toResponse)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public List<LearningLocationResponse> getAllActiveLocations() {
        return learningLocationRepository.findByIsActiveTrue().stream()
                .map(learningLocationMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<InstructorProfileResponse> getAssignedInstructors(Long locationId) {
        if (!learningLocationRepository.existsById(locationId)) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND);
        }

        List<InstructorProfile> profiles = instructorProfileRepository.findByLearningLocation_LearningLocationId(locationId);
        return profiles.stream()
                .map(p -> new InstructorProfileResponse(
                        p.getInstructorProfileId(),
                        p.getUser().getUserId(),
                        p.getUser().getFullName(),
                        p.getUser().getEmail(),
                        p.getCourse() != null ? p.getCourse().getCourseId() : null,
                        p.getCourse() != null ? p.getCourse().getName() : null,
                        p.getLearningLocation() != null ? p.getLearningLocation().getLearningLocationId() : null,
                        p.getLearningLocation() != null ? p.getLearningLocation().getYardName() : null,
                        p.getUser().getAvatarUrl(),
                        p.getUser().getPhone()
                ))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<InstructorProfileResponse> getAllAssignments() {
        List<InstructorProfile> profiles = instructorProfileRepository.findAll();
        return profiles.stream()
                .filter(p -> p.getLearningLocation() != null)
                .map(p -> new InstructorProfileResponse(
                        p.getInstructorProfileId(),
                        p.getUser().getUserId(),
                        p.getUser().getFullName(),
                        p.getUser().getEmail(),
                        p.getCourse() != null ? p.getCourse().getCourseId() : null,
                        p.getCourse() != null ? p.getCourse().getName() : null,
                        p.getLearningLocation().getLearningLocationId(),
                        p.getLearningLocation().getYardName(),
                        p.getUser().getAvatarUrl(),
                        p.getUser().getPhone()
                ))
                .collect(Collectors.toList());
    }

    @Override
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public void assignInstructor(Long locationId, InstructorAssignmentRequest request) {
        LearningLocation location = learningLocationRepository.findById(locationId)
                .orElseThrow(() -> new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND));

        if (!location.getIsActive()) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND);
        }

        User instructorUser = userRepository.findById(request.instructorId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        boolean isInstructor = instructorUser.getRoles().stream()
                .anyMatch(r -> r.getName().equals(PredefinedRole.INSTRUCTOR_ROLE));
        if (!isInstructor) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));

        InstructorProfile profile = instructorProfileRepository.findByUser_UserId(request.instructorId())
                .orElse(InstructorProfile.builder()
                        .user(instructorUser)
                        .build());

        // Update profile location and course
        profile.setLearningLocation(location);
        profile.setCourse(course);
        profile.setIsActive(true);
        instructorProfileRepository.save(profile);
    }

    @Override
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public void unassignInstructor(Long locationId, Integer instructorId) {
        if (!learningLocationRepository.existsById(locationId)) {
            throw new AppException(ErrorCode.LEARNING_LOCATION_NOT_FOUND);
        }

        Optional<InstructorProfile> profileOpt = instructorProfileRepository.findByUser_UserId(instructorId);
        if (profileOpt.isPresent()) {
            InstructorProfile profile = profileOpt.get();
            profile.setLearningLocation(null);
            profile.setCourse(null);
            instructorProfileRepository.save(profile);
        }
    }

    @Override
    public String resolveMapUrl(String url) {
        return resolveGoogleMapUrl(url);
    }

    private String resolveGoogleMapUrl(String url) {
        if (url == null || url.trim().isEmpty()) {
            return url;
        }

        String targetUrl = url.trim();

        // If it's a coordinate pattern, normalize it (strip spaces) and return it directly
        if (targetUrl.matches("^-?\\d+(\\.\\d+)?\\s*,\\s*-?\\d+(\\.\\d+)?$")) {
            return targetUrl.replaceAll("\\s+", "");
        }

        // 1. Check if it's an iframe tag (extract src)
        if (targetUrl.contains("<iframe")) {
            java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("src=\"([^\"]+)\"").matcher(targetUrl);
            if (matcher.find()) {
                targetUrl = matcher.group(1);
            }
        }

        // 2. Resolve shortened redirect url
        if (targetUrl.contains("maps.app.goo.gl") || targetUrl.contains("goo.gl/maps")) {
            try {
                java.net.HttpURLConnection con = (java.net.HttpURLConnection) new java.net.URL(targetUrl).openConnection();
                con.setInstanceFollowRedirects(false);
                con.setRequestMethod("HEAD");
                con.setConnectTimeout(5000);
                con.setReadTimeout(5000);
                int responseCode = con.getResponseCode();
                if (responseCode >= 300 && responseCode < 400) {
                    String loc = con.getHeaderField("Location");
                    if (loc != null) {
                        targetUrl = loc;
                    }
                }
            } catch (Exception e) {
                // Fallback to original
            }
        }

        // 3. Extract coordinates if present in the resolved URL
        // Match @lat,lng
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("@(-?\\d+\\.\\d+),(-?\\d+\\.\\d+)").matcher(targetUrl);
        if (matcher.find()) {
            return matcher.group(1) + "," + matcher.group(2);
        }

        // Match !2d(lng)!3d(lat) inside embed URL or place URL
        java.util.regex.Matcher matcherEmbed = java.util.regex.Pattern.compile("!2d(-?\\d+\\.\\d+)!3d(-?\\d+\\.\\d+)").matcher(targetUrl);
        if (matcherEmbed.find()) {
            return matcherEmbed.group(2) + "," + matcherEmbed.group(1);
        }

        // Match q=lat,lng
        java.util.regex.Matcher matcherQ = java.util.regex.Pattern.compile("[?&]q=(-?\\d+\\.\\d+),(-?\\d+\\.\\d+)").matcher(targetUrl);
        if (matcherQ.find()) {
            return matcherQ.group(1) + "," + matcherQ.group(2);
        }

        return targetUrl;
    }

    private void validateShifts(String morning, String afternoon) {
        if (morning != null && !morning.trim().isEmpty()) {
            try {
                String[] parts = morning.split("-");
                int ms = Integer.parseInt(parts[0].trim().split(":")[0]);
                int me = Integer.parseInt(parts[1].trim().split(":")[0]);
                if (ms < 6 || me > 12 || ms >= me) {
                    throw new AppException(ErrorCode.INVALID_MORNING_SHIFT);
                }
            } catch (AppException e) {
                throw e;
            } catch (Exception e) {
                throw new AppException(ErrorCode.INVALID_MORNING_SHIFT);
            }
        }
        if (afternoon != null && !afternoon.trim().isEmpty()) {
            try {
                String[] parts = afternoon.split("-");
                int as = Integer.parseInt(parts[0].trim().split(":")[0]);
                int ae = Integer.parseInt(parts[1].trim().split(":")[0]);
                if (as < 13 || ae > 18 || as >= ae) {
                    throw new AppException(ErrorCode.INVALID_AFTERNOON_SHIFT);
                }
            } catch (AppException e) {
                throw e;
            } catch (Exception e) {
                throw new AppException(ErrorCode.INVALID_AFTERNOON_SHIFT);
            }
        }
    }
}
