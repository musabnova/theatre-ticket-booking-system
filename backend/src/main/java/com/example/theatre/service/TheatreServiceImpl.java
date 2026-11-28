package com.example.theatre.service;

import com.example.theatre.config.TheatreProperties;
import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.exception.InvalidBookingException;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.mapper.TheatreBookingMapper;
import com.example.theatre.repository.TheatreRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.regex.Pattern;

@Slf4j
@Service
@Transactional(readOnly = true)
public class TheatreServiceImpl implements TheatreService {

    private static final Pattern SHOW_TIME = Pattern.compile("^([01]\\d|2[0-3]):[0-5]\\d$");

    private final TheatreRepository theatreRepository;
    private final TheatreBookingMapper theatreBookingMapper;
    private final TheatreProperties theatreProperties;

    public TheatreServiceImpl(TheatreRepository theatreRepository,
                              TheatreBookingMapper theatreBookingMapper,
                              TheatreProperties theatreProperties) {
        this.theatreRepository = theatreRepository;
        this.theatreBookingMapper = theatreBookingMapper;
        this.theatreProperties = theatreProperties;
    }

    @Override
    @Transactional
    public TheatreBookingDTO addBooking(TheatreBookingDTO booking) {
        validate(booking);
        TheatreBooking entity = theatreBookingMapper.toEntity(booking);
        entity.setTotalAmount(calculateTotal(booking.getSeatsBooked()));
        TheatreBooking saved = theatreRepository.save(entity);
        log.info("Created booking {} for {}", saved.getBookingId(), saved.getCustomerName());
        return theatreBookingMapper.toDto(saved);
    }

    @Override
    public List<TheatreBookingDTO> getAllBookings() {
        log.debug("Loading all bookings");
        return theatreBookingMapper.toDtoList(theatreRepository.findAll());
    }

    @Override
    public TheatreBookingDTO getBookingById(Integer id) {
        log.debug("Loading booking {}", id);
        return theatreBookingMapper.toDto(requireBooking(id));
    }

    @Override
    @Transactional
    public TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO booking) {
        validate(booking);
        TheatreBooking existing = requireBooking(id);
        theatreBookingMapper.updateEntity(existing, booking);
        existing.setTotalAmount(calculateTotal(booking.getSeatsBooked()));
        TheatreBooking saved = theatreRepository.save(existing);
        log.info("Updated booking {}", saved.getBookingId());
        return theatreBookingMapper.toDto(saved);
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
        return theatreBookingMapper.toDtoList(theatreRepository.findByShowDate(showDate));
    }

    @Override
    public List<TheatreBookingDTO> getByMovie(String movieName) {
        log.debug("Finding bookings for movie {}", movieName);
        return theatreBookingMapper.toDtoList(theatreRepository.findByMovieNameIgnoreCase(movieName));
    }

    @Override
    public List<TheatreBookingDTO> getByCustomer(String customerName) {
        log.debug("Finding bookings for customer {}", customerName);
        return theatreBookingMapper.toDtoList(theatreRepository.findByCustomerNameIgnoreCase(customerName));
    }

    private TheatreBooking requireBooking(Integer id) {
        return theatreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Theatre booking not found for id " + id));
    }

    private void validate(TheatreBookingDTO booking) {
        if (booking == null) {
            throw new InvalidBookingException("Booking details are required");
        }
        if (booking.getCustomerName() == null || booking.getCustomerName().isBlank()) {
            throw new InvalidBookingException("Customer name must not be blank");
        }
        if (booking.getMovieName() == null || booking.getMovieName().isBlank()) {
            throw new InvalidBookingException("Movie name must not be blank");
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
        if (!SHOW_TIME.matcher(booking.getShowTime()).matches()) {
            throw new InvalidBookingException("Show time must match 24-hour format HH:mm");
        }
        if (booking.getSeatsBooked() == null || booking.getSeatsBooked() <= 0) {
            throw new InvalidBookingException("Seats booked must be greater than 0");
        }
    }

    private BigDecimal calculateTotal(int seatsBooked) {
        BigDecimal unitPrice = theatreProperties.getUnitPrice();
        if (unitPrice == null) {
            throw new IllegalStateException("Property theatre.ticket.unit-price is not configured");
        }
        return unitPrice.multiply(BigDecimal.valueOf(seatsBooked)).setScale(2, RoundingMode.HALF_UP);
    }
}
