package com.example.theatre.repository;

import com.example.theatre.entity.TheatreBooking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface TheatreRepository extends JpaRepository<TheatreBooking, Integer> {

    List<TheatreBooking> findByShowDate(LocalDate showDate);

    List<TheatreBooking> findByMovieNameIgnoreCase(String movieName);

    List<TheatreBooking> findByCustomerNameIgnoreCase(String customerName);
}
