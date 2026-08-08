package vn.sep490.backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.VehicleTypeRequestSubmit;
import vn.sep490.backend.dto.response.VehicleTypeRequestResponse;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.entity.VehicleTypeRequest;
import vn.sep490.backend.enums.BookingStatus;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.VehicleType;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.repository.VehicleTypeRequestRepository;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class VehicleTypeRequestServiceImpl implements VehicleTypeRequestService {

    private final VehicleTypeRequestRepository vehicleTypeRequestRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public VehicleTypeRequestResponse submitRequest(VehicleTypeRequestSubmit request, String instructorEmail) {
        User instructor = userRepository.findByEmail(instructorEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Booking booking = bookingRepository.findById(request.bookingId())
                .orElseThrow(() -> new AppException(ErrorCode.LESSON_NOT_FOUND));

        // Kiểm tra booking thuộc về giảng viên này
        if (booking.getInstructor().getUserId() != instructor.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        // Chỉ cho phép gửi yêu cầu cho buổi đã COMPLETED
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        // Kiểm tra chưa có yêu cầu PENDING nào cho buổi này
        if (vehicleTypeRequestRepository.existsByBooking_BookingIdAndStatus(request.bookingId(),
                RequestStatus.PENDING)) {
            throw new AppException(ErrorCode.VEHICLE_TYPE_REQUEST_PENDING);
        }

        VehicleTypeRequest vehicleTypeRequest = VehicleTypeRequest.builder()
                .booking(booking)
                .instructor(instructor)
                .requestedType(request.requestedType())
                .note(request.note())
                .status(RequestStatus.PENDING)
                .build();

        vehicleTypeRequestRepository.save(vehicleTypeRequest);
        return toResponse(vehicleTypeRequest);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<VehicleTypeRequestResponse> getMyRequests(String instructorEmail, Pageable pageable) {
        User instructor = userRepository.findByEmail(instructorEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        return vehicleTypeRequestRepository
                .findByInstructor_UserIdOrderByCreatedAtDesc(instructor.getUserId(), pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<VehicleTypeRequestResponse> getAllRequests(RequestStatus status, Pageable pageable) {
        if (status != null) {
            return vehicleTypeRequestRepository
                    .findByStatusOrderByCreatedAtDesc(status, pageable)
                    .map(this::toResponse);
        }
        return vehicleTypeRequestRepository
                .findAllByOrderByCreatedAtDesc(pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional
    public VehicleTypeRequestResponse approve(Long requestId, String ownerEmail) {
        User owner = userRepository.findByEmail(ownerEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        VehicleTypeRequest vehicleTypeRequest = vehicleTypeRequestRepository.findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.VEHICLE_TYPE_REQUEST_NOT_FOUND));

        if (vehicleTypeRequest.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.VEHICLE_TYPE_REQUEST_NOT_PENDING);
        }
        vehicleTypeRequest.setStatus(RequestStatus.APPROVED);
        vehicleTypeRequest.setReviewedBy(owner);
        vehicleTypeRequest.setReviewedAt(LocalDateTime.now());

        // Cập nhật vehicleType trên Booking
        Booking booking = vehicleTypeRequest.getBooking();
        booking.setVehicleType(vehicleTypeRequest.getRequestedType());
        bookingRepository.save(booking);

        vehicleTypeRequestRepository.save(vehicleTypeRequest);
        return toResponse(vehicleTypeRequest);
    }

    @Override
    @Transactional
    public VehicleTypeRequestResponse reject(Long requestId, String rejectReason, String ownerEmail) {
        User owner = userRepository.findByEmail(ownerEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        VehicleTypeRequest vehicleTypeRequest = vehicleTypeRequestRepository.findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.VEHICLE_TYPE_REQUEST_NOT_FOUND));

        if (vehicleTypeRequest.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.VEHICLE_TYPE_REQUEST_NOT_PENDING);
        }

        vehicleTypeRequest.setStatus(RequestStatus.REJECTED);
        vehicleTypeRequest.setRejectReason(rejectReason);
        vehicleTypeRequest.setReviewedBy(owner);
        vehicleTypeRequest.setReviewedAt(LocalDateTime.now());

        vehicleTypeRequestRepository.save(vehicleTypeRequest);
        return toResponse(vehicleTypeRequest);
    }

    @Override
    @Transactional(readOnly = true)
    public VehicleTypeRequestResponse getLatestByBookingId(Long bookingId) {
        return vehicleTypeRequestRepository
                .findTopByBooking_BookingIdOrderByCreatedAtDesc(bookingId)
                .map(this::toResponse)
                .orElse(null);
    }

    // ─── Mapper ───────────────────────────────────────────────────────────────

    private VehicleTypeRequestResponse toResponse(VehicleTypeRequest req) {
        Booking booking = req.getBooking();
        return VehicleTypeRequestResponse.builder()
                .vehicleTypeRequestId(req.getVehicleTypeRequestId())
                .bookingId(booking.getBookingId())
                .bookingDate(booking.getBookingDate() != null ? booking.getBookingDate().toString() : null)
                .timeSlot(booking.getTimeSlot())
                .learnerName(booking.getLearner() != null ? booking.getLearner().getFullName() : null)
                .learnerPhone(booking.getLearner() != null ? booking.getLearner().getPhone() : null)
                .instructorId(req.getInstructor() != null ? req.getInstructor().getUserId() : null)
                .instructorName(req.getInstructor() != null ? req.getInstructor().getFullName() : null)
                .instructorEmail(req.getInstructor() != null ? req.getInstructor().getEmail() : null)
                .requestedType(req.getRequestedType())
                .requestedTypeLabel(
                        req.getRequestedType() == VehicleType.CENTER_VEHICLE ? "Xe Trung tâm" : "Xe Cá nhân")
                .currentVehicleType(booking.getVehicleType())
                .status(req.getStatus())
                .note(req.getNote())
                .rejectReason(req.getRejectReason())
                .reviewedByName(req.getReviewedBy() != null ? req.getReviewedBy().getFullName() : null)
                .reviewedAt(req.getReviewedAt())
                .createdAt(req.getCreatedAt())
                .build();
    }
}
