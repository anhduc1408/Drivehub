// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\exception\ErrorCode.java
package vn.sep490.backend.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

@Getter
public enum ErrorCode {

        UNCATEGORIZED_EXCEPTION(9999, "Lỗi không xác định", HttpStatus.INTERNAL_SERVER_ERROR),

        INVALID_KEY(1001, "Khóa không hợp lệ", HttpStatus.BAD_REQUEST),

        USER_EXISTED(1002, "Người dùng đã tồn tại", HttpStatus.BAD_REQUEST),

        USERNAME_INVALID(1003, "Tên đăng nhập phải có ít nhất 3 ký tự", HttpStatus.BAD_REQUEST),

        INVALID_PASSWORD(1004, "Mật khẩu phải có ít nhất 8 ký tự", HttpStatus.BAD_REQUEST),

        USER_NOT_EXISTED(1005, "Người dùng không tồn tại", HttpStatus.NOT_FOUND),

        UNAUTHENTICATED(1006, "Chưa xác thực", HttpStatus.UNAUTHORIZED),

        UNAUTHORIZED(1007, "Bạn không có quyền truy cập", HttpStatus.FORBIDDEN),

        INVALID_EMAIL(1008, "Email không đúng định dạng", HttpStatus.BAD_REQUEST),

        INVALID_PHONE(1009, "Số điện thoại chỉ được chứa chữ số", HttpStatus.BAD_REQUEST),

        PERMISSION_EXISTED(1010, "Quyền đã tồn tại", HttpStatus.BAD_REQUEST),

        PERMISSION_NOT_EXISTED(1011, "Quyền không tồn tại", HttpStatus.NOT_FOUND),

        ROLE_EXISTED(1012, "Vai trò đã tồn tại", HttpStatus.BAD_REQUEST),

        ROLE_NOT_EXISTED(1013, "Vai trò không tồn tại", HttpStatus.NOT_FOUND),
        INVALID_ROLE_COMBINATION(1058, "Không thể kết hợp vai trò USER với các vai trò khác", HttpStatus.BAD_REQUEST),
        ROLE_REQUIRED(1059, "Vui lòng chọn ít nhất một vai trò", HttpStatus.BAD_REQUEST),

        POLICY_EXISTED(1014, "Chính sách đã tồn tại", HttpStatus.BAD_REQUEST),

        POLICY_NOT_EXISTED(1015, "Chính sách không tồn tại", HttpStatus.NOT_FOUND),

        RULE_EXISTED(1016, "Luật đã tồn tại", HttpStatus.BAD_REQUEST),

        RULE_NOT_EXISTED(1017, "Luật không tồn tại", HttpStatus.NOT_FOUND),

        FAQ_NOT_EXISTED(1020, "FAQ không tồn tại", HttpStatus.NOT_FOUND),

        OTP_INVALID(1018, "Mã OTP không hợp lệ", HttpStatus.BAD_REQUEST),

        OTP_EXPIRED(1019, "Mã OTP đã hết hạn", HttpStatus.BAD_REQUEST),

        PASSWORD_NOT_MATCH(1021, "Mật khẩu không khớp", HttpStatus.BAD_REQUEST),

        EXAM_LOCATION_NOT_FOUND(1022, "Sân thi không tồn tại", HttpStatus.NOT_FOUND),
        EXAM_LOCATION_EXISTED(1023, "Tên sân thi đã tồn tại", HttpStatus.CONFLICT),
        EXAM_LOCATION_IMAGE_INVALID(1024, "Định dạng ảnh không hỗ trợ hoặc dung lượng vượt quá 5MB",
                        HttpStatus.BAD_REQUEST),
        EXAM_LOCATION_MAP_URL_INVALID(1025, "Đường dẫn bản đồ không hợp lệ", HttpStatus.BAD_REQUEST),
        EXAM_LOCATION_NAME_REQUIRED(1026, "Tên sân thi không được để trống", HttpStatus.BAD_REQUEST),
        EXAM_LOCATION_NAME_MAX_LENGTH(1027, "Tên sân thi không vượt quá 100 ký tự", HttpStatus.BAD_REQUEST),
        EXAM_LOCATION_ADDRESS_REQUIRED(1028, "Vui lòng nhập địa chỉ sân thi", HttpStatus.BAD_REQUEST),
        EXAM_LOCATION_ADDRESS_MAX_LENGTH(1029, "Địa chỉ sân thi không vượt quá 255 ký tự", HttpStatus.BAD_REQUEST),
        NOTIFICATION_NOT_FOUND(1030, "Thông báo không tồn tại", HttpStatus.NOT_FOUND),

