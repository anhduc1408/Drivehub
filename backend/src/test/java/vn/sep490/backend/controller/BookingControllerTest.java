package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.request.BookingRequest;
import vn.sep490.backend.dto.response.BookingResponse;
import vn.sep490.backend.service.BookingService;

import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class BookingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private BookingService bookingService;

    @Test
    @WithMockUser(username = "learner")
    void createBooking_ValidRequest_Success() throws Exception {
        BookingRequest request = new BookingRequest(2, LocalDate.now().plusDays(7), 1);
        BookingResponse response = new BookingResponse(1L, 1, 2, "Inst", request.bookingDate(), request.timeSlot(), vn.sep490.backend.enums.BookingStatus.BOOKED);

        when(bookingService.bookPracticalLesson(any(BookingRequest.class), eq("learner"), any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/bookings")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Đăng ký thành công"));
    }

    @Test
    @WithMockUser(username = "learner")
    void cancelBooking_ValidRequest_Success() throws Exception {
        vn.sep490.backend.dto.request.CancelBookingRequest request = new vn.sep490.backend.dto.request.CancelBookingRequest("Có việc gia đình đột xuất");
        vn.sep490.backend.dto.response.CancelBookingResponse response = new vn.sep490.backend.dto.response.CancelBookingResponse(1L, 1L, "APPROVED", "Hủy lịch thành công");

        when(bookingService.cancelBooking(eq(1L), any(vn.sep490.backend.dto.request.CancelBookingRequest.class), eq("learner"))).thenReturn(response);

        mockMvc.perform(post("/api/v1/bookings/1/cancel")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Hủy lịch thành công"));
    }
}
