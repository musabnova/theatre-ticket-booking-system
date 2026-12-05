package com.example.theatre.service;

import com.example.theatre.config.TheatreCatalogueProperties;
import com.example.theatre.dto.SeatAvailabilityDTO;
import com.example.theatre.dto.SeatLayoutDTO;
import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.BookingSeat;
import com.example.theatre.entity.SeatCategory;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.exception.InvalidBookingException;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.exception.SeatAlreadyBookedException;
import com.example.theatre.mapper.TheatreBookingMapper;
import com.example.theatre.repository.BookingSeatRepository;
import com.example.theatre.repository.SeatCategoryRepository;
import com.example.theatre.repository.TheatreRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TheatreServiceImplTest {

    @Mock
    private TheatreRepository theatreRepository;

    @Mock
    private SeatCategoryRepository seatCategoryRepository;

    @Mock
    private BookingSeatRepository bookingSeatRepository;

    private TheatreCatalogueProperties catalogueProperties;
    private TheatreServiceImpl theatreService;

    @BeforeEach
    void setUp() {
        catalogueProperties = new TheatreCatalogueProperties();
        theatreService = new TheatreServiceImpl(
                theatreRepository,
                seatCategoryRepository,
                bookingSeatRepository,
                new TheatreBookingMapper(),
                catalogueProperties);

        lenient().when(seatCategoryRepository.findAll()).thenReturn(allCategories());
        lenient().when(seatCategoryRepository.findAllByOrderByPriceAsc()).thenReturn(allCategories());
    }

    @Test
    void addBooking_calculatesTotalFromCategoryPricesAndIgnoresClientValues() {
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
                any(), any(), any())).thenReturn(List.of());
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> {
            TheatreBooking saved = invocation.getArgument(0);
            saved.setBookingId(11);
            return saved;
        });
        when(bookingSeatRepository.saveAllAndFlush(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of("a1", "H10"));
        request.setSeatsBooked(99);
        request.setTotalAmount(new BigDecimal("1.00"));

        TheatreBookingDTO created = theatreService.addBooking(request);

        assertEquals(11, created.getBookingId());
        assertEquals(2, created.getSeatsBooked());
        assertEquals(0, new BigDecimal("750.00").compareTo(created.getTotalAmount()));
        assertEquals(List.of("A1", "H10"), created.getSeatCodes());

        ArgumentCaptor<TheatreBooking> bookingCaptor = ArgumentCaptor.forClass(TheatreBooking.class);
        verify(theatreRepository).save(bookingCaptor.capture());
        assertEquals(2, bookingCaptor.getValue().getSeatsBooked());
        assertEquals(0, new BigDecimal("750.00").compareTo(bookingCaptor.getValue().getTotalAmount()));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<BookingSeat>> seatsCaptor = ArgumentCaptor.forClass(List.class);
        verify(bookingSeatRepository).saveAllAndFlush(seatsCaptor.capture());
        List<BookingSeat> savedSeats = seatsCaptor.getValue();
        assertEquals("SILVER", savedSeats.get(0).getCategory());
        assertEquals(0, new BigDecimal("150.00").compareTo(savedSeats.get(0).getUnitPrice()));
        assertEquals("RECLINER", savedSeats.get(1).getCategory());
        assertEquals(0, new BigDecimal("600.00").compareTo(savedSeats.get(1).getUnitPrice()));
    }

    @Test
    void addBooking_throwsConflictWhenSeatAlreadyBooked() {
        BookingSeat existingSeat = new BookingSeat(
                1, 5, "Oppenheimer", LocalDate.now().plusDays(1), "18:30", "A1", "SILVER", new BigDecimal("150.00"));
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
                any(), any(), any())).thenReturn(List.of(existingSeat));

        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of("A1", "A2"));

        SeatAlreadyBookedException exception = assertThrows(SeatAlreadyBookedException.class,
                () -> theatreService.addBooking(request));

        assertTrue(exception.getMessage().contains("A1"));
        verify(theatreRepository, never()).save(any());
    }

    @Test
    void addBooking_translatesUniqueSeatConstraintViolationToConflict() {
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
                any(), any(), any())).thenReturn(List.of());
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> {
            TheatreBooking saved = invocation.getArgument(0);
            saved.setBookingId(20);
            return saved;
        });
        when(bookingSeatRepository.saveAllAndFlush(anyList()))
                .thenThrow(new DataIntegrityViolationException(
                        "Duplicate entry",
                        new RuntimeException("Duplicate entry 'Oppenheimer-2026-12-06-18:30-A1' for key 'BookingSeats.uk_show_seat'")));

        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of("A1"));

        SeatAlreadyBookedException exception = assertThrows(SeatAlreadyBookedException.class,
                () -> theatreService.addBooking(request));

        assertTrue(exception.getMessage().contains("A1"));
    }

    @Test
    void addBooking_rethrowsUnrelatedDataIntegrityViolation() {
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
                any(), any(), any())).thenReturn(List.of());
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> {
            TheatreBooking saved = invocation.getArgument(0);
            saved.setBookingId(20);
            return saved;
        });
        when(bookingSeatRepository.saveAllAndFlush(anyList()))
                .thenThrow(new DataIntegrityViolationException(
                        "Foreign key failure",
                        new RuntimeException("Cannot add or update a child row: fk_booking_seats_category")));

        assertThrows(DataIntegrityViolationException.class, () -> theatreService.addBooking(validBooking()));
    }

    @Test
    void updateBooking_releasesAndFlushesPreviousSeatsBeforeSavingReplacementSeats() {
        TheatreBooking existing = new TheatreBooking(
                4, "OldName", "Oppenheimer", LocalDate.now().plusDays(1), "18:30", 2, new BigDecimal("300.00"));
        when(theatreRepository.findById(4)).thenReturn(Optional.of(existing));
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeAndBookingIdNotOrderBySeatCodeAsc(
                any(), any(), any(), any())).thenReturn(List.of());
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingSeatRepository.saveAllAndFlush(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of("A1", "C5"));
        request.setTotalAmount(new BigDecimal("999.99"));

        TheatreBookingDTO updated = theatreService.updateBooking(4, request);

        assertEquals(4, updated.getBookingId());
        assertEquals(2, updated.getSeatsBooked());
        assertEquals(0, new BigDecimal("400.00").compareTo(updated.getTotalAmount()));
        assertEquals(List.of("A1", "C5"), updated.getSeatCodes());

        InOrder order = inOrder(bookingSeatRepository, theatreRepository);
        order.verify(bookingSeatRepository).deleteByBookingId(4);
        order.verify(bookingSeatRepository).flush();
        order.verify(theatreRepository).save(existing);
        order.verify(bookingSeatRepository).saveAllAndFlush(anyList());
    }

    @Test
    void updateBooking_rejectsConflictWithAnotherBookingBeforeDeletingExistingSeats() {
        TheatreBooking existing = new TheatreBooking(
                4, "OldName", "Oppenheimer", LocalDate.now().plusDays(1), "18:30", 1, new BigDecimal("150.00"));
        BookingSeat otherSeat = new BookingSeat(
                9, 99, "Oppenheimer", LocalDate.now().plusDays(1), "18:30", "G1", "PREMIUM", new BigDecimal("450.00"));
        when(theatreRepository.findById(4)).thenReturn(Optional.of(existing));
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeAndBookingIdNotOrderBySeatCodeAsc(
                any(), any(), any(), any())).thenReturn(List.of(otherSeat));

        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of("G1"));

        assertThrows(SeatAlreadyBookedException.class, () -> theatreService.updateBooking(4, request));
        verify(bookingSeatRepository, never()).deleteByBookingId(any());
        verify(theatreRepository, never()).save(any());
    }

    @Test
    void getBookingById_preservesLegacyBookingTotalsWithEmptySeats() {
        TheatreBooking legacy = new TheatreBooking(
                1, "Elena Vasquez", "The Grand Budapest Hotel", LocalDate.of(2026, 11, 13), "18:30", 2, new BigDecimal("300.00"));
        when(theatreRepository.findById(1)).thenReturn(Optional.of(legacy));
        when(bookingSeatRepository.findByBookingIdOrderBySeatCodeAsc(1)).thenReturn(List.of());

        TheatreBookingDTO dto = theatreService.getBookingById(1);

        assertEquals(2, dto.getSeatsBooked());
        assertEquals(0, new BigDecimal("300.00").compareTo(dto.getTotalAmount()));
        assertEquals(List.of(), dto.getSeatCodes());
        assertEquals(List.of(), dto.getSeats());
    }

    @Test
    void getAllBookings_loadsSeatsInBatchAndPreservesLegacyBookings() {
        TheatreBooking legacy = new TheatreBooking(
                1, "Elena Vasquez", "The Grand Budapest Hotel", LocalDate.of(2026, 11, 13), "18:30", 2, new BigDecimal("300.00"));
        TheatreBooking modern = new TheatreBooking(
                14, "Elena", "Oppenheimer", LocalDate.now().plusDays(2), "18:30", 1, new BigDecimal("250.00"));
        BookingSeat seat = new BookingSeat(
                5, 14, "Oppenheimer", modern.getShowDate(), "18:30", "C1", "GOLD", new BigDecimal("250.00"));

        when(theatreRepository.findAll()).thenReturn(List.of(legacy, modern));
        when(bookingSeatRepository.findByBookingIdIn(List.of(1, 14))).thenReturn(List.of(seat));

        List<TheatreBookingDTO> results = theatreService.getAllBookings();

        assertEquals(2, results.size());
        assertEquals(List.of(), results.get(0).getSeatCodes());
        assertEquals(0, new BigDecimal("300.00").compareTo(results.get(0).getTotalAmount()));
        assertEquals(List.of("C1"), results.get(1).getSeatCodes());
    }

    @Test
    void getMovies_mergesConfiguredAndLegacyMoviesWithoutDuplicates() {
        when(theatreRepository.findDistinctMovieNames())
                .thenReturn(List.of("Oppenheimer", "Custom Legacy Film"));

        List<String> movies = theatreService.getMovies();

        assertTrue(movies.contains("Oppenheimer"));
        assertTrue(movies.contains("Custom Legacy Film"));
        assertEquals(1, movies.stream().filter(m -> m.equalsIgnoreCase("Oppenheimer")).count());
    }

    @Test
    void getSeatLayout_returnsAll80SeatsWithDatabasePrices() {
        SeatLayoutDTO layout = theatreService.getSeatLayout();

        assertEquals(80, layout.getTotalSeats());
        assertEquals(10, layout.getSeatsPerRow());
        assertEquals(8, layout.getRows().size());
        assertEquals("SILVER", layout.getRows().get(0).getCategoryCode());
        assertEquals(0, new BigDecimal("150.00").compareTo(layout.getRows().get(0).getPrice()));
        assertEquals("RECLINER", layout.getRows().get(7).getCategoryCode());
        assertEquals(0, new BigDecimal("600.00").compareTo(layout.getRows().get(7).getPrice()));
    }

    @Test
    void getSeatAvailability_excludesBookingIdWhenProvided() {
        LocalDate date = LocalDate.now().plusDays(3);
        BookingSeat otherBooked = new BookingSeat(
                2, 8, "Oppenheimer", date, "18:30", "B2", "SILVER", new BigDecimal("150.00"));
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeAndBookingIdNotOrderBySeatCodeAsc(
                "Oppenheimer", date, "18:30", 5)).thenReturn(List.of(otherBooked));

        SeatAvailabilityDTO availability = theatreService.getSeatAvailability("Oppenheimer", date, "18:30", 5);

        assertEquals(80, availability.getTotalSeats());
        assertEquals(List.of("B2"), availability.getBookedSeats());
        assertFalse(availability.getAvailableSeats().contains("B2"));
        assertEquals(79, availability.getAvailableSeats().size());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Musab Ahmad", "Elena Vasquez", "Mohammed Ahamed Raza", "Elena"})
    void addBooking_acceptsValidCustomerNameFormats(String customerName) {
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
                any(), any(), any())).thenReturn(List.of());
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingSeatRepository.saveAllAndFlush(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        TheatreBookingDTO request = validBooking();
        request.setCustomerName(customerName);

        TheatreBookingDTO created = theatreService.addBooking(request);

        assertEquals(customerName, created.getCustomerName());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "Musab123", "Musab_Ahmad", "Musab@Ahmad", "O'Connor", "Anne-Marie",
            "Musab.Ahmad", " Musab Ahmad", "Musab Ahmad ", "Musab  Ahmad",
            "Elena1", "Elena_V", "123", "Elena@V", "Elena  Vasquez"
    })
    void addBooking_rejectsNonAlphaCustomerName(String customerName) {
        TheatreBookingDTO request = validBooking();
        request.setCustomerName(customerName);

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertEquals("Customer name must contain only English letters A-Z or a-z and single spaces between words",
                exception.getMessage());
        verify(theatreRepository, never()).save(any());
    }

    @Test
    void updateBooking_rejectsInvalidCustomerName() {
        TheatreBookingDTO request = validBooking();
        request.setCustomerName("O'Connor");

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.updateBooking(4, request));

        assertEquals("Customer name must contain only English letters A-Z or a-z and single spaces between words",
                exception.getMessage());
        verify(theatreRepository, never()).save(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Z1", "A0", "A11", "AA1", "1A"})
    void addBooking_rejectsInvalidSeatCode(String seatCode) {
        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of(seatCode));

        assertThrows(InvalidBookingException.class, () -> theatreService.addBooking(request));
        verify(theatreRepository, never()).save(any());
    }

    @Test
    void addBooking_rejectsDuplicateSeatCodesInSameRequest() {
        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of("A1", "a1"));

        InvalidBookingException exception = assertThrows(InvalidBookingException.class,
                () -> theatreService.addBooking(request));

        assertTrue(exception.getMessage().contains("A1"));
        verify(theatreRepository, never()).save(any());
    }

    @Test
    void addBooking_rejectsEmptySeatCodes() {
        TheatreBookingDTO request = validBooking();
        request.setSeatCodes(List.of());

        assertThrows(InvalidBookingException.class, () -> theatreService.addBooking(request));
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
        when(bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
                any(), any(), any())).thenReturn(List.of());
        when(theatreRepository.save(any(TheatreBooking.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingSeatRepository.saveAllAndFlush(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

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
        dto.setCustomerName("Elena");
        dto.setMovieName("Oppenheimer");
        dto.setShowDate(LocalDate.now().plusDays(1));
        dto.setShowTime("18:30");
        dto.setSeatCodes(List.of("A1", "A2"));
        return dto;
    }

    private static List<SeatCategory> allCategories() {
        return List.of(
                new SeatCategory("SILVER", "Silver", new BigDecimal("150.00")),
                new SeatCategory("GOLD", "Gold", new BigDecimal("250.00")),
                new SeatCategory("PLATINUM", "Platinum", new BigDecimal("350.00")),
                new SeatCategory("PREMIUM", "Premium", new BigDecimal("450.00")),
                new SeatCategory("RECLINER", "Recliner", new BigDecimal("600.00"))
        );
    }
}