        NO_RECIPIENTS_FOUND(1031, "Không tìm thấy người nhận thông báo", HttpStatus.BAD_REQUEST),

        UPLOAD_FAILED(1040, "Đẩy ảnh lên Cloudinary thất bại", HttpStatus.INTERNAL_SERVER_ERROR),
        FILE_EMPTY(1041, "File upload không được để trống", HttpStatus.BAD_REQUEST),
        USER_NOT_REGISTERED_YET(1042, "Tài khoản chưa được đăng ký trong hệ thống", HttpStatus.NOT_FOUND),

        PAYMENT_PLAN_NOT_FOUND(1050, "Kỳ hạn học phí không tồn tại", HttpStatus.NOT_FOUND),
        PAYMENT_ALREADY_PAID(1051, "Kỳ hạn này đã được thanh toán trước đó", HttpStatus.BAD_REQUEST),
        PAYOS_CONNECTION_ERROR(1052, "Lỗi kết nối tới cổng thanh toán PayOS", HttpStatus.INTERNAL_SERVER_ERROR),
        TRANSACTION_NOT_FOUND(1053, "Giao dịch không tồn tại", HttpStatus.NOT_FOUND),
        PAYOS_SIGNATURE_INVALID(1054, "Chữ ký webhook từ PayOS không hợp lệ", HttpStatus.BAD_REQUEST),
        PAYMENT_REGISTRATION_NOT_FOUND(1055, "Hồ sơ đăng ký học không tồn tại", HttpStatus.NOT_FOUND),
        TRANSACTION_ALREADY_PROCESSED(1056, "Giao dịch này đã được xử lý", HttpStatus.BAD_REQUEST),
        BOOKING_WINDOW_CLOSED(1022, "Hệ thống chỉ mở đăng ký cho tuần tới sau 18h30 Thứ Bảy.", HttpStatus.FORBIDDEN),

        INELIGIBLE_ACCOUNT(1023, "Tài khoản chưa đủ điều kiện đăng ký thực hành.", HttpStatus.BAD_REQUEST),

        VEHICLE_CATEGORY_MISMATCH(1024, "Hạng xe bạn chọn không khớp với hồ sơ đăng ký.", HttpStatus.BAD_REQUEST),

        INSUFFICIENT_HOURS(1025, "Quỹ giờ thực hành của bạn không đủ để đăng ký ca học này.", HttpStatus.BAD_REQUEST),

        SCHEDULE_CONFLICT(1026, "Bạn đã có lịch học trùng với khoảng thời gian này.", HttpStatus.CONFLICT),

        SLOT_ALREADY_BOOKED(1027, "Ca học vừa có người nhanh tay hơn đăng ký, vui lòng chọn ca khác.",
                        HttpStatus.CONFLICT),

