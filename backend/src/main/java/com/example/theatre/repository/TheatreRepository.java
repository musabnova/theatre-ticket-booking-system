package com.example.theatre.repository;

import com.example.theatre.entity.TheatreBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface TheatreRepository extends JpaRepository<TheatreBooking, Integer> {

    List<TheatreBooking> findByShowDate(LocalDate showDate);

    List<TheatreBooking> findByMovieNameIgnoreCase(String movieName);

    List<TheatreBooking> findByCustomerNameIgnoreCase(String customerName);

    @Query("SELECT DISTINCT b.movieName FROM TheatreBooking b ORDER BY b.movieName ASC")
    List<String> findDistinctMovieNames();
}
