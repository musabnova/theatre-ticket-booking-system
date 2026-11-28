package com.example.theatre.service;

import com.example.theatre.config.TheatreProperties;
import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.exception.InvalidBookingException;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.mapper.TheatreBookingMapper;
import com.example.theatre.repository.TheatreRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TheatreServiceImplTest {

    @Mock
    private TheatreRepository theatreRepository;

    @Mock
    private TheatreProperties theatreProperties;

    private TheatreServiceImpl theatreService;

    @BeforeEach
    void setUp() {
        theatreService = new TheatreServiceImpl(theatreRepository, new TheatreBookingMapper(), theatreProperties);
    }

    @Test
    void addBooking_calculatesTotalAndIgnoresClientAmount() {
        when(theatreProperties.getUnitPrice()).thenReturn(new BigDecimal("150.00"));
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> {
            TheatreBooking saved = invocation.getArgument(0);
            saved.setBookingId(11);
            return saved;
        });

        TheatreBookingDTO request = validBooking();
        request.setSeatsBooked(3);
        request.setTotalAmount(new BigDecimal("1.00"));

        TheatreBookingDTO created = theatreService.addBooking(request);

        assertEquals(11, created.getBookingId());
        assertEquals(0, new BigDecimal("450.00").compareTo(created.getTotalAmount()));

        ArgumentCaptor<TheatreBooking> captor = ArgumentCaptor.forClass(TheatreBooking.class);
        verify(theatreRepository).save(captor.capture());
        assertEquals(0, new BigDecimal("450.00").compareTo(captor.getValue().getTotalAmount()));
    }

    @Test
    void addBooking_roundsHalfUp() {
        when(theatreProperties.getUnitPrice()).thenReturn(new BigDecimal("33.335"));
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TheatreBookingDTO request = validBooking();
        request.setSeatsBooked(1);

        TheatreBookingDTO created = theatreService.addBooking(request);

        assertEquals(0, new BigDecimal("33.34").compareTo(created.getTotalAmount()));
    }

    @Test
    void updateBooking_recalculatesTotalFromConfiguredPrice() {
        when(theatreProperties.getUnitPrice()).thenReturn(new BigDecimal("150.00"));
        TheatreBooking existing = new TheatreBooking(
                4, "Old Name", "Old Movie", LocalDate.now(), "10:00", 1, new BigDecimal("10.00"));
        when(theatreRepository.findById(4)).thenReturn(Optional.of(existing));
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TheatreBookingDTO request = validBooking();
        request.setSeatsBooked(2);
        request.setTotalAmount(new BigDecimal("999.99"));

        TheatreBookingDTO updated = theatreService.updateBooking(4, request);

        assertEquals(0, new BigDecimal("300.00").compareTo(updated.getTotalAmount()));
        assertEquals(4, updated.getBookingId());
        assertEquals(request.getCustomerName(), updated.getCustomerName());
    }

    @ParameterizedTest
    @ValueSource(ints = {0, -1})
    void addBooking_rejectsNonPositiveSeats(int seats) {
        TheatreBookingDTO request = validBooking();
        request.setSeatsBooked(seats);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Seats booked must be greater than 0", exception.getMessage());
        verify(theatreRepository, never()).save(any());
    }

    @Test
    void addBooking_rejectsNullSeats() {
        TheatreBookingDTO request = validBooking();
        request.setSeatsBooked(null);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Seats booked must be greater than 0", exception.getMessage());
    }

    @ParameterizedTest
    @ValueSource(strings = {"24:00", "9:30", "18:60", "23:59:00"})
    void addBooking_rejectsInvalidShowTime(String showTime) {
        TheatreBookingDTO request = validBooking();
        request.setShowTime(showTime);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Show time must match 24-hour format HH:mm", exception.getMessage());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = "   ")
    void addBooking_rejectsBlankShowTime(String showTime) {
        TheatreBookingDTO request = validBooking();
        request.setShowTime(showTime);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Show time must not be blank", exception.getMessage());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = "   ")
    void addBooking_rejectsBlankCustomerName(String customerName) {
        TheatreBookingDTO request = validBooking();
        request.setCustomerName(customerName);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Customer name must not be blank", exception.getMessage());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = "   ")
    void addBooking_rejectsBlankMovieName(String movieName) {
        TheatreBookingDTO request = validBooking();
        request.setMovieName(movieName);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Movie name must not be blank", exception.getMessage());
    }

    @Test
    void addBooking_rejectsPastShowDate() {
        TheatreBookingDTO request = validBooking();
        request.setShowDate(LocalDate.now().minusDays(1));

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Show date must be today or later", exception.getMessage());
    }

    @Test
    void addBooking_rejectsNullShowDate() {
        TheatreBookingDTO request = validBooking();
        request.setShowDate(null);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Show date is required", exception.getMessage());
    }

    @Test
    void addBooking_acceptsShowDateToday() {
        when(theatreProperties.getUnitPrice()).thenReturn(new BigDecimal("150.00"));
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TheatreBookingDTO request = validBooking();
        request.setShowDate(LocalDate.now());
        request.setShowTime("00:00");

        TheatreBookingDTO created = theatreService.addBooking(request);

        assertEquals(LocalDate.now(), created.getShowDate());
        assertEquals("00:00", created.getShowTime());
    }

    @Test
    void getBookingById_throwsWhenMissing() {
        when(theatreRepository.findById(99)).thenReturn(Optional.empty());

        ResourceNotFoundException exception = assertThrows(ResourceNotFoundException.class,
                () -> theatreService.getBookingById(99));

        assertEquals("Theatre booking not found for id 99", exception.getMessage());
    }

    @Test
    void updateBooking_throwsWhenMissing() {
        when(theatreRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> theatreService.updateBooking(99, validBooking()));
        verify(theatreRepository, never()).save(any());
    }

    @Test
    void cancelBooking_throwsWhenMissing() {
        when(theatreRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> theatreService.cancelBooking(99));
        verify(theatreRepository, never()).delete(any());
    }

    @Test
    void getByMovie_returnsEmptyListWhenRepositoryHasNoMatch() {
        when(theatreRepository.findByMovieNameIgnoreCase("Missing")).thenReturn(List.of());

        assertEquals(List.of(), theatreService.getByMovie("Missing"));
    }

    private static TheatreBookingDTO validBooking() {
        TheatreBookingDTO dto = new TheatreBookingDTO();
        dto.setCustomerName("Elena Vasquez");
        dto.setMovieName("Oppenheimer");
        dto.setShowDate(LocalDate.now().plusDays(1));
        dto.setShowTime("18:30");
        dto.setSeatsBooked(2);
        return dto;
    }
}
