package com.example.theatre.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TheatreBookingDTO {

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Integer bookingId;

    @NotBlank(message = "Customer name must not be blank")
    @Size(max = 100, message = "Customer name must be at most 100 characters")
    @Pattern(
            regexp = "^[A-Za-z]+(?: [A-Za-z]+)*$",
            message = "Customer name must contain only English letters A-Z or a-z and single spaces between words"
    )
    private String customerName;

    @NotBlank(message = "Movie name must not be blank")
    @Size(max = 100, message = "Movie name must be at most 100 characters")
    private String movieName;

    @NotNull(message = "Show date is required")
    @FutureOrPresent(message = "Show date must be today or a future date")
    private LocalDate showDate;

    @NotBlank(message = "Show time must not be blank")
    @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Show time must be in 24-hour HH:mm format")
    private String showTime;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Integer seatsBooked;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private BigDecimal totalAmount;

    @NotEmpty(message = "At least one seat must be selected")
    private List<String> seatCodes;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private List<BookedSeatDTO> seats;
}