        LESSON_NOT_FOUND(1044, "Không tìm thấy ca học", HttpStatus.NOT_FOUND),
        LESSON_NOT_OWNED(1045, "Không phải chủ sở hữu ca học", HttpStatus.BAD_REQUEST),
        INVALID_LESSON_STATUS(1046, "Trạng thái ca học không hợp lệ để thực hiện thao tác", HttpStatus.BAD_REQUEST),
        CANCEL_REASON_INVALID_LENGTH(1047, "Lý do hủy lịch phải từ 10 đến 500 ký tự", HttpStatus.UNPROCESSABLE_ENTITY),
        LESSON_STATE_CONFLICT(1048, "Ca học đã thay đổi trạng thái, thao tác thất bại", HttpStatus.CONFLICT),
        REJECT_REASON_REQUIRED(1049, "Vui lòng nhập lý do từ chối", HttpStatus.BAD_REQUEST),
        CANCEL_REQUEST_NOT_FOUND(1056, "Không tìm thấy yêu cầu hủy", HttpStatus.NOT_FOUND),
        CANCEL_REQUEST_NOT_PENDING(1057, "Yêu cầu này không còn hiệu lực", HttpStatus.UNPROCESSABLE_ENTITY),
        LATE_PAYMENT_PLAN_NOT_FOUND(1060, "Kỳ hạn học phí không tồn tại", HttpStatus.NOT_FOUND),
        LATE_PAYMENT_NOT_OWNED(1061, "Kỳ hạn học phí không thuộc về tài khoản của bạn", HttpStatus.FORBIDDEN),
        LATE_PAYMENT_REQUEST_PENDING(1062, "Đang có yêu cầu gia hạn kỳ phí này chờ xử lý", HttpStatus.CONFLICT),
        LATE_PAYMENT_ALREADY_PAID(1063, "Kỳ hạn này đã được thanh toán, không thể gia hạn", HttpStatus.BAD_REQUEST),
        LATE_PAYMENT_DATE_INVALID(1064,
                        "Hạn thanh toán mới phải ở tương lai, sau hạn thanh toán cũ và không vượt quá 30 ngày kể từ hạn cũ",
                        HttpStatus.BAD_REQUEST),
        LATE_PAYMENT_REQUEST_NOT_FOUND(1065, "Yêu cầu gia hạn không tồn tại", HttpStatus.NOT_FOUND),
        LATE_PAYMENT_REQUEST_NOT_PENDING(1066, "Yêu cầu gia hạn này đã được xử lý trước đó", HttpStatus.BAD_REQUEST),
        LECTURER_SCHEDULE_LOCKED(1067,
                        "Lịch của tuần học này đã khóa (chỉ được thay đổi trước 18h30 Thứ Bảy của tuần trước).",
                        HttpStatus.FORBIDDEN),
        ATTENDANCE_NOT_STARTED(1068, "Chỉ được phép điểm danh khi ca học đã bắt đầu.", HttpStatus.BAD_REQUEST),
        LECTURER_REPORT_LATE_EXPIRED(1069, "Không thể báo muộn cho ca học đã kết thúc.", HttpStatus.BAD_REQUEST),
        FEEDBACK_ALREADY_EXISTS(1070, "Bạn đã đánh giá ca học này rồi.", HttpStatus.CONFLICT),
        BOOKING_NOT_COMPLETED(1071, "Chỉ được đánh giá ca học khi đã hoàn thành và được điểm danh.",
                        HttpStatus.BAD_REQUEST),
        FEEDBACK_NOT_FOUND(1072, "Đánh giá không tồn tại.", HttpStatus.NOT_FOUND),
        RECEIVER_NOT_INSTRUCTOR(1080, "Người nhận yêu cầu không phải là giảng viên.", HttpStatus.BAD_REQUEST),
        CANNOT_SWAP_WITH_SELF(1081, "Bạn không thể tự đổi lịch với chính mình.", HttpStatus.BAD_REQUEST),
        SWAP_REQUEST_EXISTS(1082, "Đã tồn tại yêu cầu đổi lịch cho thời gian này.", HttpStatus.CONFLICT),
        INVALID_SWAP_TYPE(1083, "Loại đổi lịch không hợp lệ.", HttpStatus.BAD_REQUEST),
        USER_INACTIVE(1060, "Tài khoản của bạn đã bị vô hiệu hóa", HttpStatus.FORBIDDEN),
        CANNOT_INACTIVATE_SELF(1061, "Bạn không thể tự khóa tài khoản của chính mình", HttpStatus.BAD_REQUEST),
        USER_ALREADY_INACTIVE(1062, "Tài khoản này đã bị vô hiệu hóa", HttpStatus.BAD_REQUEST),
        USER_ALREADY_ACTIVE(1063, "Tài khoản này đã ở trạng thái hoạt động", HttpStatus.BAD_REQUEST),

        HOLIDAY_EXISTED(1070, "Ngày lễ đã tồn tại", HttpStatus.BAD_REQUEST),

        HOLIDAY_NOT_EXISTED(1071, "Ngày lễ không tồn tại", HttpStatus.NOT_FOUND),

        HOLIDAY_INVALID_DATE(1072, "Ngày kết thúc kỳ nghỉ phải muộn hơn hoặc bằng ngày bắt đầu",
                        HttpStatus.BAD_REQUEST),

