package com.example.theatre.service;

import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.exception.InvalidBookingException;
import com.example.theatre.exception.ResourceNotFoundException;

import java.time.LocalDate;
import java.util.List;

public interface TheatreService {

    /**
     * Stores a new booking. The total is calculated on the server from the configured unit price.
     *
     * @param booking client booking details; a supplied total amount is ignored
     * @return the saved booking, including its generated id and calculated total
     * @throws InvalidBookingException if seats, show time, names, or show date are invalid
     */
    TheatreBookingDTO addBooking(TheatreBookingDTO booking);

    /**
     * Returns every booking.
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
     * Replaces the mutable fields of a booking and recalculates the total.
     *
     * @param id booking identifier
     * @param booking replacement details; a supplied total amount is ignored
     * @return the updated booking
     * @throws ResourceNotFoundException if no booking exists for {@code id}
     * @throws InvalidBookingException if seats, show time, names, or show date are invalid
     */
    TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO booking);

    /**
     * Deletes a booking.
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
}
