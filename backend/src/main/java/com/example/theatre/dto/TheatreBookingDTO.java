package com.example.theatre.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TheatreBookingDTO {

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Integer bookingId;

    @NotBlank(message = "Customer name must not be blank")
    private String customerName;

    @NotBlank(message = "Movie name must not be blank")
    private String movieName;

    @NotNull(message = "Show date is required")
    @FutureOrPresent(message = "Show date must be today or a future date")
    private LocalDate showDate;

    @NotBlank(message = "Show time must not be blank")
    @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Show time must be in 24-hour HH:mm format")
    private String showTime;

    @NotNull(message = "Seats booked is required")
    @Min(value = 1, message = "Seats booked must be at least 1")
    private Integer seatsBooked;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private BigDecimal totalAmount;
}