        COURSE_NAME_DUPLICATED(10022, "Tên khóa học đã tồn tại", HttpStatus.CONFLICT),

        COURSE_NOT_FOUND(10023, "Không tìm thấy khóa học", HttpStatus.NOT_FOUND),

        // UC-07 Enroll in Course
        INTERNAL_STAFF_CANNOT_ENROLL(10024, "Tài khoản nhân viên không được phép mua khóa học.", HttpStatus.FORBIDDEN),
        ALREADY_ENROLLED_OR_PENDING(10025, "Bạn đang có giao dịch/khóa học đang được xử lý.", HttpStatus.CONFLICT),
        COURSE_VERSION_MISMATCH(10026, "Khóa học vừa được cập nhật cấu trúc/giá. Hệ thống đang tải lại trang...",
                        HttpStatus.CONFLICT),
        EMAIL_ALREADY_EXISTS(10027, "Email đã tồn tại, vui lòng đăng nhập.", HttpStatus.CONFLICT),

        PHONE_ALREADY_EXISTS(10028, "Số điện thoại đã tồn tại, vui lòng sử dụng số khác.", HttpStatus.CONFLICT),
        CONCURRENT_REGISTRATION_CONFLICT(10029, "Xung đột giao dịch, email này vừa được đăng ký. Vui lòng tải lại trang.", HttpStatus.CONFLICT),
        CATEGORY_ALREADY_REGISTERED(10030, "Bạn đã đăng ký khóa học thuộc hạng xe này rồi.", HttpStatus.CONFLICT),
        INVALID_INSTALLMENT_SEQUENCE(10031, "Bạn phải chọn các đợt thanh toán theo đúng thứ tự liên tiếp", HttpStatus.BAD_REQUEST),
        INVALID_REQUEST(10032, "Yêu cầu không hợp lệ", HttpStatus.BAD_REQUEST),
        
        // Profile Management
        PROFILE_NOT_FOUND(1201, "Hồ sơ không tồn tại", HttpStatus.NOT_FOUND),
        PROFILE_CONCURRENCY_CONFLICT(1202, "Dữ liệu hồ sơ vừa bị thay đổi. Vui lòng làm mới trang.", HttpStatus.CONFLICT),
        PROFILE_REVOCATION_LOCKED(1203, "Hồ sơ đã được xử lý hoặc xếp lớp. Không thể thu hồi.", HttpStatus.FORBIDDEN),
        PROFILE_STATUS_INVALID(1204, "Trạng thái hồ sơ không hợp lệ để thực hiện thao tác này.", HttpStatus.BAD_REQUEST),
        SALE_NOT_FOUND(1205, "Không tìm thấy nhân viên Sale", HttpStatus.NOT_FOUND),
        SALE_INACTIVE(1206, "Nhân viên Sale không hoạt động", HttpStatus.BAD_REQUEST),

