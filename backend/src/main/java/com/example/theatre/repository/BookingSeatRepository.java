package com.example.theatre.repository;

import com.example.theatre.entity.BookingSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface BookingSeatRepository extends JpaRepository<BookingSeat, Integer> {

    List<BookingSeat> findByBookingIdOrderBySeatCodeAsc(Integer bookingId);

    List<BookingSeat> findByBookingIdIn(Collection<Integer> bookingIds);

    List<BookingSeat> findByMovieNameIgnoreCaseAndShowDateAndShowTimeOrderBySeatCodeAsc(
            String movieName, LocalDate showDate, String showTime);

    List<BookingSeat> findByMovieNameIgnoreCaseAndShowDateAndShowTimeAndBookingIdNotOrderBySeatCodeAsc(
            String movieName, LocalDate showDate, String showTime, Integer bookingId);

    @Modifying(flushAutomatically = true)
    @Transactional
    @Query("DELETE FROM BookingSeat b WHERE b.bookingId = :bookingId")
    int deleteByBookingId(@Param("bookingId") Integer bookingId);
}
