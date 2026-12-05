package com.example.theatre.service;

import com.example.theatre.exception.InvalidBookingException;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Defines the approved 80-seat theatre layout (rows A-H, seats 1-10) and row-to-category mapping.
 */
public final class TheatreSeatLayout {

    public static final int SEATS_PER_ROW = 10;
    public static final int TOTAL_SEATS = 80;
    public static final List<String> ROWS = List.of("A", "B", "C", "D", "E", "F", "G", "H");

    private static final Map<String, String> ROW_CATEGORIES = Map.of(
            "A", "SILVER",
            "B", "SILVER",
            "C", "GOLD",
            "D", "GOLD",
            "E", "PLATINUM",
            "F", "PLATINUM",
            "G", "PREMIUM",
            "H", "RECLINER"
    );

    private static final Map<String, List<String>> SEATS_BY_ROW;
    private static final List<String> ALL_SEAT_CODES;
    private static final Map<String, String> SEAT_TO_CATEGORY;

    static {
        Map<String, List<String>> byRow = new LinkedHashMap<>();
        Map<String, String> toCategory = new LinkedHashMap<>();
        for (String row : ROWS) {
            String category = ROW_CATEGORIES.get(row);
            String[] rowSeats = new String[SEATS_PER_ROW];
            for (int seatNumber = 1; seatNumber <= SEATS_PER_ROW; seatNumber++) {
                String seatCode = row + seatNumber;
                rowSeats[seatNumber - 1] = seatCode;
                toCategory.put(seatCode, category);
            }
            byRow.put(row, List.of(rowSeats));
        }
        SEATS_BY_ROW = Collections.unmodifiableMap(byRow);
        SEAT_TO_CATEGORY = Collections.unmodifiableMap(toCategory);
        ALL_SEAT_CODES = List.copyOf(toCategory.keySet());
    }

    private TheatreSeatLayout() {
    }

    public static List<String> allSeatCodes() {
        return ALL_SEAT_CODES;
    }

    public static List<String> seatsForRow(String row) {
        return SEATS_BY_ROW.getOrDefault(row, List.of());
    }

    public static String categoryForRow(String row) {
        String category = ROW_CATEGORIES.get(row);
        if (category == null) {
            throw new InvalidBookingException("Invalid seat row: " + row);
        }
        return category;
    }

    public static String normalizeAndValidateSeatCode(String rawSeatCode) {
        if (rawSeatCode == null || rawSeatCode.isBlank()) {
            throw new InvalidBookingException("Seat code must not be blank");
        }
        String normalized = rawSeatCode.trim().toUpperCase(Locale.ROOT);
        if (!SEAT_TO_CATEGORY.containsKey(normalized)) {
            throw new InvalidBookingException("Invalid seat code: " + rawSeatCode.trim());
        }
        return normalized;
    }

    public static String categoryForSeat(String normalizedSeatCode) {
        String category = SEAT_TO_CATEGORY.get(normalizedSeatCode);
        if (category == null) {
            throw new InvalidBookingException("Invalid seat code: " + normalizedSeatCode);
        }
        return category;
    }
}
