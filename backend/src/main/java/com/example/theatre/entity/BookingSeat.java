package com.example.theatre.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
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
@Entity
@Table(name = "BookingSeats")
public class BookingSeat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "BookingSeatID")
    private Integer bookingSeatId;

    @Column(name = "BookingID", nullable = false)
    private Integer bookingId;

    @Column(name = "MovieName", nullable = false, length = 100)
    private String movieName;

    @Column(name = "ShowDate", nullable = false)
    private LocalDate showDate;

    @Column(name = "ShowTime", nullable = false, length = 20)
    private String showTime;

    @Column(name = "SeatCode", nullable = false, length = 10)
    private String seatCode;

    @Column(name = "Category", nullable = false, length = 20)
    private String category;

    @Column(name = "UnitPrice", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;
}
