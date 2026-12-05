package com.example.theatre.service;

import com.example.theatre.dto.SeatAvailabilityDTO;
import com.example.theatre.dto.SeatCategoryDTO;
import com.example.theatre.dto.SeatLayoutDTO;
import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.exception.InvalidBookingException;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.exception.SeatAlreadyBookedException;

import java.time.LocalDate;
import java.util.List;

public interface TheatreService {

    /**
     * Stores a new booking and reserves its selected seats atomically.
     * Both seat count and total amount are calculated on the server from {@code SeatCategories}.
     *
     * @param booking client booking details; client-supplied totals or seat counts are ignored
     * @return the saved booking, including its generated id, reserved seats, and calculated total
     * @throws InvalidBookingException if customer name, movie, show time, date, or seat codes are invalid
     * @throws SeatAlreadyBookedException if any requested seat is already booked for that show
     */
    TheatreBookingDTO addBooking(TheatreBookingDTO booking);

    /**
     * Returns every booking, preserving historical totals for legacy bookings.
     *
     * @return all bookings, or an empty list when none exist
     */
    List<TheatreBookingDTO> getAllBookings();

    /**
     * Returns one booking.
     *
     * @param id booking identifier
     * @return the matching booking
     * @throws ResourceNotFoundException if no booking exists for {@code id}
     */
    TheatreBookingDTO getBookingById(Integer id);

    /**
     * Replaces the mutable fields and seat selection of a booking atomically and recalculates the total.
     *
     * @param id booking identifier
     * @param booking replacement details; client-supplied totals or seat counts are ignored
     * @return the updated booking
     * @throws ResourceNotFoundException if no booking exists for {@code id}
     * @throws InvalidBookingException if customer name, movie, show time, date, or seat codes are invalid
     * @throws SeatAlreadyBookedException if any requested seat is already booked by another booking
     */
    TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO booking);

    /**
     * Deletes a booking. Any associated seat reservations are released via database cascade.
     *
     * @param id booking identifier
     * @throws ResourceNotFoundException if no booking exists for {@code id}
     */
    void cancelBooking(Integer id);

    /**
     * Returns bookings for a show date.
     *
     * @param showDate show date to match
     * @return matching bookings, or an empty list
     */
    List<TheatreBookingDTO> getByShowDate(LocalDate showDate);

    /**
     * Returns bookings whose movie name matches, ignoring case.
     *
     * @param movieName movie name to match
     * @return matching bookings, or an empty list
     */
    List<TheatreBookingDTO> getByMovie(String movieName);

    /**
     * Returns bookings whose customer name matches, ignoring case.
     *
     * @param customerName customer name to match
     * @return matching bookings, or an empty list
     */
    List<TheatreBookingDTO> getByCustomer(String customerName);

    /**
     * Returns the available movie catalogue merged with any existing legacy movie names.
     *
     * @return sorted, deduplicated movie names
     */
    List<String> getMovies();

    /**
     * Returns all seat categories and their authoritative prices from the database.
     *
     * @return seat categories ordered by price ascending
     */
    List<SeatCategoryDTO> getSeatCategories();

    /**
     * Returns the 80-seat theatre layout with database-backed category pricing.
     *
     * @return the seat layout grouped by rows A-H
     */
    SeatLayoutDTO getSeatLayout();

    /**
     * Returns booked and available seats for a specific movie, date, and show time.
     *
     * @param movieName movie name
     * @param showDate show date
     * @param showTime show time in 24-hour HH:mm format
     * @param excludeBookingId optional booking id to exclude (used when editing an existing booking)
     * @return seat availability snapshot for the requested show
     */
    SeatAvailabilityDTO getSeatAvailability(String movieName,
                                            LocalDate showDate,
                                            String showTime,
                                            Integer excludeBookingId);
}