        LEARNING_LOCATION_NOT_FOUND(1090, "Địa điểm học không tồn tại", HttpStatus.NOT_FOUND),
        LEARNING_LOCATION_EXISTED(1091, "Tên sân tập đã tồn tại", HttpStatus.CONFLICT),
        INSTRUCTOR_PROFILE_NOT_FOUND(1092, "Không tìm thấy hồ sơ giảng viên", HttpStatus.NOT_FOUND),
        INSTRUCTOR_ALREADY_ASSIGNED(1093, "Giảng viên đã được gán vào địa điểm khác cho hạng bằng này", HttpStatus.CONFLICT),
        DAT_REQUEST_ALREADY_PENDING(1100, "Đang có yêu cầu xác nhận DAT Đường Trường chờ phê duyệt cho học viên này", HttpStatus.CONFLICT),
        DAT_REQUEST_ALREADY_APPROVED(1101, "Yêu cầu xác nhận DAT Đường Trường đã được phê duyệt trước đó", HttpStatus.BAD_REQUEST),
        REGISTRATION_NOT_FOUND(1102, "Học viên chưa đăng ký khóa học nào hoặc đăng ký không tồn tại", HttpStatus.NOT_FOUND),
        DAT_REQUEST_NOT_FOUND(1103, "Yêu cầu xác nhận DAT không tồn tại", HttpStatus.NOT_FOUND),
        DAT_REQUEST_NOT_PENDING(1104, "Yêu cầu xác nhận DAT này không còn ở trạng thái chờ duyệt", HttpStatus.BAD_REQUEST),
        INVALID_MORNING_SHIFT(1094, "Ca học sáng không hợp lệ (phải từ 6h đến 12h, bắt đầu trước kết thúc)", HttpStatus.BAD_REQUEST),
        INVALID_AFTERNOON_SHIFT(1095, "Ca học chiều không hợp lệ (phải từ 13h đến 18h, bắt đầu trước kết thúc)", HttpStatus.BAD_REQUEST),
        UNPAID_PREVIOUS_INSTALLMENT(1105, "Vui lòng hoàn thành thanh toán đợt học phí trước đó trước khi thanh toán đợt tiếp theo.", HttpStatus.BAD_REQUEST),
        PROGRESS_SETTING_NOT_FOUND(1106, "Không tìm thấy tiến trình học", HttpStatus.NOT_FOUND),
        BLOG_NOT_EXISTED(1110, "Bài viết không tồn tại", HttpStatus.NOT_FOUND),
        BLOG_EDIT_DENIED(1111, "Bạn chỉ có quyền chỉnh sửa bài viết do chính mình tạo ra", HttpStatus.FORBIDDEN),
        BLOG_IMAGE_INVALID(1112, "File ảnh bìa không hợp lệ hoặc vượt quá 5MB", HttpStatus.BAD_REQUEST),
        BLOG_FIELDS_REQUIRED(1113, "Vui lòng nhập đầy đủ Tiêu đề, Danh mục và Nội dung bài viết", HttpStatus.BAD_REQUEST),
        LEAD_NOT_FOUND(1120, "Hồ sơ khách hàng tiềm năng không tồn tại", HttpStatus.NOT_FOUND),
        LEAD_ACCESS_DENIED(1121, "Bạn không có quyền truy cập hồ sơ khách hàng này", HttpStatus.FORBIDDEN),
        LEAD_REVERT_STATUS_NOT_ALLOWED(1122, "Không thể chuyển trạng thái khách hàng về Mới sau khi đã được xử lý", HttpStatus.BAD_REQUEST),
        LEAD_NOTE_REQUIRED(1123, "Vui lòng nhập lý do hoặc nội dung ghi chú tư vấn", HttpStatus.BAD_REQUEST),
        LEAD_SPAM_PROTECTION(1124, "Bạn đã gửi yêu cầu tư vấn, vui lòng chờ đợi phản hồi từ chúng tôi.", HttpStatus.BAD_REQUEST),
        LEAD_NAME_REQUIRED(1125, "Tên khách hàng không được để trống", HttpStatus.BAD_REQUEST),
        LEAD_PHONE_REQUIRED(1126, "Số điện thoại không được để trống", HttpStatus.BAD_REQUEST),
        LEAD_COURSE_REQUIRED(1127, "Vui lòng chọn khóa học quan tâm", HttpStatus.BAD_REQUEST),
        COMPLAINT_NOT_FOUND(1131, "Đơn khiếu nại không tồn tại", HttpStatus.NOT_FOUND),
        COMPLAINT_CONCURRENCY_CONFLICT(1132, "Đơn này đã được xử lý trước đó bởi người khác. Vui lòng tải lại trang", HttpStatus.CONFLICT),
        VEHICLE_TYPE_REQUEST_PENDING(1140, "Đang có yêu cầu loại xe chờ phê duyệt cho buổi dạy này", HttpStatus.CONFLICT),
        VEHICLE_TYPE_REQUEST_NOT_FOUND(1141, "Yêu cầu xác nhận loại xe không tồn tại", HttpStatus.NOT_FOUND),
        VEHICLE_TYPE_REQUEST_NOT_PENDING(1142, "Yêu cầu xác nhận loại xe này không còn ở trạng thái chờ duyệt", HttpStatus.BAD_REQUEST),

        // UC-59: Search by health checkup date range
        MEDICAL_DATE_RANGE_EXCEEDED(2001, "Phạm vi tìm kiếm tối đa là 90 ngày", HttpStatus.BAD_REQUEST),
        MEDICAL_FROM_DATE_AFTER_TO_DATE(2002, "Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc", HttpStatus.BAD_REQUEST),

