package com.example.theatre.service;

import com.example.theatre.config.TheatreCatalogueProperties;
import com.example.theatre.dto.SeatAvailabilityDTO;
import com.example.theatre.dto.SeatCategoryDTO;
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
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;

@Slf4j
@Service
@Transactional(readOnly = true)
public class TheatreServiceImpl implements TheatreService {

    private static final Pattern CUSTOMER_NAME = Pattern.compile("^[A-Za-z]+(?: [A-Za-z]+)*$");
    private static final Pattern SHOW_TIME = Pattern.compile("^([01]\\d|2[0-3]):[0-5]\\d$");

    private final TheatreRepository theatreRepository;
    private final SeatCategoryRepository seatCategoryRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final TheatreBookingMapper theatreBookingMapper;
    private final TheatreCatalogueProperties theatreCatalogueProperties;

    public TheatreServiceImpl(TheatreRepository theatreRepository,
                              SeatCategoryRepository seatCategoryRepository,
                              BookingSeatRepository bookingSeatRepository,
                              TheatreBookingMapper theatreBookingMapper,
                              TheatreCatalogueProperties theatreCatalogueProperties) {
        this.theatreRepository = theatreRepository;
        this.seatCategoryRepository = seatCategoryRepository;
        this.bookingSeatRepository = bookingSeatRepository;
        this.theatreBookingMapper = theatreBookingMapper;
        this.theatreCatalogueProperties = theatreCatalogueProperties;
    }

    @Override
    @Transactional
    public TheatreBookingDTO addBooking(TheatreBookingDTO booking) {
        List<String> normalizedSeats = validateAndNormalizeSeats(booking);

        String movieName = booking.getMovieName().trim();
        LocalDate showDate = booking.getShowDate();
        String showTime = booking.getShowTime().trim();

        List<BookingSeat> existingShowSeats = bookingSeatRepository
                .findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(movieName, showDate, showTime);
        rejectSeatConflicts(normalizedSeats, existingShowSeats);

        Map<String, SeatCategory> categoriesByCode = loadCategoryMap();
        BigDecimal totalAmount = calculateTotalFromCategories(normalizedSeats, categoriesByCode);

        TheatreBooking entity = theatreBookingMapper.toEntity(booking);
        entity.setSeatsBooked(normalizedSeats.size());
        entity.setTotalAmount(totalAmount);

        TheatreBooking saved = theatreRepository.save(entity);
        List<BookingSeat> seatEntities = buildBookingSeats(saved, normalizedSeats, categoriesByCode);
        List<BookingSeat> savedSeats = saveSeatsWithConflictHandling(seatEntities, normalizedSeats);

        log.info("Created booking {} for {} with {} seat(s)", saved.getBookingId(), saved.getCustomerName(), savedSeats.size());
        return theatreBookingMapper.toDto(saved, savedSeats);
    }

    @Override
    public List<TheatreBookingDTO> getAllBookings() {
        log.debug("Loading all bookings");
        return toDtoListWithSeats(theatreRepository.findAll());
    }

    @Override
    public TheatreBookingDTO getBookingById(Integer id) {
        log.debug("Loading booking {}", id);
        TheatreBooking booking = requireBooking(id);
        List<BookingSeat> seats = bookingSeatRepository.findByBookingIdOrderBySeatCodeAsc(id);
        return theatreBookingMapper.toDto(booking, seats);
    }

