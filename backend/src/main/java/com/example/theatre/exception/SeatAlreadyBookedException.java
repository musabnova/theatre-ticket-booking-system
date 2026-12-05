package com.example.theatre.exception;

import java.util.Collection;

public class SeatAlreadyBookedException extends RuntimeException {

    public SeatAlreadyBookedException(String message) {
        super(message);
    }

    public static SeatAlreadyBookedException forSeats(Collection<String> seatCodes) {
        if (seatCodes == null || seatCodes.isEmpty()) {
            return new SeatAlreadyBookedException("Selected seats are already booked for this show");
        }
        if (seatCodes.size() == 1) {
            return new SeatAlreadyBookedException(
                    "Seat " + seatCodes.iterator().next() + " is already booked for this show");
        }
        return new SeatAlreadyBookedException(
                "Seats " + String.join(", ", seatCodes) + " are already booked for this show");
    }
}
