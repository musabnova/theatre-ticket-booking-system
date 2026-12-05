package com.example.theatre.repository;

import com.example.theatre.entity.SeatCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SeatCategoryRepository extends JpaRepository<SeatCategory, String> {

    List<SeatCategory> findAllByOrderByPriceAsc();
}
