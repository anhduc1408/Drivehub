package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import vn.sep490.backend.dto.response.DashboardStatsResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.entity.Transaction;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.enums.TransactionStatus;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.repository.TransactionRepository;
import vn.sep490.backend.service.DashboardService;

import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.ss.util.CellRangeAddress;


import org.springframework.transaction.annotation.Transactional;


@Service
@RequiredArgsConstructor
@Slf4j
@PreAuthorize("hasRole('OWNER')")
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private final TransactionRepository transactionRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;

    @Override
    public DashboardStatsResponse getDashboardStats(LocalDate startDate, LocalDate endDate) {
        log.info("Fetching dashboard stats from {} to {}", startDate, endDate);

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(LocalTime.MAX);

        // Calculate duration and previous period dates
        long days = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        LocalDateTime prevStart = start.minusDays(days);
        LocalDateTime prevEnd = start.minusNanos(1);

        // Fetch data for current period
        List<Transaction> currentTransactions = transactionRepository.findSuccessTransactionsInPeriod(start, end);
        List<Enrollment> currentRegistrations = enrollmentRepository.findEnrollmentsInPeriod(start, end);

        // Fetch data for previous period
        List<Transaction> prevTransactions = transactionRepository.findSuccessTransactionsInPeriod(prevStart, prevEnd);
        List<Enrollment> prevRegistrations = enrollmentRepository.findEnrollmentsInPeriod(prevStart, prevEnd);

        // Calculate Revenue
        BigDecimal totalRevenue = currentTransactions.stream()
                .map(Transaction::getAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal prevRevenue = prevTransactions.stream()
                .map(Transaction::getAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        double revenueGrowth = calculateGrowth(totalRevenue, prevRevenue);

        // Calculate Enrollments
        long totalEnrollments = currentRegistrations.size();
        long prevEnrollments = prevRegistrations.size();
        double enrollmentGrowth = calculateGrowth(BigDecimal.valueOf(totalEnrollments),
                BigDecimal.valueOf(prevEnrollments));

        // Calculate Average Transaction Value
        BigDecimal averageTransactionValue = BigDecimal.ZERO;
        if (!currentTransactions.isEmpty()) {
            averageTransactionValue = totalRevenue.divide(BigDecimal.valueOf(currentTransactions.size()), 2,
                    RoundingMode.HALF_UP);
        }

        BigDecimal prevAverageTransactionValue = BigDecimal.ZERO;
        if (!prevTransactions.isEmpty()) {
            prevAverageTransactionValue = prevRevenue.divide(BigDecimal.valueOf(prevTransactions.size()), 2,
                    RoundingMode.HALF_UP);
        }

        double averageTransactionGrowth = calculateGrowth(averageTransactionValue, prevAverageTransactionValue);

        // Calculate Total Active Courses
        long totalCourses = courseRepository.countByStatusAndLiveCourseIsNull(CourseStatus.PUBLISHED);

        // Build Revenue By Period
        List<DashboardStatsResponse.RevenuePeriod> revenueByPeriod = buildRevenueByPeriod(currentTransactions,
                startDate, endDate);

        // Build Enrollments By Course
        List<DashboardStatsResponse.CourseEnrollment> enrollmentsByCourse = buildEnrollmentsByCourse(
                currentRegistrations);

        // Build Recent Registrations
        List<DashboardStatsResponse.RecentRegistration> recentRegistrations = buildRecentRegistrations(
                currentRegistrations, currentTransactions);

        return DashboardStatsResponse.builder()
                .totalRevenue(totalRevenue)
                .revenueGrowth(revenueGrowth)
                .totalEnrollments(totalEnrollments)
                .enrollmentGrowth(enrollmentGrowth)
                .averageTransactionValue(averageTransactionValue)
                .averageTransactionGrowth(averageTransactionGrowth)
                .totalCourses(totalCourses)
                .revenueByPeriod(revenueByPeriod)
                .enrollmentsByCourse(enrollmentsByCourse)
                .recentRegistrations(recentRegistrations)
                .build();
    }

    @Override
    public byte[] exportDashboardStatsExcel(LocalDate startDate, LocalDate endDate) {
        DashboardStatsResponse stats = getDashboardStats(startDate, endDate);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Báo cáo thống kê");
            sheet.setDisplayGridlines(true);

            // Styles
            Font titleFont = workbook.createFont();
            titleFont.setFontName("Calibri");
            titleFont.setFontHeightInPoints((short) 16);
            titleFont.setBold(true);

            CellStyle titleStyle = workbook.createCellStyle();
            titleStyle.setFont(titleFont);
            titleStyle.setAlignment(HorizontalAlignment.CENTER);

            Font sectionFont = workbook.createFont();
            sectionFont.setFontName("Calibri");
            sectionFont.setFontHeightInPoints((short) 12);
            sectionFont.setBold(true);

            CellStyle sectionStyle = workbook.createCellStyle();
            sectionStyle.setFont(sectionFont);

            Font headerFont = workbook.createFont();
            headerFont.setFontName("Calibri");
            headerFont.setFontHeightInPoints((short) 11);
            headerFont.setBold(true);

            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setAlignment(HorizontalAlignment.CENTER);
            setCellBorders(headerStyle);

            Font dataFont = workbook.createFont();
            dataFont.setFontName("Calibri");
            dataFont.setFontHeightInPoints((short) 11);

            CellStyle textStyle = workbook.createCellStyle();
            textStyle.setFont(dataFont);
            textStyle.setAlignment(HorizontalAlignment.LEFT);
            setCellBorders(textStyle);

            CellStyle centerStyle = workbook.createCellStyle();
            centerStyle.setFont(dataFont);
            centerStyle.setAlignment(HorizontalAlignment.CENTER);
            setCellBorders(centerStyle);

            CellStyle numericStyle = workbook.createCellStyle();
            numericStyle.setFont(dataFont);
            numericStyle.setAlignment(HorizontalAlignment.RIGHT);
            setCellBorders(numericStyle);

            CellStyle currencyStyle = workbook.createCellStyle();
            currencyStyle.setFont(dataFont);
            currencyStyle.setAlignment(HorizontalAlignment.RIGHT);
            currencyStyle.setDataFormat(workbook.createDataFormat().getFormat("#,##0\"đ\""));
            setCellBorders(currencyStyle);

            CellStyle percentStyle = workbook.createCellStyle();
            percentStyle.setFont(dataFont);
            percentStyle.setAlignment(HorizontalAlignment.RIGHT);
            percentStyle.setDataFormat(workbook.createDataFormat().getFormat("0.0\"%\""));
            setCellBorders(percentStyle);

            int rowIdx = 0;

            // Title Block
            Row titleRow = sheet.createRow(rowIdx++);
            Cell titleCell = titleRow.createCell(0);
            titleCell.setCellValue("BÁO CÁO THỐNG KÊ HOẠT ĐỘNG DRIVEHUB");
            titleCell.setCellStyle(titleStyle);
            sheet.addMergedRegion(new CellRangeAddress(0, 0, 0, 6));

            // Subtitles
            Row subRow1 = sheet.createRow(rowIdx++);
            subRow1.createCell(0).setCellValue("Thời gian báo cáo:");
            subRow1.createCell(1).setCellValue(startDate.format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) + " - " + endDate.format(DateTimeFormatter.ofPattern("dd/MM/yyyy")));

            Row subRow2 = sheet.createRow(rowIdx++);
            subRow2.createCell(0).setCellValue("Ngày xuất báo cáo:");
            subRow2.createCell(1).setCellValue(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss")));

            rowIdx++; // Empty row

            // Section: TỔNG QUAN CHỈ SỐ
            Row secRow1 = sheet.createRow(rowIdx++);
            Cell secCell1 = secRow1.createCell(0);
            secCell1.setCellValue("TỔNG QUAN CHỈ SỐ");
            secCell1.setCellStyle(sectionStyle);

            Row headRow1 = sheet.createRow(rowIdx++);
            String[] headers1 = {"Chỉ số", "Giá trị", "Tăng trưởng so với kỳ trước"};
            for (int i = 0; i < headers1.length; i++) {
                Cell cell = headRow1.createCell(i);
                cell.setCellValue(headers1[i]);
                cell.setCellStyle(headerStyle);
            }

            // Row: Tổng doanh thu
            Row r1 = sheet.createRow(rowIdx++);
            createCell(r1, 0, "Tổng doanh thu", textStyle);
            createCell(r1, 1, stats.getTotalRevenue(), currencyStyle);
            createCell(r1, 2, stats.getRevenueGrowth() / 100.0, percentStyle);

            // Row: Tổng học viên đăng ký
            Row r2 = sheet.createRow(rowIdx++);
            createCell(r2, 0, "Tổng học viên đăng ký", textStyle);
            createCell(r2, 1, stats.getTotalEnrollments(), numericStyle);
            createCell(r2, 2, stats.getEnrollmentGrowth() / 100.0, percentStyle);

            // Row: Giá trị giao dịch trung bình
            Row r3 = sheet.createRow(rowIdx++);
            createCell(r3, 0, "Giá trị giao dịch trung bình", textStyle);
            createCell(r3, 1, stats.getAverageTransactionValue(), currencyStyle);
            createCell(r3, 2, stats.getAverageTransactionGrowth() / 100.0, percentStyle);

            // Row: Tổng số khóa học hoạt động
            Row r4 = sheet.createRow(rowIdx++);
            createCell(r4, 0, "Tổng số khóa học hoạt động", textStyle);
            createCell(r4, 1, stats.getTotalCourses(), numericStyle);
            createCell(r4, 2, "-", centerStyle);

            rowIdx++; // Empty row

            // Section: THỐNG KÊ DOANH THU THEO THỜI GIAN
            Row secRow2 = sheet.createRow(rowIdx++);
            Cell secCell2 = secRow2.createCell(0);
            secCell2.setCellValue("THỐNG KÊ DOANH THU THEO THỜI GIAN");
            secCell2.setCellStyle(sectionStyle);

            Row headRow2 = sheet.createRow(rowIdx++);
            String[] headers2 = {"Thời gian", "Doanh thu"};
            for (int i = 0; i < headers2.length; i++) {
                Cell cell = headRow2.createCell(i);
                cell.setCellValue(headers2[i]);
                cell.setCellStyle(headerStyle);
            }

            for (DashboardStatsResponse.RevenuePeriod period : stats.getRevenueByPeriod()) {
                Row row = sheet.createRow(rowIdx++);
                createCell(row, 0, period.getLabel(), centerStyle);
                createCell(row, 1, period.getRevenue(), currencyStyle);
            }

            rowIdx++; // Empty row

            // Section: TỶ TRỌNG ĐĂNG KÝ THEO KHÓA HỌC
            Row secRow3 = sheet.createRow(rowIdx++);
            Cell secCell3 = secRow3.createCell(0);
            secCell3.setCellValue("TỶ TRỌNG ĐĂNG KÝ THEO KHÓA HỌC");
            secCell3.setCellStyle(sectionStyle);

            Row headRow3 = sheet.createRow(rowIdx++);
            String[] headers3 = {"Khóa học", "Số lượng đăng ký", "Tỷ lệ"};
            for (int i = 0; i < headers3.length; i++) {
                Cell cell = headRow3.createCell(i);
                cell.setCellValue(headers3[i]);
                cell.setCellStyle(headerStyle);
            }

            for (DashboardStatsResponse.CourseEnrollment enrollment : stats.getEnrollmentsByCourse()) {
                Row row = sheet.createRow(rowIdx++);
                createCell(row, 0, enrollment.getCourseName(), textStyle);
                createCell(row, 1, enrollment.getCount(), numericStyle);
                createCell(row, 2, enrollment.getPercentage() / 100.0, percentStyle);
            }

            rowIdx++; // Empty row

            // Section: DANH SÁCH ĐĂNG KÝ MỚI NHẤT
            Row secRow4 = sheet.createRow(rowIdx++);
            Cell secCell4 = secRow4.createCell(0);
            secCell4.setCellValue("DANH SÁCH ĐĂNG KÝ MỚI NHẤT");
            secCell4.setCellStyle(sectionStyle);

            Row headRow4 = sheet.createRow(rowIdx++);
            String[] headers4 = {"Mã đăng ký", "Học viên", "Số điện thoại", "Khóa học", "Chi nhánh", "Giá trị", "Trạng thái"};
            for (int i = 0; i < headers4.length; i++) {
                Cell cell = headRow4.createCell(i);
                cell.setCellValue(headers4[i]);
                cell.setCellStyle(headerStyle);
            }

            for (DashboardStatsResponse.RecentRegistration reg : stats.getRecentRegistrations()) {
                Row row = sheet.createRow(rowIdx++);
                createCell(row, 0, reg.getId(), centerStyle);
                createCell(row, 1, reg.getLearner(), textStyle);
                createCell(row, 2, reg.getPhone(), centerStyle);
                createCell(row, 3, reg.getCourse(), textStyle);
                createCell(row, 4, reg.getBranch(), textStyle);
                createCell(row, 5, reg.getValue(), currencyStyle);

                String statusText = "Chưa thanh toán";
                if ("PAID".equals(reg.getStatus())) {
                    statusText = "Đã thanh toán";
                } else if ("DEPOSIT".equals(reg.getStatus())) {
                    statusText = "Đặt cọc";
                }
                createCell(row, 6, statusText, centerStyle);
            }

            // Auto-size columns to fit content
            for (int i = 0; i < 7; i++) {
                sheet.autoSizeColumn(i);
                int currentWidth = sheet.getColumnWidth(i);
                sheet.setColumnWidth(i, Math.max(currentWidth + 1000, 3000));
            }

            workbook.write(baos);
            return baos.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate Excel report", e);
            throw new RuntimeException("Lỗi xuất báo cáo Excel: " + e.getMessage());
        }
    }

    private void setCellBorders(CellStyle style) {
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }

    private void createCell(Row row, int column, String value, CellStyle style) {
        Cell cell = row.createCell(column);
        cell.setCellValue(value);
        cell.setCellStyle(style);
    }

    private void createCell(Row row, int column, Double value, CellStyle style) {
        Cell cell = row.createCell(column);
        if (value != null) {
            cell.setCellValue(value);
        }
        cell.setCellStyle(style);
    }

    private void createCell(Row row, int column, Long value, CellStyle style) {
        Cell cell = row.createCell(column);
        if (value != null) {
            cell.setCellValue(value.doubleValue());
        }
        cell.setCellStyle(style);
    }

    private void createCell(Row row, int column, BigDecimal value, CellStyle style) {
        Cell cell = row.createCell(column);
        if (value != null) {
            cell.setCellValue(value.doubleValue());
        }
        cell.setCellStyle(style);
    }

    private double calculateGrowth(BigDecimal current, BigDecimal previous) {
        if (previous == null || previous.compareTo(BigDecimal.ZERO) == 0) {
            return current.compareTo(BigDecimal.ZERO) > 0 ? 100.0 : 0.0;
        }
        BigDecimal diff = current.subtract(previous);
        BigDecimal growth = diff.divide(previous, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100));
        return growth.doubleValue();
    }

    private List<DashboardStatsResponse.RevenuePeriod> buildRevenueByPeriod(List<Transaction> transactions,
            LocalDate startDate, LocalDate endDate) {
        long days = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        boolean groupByMonth = days > 31;

        Map<String, BigDecimal> groupedData = new HashMap<>();

        for (Transaction tx : transactions) {
            if (tx.getPaidAt() == null || tx.getAmount() == null)
                continue;
            LocalDate paidDate = tx.getPaidAt().toLocalDate();
            String key = groupByMonth
                    ? paidDate.format(DateTimeFormatter.ofPattern("yyyy-MM"))
                    : paidDate.format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

            groupedData.put(key, groupedData.getOrDefault(key, BigDecimal.ZERO).add(tx.getAmount()));
        }

        List<DashboardStatsResponse.RevenuePeriod> result = new ArrayList<>();
        LocalDate current = startDate;

        if (groupByMonth) {
            LocalDate endMonth = endDate.withDayOfMonth(1);
            LocalDate cursor = startDate.withDayOfMonth(1);
            while (!cursor.isAfter(endMonth)) {
                String key = cursor.format(DateTimeFormatter.ofPattern("yyyy-MM"));
                BigDecimal amount = groupedData.getOrDefault(key, BigDecimal.ZERO);
                result.add(new DashboardStatsResponse.RevenuePeriod(key, amount));
                cursor = cursor.plusMonths(1);
            }
        } else {
            while (!current.isAfter(endDate)) {
                String key = current.format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
                BigDecimal amount = groupedData.getOrDefault(key, BigDecimal.ZERO);
                result.add(new DashboardStatsResponse.RevenuePeriod(key, amount));
                current = current.plusDays(1);
            }
        }

        return result;
    }

    private List<DashboardStatsResponse.CourseEnrollment> buildEnrollmentsByCourse(List<Enrollment> registrations) {
        if (registrations.isEmpty()) {
            return Collections.emptyList();
        }

        Map<String, Long> countMap = registrations.stream()
                .filter(r -> r.getCourse() != null)
                .collect(Collectors.groupingBy(r -> r.getCourse().getName(), Collectors.counting()));

        long total = registrations.size();

        return countMap.entrySet().stream()
                .map(entry -> {
                    double percentage = (double) entry.getValue() / total * 100;
                    // round to 1 decimal
                    percentage = Math.round(percentage * 10) / 10.0;
                    return DashboardStatsResponse.CourseEnrollment.builder()
                            .courseName(entry.getKey())
                            .count(entry.getValue())
                            .percentage(percentage)
                            .build();
                })
                .sorted(Comparator.comparingLong(DashboardStatsResponse.CourseEnrollment::getCount).reversed())
                .collect(Collectors.toList());
    }

    private List<DashboardStatsResponse.RecentRegistration> buildRecentRegistrations(List<Enrollment> registrations,
            List<Transaction> transactions) {
        // Sort registrations by value (course totalCost desc, then createdAt desc)
        return registrations.stream()
                .sorted((r1, r2) -> {
                    BigDecimal v1 = r1.getCourse() != null && r1.getCourse().getTotalCost() != null
                            ? r1.getCourse().getTotalCost()
                            : BigDecimal.ZERO;
                    BigDecimal v2 = r2.getCourse() != null && r2.getCourse().getTotalCost() != null
                            ? r2.getCourse().getTotalCost()
                            : BigDecimal.ZERO;
                    int compVal = v2.compareTo(v1);
                    if (compVal != 0)
                        return compVal;
                    LocalDateTime t1 = r1.getCreatedAt() != null ? r1.getCreatedAt() : LocalDateTime.MIN;
                    LocalDateTime t2 = r2.getCreatedAt() != null ? r2.getCreatedAt() : LocalDateTime.MIN;
                    return t2.compareTo(t1);
                })
                .limit(10)
                .map(reg -> {
                    String learnerName = reg.getLearner() != null && reg.getLearner().getFullName() != null
                            ? reg.getLearner().getFullName()
                            : "Học viên";
                    String phone = reg.getLearner() != null && reg.getLearner().getPhone() != null
                            ? reg.getLearner().getPhone()
                            : "";
                    String courseName = reg.getCourse() != null ? reg.getCourse().getName() : "";
                    BigDecimal value = reg.getCourse() != null && reg.getCourse().getTotalCost() != null
                            ? reg.getCourse().getTotalCost()
                            : BigDecimal.ZERO;

                    // Branch fallback logic
                    String branch = "Trụ sở chính";
                    if (reg.getLearner() != null && reg.getLearner().getAddress() != null
                            && !reg.getLearner().getAddress().isBlank()) {
                        String addr = reg.getLearner().getAddress();
                        if (addr.toLowerCase().contains("quận 1") || addr.toLowerCase().contains("q1")) {
                            branch = "CN Quận 1";
                        } else if (addr.toLowerCase().contains("tân bình")) {
                            branch = "CN Tân Bình";
                        } else if (addr.toLowerCase().contains("thủ đức")) {
                            branch = "CN Thủ Đức";
                        } else if (addr.toLowerCase().contains("quận 7") || addr.toLowerCase().contains("q7")) {
                            branch = "CN Quận 7";
                        } else {
                            // Take city/district if available or just use full address truncated
                            branch = addr.length() > 20 ? addr.substring(0, 17) + "..." : addr;
                        }
                    }

                    // Determine payment status: check sum of PAID transactions for this
                    // registration
                    BigDecimal paidSum = transactions.stream()
                            .filter(t -> t.getEnrollment() != null
                                    && Objects.equals(t.getEnrollment().getEnrollmentId(), reg.getEnrollmentId()))
                            .map(Transaction::getAmount)
                            .filter(Objects::nonNull)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);

                    String status = "UNPAID";
                    if (paidSum.compareTo(BigDecimal.ZERO) > 0) {
                        if (value.compareTo(BigDecimal.ZERO) > 0 && paidSum.compareTo(value) >= 0) {
                            status = "PAID";
                        } else {
                            status = "DEPOSIT";
                        }
                    }

                    return DashboardStatsResponse.RecentRegistration.builder()
                            .id(reg.getEnrollmentId())
                            .learner(learnerName)
                            .phone(phone)
                            .course(courseName)
                            .branch(branch)
                            .value(value)
                            .status(status)
                            .build();
                })
                .collect(Collectors.toList());
    }
}
