package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import vn.sep490.backend.dto.request.SystemHolidayRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.SystemHolidayResponse;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.entity.SystemHoliday;
import vn.sep490.backend.enums.BookingStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.SystemHolidayRepository;
import vn.sep490.backend.service.SystemHolidayService;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class SystemHolidayServiceImpl implements SystemHolidayService {

    SystemHolidayRepository systemHolidayRepository;
    BookingRepository bookingRepository;

    @Override
    @PreAuthorize("hasRole('MANAGER')")
    public SystemHolidayResponse create(SystemHolidayRequest request) {
        // Validate date range
        if (request.getStartDate() != null && request.getEndDate() != null
                && request.getEndDate().isBefore(request.getStartDate())) {
            throw new AppException(ErrorCode.HOLIDAY_INVALID_DATE);
        }

        // Check duplicate title
        if (request.getTitle() != null && systemHolidayRepository.existsByTitleAndIsActiveTrue(request.getTitle())) {
            throw new AppException(ErrorCode.HOLIDAY_EXISTED);
        }

        SystemHoliday holiday = SystemHoliday.builder()
                .title(request.getTitle())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .description(request.getDescription())
                .location(request.getLocation())
                .build();
        holiday.setIsActive(true);

        SystemHoliday saved = systemHolidayRepository.save(holiday);

        // Auto-block overlapping bookings (non-critical, won't fail the create)
        try {
            blockOverlappingBookings(saved);
        } catch (Exception e) {
            log.warn("Không thể chặn lịch học trùng ngày lễ {}: {}", saved.getTitle(), e.getMessage());
        }

        return mapToResponse(saved);
    }

    @Override
    @PreAuthorize("hasRole('MANAGER')")
    public SystemHolidayResponse update(Long id, SystemHolidayRequest request) {
        SystemHoliday holiday = systemHolidayRepository.findBySystemHolidayIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.HOLIDAY_NOT_EXISTED));

        // Validate date range
        if (request.getStartDate() != null && request.getEndDate() != null
                && request.getEndDate().isBefore(request.getStartDate())) {
            throw new AppException(ErrorCode.HOLIDAY_INVALID_DATE);
        }

        // Check duplicate title (skip if unchanged)
        if (!holiday.getTitle().equals(request.getTitle()) &&
                systemHolidayRepository.existsByTitleAndIsActiveTrue(request.getTitle())) {
            throw new AppException(ErrorCode.HOLIDAY_EXISTED);
        }

        holiday.setTitle(request.getTitle());
        holiday.setStartDate(request.getStartDate());
        holiday.setEndDate(request.getEndDate());
        holiday.setDescription(request.getDescription());
        holiday.setLocation(request.getLocation());

        return mapToResponse(systemHolidayRepository.save(holiday));
    }

    @Override
    @PreAuthorize("hasRole('MANAGER')")
    public void delete(Long id) {
        SystemHoliday holiday = systemHolidayRepository.findBySystemHolidayIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.HOLIDAY_NOT_EXISTED));

        holiday.setIsActive(false);
        systemHolidayRepository.save(holiday);
    }

    @Override
    public PageResponse<SystemHolidayResponse> getAll(Pageable pageable) {
        Page<SystemHoliday> page = systemHolidayRepository.findAllByIsActiveTrue(pageable);
        PageResponse<SystemHolidayResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    public SystemHolidayResponse getById(Long id) {
        SystemHoliday holiday = systemHolidayRepository.findBySystemHolidayIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.HOLIDAY_NOT_EXISTED));
        return mapToResponse(holiday);
    }

    /**
     * Tìm và chặn tất cả các booking trùng với thời gian nghỉ lễ.
     */
    private void blockOverlappingBookings(SystemHoliday holiday) {
        List<Booking> overlappingBookings = bookingRepository
                .findByBookingDateBetweenAndStatus(
                        holiday.getStartDate(),
                        holiday.getEndDate(),
                        BookingStatus.BOOKED
                );

        if (!overlappingBookings.isEmpty()) {
            for (Booking booking : overlappingBookings) {
                booking.setStatus(BookingStatus.CANCELLED);
            }
            bookingRepository.saveAll(overlappingBookings);
            log.info("Đã chặn {} lịch học trùng với ngày lễ '{}'", overlappingBookings.size(), holiday.getTitle());
        }
    }

    private SystemHolidayResponse mapToResponse(SystemHoliday holiday) {
        return SystemHolidayResponse.builder()
                .id(holiday.getSystemHolidayId())
                .title(holiday.getTitle())
                .startDate(holiday.getStartDate())
                .endDate(holiday.getEndDate())
                .description(holiday.getDescription())
                .location(holiday.getLocation())
                .createdAt(holiday.getCreatedAt())
                .createdBy(holiday.getCreatedBy())
                .build();
    }
}
