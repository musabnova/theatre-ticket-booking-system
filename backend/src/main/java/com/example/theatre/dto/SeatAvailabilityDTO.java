package com.example.theatre.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SeatAvailabilityDTO {

    private String movieName;
    private LocalDate showDate;
    private String showTime;
    private int totalSeats;
    private List<String> bookedSeats;
    private List<String> availableSeats;
}
