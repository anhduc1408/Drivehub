package vn.sep490.backend.service;

import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.response.SalaryDetailResponse;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.VehicleType;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.*;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SalaryDetailServiceImpl implements SalaryDetailService {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final InstructorSalaryConfigRepository instructorSalaryConfigRepository;
    private final SalaryConfigCommissionRepository salaryConfigCommissionRepository;
    private final DatCompletionRequestRepository datCompletionRequestRepository;
    private final VehicleTypeRequestRepository vehicleTypeRequestRepository;

    @Override
    @Transactional(readOnly = true)
    public SalaryDetailResponse getInstructorSalary(int month, int year, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        return buildInstructorSalary(user, month, year);
    }

    @Override
    @Transactional(readOnly = true)
    public SalaryDetailResponse getSaleSalary(int month, int year, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        return buildSaleSalary(user, month, year);
    }

    // ─── INSTRUCTOR ──────────────────────────────────────────────────────────

    private SalaryDetailResponse buildInstructorSalary(User instructor, int month, int year) {
        List<Booking> presentBookings = bookingRepository
                .findPresentBookingsByInstructorAndMonth(instructor.getUserId(), month, year);

        List<SalaryDetailResponse.SalaryItemDto> items = new ArrayList<>();
        BigDecimal totalTeaching = BigDecimal.ZERO;

        // Đếm số buổi chưa có xác nhận loại xe (vehicleType vẫn là mặc định CENTER_VEHICLE
        // và chưa có VehicleTypeRequest APPROVED → tính là unconfirmed để cảnh báo)
        long unconfirmedSlots = presentBookings.stream()
                .filter(b -> !vehicleTypeRequestRepository
                        .existsByBooking_BookingIdAndStatus(b.getBookingId(), RequestStatus.APPROVED))
                .count();

        // Nhóm theo (courseId, vehicleType)
        // Ưu tiên lấy course từ registration; nếu null thì lấy từ batch
        Map<String, List<Booking>> grouped = presentBookings.stream().collect(
                Collectors.groupingBy(b -> {
                    Course course = getCourseFromBooking(b);
                    Long courseId = course != null ? course.getCourseId() : 0L;
                    String vt = b.getVehicleType() != null ? b.getVehicleType().name() : VehicleType.CENTER_VEHICLE.name();
                    return courseId + "|" + vt;
                })
        );

        // Dùng ngày CUỐI tháng: config effectiveFrom=18/06 sẽ áp dụng được cho tháng 6
        LocalDate periodDate = LocalDate.of(year, month, 1)
                .with(java.time.temporal.TemporalAdjusters.lastDayOfMonth());


        for (Map.Entry<String, List<Booking>> entry : grouped.entrySet()) {
            String[] parts = entry.getKey().split("\\|");
            Long courseId = Long.parseLong(parts[0]);
            VehicleType vehicleType = VehicleType.valueOf(parts[1]);
            List<Booking> bookings = entry.getValue();

            Course course = getCourseFromBooking(bookings.get(0));
            String courseName = course != null ? course.getName() : "Không rõ";

            // Lấy đơn giá từ config
            BigDecimal slotRate = BigDecimal.ZERO;
            if (courseId > 0) {
                Optional<InstructorSalaryConfig> configOpt = instructorSalaryConfigRepository
                        .findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                                courseId, periodDate);
                if (configOpt.isPresent()) {
                    InstructorSalaryConfig cfg = configOpt.get();
                    slotRate = vehicleType == VehicleType.PRIVATE_VEHICLE
                            ? (cfg.getPrivateVehicleSlotRate() != null ? cfg.getPrivateVehicleSlotRate() : BigDecimal.ZERO)
                            : (cfg.getBaseSlotRate() != null ? cfg.getBaseSlotRate() : BigDecimal.ZERO);
                }
            }

            int count = bookings.size();
            BigDecimal subtotal = slotRate.multiply(BigDecimal.valueOf(count));
            totalTeaching = totalTeaching.add(subtotal);

            String itemType = vehicleType == VehicleType.PRIVATE_VEHICLE ? "TEACHING_PRIVATE" : "TEACHING_CENTER";
            String itemTypeLabel = vehicleType == VehicleType.PRIVATE_VEHICLE
                    ? "Dạy học – Xe Cá nhân" : "Dạy học – Xe Trung tâm";

            items.add(SalaryDetailResponse.SalaryItemDto.builder()
                    .courseName(courseName)
                    .itemType(itemType)
                    .itemTypeLabel(itemTypeLabel)
                    .vehicleType(vehicleType)
                    .quantity(count)
                    .unitRate(slotRate)
                    .subtotal(subtotal)
                    .build());
        }

        // Tính DAT bonus — nhóm theo (course, vehicleType)
        BigDecimal totalDatBonus = BigDecimal.ZERO;
        try {
            List<DatCompletionRequest> approvedDats = datCompletionRequestRepository
                    .findApprovedByInstructorAndMonth(instructor.getUserId(), month, year);

            // Nhóm theo (courseId + vehicleType)
            Map<String, List<DatCompletionRequest>> datGrouped = approvedDats.stream()
                    .collect(Collectors.groupingBy(d -> {
                        String vt = d.getVehicleType() != null ? d.getVehicleType().name() : VehicleType.CENTER_VEHICLE.name();
                        return d.getCourse().getCourseId() + "|" + vt;
                    }));

            for (Map.Entry<String, List<DatCompletionRequest>> datEntry : datGrouped.entrySet()) {
                String[] parts = datEntry.getKey().split("\\|");
                Long courseId = Long.parseLong(parts[0]);
                VehicleType datVehicleType = VehicleType.valueOf(parts[1]);
                int datCount = datEntry.getValue().size();
                String courseName = datEntry.getValue().get(0).getCourse().getName();

                BigDecimal bonus = BigDecimal.ZERO;
                Optional<InstructorSalaryConfig> cfgOpt = instructorSalaryConfigRepository
                        .findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                                courseId, periodDate);
                if (cfgOpt.isPresent()) {
                    InstructorSalaryConfig cfg = cfgOpt.get();
                    // Xe Cá nhân → dùng privateVehicleDatBonus; Xe Trung tâm → dùng datCompletionBonus
                    if (datVehicleType == VehicleType.PRIVATE_VEHICLE
                            && cfg.getPrivateVehicleDatBonus() != null) {
                        bonus = cfg.getPrivateVehicleDatBonus();
                    } else if (cfg.getDatCompletionBonus() != null) {
                        bonus = cfg.getDatCompletionBonus();
                    }
                }

                BigDecimal subtotal = bonus.multiply(BigDecimal.valueOf(datCount));
                totalDatBonus = totalDatBonus.add(subtotal);

                String itemTypeLabel = datVehicleType == VehicleType.PRIVATE_VEHICLE
                        ? "Thưởng DAT – Xe Cá nhân"
                        : "Thưởng DAT – Xe Trung tâm";

                items.add(SalaryDetailResponse.SalaryItemDto.builder()
                        .courseName(courseName)
                        .itemType("DAT_BONUS")
                        .itemTypeLabel(itemTypeLabel)
                        .vehicleType(datVehicleType)
                        .quantity(datCount)
                        .unitRate(bonus)
                        .subtotal(subtotal)
                        .build());
            }
        } catch (Exception ignored) {
            // DAT repo có thể không có method này — bỏ qua
        }

        BigDecimal grandTotal = totalTeaching.add(totalDatBonus);

        return SalaryDetailResponse.builder()
                .userName(instructor.getFullName())
                .userEmail(instructor.getEmail())
                .role("INSTRUCTOR")
                .month(month)
                .year(year)
                .salaryItems(items)
                .totalTeachingSalary(totalTeaching)
                .totalDatBonus(totalDatBonus)
                .totalCommission(BigDecimal.ZERO)
                .grandTotal(grandTotal)
                .unconfirmedVehicleSlots((int) unconfirmedSlots)
                .build();
    }

    // ─── SALE ─────────────────────────────────────────────────────────────────

    private SalaryDetailResponse buildSaleSalary(User sale, int month, int year) {
        List<Enrollment> registrations = enrollmentRepository
                .findBySaleAndMonth(sale.getUserId(), month, year);

        // Chỉ tính các enrollment đã duyệt hoặc đang học
        registrations = registrations.stream()
                .filter(r -> r.getProfileStatus() != null
                        && r.getProfileStatus() == ProfileStatus.READY_FOR_CLASS)
                .collect(Collectors.toList());

        List<SalaryDetailResponse.SalaryItemDto> items = new ArrayList<>();
        BigDecimal totalCommission = BigDecimal.ZERO;
        LocalDate periodDate = LocalDate.of(year, month, 1)
                .with(java.time.temporal.TemporalAdjusters.lastDayOfMonth());

        // Nhóm theo courseId
        Map<Long, List<Enrollment>> grouped = registrations.stream()
                .filter(r -> r.getCourse() != null)
                .collect(Collectors.groupingBy(r -> r.getCourse().getCourseId()));

        for (Map.Entry<Long, List<Enrollment>> entry : grouped.entrySet()) {
            Long courseId = entry.getKey();
            List<Enrollment> courseRegs = entry.getValue();
            String courseName = courseRegs.get(0).getCourse().getName();
            int count = courseRegs.size();

            BigDecimal commissionRate = BigDecimal.ZERO;
            Optional<SalaryConfigCommission> cfgOpt = salaryConfigCommissionRepository
                    .findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                            courseId, periodDate);
            if (cfgOpt.isPresent() && cfgOpt.get().getCommissionAmount() != null) {
                commissionRate = cfgOpt.get().getCommissionAmount();
            }

            BigDecimal subtotal = commissionRate.multiply(BigDecimal.valueOf(count));
            totalCommission = totalCommission.add(subtotal);

            items.add(SalaryDetailResponse.SalaryItemDto.builder()
                    .courseName(courseName)
                    .itemType("COMMISSION")
                    .itemTypeLabel("Hoa hồng tư vấn")
                    .vehicleType(null)
                    .quantity(count)
                    .unitRate(commissionRate)
                    .subtotal(subtotal)
                    .build());
        }

        return SalaryDetailResponse.builder()
                .userName(sale.getFullName())
                .userEmail(sale.getEmail())
                .role("SALE")
                .month(month)
                .year(year)
                .salaryItems(items)
                .totalTeachingSalary(BigDecimal.ZERO)
                .totalDatBonus(BigDecimal.ZERO)
                .totalCommission(totalCommission)
                .grandTotal(totalCommission)
                .unconfirmedVehicleSlots(0)
                .build();
    }

    // ─── EXCEL EXPORT ─────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public byte[] exportSalaryExcel(int month, int year, String userEmail, String role) {
        SalaryDetailResponse data = "SALE".equals(role)
                ? getSaleSalary(month, year, userEmail)
                : getInstructorSalary(month, year, userEmail);

        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet("Bảng Lương");

            // ── Styles ──────────────────────────────────────────────────────
            CellStyle titleStyle = workbook.createCellStyle();
            Font titleFont = workbook.createFont();
            titleFont.setBold(true);
            titleFont.setFontHeightInPoints((short) 14);
            titleStyle.setFont(titleFont);
            titleStyle.setAlignment(HorizontalAlignment.CENTER);

            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setBorderBottom(BorderStyle.THIN);
            headerStyle.setAlignment(HorizontalAlignment.CENTER);

            CellStyle totalStyle = workbook.createCellStyle();
            Font totalFont = workbook.createFont();
            totalFont.setBold(true);
            totalStyle.setFont(totalFont);
            totalStyle.setFillForegroundColor(IndexedColors.LIGHT_YELLOW.getIndex());
            totalStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            CellStyle moneyStyle = workbook.createCellStyle();
            DataFormat format = workbook.createDataFormat();
            moneyStyle.setDataFormat(format.getFormat("#,##0"));

            CellStyle totalMoneyStyle = workbook.createCellStyle();
            totalMoneyStyle.cloneStyleFrom(totalStyle);
            totalMoneyStyle.setDataFormat(format.getFormat("#,##0"));

            // ── Header block ─────────────────────────────────────────────────
            int rowIdx = 0;
            Row titleRow = sheet.createRow(rowIdx++);
            Cell titleCell = titleRow.createCell(0);
            titleCell.setCellValue("BẢNG LƯƠNG THÁNG " + month + "/" + year);
            titleCell.setCellStyle(titleStyle);
            sheet.addMergedRegion(new org.apache.poi.ss.util.CellRangeAddress(0, 0, 0, 5));

            Row nameRow = sheet.createRow(rowIdx++);
            nameRow.createCell(0).setCellValue("Họ tên: " + (data.getUserName() != null ? data.getUserName() : ""));
            sheet.addMergedRegion(new org.apache.poi.ss.util.CellRangeAddress(1, 1, 0, 2));

            Row roleRow = sheet.createRow(rowIdx++);
            roleRow.createCell(0).setCellValue("Vai trò: " + data.getRole());

            rowIdx++; // blank row

            // ── Table header ─────────────────────────────────────────────────
            String[] headers = {"STT", "Khóa học", "Loại khoản", "Loại xe", "Số lượng", "Đơn giá (đ)", "Thành tiền (đ)"};
            Row headerRow = sheet.createRow(rowIdx++);
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            // ── Data rows ─────────────────────────────────────────────────────
            int stt = 1;
            if (data.getSalaryItems() != null) {
                for (SalaryDetailResponse.SalaryItemDto item : data.getSalaryItems()) {
                    Row row = sheet.createRow(rowIdx++);
                    row.createCell(0).setCellValue(stt++);
                    row.createCell(1).setCellValue(item.getCourseName() != null ? item.getCourseName() : "");
                    row.createCell(2).setCellValue(item.getItemTypeLabel() != null ? item.getItemTypeLabel() : "");
                    row.createCell(3).setCellValue(item.getVehicleType() != null
                            ? (item.getVehicleType() == VehicleType.PRIVATE_VEHICLE ? "Xe Cá nhân" : "Xe Trung tâm")
                            : "—");
                    row.createCell(4).setCellValue(item.getQuantity());

                    Cell rateCell = row.createCell(5);
                    rateCell.setCellValue(item.getUnitRate() != null ? item.getUnitRate().doubleValue() : 0);
                    rateCell.setCellStyle(moneyStyle);

                    Cell subCell = row.createCell(6);
                    subCell.setCellValue(item.getSubtotal() != null ? item.getSubtotal().doubleValue() : 0);
                    subCell.setCellStyle(moneyStyle);
                }
            }

            // ── Total row ─────────────────────────────────────────────────────
            rowIdx++; // blank
            Row totalRow = sheet.createRow(rowIdx);
            totalRow.createCell(0).setCellValue("");
            Cell totalLabelCell = totalRow.createCell(5);
            totalLabelCell.setCellValue("TỔNG LƯƠNG:");
            totalLabelCell.setCellStyle(totalStyle);

            Cell totalValueCell = totalRow.createCell(6);
            totalValueCell.setCellValue(data.getGrandTotal() != null ? data.getGrandTotal().doubleValue() : 0);
            totalValueCell.setCellStyle(totalMoneyStyle);

            // ── Column widths ─────────────────────────────────────────────────
            int[] widths = {8, 35, 25, 18, 12, 20, 22};
            for (int i = 0; i < widths.length; i++) {
                sheet.setColumnWidth(i, widths[i] * 256);
            }

            workbook.write(out);
            return out.toByteArray();

        } catch (Exception e) {
            throw new RuntimeException("Lỗi xuất file Excel lương: " + e.getMessage(), e);
        }
    }

    // ─── Helper: lấy Course từ Booking (ưu tiên registration, fallback sang batch) ─
    private Course getCourseFromBooking(Booking booking) {
        if (booking.getEnrollment() != null && booking.getEnrollment().getCourse() != null) {
            return booking.getEnrollment().getCourse();
        }
        if (booking.getBatch() != null && booking.getBatch().getCourse() != null) {
            return booking.getBatch().getCourse();
        }
        return null;
    }
}
