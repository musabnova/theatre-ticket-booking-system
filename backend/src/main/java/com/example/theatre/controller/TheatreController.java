package com.example.theatre.controller;

import com.example.theatre.dto.SeatAvailabilityDTO;
import com.example.theatre.dto.SeatCategoryDTO;
import com.example.theatre.dto.SeatLayoutDTO;
import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.service.TheatreService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/theatre-bookings")
@Validated
public class TheatreController {

    private final TheatreService theatreService;

    public TheatreController(TheatreService theatreService) {
        this.theatreService = theatreService;
    }

    @PostMapping
    public ResponseEntity<TheatreBookingDTO> addBooking(@Valid @RequestBody TheatreBookingDTO booking) {
        TheatreBookingDTO created = theatreService.addBooking(booking);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<TheatreBookingDTO>> getAllBookings() {
        return ResponseEntity.ok(theatreService.getAllBookings());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TheatreBookingDTO> getBookingById(@PathVariable Integer id) {
        return ResponseEntity.ok(theatreService.getBookingById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TheatreBookingDTO> updateBooking(@PathVariable Integer id,
                                                           @Valid @RequestBody TheatreBookingDTO booking) {
        return ResponseEntity.ok(theatreService.updateBooking(id, booking));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelBooking(@PathVariable Integer id) {
        theatreService.cancelBooking(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports/date")
    public ResponseEntity<List<TheatreBookingDTO>> getByShowDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate showDate) {
        return ResponseEntity.ok(theatreService.getByShowDate(showDate));
    }

    @GetMapping("/reports/movie")
    public ResponseEntity<List<TheatreBookingDTO>> getByMovie(@RequestParam String movieName) {
        return ResponseEntity.ok(theatreService.getByMovie(movieName));
    }

    @GetMapping("/reports/customer")
    public ResponseEntity<List<TheatreBookingDTO>> getByCustomer(@RequestParam String customerName) {
        return ResponseEntity.ok(theatreService.getByCustomer(customerName));
    }

    @GetMapping("/movies")
    public ResponseEntity<List<String>> getMovies() {
        return ResponseEntity.ok(theatreService.getMovies());
    }

    @GetMapping("/seat-categories")
    public ResponseEntity<List<SeatCategoryDTO>> getSeatCategories() {
        return ResponseEntity.ok(theatreService.getSeatCategories());
    }

    @GetMapping("/seat-layout")
    public ResponseEntity<SeatLayoutDTO> getSeatLayout() {
        return ResponseEntity.ok(theatreService.getSeatLayout());
    }

    @GetMapping("/seats/availability")
    public ResponseEntity<SeatAvailabilityDTO> getSeatAvailability(
            @RequestParam @NotBlank(message = "Movie name must not be blank") String movieName,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate showDate,
            @RequestParam @NotBlank(message = "Show time must not be blank") String showTime,
            @RequestParam(required = false) Integer excludeBookingId) {
        return ResponseEntity.ok(theatreService.getSeatAvailability(movieName, showDate, showTime, excludeBookingId));
    }
}