        // UC-60: Search by email or phone number
        MEDICAL_SEARCH_KEYWORD_INVALID(2003, "Định dạng Email hoặc Số điện thoại không hợp lệ", HttpStatus.BAD_REQUEST),

        // UC-61: Bulk update medical status
        ENROLLMENT_NOT_FOUND(2010, "Hồ sơ đăng ký không tồn tại", HttpStatus.NOT_FOUND),
        MEDICAL_STATUS_LOCKED(2011, "Không thể thay đổi trạng thái học viên đã xếp lịch thi", HttpStatus.CONFLICT),
        MEDICAL_CONCURRENCY_CONFLICT(2012, "Hồ sơ đã bị thay đổi bởi người khác. Vui lòng tải lại trang!", HttpStatus.CONFLICT),
        MEDICAL_IDEMPOTENT_DUPLICATE(2013, "Yêu cầu trùng lặp được bỏ qua", HttpStatus.OK),

        // ─── Batch / Class Management ──────────────────────────────────────
        BATCH_NOT_FOUND(1300, "Không tìm thấy lớp học", HttpStatus.NOT_FOUND),
        BATCH_NAME_DUPLICATED(1301, "Tên lớp đã tồn tại trong hệ thống", HttpStatus.CONFLICT),
        BATCH_VERSION_MISMATCH(1302, "Dữ liệu vừa bị thay đổi bởi luồng khác. Vui lòng tải lại trang.", HttpStatus.CONFLICT),
        BATCH_INVALID_STATUS(1303, "Trạng thái lớp học không hợp lệ để thực hiện thao tác này", HttpStatus.BAD_REQUEST),
        BATCH_INVALID_DATE_RANGE(1304, "Ngày kết thúc phải sau ngày bắt đầu", HttpStatus.BAD_REQUEST),
        BATCH_COURSE_NOT_ACTIVE(1305, "Khóa học phải ở trạng thái hoạt động", HttpStatus.BAD_REQUEST),
        BATCH_EXAM_LOCATION_NOT_ACTIVE(1306, "Địa điểm thi phải ở trạng thái hoạt động", HttpStatus.BAD_REQUEST),
        BATCH_NOT_OWNER(1307, "Bạn không có quyền thực hiện hành động này", HttpStatus.FORBIDDEN),
        BATCH_CAPACITY_EXCEEDED(1308, "Lớp đã đủ sĩ số, không thể thêm học viên", HttpStatus.UNPROCESSABLE_ENTITY),
        BATCH_CAPACITY_BELOW_CURRENT(1309, "Sĩ số mới không được nhỏ hơn số học viên hiện tại trong lớp", HttpStatus.BAD_REQUEST),
        BATCH_PENDING_UPDATE_EXISTS(1310, "Đang có yêu cầu chờ Owner phê duyệt, không thể tạo thêm yêu cầu mới", HttpStatus.CONFLICT),
        BATCH_LOCK_CONFIRM_MISMATCH(1311, "Chuỗi xác nhận không khớp với tên lớp", HttpStatus.BAD_REQUEST),
        BATCH_LOCK_MISSING_EXAM_LOCATION(1312, "Không thể chốt lớp khi chưa có Sân thi", HttpStatus.BAD_REQUEST),
        BATCH_LOCK_TIMEOUT(1313, "Hệ thống đang xử lý dữ liệu của lớp này. Vui lòng thử lại sau.", HttpStatus.SERVICE_UNAVAILABLE),
        BATCH_REJECT_REASON_REQUIRED(1314, "Vui lòng nhập lý do từ chối", HttpStatus.BAD_REQUEST),
        BATCH_LEARNER_NOT_ELIGIBLE(1315, "Học viên không đủ điều kiện để xếp vào lớp này", HttpStatus.BAD_REQUEST),
        BATCH_DATE_IN_PAST(1316, "Không được chọn ngày trong quá khứ", HttpStatus.BAD_REQUEST);

        ErrorCode(int code, String message, HttpStatusCode statusCode) {
                this.code = code;
                this.message = message;
                this.statusCode = statusCode;
        }

        private final int code;
        private final String message;
        private final HttpStatusCode statusCode;
}