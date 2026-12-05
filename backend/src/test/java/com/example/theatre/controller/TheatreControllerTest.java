package com.example.theatre.controller;

import com.example.theatre.dto.BookedSeatDTO;
import com.example.theatre.dto.SeatAvailabilityDTO;
import com.example.theatre.dto.SeatCategoryDTO;
import com.example.theatre.dto.SeatLayoutDTO;
import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.exception.GlobalExceptionHandler;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.exception.SeatAlreadyBookedException;
import com.example.theatre.service.TheatreService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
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
        when(theatreService.addBooking(any(TheatreBookingDTO.class)))
                .thenReturn(sample(8, List.of("A1", "A2"), "300.00"));

        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Elena", "[\"A1\", \"A2\"]")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bookingId").value(8))
                .andExpect(jsonPath("$.seatsBooked").value(2))
                .andExpect(jsonPath("$.totalAmount").value(300.00))
                .andExpect(jsonPath("$.seatCodes[0]").value("A1"));
    }

    @Test
    void getAllBookings_returns200() throws Exception {
        when(theatreService.getAllBookings()).thenReturn(List.of(sample(1, List.of("A1", "A2"), "300.00")));

        mockMvc.perform(get("/api/v1/theatre-bookings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingId").value(1))
                .andExpect(jsonPath("$[0].movieName").value("Oppenheimer"));
    }

    @Test
    void getBookingById_returns200() throws Exception {
        when(theatreService.getBookingById(5)).thenReturn(sample(5, List.of("A1"), "150.00"));

        mockMvc.perform(get("/api/v1/theatre-bookings/5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingId").value(5))
                .andExpect(jsonPath("$.customerName").value("Elena"));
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
                .thenReturn(sample(5, List.of("C1", "C2"), "500.00"));

        mockMvc.perform(put("/api/v1/theatre-bookings/5")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Elena", "[\"C1\", \"C2\"]")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingId").value(5))
                .andExpect(jsonPath("$.seatsBooked").value(2))
                .andExpect(jsonPath("$.totalAmount").value(500.00));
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
        when(theatreService.getByShowDate(showDate))
                .thenReturn(List.of(sample(3, List.of("A1", "A2"), "300.00")));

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
        when(theatreService.getByCustomer("Elena")).thenReturn(List.of(sample(1, List.of("A1", "A2"), "300.00")));

        mockMvc.perform(get("/api/v1/theatre-bookings/reports/customer").param("customerName", "Elena"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].customerName").value("Elena"));
    }

    @Test
    void addBooking_returns400WhenSeatCodesEmpty() throws Exception {
        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Elena", "[]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.fieldErrors.seatCodes").value("At least one seat must be selected"));

        verify(theatreService, never()).addBooking(any());
    }

    @Test
    void addBooking_returns400WhenCustomerNameContainsDigits() throws Exception {
        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Elena123", "[\"A1\"]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.customerName")
                        .value("Customer name must contain only English letters A-Z or a-z and single spaces between words"));

        verify(theatreService, never()).addBooking(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Musab Ahmad", "Elena Vasquez", "Mohammed Ahamed Raza", "Elena"})
    void addBooking_acceptsValidCustomerNameFormats(String customerName) throws Exception {
        TheatreBookingDTO created = sample(9, List.of("A1"), "150.00");
        created.setCustomerName(customerName);
        when(theatreService.addBooking(any(TheatreBookingDTO.class))).thenReturn(created);

        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson(customerName, "[\"A1\"]")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerName").value(customerName));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "Musab123", "Musab_Ahmad", "Musab@Ahmad", "O'Connor",
            "Anne-Marie", "Musab.Ahmad", " Musab Ahmad", "Musab Ahmad ", "Musab  Ahmad"
    })
    void addBooking_returns400ForInvalidCustomerNameFormats(String customerName) throws Exception {
        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson(customerName, "[\"A1\"]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.customerName")
                        .value("Customer name must contain only English letters A-Z or a-z and single spaces between words"));

        verify(theatreService, never()).addBooking(any());
    }

    @Test
    void updateBooking_returns400ForInvalidCustomerNameFormat() throws Exception {
        mockMvc.perform(put("/api/v1/theatre-bookings/5")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Anne-Marie", "[\"A1\"]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.customerName")
                        .value("Customer name must contain only English letters A-Z or a-z and single spaces between words"));

        verify(theatreService, never()).updateBooking(any(), any());
    }

    @Test
    void addBooking_returns409WhenSeatAlreadyBooked() throws Exception {
        when(theatreService.addBooking(any(TheatreBookingDTO.class)))
                .thenThrow(SeatAlreadyBookedException.forSeats(List.of("A1")));

        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Elena", "[\"A1\"]")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.message").value("Seat A1 is already booked for this show"));
    }

    @Test
    void addBooking_returns409WhenCommitTimeUniqueSeatConstraintViolated() throws Exception {
        when(theatreService.addBooking(any(TheatreBookingDTO.class)))
                .thenThrow(new DataIntegrityViolationException(
                        "could not execute statement",
                        new RuntimeException("Duplicate entry 'Oppenheimer-2026-12-10-18:30-A1' for key 'BookingSeats.uk_show_seat'")));

        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Elena", "[\"A1\"]")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"));
    }

    @Test
    void addBooking_returns500ForUnrelatedDataIntegrityViolation() throws Exception {
        when(theatreService.addBooking(any(TheatreBookingDTO.class)))
                .thenThrow(new DataIntegrityViolationException(
                        "could not execute statement",
                        new RuntimeException("Cannot add or update a child row: fk_booking_seats_category")));

        mockMvc.perform(post("/api/v1/theatre-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson("Elena", "[\"A1\"]")))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").value("An unexpected error occurred"));
    }

    @Test
    void getMovies_returns200() throws Exception {
        when(theatreService.getMovies()).thenReturn(List.of("Inception", "Oppenheimer"));

        mockMvc.perform(get("/api/v1/theatre-bookings/movies"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value("Inception"))
                .andExpect(jsonPath("$[1]").value("Oppenheimer"));
    }

    @Test
    void getSeatCategories_returns200() throws Exception {
        when(theatreService.getSeatCategories()).thenReturn(List.of(
                new SeatCategoryDTO("SILVER", "Silver", new BigDecimal("150.00")),
                new SeatCategoryDTO("RECLINER", "Recliner", new BigDecimal("600.00"))
        ));

        mockMvc.perform(get("/api/v1/theatre-bookings/seat-categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].categoryCode").value("SILVER"))
                .andExpect(jsonPath("$[0].price").value(150.00))
                .andExpect(jsonPath("$[1].categoryCode").value("RECLINER"));
    }

    @Test
    void getSeatLayout_returns200() throws Exception {
        SeatLayoutDTO layout = new SeatLayoutDTO(
                80,
                10,
                List.of(new SeatCategoryDTO("SILVER", "Silver", new BigDecimal("150.00"))),
                List.of(new SeatLayoutDTO.SeatRowDTO(
                        "A", "SILVER", "Silver", new BigDecimal("150.00"), List.of("A1", "A2")))
        );
        when(theatreService.getSeatLayout()).thenReturn(layout);

        mockMvc.perform(get("/api/v1/theatre-bookings/seat-layout"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSeats").value(80))
                .andExpect(jsonPath("$.rows[0].row").value("A"))
                .andExpect(jsonPath("$.rows[0].categoryCode").value("SILVER"));
    }

    @Test
    void getSeatAvailability_returns200() throws Exception {
        LocalDate showDate = LocalDate.now().plusDays(7);
        when(theatreService.getSeatAvailability("Oppenheimer", showDate, "18:30", 5))
                .thenReturn(new SeatAvailabilityDTO(
                        "Oppenheimer", showDate, "18:30", 80, List.of("A1"), List.of("A2")));

        mockMvc.perform(get("/api/v1/theatre-bookings/seats/availability")
                        .param("movieName", "Oppenheimer")
                        .param("showDate", showDate.toString())
                        .param("showTime", "18:30")
                        .param("excludeBookingId", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSeats").value(80))
                .andExpect(jsonPath("$.bookedSeats[0]").value("A1"))
                .andExpect(jsonPath("$.availableSeats[0]").value("A2"));
    }

    private static String validJson(String customerName, String seatCodesJson) {
        String showDate = LocalDate.now().plusDays(7).toString();
        return """
                {
                  "customerName": "%s",
                  "movieName": "Oppenheimer",
                  "showDate": "%s",
                  "showTime": "18:30",
                  "seatsBooked": 99,
                  "totalAmount": 1.00,
                  "seatCodes": %s
                }
                """.formatted(customerName, showDate, seatCodesJson);
    }

    private static TheatreBookingDTO sample(int id, List<String> seatCodes, String total) {
        TheatreBookingDTO dto = new TheatreBookingDTO();
        dto.setBookingId(id);
        dto.setCustomerName("Elena");
        dto.setMovieName("Oppenheimer");
        dto.setShowDate(LocalDate.now().plusDays(7));
        dto.setShowTime("18:30");
        dto.setSeatsBooked(seatCodes.size());
        dto.setTotalAmount(new BigDecimal(total));
        dto.setSeatCodes(seatCodes);
        dto.setSeats(seatCodes.stream()
                .map(code -> new BookedSeatDTO(code, "SILVER", new BigDecimal("150.00")))
                .toList());
        return dto;
    }
}
