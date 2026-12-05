package com.example.theatre.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SeatLayoutDTO {

    private int totalSeats;
    private int seatsPerRow;
    private List<SeatCategoryDTO> categories;
    private List<SeatRowDTO> rows;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SeatRowDTO {
        private String row;
        private String categoryCode;
        private String displayName;
        private BigDecimal price;
        private List<String> seats;
    }
}