    @Override
    @Transactional
    public TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO booking) {
        List<String> normalizedSeats = validateAndNormalizeSeats(booking);
        TheatreBooking existing = requireBooking(id);

        String movieName = booking.getMovieName().trim();
        LocalDate showDate = booking.getShowDate();
        String showTime = booking.getShowTime().trim();

        List<BookingSeat> conflictingShowSeats = bookingSeatRepository
                .findByMovieNameIgnoreCaseAndShowDateAndShowTimeAndBookingIdNotOrderBySeatCodeAsc(
                        movieName, showDate, showTime, id);
        rejectSeatConflicts(normalizedSeats, conflictingShowSeats);

        Map<String, SeatCategory> categoriesByCode = loadCategoryMap();
        BigDecimal totalAmount = calculateTotalFromCategories(normalizedSeats, categoriesByCode);

        // Delete and flush old seat rows before inserting replacement seats so reusing any of
        // this booking's own seats never collides with uk_show_seat.
        bookingSeatRepository.deleteByBookingId(id);
        bookingSeatRepository.flush();

        theatreBookingMapper.updateEntity(existing, booking);
        existing.setSeatsBooked(normalizedSeats.size());
        existing.setTotalAmount(totalAmount);

        TheatreBooking saved = theatreRepository.save(existing);
        List<BookingSeat> replacementSeats = buildBookingSeats(saved, normalizedSeats, categoriesByCode);
        List<BookingSeat> savedSeats = saveSeatsWithConflictHandling(replacementSeats, normalizedSeats);

        log.info("Updated booking {} with {} seat(s)", saved.getBookingId(), savedSeats.size());
        return theatreBookingMapper.toDto(saved, savedSeats);
    }

    @Override
    @Transactional
    public void cancelBooking(Integer id) {
        TheatreBooking existing = requireBooking(id);
        theatreRepository.delete(existing);
        log.info("Cancelled booking {}", id);
    }

    @Override
    public List<TheatreBookingDTO> getByShowDate(LocalDate showDate) {
        log.debug("Finding bookings on {}", showDate);
        return toDtoListWithSeats(theatreRepository.findByShowDate(showDate));
    }

    @Override
    public List<TheatreBookingDTO> getByMovie(String movieName) {
        log.debug("Finding bookings for movie {}", movieName);
        return toDtoListWithSeats(theatreRepository.findByMovieNameIgnoreCase(movieName));
    }

    @Override
    public List<TheatreBookingDTO> getByCustomer(String customerName) {
        log.debug("Finding bookings for customer {}", customerName);
        return toDtoListWithSeats(theatreRepository.findByCustomerNameIgnoreCase(customerName));
    }

    @Override
    public List<String> getMovies() {
        Map<String, String> merged = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        List<String> configured = theatreCatalogueProperties.getMovies();
        if (configured != null) {
            for (String movie : configured) {
                addCatalogueMovie(merged, movie);
            }
        }
        List<String> existingMovies = theatreRepository.findDistinctMovieNames();
        if (existingMovies != null) {
            for (String movie : existingMovies) {
                addCatalogueMovie(merged, movie);
            }
        }
        return List.copyOf(merged.values());
    }

    @Override
    public List<SeatCategoryDTO> getSeatCategories() {
        return seatCategoryRepository.findAllByOrderByPriceAsc().stream()
                .map(category -> new SeatCategoryDTO(
                        category.getCategoryCode(),
                        category.getDisplayName(),
                        category.getPrice().setScale(2, RoundingMode.HALF_UP)))
                .toList();
    }

    @Override
    public SeatLayoutDTO getSeatLayout() {
        List<SeatCategory> categories = seatCategoryRepository.findAllByOrderByPriceAsc();
        Map<String, SeatCategory> categoriesByCode = indexCategories(categories);

        List<SeatCategoryDTO> categoryDtos = categories.stream()
                .map(category -> new SeatCategoryDTO(
                        category.getCategoryCode(),
                        category.getDisplayName(),
                        category.getPrice().setScale(2, RoundingMode.HALF_UP)))
                .toList();

        List<SeatLayoutDTO.SeatRowDTO> rows = new ArrayList<>();
        for (String row : TheatreSeatLayout.ROWS) {
            String categoryCode = TheatreSeatLayout.categoryForRow(row);
            SeatCategory category = requireCategory(categoriesByCode, categoryCode);
            rows.add(new SeatLayoutDTO.SeatRowDTO(
                    row,
                    category.getCategoryCode(),
                    category.getDisplayName(),
                    category.getPrice().setScale(2, RoundingMode.HALF_UP),
                    TheatreSeatLayout.seatsForRow(row)));
        }

        return new SeatLayoutDTO(TheatreSeatLayout.TOTAL_SEATS, TheatreSeatLayout.SEATS_PER_ROW, categoryDtos, rows);
    }

    @Override
    public SeatAvailabilityDTO getSeatAvailability(String movieName,
                                                   LocalDate showDate,
                                                   String showTime,
                                                   Integer excludeBookingId) {
        if (movieName == null || movieName.isBlank()) {
            throw new InvalidBookingException("Movie name must not be blank");
        }
        if (showDate == null) {
            throw new InvalidBookingException("Show date is required");
        }
        if (showTime == null || showTime.isBlank()) {
            throw new InvalidBookingException("Show time must not be blank");
        }
        String normalizedTime = showTime.trim();
        if (!SHOW_TIME.matcher(normalizedTime).matches()) {
            throw new InvalidBookingException("Show time must match 24-hour format HH:mm");
        }
        String normalizedMovie = movieName.trim();

        List<BookingSeat> reserved = excludeBookingId == null
                ? bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
                        normalizedMovie, showDate, normalizedTime)
                : bookingSeatRepository.findByMovieNameIgnoreCaseAndShowDateAndShowTimeAndBookingIdNotOrderBySeatCodeAsc(
                        normalizedMovie, showDate, normalizedTime, excludeBookingId);

        Set<String> bookedSet = new LinkedHashSet<>();
        for (BookingSeat seat : reserved) {
            bookedSet.add(seat.getSeatCode().toUpperCase(Locale.ROOT));
        }

        List<String> bookedSeats = TheatreSeatLayout.allSeatCodes().stream()
                .filter(bookedSet::contains)
                .toList();
        List<String> availableSeats = TheatreSeatLayout.allSeatCodes().stream()
                .filter(seatCode -> !bookedSet.contains(seatCode))
                .toList();

        return new SeatAvailabilityDTO(
                normalizedMovie,
                showDate,
                normalizedTime,
                TheatreSeatLayout.TOTAL_SEATS,
                bookedSeats,
                availableSeats);
    }

    private TheatreBooking requireBooking(Integer id) {
        return theatreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Theatre booking not found for id " + id));
    }

    private List<String> validateAndNormalizeSeats(TheatreBookingDTO booking) {
        if (booking == null) {
            throw new InvalidBookingException("Booking details are required");
        }
        String customerName = booking.getCustomerName();
        if (customerName == null || customerName.isBlank()) {
            throw new InvalidBookingException("Customer name must not be blank");
        }
        if (customerName.length() > 100) {
            throw new InvalidBookingException("Customer name must be at most 100 characters");
        }
        if (!CUSTOMER_NAME.matcher(customerName).matches()) {
            throw new InvalidBookingException(
                    "Customer name must contain only English letters A-Z or a-z and single spaces between words");
        }
        if (booking.getMovieName() == null || booking.getMovieName().isBlank()) {
            throw new InvalidBookingException("Movie name must not be blank");
        }
        if (booking.getMovieName().trim().length() > 100) {
            throw new InvalidBookingException("Movie name must be at most 100 characters");
        }
        if (booking.getShowDate() == null) {
            throw new InvalidBookingException("Show date is required");
        }
        if (booking.getShowDate().isBefore(LocalDate.now())) {
            throw new InvalidBookingException("Show date must be today or later");
        }
        if (booking.getShowTime() == null || booking.getShowTime().isBlank()) {
            throw new InvalidBookingException("Show time must not be blank");
        }
        if (!SHOW_TIME.matcher(booking.getShowTime().trim()).matches()) {
            throw new InvalidBookingException("Show time must match 24-hour format HH:mm");
        }
        List<String> rawSeats = booking.getSeatCodes();
        if (rawSeats == null || rawSeats.isEmpty()) {
            throw new InvalidBookingException("At least one seat must be selected");
        }

        Set<String> uniqueSeats = new LinkedHashSet<>();
        for (String rawSeat : rawSeats) {
            String normalized = TheatreSeatLayout.normalizeAndValidateSeatCode(rawSeat);
            if (!uniqueSeats.add(normalized)) {
                throw new InvalidBookingException("Duplicate seat code in selection: " + normalized);
            }
        }
        return List.copyOf(uniqueSeats);
    }

    private void rejectSeatConflicts(List<String> requestedSeats, List<BookingSeat> existingShowSeats) {
        if (existingShowSeats.isEmpty()) {
            return;
        }
        Set<String> bookedCodes = new LinkedHashSet<>();
        for (BookingSeat seat : existingShowSeats) {
            bookedCodes.add(seat.getSeatCode().toUpperCase(Locale.ROOT));
        }
        List<String> conflicts = requestedSeats.stream()
                .filter(bookedCodes::contains)
                .toList();
        if (!conflicts.isEmpty()) {
            throw SeatAlreadyBookedException.forSeats(conflicts);
        }
    }

    private Map<String, SeatCategory> loadCategoryMap() {
        return indexCategories(seatCategoryRepository.findAll());
    }

    private Map<String, SeatCategory> indexCategories(List<SeatCategory> categories) {
        Map<String, SeatCategory> byCode = new LinkedHashMap<>();
        for (SeatCategory category : categories) {
            if (category.getCategoryCode() != null) {
                byCode.put(category.getCategoryCode().toUpperCase(Locale.ROOT), category);
            }
        }
        return byCode;
    }

    private SeatCategory requireCategory(Map<String, SeatCategory> categoriesByCode, String categoryCode) {
        SeatCategory category = categoriesByCode.get(categoryCode.toUpperCase(Locale.ROOT));
        if (category == null || category.getPrice() == null) {
            throw new IllegalStateException("Seat category is not configured in database: " + categoryCode);
        }
        return category;
    }

    private BigDecimal calculateTotalFromCategories(List<String> seatCodes,
                                                    Map<String, SeatCategory> categoriesByCode) {
        BigDecimal total = BigDecimal.ZERO;
        for (String seatCode : seatCodes) {
            String categoryCode = TheatreSeatLayout.categoryForSeat(seatCode);
            SeatCategory category = requireCategory(categoriesByCode, categoryCode);
            total = total.add(category.getPrice());
        }
        return total.setScale(2, RoundingMode.HALF_UP);
    }

    private List<BookingSeat> buildBookingSeats(TheatreBooking booking,
                                                List<String> seatCodes,
                                                Map<String, SeatCategory> categoriesByCode) {
        List<BookingSeat> seats = new ArrayList<>(seatCodes.size());
        for (String seatCode : seatCodes) {
            String categoryCode = TheatreSeatLayout.categoryForSeat(seatCode);
            SeatCategory category = requireCategory(categoriesByCode, categoryCode);
            BookingSeat seat = new BookingSeat();
            seat.setBookingId(booking.getBookingId());
            seat.setMovieName(booking.getMovieName());
            seat.setShowDate(booking.getShowDate());
            seat.setShowTime(booking.getShowTime());
            seat.setSeatCode(seatCode);
            seat.setCategory(category.getCategoryCode());
            seat.setUnitPrice(category.getPrice().setScale(2, RoundingMode.HALF_UP));
            seats.add(seat);
        }
        return seats;
    }

    private List<BookingSeat> saveSeatsWithConflictHandling(List<BookingSeat> seatEntities,
                                                            List<String> requestedSeats) {
        try {
            return bookingSeatRepository.saveAllAndFlush(seatEntities);
        } catch (DataIntegrityViolationException ex) {
            if (isSeatUniqueConstraintViolation(ex)) {
                String conflictingSeat = extractConflictingSeat(ex, requestedSeats);
                throw conflictingSeat == null
                        ? SeatAlreadyBookedException.forSeats(requestedSeats)
                        : SeatAlreadyBookedException.forSeats(List.of(conflictingSeat));
            }
            throw ex;
        }
    }

    private List<TheatreBookingDTO> toDtoListWithSeats(List<TheatreBooking> bookings) {
        if (bookings.isEmpty()) {
            return List.of();
        }
        List<Integer> bookingIds = bookings.stream().map(TheatreBooking::getBookingId).toList();
        List<BookingSeat> allSeats = bookingSeatRepository.findByBookingIdIn(bookingIds);

        Map<Integer, List<BookingSeat>> seatsByBookingId = new LinkedHashMap<>();
        if (allSeats != null) {
            for (BookingSeat seat : allSeats) {
                seatsByBookingId.computeIfAbsent(seat.getBookingId(), ignored -> new ArrayList<>()).add(seat);
            }
            for (List<BookingSeat> seatList : seatsByBookingId.values()) {
                seatList.sort(Comparator.comparing(BookingSeat::getSeatCode));
            }
        }
        return theatreBookingMapper.toDtoList(bookings, seatsByBookingId);
    }

    private static void addCatalogueMovie(Map<String, String> merged, String rawMovie) {
        if (rawMovie == null || rawMovie.isBlank()) {
            return;
        }
        String trimmed = rawMovie.trim();
        merged.putIfAbsent(trimmed, trimmed);
    }

    private static boolean isSeatUniqueConstraintViolation(Throwable throwable) {
        Throwable current = throwable;
        int depth = 0;
        while (current != null && depth < 10) {
            String message = current.getMessage();
            if (message != null && message.toLowerCase(Locale.ROOT).contains("uk_show_seat")) {
                return true;
            }
            current = current.getCause();
            depth++;
        }
        return false;
    }

    private static String extractConflictingSeat(Throwable throwable, List<String> requestedSeats) {
        Throwable current = throwable;
        int depth = 0;
        while (current != null && depth < 10) {
            String message = current.getMessage();
            if (message != null) {
                String upper = message.toUpperCase(Locale.ROOT);
                for (String seatCode : requestedSeats) {
                    if (upper.contains("-" + seatCode + "'")) {
                        return seatCode;
                    }
                }
            }
            current = current.getCause();
            depth++;
        }
        return null;
    }
}
