package com.example.theatre.controller;

import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.exception.GlobalExceptionHandler;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.service.TheatreService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TheatreController.class)
@Import(GlobalExceptionHandler.class)
class TheatreControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TheatreService theatreService;

    @Test
    void addBooking_returns201() throws Exception {
        when(theatreService.addBooking(any(TheatreBookingDTO.class))).thenReturn(sample(8, 2, "300.00"));

        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson(2)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bookingId").value(8))
                .andExpect(jsonPath("$.totalAmount").value(300.00));
    }

    @Test
    void getAllBookings_returns200() throws Exception {
        when(theatreService.getAllBookings()).thenReturn(List.of(sample(1, 2, "300.00")));

        mockMvc.perform(get("/api/v1/theatre-bookings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingId").value(1))
                .andExpect(jsonPath("$[0].movieName").value("Oppenheimer"));
    }

    @Test
    void getBookingById_returns200() throws Exception {
        when(theatreService.getBookingById(5)).thenReturn(sample(5, 1, "150.00"));

        mockMvc.perform(get("/api/v1/theatre-bookings/5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingId").value(5))
                .andExpect(jsonPath("$.customerName").value("Elena Vasquez"));
    }

    @Test
    void getBookingById_returns404WhenMissing() throws Exception {
        when(theatreService.getBookingById(44))
                .thenThrow(new ResourceNotFoundException("Theatre booking not found for id 44"));

        mockMvc.perform(get("/api/v1/theatre-bookings/44"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.path").value("/api/v1/theatre-bookings/44"))
                .andExpect(jsonPath("$.message").value("Theatre booking not found for id 44"));
    }

    @Test
    void updateBooking_returns200() throws Exception {
        when(theatreService.updateBooking(any(Integer.class), any(TheatreBookingDTO.class)))
                .thenReturn(sample(5, 4, "600.00"));

        mockMvc.perform(put("/api/v1/theatre-bookings/5")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson(4)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingId").value(5))
                .andExpect(jsonPath("$.seatsBooked").value(4));
    }

    @Test
    void cancelBooking_returns204() throws Exception {
        mockMvc.perform(delete("/api/v1/theatre-bookings/5"))
                .andExpect(status().isNoContent());

        verify(theatreService).cancelBooking(5);
    }

    @Test
    void getByShowDate_returns200() throws Exception {
        LocalDate showDate = LocalDate.of(2026, 11, 20);
        when(theatreService.getByShowDate(showDate)).thenReturn(List.of(sample(3, 5, "750.00")));

        mockMvc.perform(get("/api/v1/theatre-bookings/reports/date").param("showDate", "2026-11-20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingId").value(3));
    }

    @Test
    void getByMovie_returns200WithEmptyList() throws Exception {
        when(theatreService.getByMovie("Unknown")).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/theatre-bookings/reports/movie").param("movieName", "Unknown"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void getByCustomer_returns200() throws Exception {
        when(theatreService.getByCustomer("Elena Vasquez")).thenReturn(List.of(sample(1, 2, "300.00")));

        mockMvc.perform(get("/api/v1/theatre-bookings/reports/customer").param("customerName", "Elena Vasquez"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].customerName").value("Elena Vasquez"));
    }

    @Test
    void addBooking_returns400WhenSeatsAreInvalid() throws Exception {
        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson(0)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.fieldErrors.seatsBooked").value("Seats booked must be at least 1"));

        verify(theatreService, never()).addBooking(any());
    }

    private static String validJson(int seats) {
        String showDate = LocalDate.now().plusDays(7).toString();
        return """
                {
                  "customerName": "Elena Vasquez",
                  "movieName": "Oppenheimer",
                  "showDate": "%s",
                  "showTime": "18:30",
                  "seatsBooked": %d,
                  "totalAmount": 1.00
                }
                """.formatted(showDate, seats);
    }

    private static TheatreBookingDTO sample(int id, int seats, String total) {
        TheatreBookingDTO dto = new TheatreBookingDTO();
        dto.setBookingId(id);
        dto.setCustomerName("Elena Vasquez");
        dto.setMovieName("Oppenheimer");
        dto.setShowDate(LocalDate.now().plusDays(7));
        dto.setShowTime("18:30");
        dto.setSeatsBooked(seats);
        dto.setTotalAmount(new BigDecimal(total));
        return dto;
    }
}
